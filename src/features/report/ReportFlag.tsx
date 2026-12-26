"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, Flag, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { itemKey, reportKey, reportOnce, useReports, type ReportKind, type ReportTarget } from "./report.api";
import { reportCopy } from "./report.copy";

const THANKS_MS = 1_600;
/** The server's own limits (game-reports.schemas). */
const TYPED_MAX = 60;
const COMMENT_MAX = 300;

/** One thing a report can be about: a round by its number, or something the page knows by id. */
export interface ReportItem { round?: number; refId?: string; label: string }
export const numbered = (rounds: number): ReportItem[] => Array.from({ length: rounds }, (_, i) => ({ round: i, label: String(i + 1) }));

const NO_ITEMS: readonly ReportItem[] = [];
const partOf = (item: ReportItem | null) => ({ ...(item?.round !== undefined ? { round: item.round } : {}), ...(item?.refId ? { ref: item.refId } : {}) });
/** Whether anything about this item was reported from this page. */
function useReported(target: ReportTarget) {
  const reports = useReports();
  const done = [...reports].flatMap(([key, entry]) => (entry.done ? [key] : []));
  return (item: ReportItem | null) => { const about = `${itemKey(target, partOf(item))} `; return done.some((key) => key.startsWith(about)); };
}

export interface ReportFlagProps {
  target: ReportTarget; locale: string;
  /** What to choose from; one item is chosen already, none means the whole game. */
  items?: readonly ReportItem[];
  /** The player types answers here, so one can have been refused by mistake; `typedText` fills the box. */
  typed?: boolean; typedText?: string;
  /** Only the flag, for a row of a list. */
  bare?: boolean; className?: string;
}

/** The small flag that says "something is wrong here". For result screens and judged answers, never over a running clock. */
export function ReportFlag({ target, locale, items = NO_ITEMS, typed = false, typedText = "", bare = false, className }: ReportFlagProps) {
  const c = reportCopy(locale);
  const [open, setOpen] = useState(false);
  const reported = useReported(target);
  const button = useRef<HTMLButtonElement>(null);
  const done = items.length > 1 ? items.every(reported) : reported(items[0] ?? null);
  const Icon = done ? Check : Flag;
  const close = () => { setOpen(false); button.current?.focus({ preventScroll: true }); };
  return (
    <>
      <button ref={button} type="button" data-report-flag={target.game} aria-haspopup="dialog" aria-label={bare ? c.open : undefined} title={bare ? c.open : undefined}
        onClick={(event) => { event.stopPropagation(); setOpen(true); }}
        className={cn("inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs font-semibold opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current",
          bare ? "size-9" : "px-3", className)}>
        <Icon className="size-3.5" aria-hidden />{!bare && c.open}
      </button>
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {open && <ReportSheet key="sheet" target={target} locale={locale} items={items} typed={typed} typedText={typedText} onClose={close} />}
        </AnimatePresence>, document.body)}
    </>
  );
}

const STOPS = "button:not([disabled]), input, textarea";

function ReportSheet({ target, locale, items, typed, typedText, onClose }: {
  target: ReportTarget; locale: string; items: readonly ReportItem[]; typed: boolean; typedText: string; onClose: () => void;
}) {
  const c = reportCopy(locale);
  const reports = useReports();
  const reported = useReported(target);
  /** By its key: a screen that reads its data again hands over new objects. */
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const keyOf = (i: ReportItem) => itemKey(target, partOf(i));
  const item = items.length === 1 ? items[0] : items.find((i) => keyOf(i) === chosenKey) ?? null;
  /** The two choices that take words open a box; the others are sent by the tap. */
  const [writing, setWriting] = useState<"answer_right" | "other" | null>(null);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const sending = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const closing = useRef(onClose);
  useEffect(() => { closing.current = onClose; }, [onClose]);

  useEffect(() => {
    panel.current?.focus();
    // Before the screen under it: Escape closes only this sheet, and Tab stays inside it.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopPropagation(); closing.current(); return; }
      if (event.key !== "Tab" || !panel.current) return;
      const stops = [...panel.current.querySelectorAll<HTMLElement>(STOPS)];
      const at = stops.indexOf(document.activeElement as HTMLElement);
      const next = event.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : at === stops.length - 1 ? 0 : at + 1;
      event.preventDefault();
      stops[next]?.focus();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, []);
  useEffect(() => {
    if (status !== "sent") return;
    const id = window.setTimeout(() => closing.current(), THANKS_MS);
    return () => window.clearTimeout(id);
  }, [status]);

  const waiting = items.length > 1 && !item;
  const wordy = items.some((i) => i.label.length > 3);
  const kinds: ReportKind[] = [...(typed ? ["answer_right" as const] : []), "question_wrong", ...(locale === "en" ? [] : ["translation_wrong" as const]), "picture_or_name_wrong", "other"];

  const send = (kind: ReportKind) => {
    // The ref closes the gap before the disabled state is painted: a double tap sends one report.
    if (sending.current) return;
    sending.current = true;
    setStatus("sending");
    const words = text.trim();
    void reportOnce(target, {
      kind, ...partOf(item),
      ...(kind === "answer_right" ? { typed: words } : kind === "other" && words ? { comment: words } : {}),
    }, locale).then(() => setStatus("sent"), () => setStatus("failed")).finally(() => { sending.current = false; });
  };
  const choose = (kind: ReportKind) => {
    if (kind !== "answer_right" && kind !== "other") { send(kind); return; }
    setStatus("idle");
    setText(kind === "answer_right" ? typedText.slice(0, TYPED_MAX) : "");
    setWriting(kind);
  };

  return (
    // A tap here must not reach the row or card the flag sits in (React events pass through a portal).
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onClick={(event) => { event.stopPropagation(); onClose(); }}
      className="fixed inset-0 z-[120] flex items-end justify-center bg-black/60 font-poppins sm:items-center">
      <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={c.title} lang={locale} data-report-sheet
        initial={{ y: 24 }} animate={{ y: 0 }} exit={{ y: 24 }} transition={{ duration: 0.18 }} onClick={(event) => event.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-t-3xl border border-white/10 bg-popover px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-3 text-start text-popover-foreground outline-none sm:rounded-3xl">
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 px-1 text-base font-semibold">{status === "sent" ? "" : writing ? c.kinds[writing] : c.title}</p>
          <button type="button" onClick={onClose} aria-label={c.close} className="flex size-10 shrink-0 items-center justify-center rounded-full opacity-60 hover:opacity-100"><X className="size-4" aria-hidden /></button>
        </div>
        {status === "sent" ? (
          <p role="status" className="flex items-center justify-center gap-2 px-2 pb-8 pt-3 text-center text-sm font-semibold"><Check className="size-4 shrink-0 text-brand-green-light" aria-hidden />{c.thanks}</p>
        ) : writing ? (
          <form onSubmit={(event) => { event.preventDefault(); if (writing === "other" || text.trim()) send(writing); }} className="space-y-3 px-1 pb-2">
            <label className="block text-xs font-semibold opacity-70">
              {writing === "other" ? c.comment : c.typed}
              {writing === "other"
                ? <textarea autoFocus rows={3} maxLength={COMMENT_MAX} value={text} onChange={(event) => setText(event.target.value)} className={BOX} />
                : <input autoFocus autoComplete="off" spellCheck={false} maxLength={TYPED_MAX} value={text} onChange={(event) => setText(event.target.value)} className={BOX} />}
            </label>
            <button type="submit" disabled={status === "sending" || (writing === "answer_right" && !text.trim())} className="h-11 w-full rounded-full bg-brand-green text-sm font-semibold text-white hover:bg-brand-green-deep disabled:opacity-50">{c.send}</button>
          </form>
        ) : (
          <>
            {items.length > 1 && (
              <div role="group" aria-label={c.which} className="mb-2 px-1">
                <p className="mb-1.5 text-xs font-semibold opacity-70">{c.which}</p>
                <div className={cn("flex gap-1.5", wordy ? "max-h-52 flex-col overflow-y-auto" : "flex-wrap")}>
                  {items.map((i) => {
                    const chosen = item !== null && keyOf(i) === keyOf(item);
                    return (
                      <button key={keyOf(i)} type="button" aria-pressed={chosen} disabled={reported(i) || status === "sending"} onClick={() => { setChosenKey(keyOf(i)); setStatus("idle"); }}
                        className={cn("shrink-0 rounded-xl border text-sm font-semibold transition-colors disabled:opacity-35", wordy ? "px-3 py-2 text-start leading-snug" : "size-10 tabular-nums",
                          chosen ? "border-transparent bg-brand-blue text-white" : "border-white/15 hover:bg-white/[0.06]")}>{i.label}</button>
                    );
                  })}
                </div>
              </div>
            )}
            <ul className="divide-y divide-white/10">
              {kinds.map((kind) => (
                <li key={kind}>
                  <button type="button" data-report-kind={kind} disabled={waiting || status === "sending" || (kind !== "answer_right" && reports.has(reportKey(target, { kind, ...partOf(item) })))} onClick={() => choose(kind)}
                    className="min-h-12 w-full rounded-lg px-1 text-start text-sm font-semibold transition-colors hover:bg-white/[0.06] disabled:opacity-40">{c.kinds[kind]}</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {status === "failed" && <p role="alert" className="px-1 pt-2 text-sm font-semibold text-brand-red-light">{c.failed}</p>}
      </motion.div>
    </motion.div>
  );
}

const BOX = "mt-1.5 block w-full resize-none rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 text-base font-medium outline-none focus:border-white/40";

type Scope = Pick<ReportFlagProps, "target" | "locale" | "typed"> & { rounds: number };
const ReportContext = createContext<Scope | null>(null);

/** Everything under it reports about this finished match: `ReportFoot` at the end of its result, `ReportRow` on its rounds. */
export function ReportScope({ target, locale, typed = false, rounds, children }: Omit<Scope, "target"> & { target: ReportTarget | null; children: ReactNode }) {
  const { game, place, context } = target ?? {};
  const scope = useMemo(() => (game && place && context ? { target: { game, place, context }, locale, typed, rounds } : null), [game, place, context, locale, typed, rounds]);
  return <ReportContext.Provider value={scope}>{children}</ReportContext.Provider>;
}

/** The flag at the end of a result screen; nothing outside a `ReportScope`. */
export function ReportFoot({ className }: { className?: string }) {
  const scope = useContext(ReportContext);
  return scope && <div className={cn("flex justify-center pt-2", className)}><ReportFlag {...scope} items={numbered(scope.rounds)} /></div>;
}

/** The flag of one round in a result's list; nothing outside a `ReportScope`. */
export function ReportRow({ round, className }: { round: number; className?: string }) {
  const scope = useContext(ReportContext);
  return scope && <ReportFlag target={scope.target} locale={scope.locale} typed={scope.typed} items={[{ round, label: String(round + 1) }]} bare className={className} />;
}

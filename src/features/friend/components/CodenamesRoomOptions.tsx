"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Timer } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { codenamesCopy } from "@/features/codenames/codenames.copy";
import { wordDeckLang } from "@/features/codenames/codenames.practice";
import { poppins } from "@/features/wordgames/ui";
import { getSocket } from "@/lib/realtime/socket-client";
import { cn } from "@/lib/utils";

/** The board languages and how each is written in itself. */
const LANGUAGE: Record<string, string> = { en: "English", es: "Español", tr: "Türkçe", ru: "Русский", pt: "Português", de: "Deutsch", id: "Bahasa Indonesia", ar: "العربية", it: "Italiano", fr: "Français", el: "Ελληνικά", ka: "ქართული" };

/** Seconds per clue and per team's guessing that the host may pick (the server's TURN_TIMERS); null: no clock. */
export const TURN_TIMERS = [null, 60, 90, 120] as const;
export type TurnTimer = (typeof TURN_TIMERS)[number];

/** How long a pick waits for the room to confirm it before the screen shows the room's options again. */
const PENDING_MS = 5_000;
/** A room that did not take words is asked again after this long, a little longer each time. */
const ASK_AGAIN_MS = [5_000, 10_000, 20_000, 40_000, 60_000] as const;
/** While the connection is down nothing is sent: looked at again this often. */
const OFFLINE_CHECK_MS = 1_000;

export interface CodenamesOptions { board: "pictures" | "words"; lang: string | null; timer: TurnTimer }

/** The room's stored options as Codenames reads them: the board (a word board in its language) and the turn timer. */
export function readCodenamesOptions(raw: Record<string, unknown> | null | undefined): CodenamesOptions {
  const words = raw?.board === "words" && typeof raw.lang === "string";
  const timer = TURN_TIMERS.find((t) => t !== null && t === raw?.timer) ?? null;
  return { board: words ? "words" : "pictures", lang: words ? (raw!.lang as string) : null, timer };
}

/** What the server stores: only what differs from a picture board without a clock (null: nothing). */
export function writeCodenamesOptions(o: CodenamesOptions): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  if (o.board === "words" && o.lang) Object.assign(out, { board: "words", lang: o.lang });
  if (o.timer) out.timer = o.timer;
  return Object.keys(out).length > 0 ? out : null;
}

/** Off, 60 s, 90 s or 2 min: a radio group like the board picker. */
function TimerPicker({ locale, value, onChange }: { locale: string; value: TurnTimer; onChange?: (timer: TurnTimer) => void }) {
  const c = codenamesCopy(locale).timer;
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onChange || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const previous = document.documentElement.dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    const step = event.key === previous || event.key === "ArrowUp" ? -1 : 1;
    const next = TURN_TIMERS[(TURN_TIMERS.indexOf(value) + step + TURN_TIMERS.length) % TURN_TIMERS.length];
    onChange(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-timer="${next ?? "off"}"]`)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={c.label} data-codenames-timer-picker className="grid grid-cols-4 gap-1.5" onKeyDown={onKeyDown}>
      {TURN_TIMERS.map((t) => {
        const on = value === t;
        return (
          <button key={t ?? "off"} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} disabled={!onChange} onClick={() => onChange?.(t)} data-timer={t ?? "off"}
            className={cn("h-10 min-w-0 truncate rounded-full px-1 text-xs font-black uppercase transition-colors", on ? "bg-brand-blue text-white" : "bg-white/[0.07] text-white enabled:hover:bg-white/[0.12]", !onChange && !on && "opacity-50")}
            style={poppins}>
            {t === null ? c.off : c.option(t)}
          </button>
        );
      })}
    </div>
  );
}

/**
 * The turn timer, picked by the host in the lobby. The board is always words, in the host's language when the room is
 * set to it (English while that language has no deck): a room starts without a board (the server reads that as pictures),
 * so the host's screen sets it, and Ready and Start wait until the room holds it.
 */
export function CodenamesRoomOptions({ options, canEdit, isHost, membersKey, onChange, onPendingChange, onAbandoned, refusedVersion = 0 }: {
  options: Record<string, unknown> | null;
  canEdit: boolean;
  /** The host of a waiting room, also once everyone is ready (when the timer can no longer be edited). */
  isHost: boolean;
  /** Who is in the room: a refusal usually means someone's page is too old, so a change is worth asking again for. */
  membersKey: string;
  onChange: (options: Record<string, unknown> | null) => void;
  onPendingChange?: (pending: boolean) => void;
  onAbandoned?: () => void;
  refusedVersion?: number;
}) {
  const { locale } = useLocale();
  const c = codenamesCopy(locale);
  const stored = readCodenamesOptions(options);
  // The host's last pick until the room confirms it: a second tap before the first one's answer builds on the first. A
  // refused pick falls back to the room's.
  const [pending, setPending] = useState<{ value: CodenamesOptions; picked: boolean } | null>(null);
  const [seenRefusal, setSeenRefusal] = useState(refusedVersion);
  const keyOf = (o: CodenamesOptions) => JSON.stringify(writeCodenamesOptions(o));
  if (pending && (keyOf(pending.value) === keyOf(stored) || refusedVersion !== seenRefusal)) setPending(null);
  if (refusedVersion !== seenRefusal) setSeenRefusal(refusedVersion);
  useEffect(() => {
    if (!pending) return;
    const id = window.setTimeout(() => { setPending(null); if (pending.picked) onAbandoned?.(); }, PENDING_MS);
    return () => window.clearTimeout(id);
  }, [pending, onAbandoned]);
  const current = pending?.value ?? stored;
  const words = (o: CodenamesOptions): CodenamesOptions => ({ ...o, board: "words", lang: o.board === "words" ? o.lang : wordDeckLang(locale) });
  const change = (timer: TurnTimer) => {
    const value = { ...words(current), timer };
    setPending({ value, picked: true });
    onChange(writeCodenamesOptions(value));
  };

  const needsWords = isHost && stored.board !== "words";
  const asked = useRef({ times: 0, membersKey });
  const ask = useRef(() => {});
  useEffect(() => {
    ask.current = () => {
      const value = words(stored);
      setPending({ value, picked: false });
      onChange(writeCodenamesOptions(value));
    };
  });
  const waiting = pending !== null;
  useEffect(() => {
    if (!needsWords || waiting) return;
    if (asked.current.membersKey !== membersKey) asked.current = { times: 0, membersKey };
    const { times } = asked.current;
    let id = 0;
    const go = () => {
      if (!getSocket().connected) { id = window.setTimeout(go, OFFLINE_CHECK_MS); return; }
      asked.current.times += 1;
      ask.current();
    };
    id = window.setTimeout(go, times === 0 ? 0 : ASK_AGAIN_MS[Math.min(times, ASK_AGAIN_MS.length) - 1]);
    return () => window.clearTimeout(id);
  }, [needsWords, waiting, membersKey]);
  const saving = needsWords || waiting;
  useEffect(() => { onPendingChange?.(saving); }, [saving, onPendingChange]);
  useEffect(() => () => onPendingChange?.(false), [onPendingChange]);

  return (
    <div data-codenames-room-options className="mt-2 w-full text-left">
      {current.board === "words" && current.lang && <p className="mt-2 text-center text-xs font-semibold text-white/70">{c.boardName} · {LANGUAGE[current.lang] ?? current.lang}</p>}
      <p className="mb-1.5 mt-3 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-white/60"><Timer className="size-3.5" aria-hidden />{c.timer.label}</p>
      <TimerPicker locale={locale} value={current.timer} onChange={canEdit ? change : undefined} />
      {current.timer && <p className="mt-1.5 text-center text-xs text-white/55">{c.timer.note}</p>}
      {!canEdit && <p className="mt-1 text-center text-xs text-white/55">{c.timer.hostPicks}</p>}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { House, RotateCcw, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Sticker, AlbumSlot, StickerBack } from "../../Sticker";
import s from "../../sticker.module.css";
import { HEAD, useWide } from "../labKit";
import { BANKED_PACKS, PICK_COST, drawPack, type AlbumState, type Entry, type PackCard, type PackKind } from "./album";
import type { PaniniData } from "./data";

const TAG: Record<PackKind, { text: string; className: string }> = {
  new: { text: "New", className: "bg-brand-green-light text-surface-page" },
  double: { text: "Double", className: "bg-white/15 text-white" },
  swap: { text: "New · swapped in", className: "bg-brand-cyan text-surface-page" },
  extra: { text: "Bonus Extra", className: "bg-[#f5d77a] text-[#2a1d00]" },
};

const REVEAL_MS = 700;
const TEAR_MS = 650;
const COMMIT_MS = 900;

export function Modal({ open, onClose, label, children, wide = false }: { open: boolean; onClose: () => void; label: string; children: ReactNode; wide?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex="0"]')];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = panel.current.contains(document.activeElement);
      if (e.shiftKey && (!inside || document.activeElement === first || document.activeElement === panel.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-6" onClick={onClose} data-modal={label}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={cn("relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[22px] bg-surface-page-alt p-4 outline-none sm:rounded-[22px] sm:p-6", wide ? "sm:max-w-[760px]" : "sm:max-w-[520px]")}
      >
        <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-full bg-white/[0.08] p-1.5 text-white/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow" aria-label="Close">
          <X className="size-4" />
        </button>
        {children}
      </div>
    </div>
  );
}

function PackWrapper({ torn }: { torn: boolean }) {
  // Two frames untorn first, so a pack that mounts already opening still plays its tear.
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (!torn) return;
    let r = requestAnimationFrame(() => (r = requestAnimationFrame(() => setGo(true))));
    return () => {
      cancelAnimationFrame(r);
      setGo(false);
    };
  }, [torn]);
  return (
    <div className={cn("relative mx-auto aspect-[3/4] w-[150px] sm:w-[180px]", torn && go && s.torn)} aria-hidden>
      <div className={cn("absolute inset-x-0 top-0 h-[16%] rounded-t-[14px] border-b-2 border-dashed border-white/40", s.strip)} style={{ background: "linear-gradient(90deg,#b8bec4,#f3f5f6 45%,#9aa3aa)" }} />
      <div className={cn("absolute inset-x-0 bottom-0 top-[16%] flex flex-col items-center justify-center gap-2 rounded-b-[14px] text-center", s.body)} style={{ background: "linear-gradient(160deg,#1645FF 0%,#0F1420 55%,#071013 100%)", boxShadow: "0 18px 40px rgba(0,0,0,0.5), inset 0 0 0 2px rgba(255,255,255,0.12)" }}>
        <div className="flex size-14 items-center justify-center rounded-full border-[3px] border-brand-yellow bg-surface-page font-poppins text-[20px] font-extrabold text-brand-yellow">S3</div>
        <div className="font-poppins text-[13px] font-extrabold uppercase tracking-[0.16em] text-white">Stickers</div>
        <div className="font-poppins text-[10px] font-semibold uppercase tracking-[0.12em] text-white/55">5 inside · free from play</div>
      </div>
    </div>
  );
}

function PackSlot({ card, shown, animate, wide }: { card: PackCard; shown: boolean; animate: boolean; wide: boolean }) {
  const tag = TAG[card.kind];
  return (
    <div className="flex flex-col items-center gap-1.5" data-pack-card={card.entry.sticker.num} data-kind={card.kind} data-shown={shown}>
      <div className="relative aspect-[3/4] w-full [perspective:900px]">
        <div className={s.flip} data-shown={shown} data-instant={!animate}>
          <div className={s.face}>
            <Sticker sticker={card.entry.sticker} finish={card.finish} detail={wide ? "card" : "thumb"} accent={card.entry.page.accent} animate={animate} className="w-full" />
          </div>
          <div className={cn(s.face, s.back)}>
            <StickerBack />
          </div>
        </div>
        {shown && card.kind === "double" && animate && (
          <span className={cn("pointer-events-none absolute -top-1 right-1 rounded-full bg-brand-yellow px-2 py-0.5 font-poppins text-[12px] font-extrabold text-surface-page", s.rise)} aria-hidden>
            +1
          </span>
        )}
      </div>
      <span className={cn("rounded-full px-2 py-0.5 font-poppins text-[9px] font-extrabold uppercase tracking-wide sm:text-[10px]", shown ? tag.className : "invisible")}>
        {card.kind === "double" ? "Double · +1 point" : tag.text}
      </span>
    </div>
  );
}

export function PackOpening({ data, all, album, animate, onStart, onReveal, onDone, onReset }: {
  data: PaniniData;
  all: Entry[];
  album: AlbumState;
  animate: boolean;
  onStart: () => void;
  onReveal: (c: PackCard) => void;
  onDone: (cards: PackCard[]) => void;
  onReset: () => void;
}) {
  const wide = useWide();
  const [pack, setPack] = useState<{ cards: PackCard[]; shown: number; torn: boolean; committed: boolean } | null>(null);
  const done = !!pack && pack.shown >= pack.cards.length;
  const settled = !pack || pack.committed;
  const banked = BANKED_PACKS - album.packsOpened - (settled ? 0 : 1);

  const revealNext = () => {
    if (!pack || pack.shown >= pack.cards.length) return;
    onReveal(pack.cards[pack.shown]);
    setPack({ ...pack, shown: pack.shown + 1 });
  };

  const revealAll = () => {
    if (!pack || pack.committed) return;
    onDone(pack.cards);
    setPack({ ...pack, shown: pack.cards.length, torn: true, committed: true });
  };

  useEffect(() => {
    if (!pack || pack.committed) return;
    if (done) {
      // Stick the cards in once the last flip has landed, so the album re-render never lands mid-flip.
      const t = setTimeout(() => {
        onDone(pack.cards);
        setPack({ ...pack, committed: true });
      }, COMMIT_MS);
      return () => clearTimeout(t);
    }
    if (!pack.torn) {
      const t = setTimeout(() => setPack((p) => (p ? { ...p, torn: true } : p)), TEAR_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(revealNext, pack.shown === 0 ? 250 : REVEAL_MS);
    return () => clearTimeout(t);
  });

  const open = () => {
    if (banked <= 0) return;
    const cards = drawPack(all, album, data.demo.home);
    onStart();
    if (animate) {
      setPack({ cards, shown: 0, torn: false, committed: false });
    } else {
      onDone(cards);
      setPack({ cards, shown: cards.length, torn: true, committed: true });
    }
  };

  const summary = pack && done ? summarise(pack.cards) : null;

  return (
    <div className="rounded-[20px] bg-surface-play-card p-4 sm:p-6" data-pack>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[16px] uppercase text-white" style={HEAD}>Daily pack</div>
          <div className="mt-1 font-poppins text-[11px] text-white/50" data-banked>{banked > 0 ? `${banked} banked · 1 a day from play, never lost` : "No packs left in this demo"}</div>
        </div>
        <div className="flex gap-2">
          {pack && !done && (
            <button type="button" onClick={revealAll} className="rounded-full border border-white/15 px-3 py-2 font-poppins text-[11px] font-bold uppercase text-white/75 hover:text-white">Skip</button>
          )}
          {settled && banked > 0 && (
            <button type="button" onClick={open} className="rounded-[12px] bg-brand-green px-4 py-2.5 font-poppins text-[13px] font-extrabold uppercase text-white hover:bg-brand-green-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow" data-open-pack>
              {pack ? "Open next pack" : "Open pack"}
            </button>
          )}
          {settled && banked <= 0 && (
            <button type="button" onClick={() => { setPack(null); onReset(); }} className="inline-flex items-center gap-1.5 rounded-[12px] border border-white/15 px-3 py-2.5 font-poppins text-[12px] font-bold uppercase text-white/75 hover:text-white">
              <RotateCcw className="size-3.5" />Reset demo
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 flex min-h-[220px] items-center justify-center sm:min-h-[300px]">
        {!pack || !pack.torn ? (
          <PackWrapper key={album.packsOpened} torn={!!pack} />
        ) : (
          <div className={cn("grid w-full gap-x-2 gap-y-3 sm:gap-4", pack.cards.length > 5 ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-3 sm:grid-cols-5")} aria-live="polite">
            {pack.cards.map((c, i) => <PackSlot key={`${c.entry.sticker.num}-${i}`} card={c} shown={i < pack.shown} animate={animate} wide={wide} />)}
          </div>
        )}
      </div>

      <div className="mt-4 min-h-[20px] text-center font-poppins text-[12px] font-semibold text-white/70" data-pack-summary>
        {summary}
      </div>
      <p className="mt-3 border-t border-white/[0.06] pt-3 font-poppins text-[11px] leading-relaxed text-white/45">
        On the pack screen, in these words: 5 different stickers, each picked at random from the {data.album.total}, all equally likely. If none of the 5 is new to you, one is swapped for a random sticker you&apos;re missing. In 1 pack in 25 on average a 6th bonus sticker is an Extra · Gold you don&apos;t have yet. Your 2 welcome packs are the exception: both come from your home page and never hold an Extra. Demo script: pack 1 normal, pack 2 all doubles (swap), pack 3 with a bonus Extra.
      </p>
    </div>
  );
}

function summarise(cards: PackCard[]) {
  const n = (k: PackKind) => cards.filter((c) => c.kind === k).length;
  const parts = [`${n("new") + n("swap")} new`];
  if (n("swap")) parts.push("1 swapped in because none was new");
  if (n("double")) parts.push(`${n("double")} double${n("double") > 1 ? "s" : ""} → +${n("double")} point${n("double") > 1 ? "s" : ""}`);
  if (n("extra")) parts.push("bonus Extra · Gold");
  return parts.join(" · ");
}

export function PointsPanel({ album, all, busy, onPick }: { album: AlbumState; all: Entry[]; busy: boolean; onPick: () => void }) {
  const byNum = new Map(all.map((e) => [e.sticker.num, e]));
  const have = Math.min(album.points, PICK_COST);
  const ready = album.points >= PICK_COST;
  return (
    <div className="rounded-[20px] bg-surface-play-card p-4 sm:p-6" data-points={album.points}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">Sticker points</div>
          <div className="mt-1 font-poppins text-[22px] font-extrabold tabular-nums text-white sm:text-[26px]">
            {have} / {PICK_COST} <span className="text-[14px] font-semibold text-white/55 sm:text-[16px]">→ pick a missing sticker</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onPick}
          disabled={busy}
          className={cn("rounded-[12px] px-4 py-2.5 font-poppins text-[12px] font-extrabold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow disabled:cursor-not-allowed disabled:opacity-40", ready ? "bg-brand-yellow text-surface-page" : "border border-white/15 text-white/75 hover:text-white")}
          data-open-pick
        >
          {busy ? "Finish the pack first" : ready ? "Pick a missing sticker" : "See the pick sheet"}
        </button>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-1.5" aria-hidden>
        {Array.from({ length: PICK_COST }, (_, i) => (
          <div key={i} className="h-2.5 overflow-hidden rounded-full bg-white/10">
            <div className={cn("h-full w-full rounded-full bg-brand-yellow", s.meterFill)} style={{ transform: `scaleX(${i < have ? 1 : 0})` }} />
          </div>
        ))}
      </div>
      {album.points > PICK_COST && <div className="mt-1.5 font-poppins text-[11px] text-white/50">+{album.points - PICK_COST} toward the next pick</div>}
      <div className="mt-4 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">Spares turned into points this session</div>
      <div className="mt-2 flex min-h-[26px] flex-wrap gap-1.5">
        {album.spares.length ? (
          album.spares.map((num, i) => (
            <span key={`${num}-${i}`} className="rounded-full bg-white/[0.06] px-2 py-1 font-poppins text-[10px] font-bold text-white/70" title={byNum.get(num)?.sticker.title}>
              {num} · +1
            </span>
          ))
        ) : (
          <span className="font-poppins text-[11px] text-white/35">None yet. Open a pack: every double becomes 1 point.</span>
        )}
      </div>
      <p className="mt-3 border-t border-white/[0.06] pt-3 font-poppins text-[11px] leading-relaxed text-white/45">
        Points come only from doubles: they can&apos;t be bought, gifted or turned into coins. Your first copy is never touched. {PICK_COST} points = any missing base or shiny sticker. Swaps with friends come later (phase 2).
      </p>
    </div>
  );
}

export function PickSheet({ open, onClose, data, all, album, onConfirm }: {
  open: boolean;
  onClose: () => void;
  data: PaniniData;
  all: Entry[];
  album: AlbumState;
  onConfirm: (num: string) => void;
}) {
  const [page, setPage] = useState(data.demo.home);
  const [chosen, setChosen] = useState<string | null>(null);
  const owned = new Set(album.owned);
  const pages = [...data.pages].sort((a, b) => Number(b.code === data.demo.home) - Number(a.code === data.demo.home));
  const missing = all.filter((e) => e.page.code === page && !owned.has(e.sticker.num));
  const ready = album.points >= PICK_COST;
  const pick = chosen ? missing.find((e) => e.sticker.num === chosen) ?? null : null;
  return (
    <Modal open={open} onClose={onClose} label="Pick a missing sticker" wide>
      <div data-pick-sheet>
        <div className="pr-8 text-[18px] uppercase text-white" style={HEAD}>Pick a missing sticker</div>
        <div className="mt-1.5 font-poppins text-[12px] text-white/55">
          {album.points} point{album.points === 1 ? "" : "s"} · costs {PICK_COST}. Your home page is first, but any page works.
        </div>
        <div className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Album pages">
          {pages.map((p) => {
            const left = p.stickers.filter((x) => !owned.has(x.num)).length;
            return (
              <button
                key={p.code}
                type="button"
                aria-pressed={page === p.code}
                onClick={() => { setPage(p.code); setChosen(null); }}
                className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 font-poppins text-[11px] font-bold", page === p.code ? "bg-white text-surface-page" : "bg-white/[0.06] text-white/70 hover:text-white")}
              >
                {p.code === data.demo.home && <House className="size-3" aria-label="Home page" />}
                {p.name} <span className="opacity-55">{left}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-[16px] bg-[#f3efe6] p-2.5 sm:grid-cols-5 sm:gap-3 sm:p-4">
          {missing.map((e) => (
            <button
              key={e.sticker.num}
              type="button"
              aria-pressed={chosen === e.sticker.num}
              onClick={() => setChosen(e.sticker.num)}
              className={cn("rounded-[10px] p-0.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue", chosen === e.sticker.num && "ring-[3px] ring-brand-blue")}
              aria-label={`${e.sticker.num}, ${e.sticker.title}`}
            >
              <AlbumSlot sticker={e.sticker} compact />
            </button>
          ))}
          {!missing.length && <div className="col-span-full py-6 text-center font-poppins text-[12px] text-[#4a4740]">Page complete.</div>}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 font-poppins text-[12px] text-white/70">{pick ? <><b className="text-white">{pick.sticker.num}</b> · {pick.sticker.title}</> : "Choose a slot."}</div>
          <button
            type="button"
            disabled={!pick || !ready}
            onClick={() => pick && onConfirm(pick.sticker.num)}
            className="rounded-[12px] bg-brand-yellow px-4 py-2.5 font-poppins text-[12px] font-extrabold uppercase text-surface-page disabled:cursor-not-allowed disabled:opacity-40"
            data-confirm-pick
          >
            {ready ? `Stick it · −${PICK_COST} points` : `Needs ${PICK_COST - album.points} more point${PICK_COST - album.points === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
    </Modal>
  );
}

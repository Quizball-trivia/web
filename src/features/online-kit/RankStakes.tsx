"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import type { RankStakesPayload } from "@/lib/realtime/socket.types";
import { onlineCopy } from "./copy";

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");
const valueTone = (n: number) => (n > 0 ? "text-brand-green-light" : n < 0 ? "text-brand-red-light" : "text-white/75");

/**
 * A 1v1's stakes by the VS, in the same panel as a table's places: a cell per result the game can end in (win, a draw
 * only where the game has draws, loss), each a word over its Elo, chess.com's "win +8 / draw 0 / lose −8". Placement
 * games too: the card says which one it is. `size`: px.
 */
export function StakesPills({ stakes, locale, size = 12, className }: { stakes: RankStakesPayload | null; locale: string; size?: number; className?: string }) {
  const copy = onlineCopy(locale);
  const reduced = useReducedMotion() ?? false;
  if (!stakes) return null;
  const [win, loss] = stakes.stakes ?? [];
  const priced = win !== undefined && loss !== undefined;
  if (!stakes.placement && !priced) return null;
  const cells = priced
    ? [{ label: copy.stakes.win, value: win }, ...(stakes.draw !== undefined ? [{ label: copy.stakes.draw, value: stakes.draw }] : []), { label: copy.stakes.loss, value: loss }]
    : [];
  return (
    <motion.span initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} dir="ltr"
      className={cn("flex min-w-0 max-w-full items-center gap-[0.5em] whitespace-nowrap font-poppins leading-none text-white", className)} style={{ fontSize: size }}
      data-rank-stakes={stakes.placement ? "placement" : "rated"}>
      {!priced ? (
        <span className="min-w-0 whitespace-normal rounded-full bg-brand-yellow px-[1em] py-[0.35em] text-center font-extrabold leading-[1.15] text-surface-page" dir="auto">
          {copy.result.placement(stakes.placement!.played + 1, stakes.placement!.needed)}
        </span>
      ) : (
        <>
          <span className="grid min-w-0 overflow-hidden rounded-[0.75em] bg-surface-page/90 ring-1 ring-white/15" style={{ gridTemplateColumns: `repeat(${cells.length}, auto)` }} role="group" aria-label={copy.result.rp}>
            {cells.map((c, i) => (
              <span key={i} className={cn("flex min-w-[3.4em] flex-col items-center gap-[0.35em] px-[0.55em] py-[0.5em]", i > 0 && "border-l border-white/10")}>
                <span className="text-[0.66em] font-bold uppercase tracking-[0.04em] text-white/65" dir="auto">{c.label}</span>
                <span className={cn("text-[1.2em] font-extrabold tabular-nums", valueTone(c.value))}>{signed(c.value)}</span>
              </span>
            ))}
          </span>
          <span className="font-bold text-white/80" title={stakes.half ? copy.stakes.half : undefined}>{copy.result.rp}{stakes.half ? " ½" : ""}</span>
        </>
      )}
    </motion.span>
  );
}

const PLACE_TONE = ["bg-brand-yellow text-surface-page", "bg-[#C9D1DB] text-surface-page", "bg-[#C98A4B] text-surface-page"];

/** A table's stakes: one cell per finishing place. */
export function StakesByPlace({ stakes, locale, className }: { stakes: RankStakesPayload | null; locale: string; className?: string }) {
  const copy = onlineCopy(locale);
  if (!stakes) return null;
  if (!stakes.stakes || stakes.stakes.length < 3) return stakes.placement ? <StakesPills stakes={stakes} locale={locale} size={13} className={className} /> : null;
  return (
    <div className={cn("flex items-center gap-2 font-poppins text-white", className)} dir="ltr" data-rank-stakes="places">
      <div className="grid overflow-hidden rounded-xl bg-surface-page ring-1 ring-white/15" style={{ gridTemplateColumns: `repeat(${stakes.stakes.length}, minmax(0, 1fr))` }} title={copy.stakes.byPlace} aria-label={copy.stakes.byPlace} role="group">
        {stakes.stakes.map((value, i) => (
          <div key={i} className={cn("flex min-w-[48px] flex-col items-center gap-1 px-1.5 py-2 min-[380px]:min-w-[62px] sm:min-w-[92px] sm:px-3 sm:py-2.5", i > 0 && "border-l border-white/10")}>
            {/* The finishing place, in medal colours: the strip reads as "finish 1st: +42". */}
            <span className={cn("flex h-5 min-w-5 items-center justify-center whitespace-nowrap rounded-full px-1.5 text-[11px] font-extrabold leading-none sm:h-6 sm:text-xs", PLACE_TONE[i] ?? "bg-white/10 text-white")} dir="auto">{copy.stakes.place(i + 1)}</span>
            <span className={cn("text-sm font-extrabold leading-none tabular-nums sm:text-lg", value > 0 ? "text-brand-green-light" : value < 0 ? "text-brand-red-light" : "text-white/70")}>{signed(value)}</span>
          </div>
        ))}
      </div>
      <span className="text-xs font-bold text-white/80 sm:text-base">{copy.result.rp}{stakes.half ? " ½" : ""}</span>
    </div>
  );
}

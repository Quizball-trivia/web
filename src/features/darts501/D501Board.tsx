"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { poppins } from "@/features/wordgames/ui";
import type { AmbiguousChoice } from "./d501.api";
import { THROWN, checkoutWindow } from "./d501.rules";
import { d501Copy } from "./d501.copy";
import type { Dart } from "./d501.view";

/** Counts down to `value` when it drops (a dart landing), jumps when it rises (a new leg). */
export function useCountTo(value: number): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (value >= start) { const id = window.setTimeout(() => setShown(value), 0); return () => window.clearTimeout(id); }
    const controls = animate(start, value, { duration: 0.7, ease: "easeOut", onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [value]);
  return shown;
}

const SEGMENTS = 20;
/** A dart is in the air this long (seconds); the board takes the hit as it lands. */
export const DART_FLIGHT_S = 0.26;
/** Where a dart starts its flight from, relative to where it lands: up and to the right, the way its shaft points. */
const FLIGHT_FROM = { x: 46, y: -54 };
/** Where a dart sits on the board: hits land on the board, a checkout in the bull, a miss off it. Same dart, same spot. */
export function spot(dart: Pick<Dart, "id" | "verdict">): { x: number; y: number } {
  const h = Math.abs(Math.imul(dart.id + 7, 2654435761) >>> 0);
  const angle = ((h % 360) * Math.PI) / 180;
  const r = dart.verdict === "checkout" ? 0.05 : dart.verdict === "score" ? 0.22 + ((h >> 9) % 60) / 100 : dart.verdict === "bust" || dart.verdict === "over180" || dart.verdict === "bogey" ? 0.9 : 1.08;
  return { x: 50 + Math.cos(angle) * r * 44, y: 50 + Math.sin(angle) * r * 44 };
}

/** A dartboard in the brand colours, with the leg's darts stuck in it. */
export function Dartboard({ darts, className }: { darts: readonly Dart[]; className?: string }) {
  const wedge = (i: number, r0: number, r1: number) => {
    const a0 = ((i - 0.5) / SEGMENTS) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 0.5) / SEGMENTS) * 2 * Math.PI - Math.PI / 2;
    const p = (r: number, a: number) => `${50 + Math.cos(a) * r} ${50 + Math.sin(a) * r}`;
    return `M ${p(r0, a0)} L ${p(r1, a0)} A ${r1} ${r1} 0 0 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`;
  };
  const thrown = darts.filter((d) => THROWN.has(d.verdict) && d.verdict !== "time");
  const still = useReducedMotion();
  const last = thrown[thrown.length - 1];
  // The newest dart that stuck in the board: the board gives a little as it lands.
  const hit = last && last.verdict !== "miss" ? last.id : null;
  return (
    <svg viewBox="-4 -4 108 108" className={cn("overflow-visible", className)} aria-hidden>
      <motion.g
        key={still ? "board" : `board-${hit ?? "rest"}`}
        // A hit remounts the group, and it must start from rest for the recoil's keyframes to play.
        initial={{ scale: 1 }}
        animate={still || hit === null ? { scale: 1 } : { scale: [1, 0.965, 1.01, 1] }}
        transition={{ delay: DART_FLIGHT_S, duration: 0.32, times: [0, 0.25, 0.65, 1], ease: "easeOut" }}
        // Origins are in the board's own (viewBox) coordinates, not the group's bounding box.
        style={{ originX: "50px", originY: "50px", transformBox: "view-box" }}
      >
        <circle cx="50" cy="50" r="49" className="fill-black/40" />
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <g key={i}>
            <path d={wedge(i, 7, 44)} className={i % 2 ? "fill-surface-card" : "fill-white/[0.08]"} />
            <path d={wedge(i, 27, 31)} className={i % 2 ? "fill-brand-blue" : "fill-brand-green"} />
            <path d={wedge(i, 40, 44)} className={i % 2 ? "fill-brand-blue" : "fill-brand-green"} />
          </g>
        ))}
        <circle cx="50" cy="50" r="7" className="fill-brand-green" />
        <circle cx="50" cy="50" r="3" className="fill-brand-yellow" />
      </motion.g>
      <AnimatePresence>
        {thrown.map((d) => {
          const { x, y } = spot(d);
          const bad = d.verdict === "bust" || d.verdict === "over180" || d.verdict === "bogey";
          const stroke = bad ? "stroke-brand-red-light" : d.verdict === "miss" ? "stroke-white/40" : "stroke-white";
          const fill = bad ? "fill-brand-red-light" : d.verdict === "miss" ? "fill-white/40" : "fill-brand-yellow";
          const dart = (
            <>
              <line x1={x} y1={y} x2={x + 6} y2={y - 7} strokeWidth="1.6" strokeLinecap="round" className={stroke} />
              {/* The flight: two fins at the tail. */}
              <path d={`M ${x + 6} ${y - 7} l 3.4 -0.9 l -1.2 -2.9 Z M ${x + 6} ${y - 7} l -0.9 -3.4 l 2.9 1.2 Z`} className={fill} />
              <circle cx={x} cy={y} r="1.9" className={fill} />
            </>
          );
          if (still) {
            return (
              <motion.g key={d.id} initial={{ opacity: 0, scale: 2.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 22 }} style={{ originX: `${x}px`, originY: `${y}px`, transformBox: "view-box" }}>
                {dart}
              </motion.g>
            );
          }
          return (
            <g key={d.id} data-d501-dart={d.verdict}>
              {/* Thrown in from where its shaft points, fast at the end; a dart that scores nothing shivers as it sticks. */}
              <motion.g
                initial={{ x: FLIGHT_FROM.x, y: FLIGHT_FROM.y, opacity: 0, scale: 1.7 }}
                animate={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: bad ? [0, 0, -9, 7, -4, 0] : 0 }}
                transition={{
                  x: { duration: DART_FLIGHT_S, ease: "easeIn" },
                  y: { duration: DART_FLIGHT_S, ease: [0.5, 0, 0.9, 0.6] },
                  scale: { duration: DART_FLIGHT_S, ease: "easeIn" },
                  opacity: { duration: DART_FLIGHT_S * 0.4 },
                  rotate: { duration: DART_FLIGHT_S + 0.5, times: [0, DART_FLIGHT_S / (DART_FLIGHT_S + 0.5), 0.55, 0.72, 0.88, 1] },
                }}
                style={{ originX: `${x}px`, originY: `${y}px`, transformBox: "view-box" }}
              >
                {dart}
              </motion.g>
              {/* Where it lands: a ring off the tip (gold and twice for a checkout, red for a dart that scores nothing). */}
              {d.verdict !== "miss" && (
                <motion.circle
                  cx={x}
                  cy={y}
                  fill="none"
                  strokeWidth="1.2"
                  className={bad ? "stroke-brand-red-light" : "stroke-brand-yellow"}
                  initial={{ r: 1.5, opacity: 0 }}
                  animate={{ r: d.verdict === "checkout" ? 26 : 9, opacity: [0, 0.9, 0] }}
                  transition={{ delay: DART_FLIGHT_S, duration: d.verdict === "checkout" ? 0.9 : 0.45, ease: "easeOut" }}
                />
              )}
              {d.verdict === "checkout" && (
                <motion.circle
                  cx={x}
                  cy={y}
                  fill="none"
                  strokeWidth="1.6"
                  className="stroke-brand-yellow"
                  initial={{ r: 1.5, opacity: 0 }}
                  animate={{ r: 44, opacity: [0, 0.8, 0] }}
                  transition={{ delay: DART_FLIGHT_S + 0.18, duration: 1.1, ease: "easeOut" }}
                />
              )}
            </g>
          );
        })}
      </AnimatePresence>
    </svg>
  );
}

/** The big number, the darts left, and what checks out from here. */
export function ScorePanel({ locale, remaining, dartsUsed, maxDarts, darts, outs, tone = "you", label, compact = false }: {
  locale: string; remaining: number; dartsUsed: number; maxDarts: number; darts: readonly Dart[]; outs?: number | null; tone?: "you" | "rival"; label?: string; compact?: boolean;
}) {
  const c = d501Copy(locale);
  const shown = useCountTo(remaining);
  const window_ = remaining > 0 ? checkoutWindow(remaining) : null;
  const out = remaining <= 0;
  return (
    <div data-d501-panel className={cn("relative overflow-hidden rounded-3xl px-4 py-4 text-white", out ? "bg-brand-green shadow-lg shadow-black/25" : tone === "you" ? "ring-1 ring-line" : "bg-brand-blue shadow-lg shadow-black/25")}>
      <div className="flex items-center gap-4">
        <Dartboard darts={darts} className={cn("shrink-0", compact ? "size-20" : "size-28")} />
        <div className="min-w-0 flex-1 text-right">
          <p className={cn("text-xs font-black", out ? "text-black/70" : "text-white/70")} style={poppins}>{label ?? c.left}</p>
          <p data-d501-remaining className={cn("font-black leading-none tabular-nums", compact ? "text-5xl" : "text-7xl", out && "text-black")} style={poppins}>{shown}</p>
          <p className={cn("mt-1 text-xs font-bold", out ? "text-black/70" : "text-white/70")}>{c.dartsLeft(Math.max(0, maxDarts - dartsUsed))}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden>
        {Array.from({ length: maxDarts }, (_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < dartsUsed ? (out ? "bg-black/50" : "bg-brand-yellow") : out ? "bg-black/15" : "bg-line/80")} />
        ))}
      </div>
      {!out && (
        <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-bold text-white/70">
          <Target className="size-3.5 shrink-0 text-brand-green-light" aria-hidden />
          {window_ ? <span>{c.window(window_.low, window_.high)}</span> : <span>{c.maxHint}</span>}
          {window_ && outs != null && <span className="ml-auto shrink-0 rounded-full bg-line/50 px-2 py-0.5 text-xs text-white/70">{c.outs(outs)}</span>}
        </p>
      )}
    </div>
  );
}

const TAG_TONE = { bust: "bg-brand-red-soft/20 text-brand-red-light", over180: "bg-brand-red-soft/20 text-brand-red-light", bogey: "bg-brand-red-soft/20 text-brand-red-light", miss: "bg-line/50 text-white/70", time: "bg-line/50 text-white/70", checkout: "bg-brand-green text-black" } as const;

/** The leg's darts, newest first. `who` names the thrower in a room. */
export function DartLog({ locale, darts, who, limit = 6, className }: { locale: string; darts: readonly Dart[]; who?: (seat: number) => string; limit?: number; className?: string }) {
  const c = d501Copy(locale);
  const thrown = darts.filter((d) => THROWN.has(d.verdict)).slice(-limit).reverse();
  if (thrown.length === 0) return null;
  const tag = (d: Dart) => (d.verdict === "bust" ? c.tagBust : d.verdict === "over180" ? c.tagOver : d.verdict === "bogey" ? c.tagBogey : d.verdict === "miss" ? c.tagMiss : d.verdict === "time" ? c.tagTime : d.verdict === "checkout" ? c.tagOut : null);
  return (
    <ol data-d501-log className={cn("space-y-1.5", className)}>
      <AnimatePresence initial={false}>
        {thrown.map((d) => {
          const t = tag(d);
          const counted = d.verdict === "score" || d.verdict === "checkout";
          return (
            <motion.li key={d.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 rounded-xl bg-line/30 px-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className={cn("truncate font-bold", !counted && "text-white/70", d.verdict === "miss" && "line-through decoration-white/40")}>{d.name ?? d.text}</p>
                {who && <p className="truncate text-xs font-semibold text-white/50">{who(d.by)}</p>}
              </div>
              {d.stat !== null && <span className={cn("shrink-0 text-xs font-black tabular-nums", counted ? "text-white" : "text-white/50 line-through")} style={poppins}>{counted ? "−" : ""}{d.stat}</span>}
              {t && <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-black", TAG_TONE[d.verdict as keyof typeof TAG_TONE])}>{t}</span>}
              <span className="w-10 shrink-0 text-right text-base font-black tabular-nums" style={poppins}>{d.after}</span>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ol>
  );
}

/** The latest answer in one line, plus an inline "which one?" picker when a shared board surname returns choices. */
export function DartFeedback({ locale, last, prefix, mine = true, onPick, disabled = false }: {
  locale: string; last: Dart | null; prefix?: string; mine?: boolean;
  onPick?: (choice: AmbiguousChoice) => void; disabled?: boolean;
}) {
  const c = d501Copy(locale);
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const choices = mine && last?.verdict === "ambiguous" && last.choices && last.choices.length > 0 && onPick ? last.choices : null;
  const [moreBelow, setMoreBelow] = useState(false);

  useEffect(() => {
    const el = listRef.current;
    if (!el || !choices) { setMoreBelow(false); return; }
    const update = () => {
      if (el.scrollHeight > 0 && el.clientHeight > 0) {
        setMoreBelow(el.scrollTop + el.clientHeight < el.scrollHeight - 2);
      } else {
        setMoreBelow(choices.length > 6);
      }
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { el.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [choices, last?.id]);

  const line = last && (() => {
    const name = last.name ?? last.text;
    switch (last.verdict) {
      case "score": return { tone: "ok", text: c.score(name, last.stat ?? 0) };
      case "checkout": return { tone: "ok", text: last.after === 0 ? `${c.checkout(name, last.stat ?? 0)} · ${c.perfect}` : c.checkout(name, last.stat ?? 0) };
      case "bust": return { tone: "bad", text: c.bust(name, last.stat ?? 0) };
      case "over180": return { tone: "bad", text: c.over180(name, last.stat ?? 0) };
      case "bogey": return { tone: "bad", text: c.bogey(name, last.stat ?? 0) };
      case "miss": return { tone: "bad", text: c.miss(name) };
      case "time": return { tone: "bad", text: c.time };
      default:
        if (!mine) return null;
        return {
          tone: "warn",
          text: last.verdict === "repeat" ? c.repeat(name) : last.verdict === "uncovered" ? c.uncovered(name) : last.verdict === "unknown" ? c.unknown(last.text) : choices ? c.chooseTitle(last.text) : c.ambiguous(last.text),
        };
    }
  })();
  return (
    <div className="min-h-6">
      <AnimatePresence mode="wait">
        {line && last && (
          <motion.div key={last.id} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0, x: line.tone === "bad" ? [0, -6, 6, -3, 0] : 0 }} exit={{ opacity: 0 }}>
            <p id={headingId} role="status" aria-live="polite" aria-atomic="true"
              className={cn("flex items-center gap-1.5 text-sm font-bold", line.tone === "ok" ? "text-white" : line.tone === "bad" ? "text-brand-red-light" : "text-brand-yellow")}>
              {line.tone === "ok" && <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-green"><Check className="size-3.5 text-black" strokeWidth={3} /></span>}
              <span className="min-w-0">{prefix ? `${prefix}: ${line.text}` : line.text}</span>
            </p>
            {choices && onPick && (
              <div className="relative mt-2 overflow-hidden rounded-2xl bg-surface-card shadow-xl shadow-black/35 ring-1 ring-brand-yellow/35">
                <ul ref={listRef} data-d501-choices aria-labelledby={headingId}
                  className={cn("max-h-[32dvh] min-h-36 space-y-0.5 overflow-y-auto p-1 sm:max-h-72", moreBelow && "pb-7")}>
                  {choices.map((choice) => (
                    <li key={choice.eid}>
                      <button type="button" disabled={disabled} onClick={() => onPick(choice)}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-start text-sm text-white transition-colors hover:bg-white hover:text-black focus-visible:bg-white focus-visible:text-black focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50">
                        <bdi dir="auto" className="min-w-0 whitespace-normal [overflow-wrap:anywhere] font-semibold">{choice.label}</bdi>
                        {choice.qualifier && <bdi dir="auto" className="max-w-[45%] whitespace-normal [overflow-wrap:anywhere] text-end text-xs opacity-70">{choice.qualifier}</bdi>}
                      </button>
                    </li>
                  ))}
                </ul>
                {moreBelow && (
                  <div data-d501-more aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center bg-gradient-to-t from-surface-card via-surface-card/90 to-transparent pb-1 pt-5 text-brand-yellow">
                    <ChevronDown className="size-4" />
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Share row: one mark per dart (🎯 checkout, 🟩 scored, 💥 bust/180+, ⬜ no score). */
export const dartEmoji = (darts: readonly Dart[]) =>
  darts.filter((d) => THROWN.has(d.verdict)).map((d) => (d.verdict === "checkout" ? "🎯" : d.verdict === "score" ? "🟩" : d.verdict === "bust" || d.verdict === "over180" || d.verdict === "bogey" ? "💥" : "⬜")).join("");


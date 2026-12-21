"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { poppins } from "@/features/wordgames/ui";
import { effective, type Pick, type Slot } from "./draft.rules";

/** The card is up for this long; its place on the pitch fills as it touches down. */
export const SIGNING_MS = 1150;
const TOUCHDOWN_S = 0.92;

export interface Signing { slot: Slot; pick: Pick; key: string; /** The card has reached its place. */ down: boolean }

/** The place that was just filled, while its card is in the air. Only a single new signing counts: an undo or a restored draft is not one. */
export function useSigning(slots: Slot[], picks: (Pick | null)[]): Signing | null {
  const reduce = useReducedMotion();
  const ids = picks.map((p) => p?.player.id ?? "");
  const line = ids.join("|");
  const [seen, setSeen] = useState({ line, ids });
  const [signing, setSigning] = useState<Signing | null>(null);
  if (seen.line !== line) {
    const fresh = ids.flatMap((id, i) => (id && id !== seen.ids[i] ? [i] : []));
    const gone = ids.some((id, i) => !id && seen.ids[i]);
    setSeen({ line, ids });
    setSigning(!reduce && !gone && fresh.length === 1 ? { slot: slots[fresh[0]], pick: picks[fresh[0]]!, key: `${line.length}|${ids[fresh[0]]}`, down: false } : null);
  }
  const key = signing?.key;
  useEffect(() => {
    if (!key) return;
    const t = setTimeout(() => setSigning((s) => (s?.key === key ? null : s)), SIGNING_MS);
    const down = setTimeout(() => setSigning((s) => (s?.key === key ? { ...s, down: true } : s)), TOUCHDOWN_S * 1000);
    return () => { clearTimeout(t); clearTimeout(down); };
  }, [key]);
  return signing;
}

const CARD = {
  star: "from-yellow-200 via-brand-yellow to-amber-500 text-surface-page ring-white",
  good: "from-brand-green-light to-brand-green text-white ring-white/80",
  plain: "from-blue-500 to-brand-blue text-white ring-white/70",
  kid: "from-slate-400 to-slate-600 text-white ring-white/50",
} as const;

/** The new player's card: flips up over the pitch, holds long enough to be read, then drops into its place. */
export function SigningCard({ signing, hidden, academy, name }: { signing: Signing; hidden: boolean; academy: string; name: string }) {
  const { slot, pick } = signing;
  const rating = effective(pick);
  const look = pick.academy ? "kid" : hidden ? "plain" : rating >= 85 ? "star" : rating >= 75 ? "good" : "plain";
  const times = [0, 0.26, 0.6, 0.8];
  const landing = [...times, 0.86];
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl" data-draft-signing={look}>
      <motion.span className="absolute inset-0 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={{ duration: SIGNING_MS / 1000, times }} />
      {look === "star" && (
        <motion.span className="absolute left-1/2 top-[46%] -ml-40 -mt-40 size-80 rounded-full" style={{ background: "repeating-conic-gradient(rgba(255,229,0,0.5) 0 12deg, transparent 12deg 30deg)", maskImage: "radial-gradient(circle, #000 20%, transparent 70%)", WebkitMaskImage: "radial-gradient(circle, #000 20%, transparent 70%)" }}
          initial={{ scale: 0.2, opacity: 0, rotate: 0 }} animate={{ scale: [0.2, 1, 1.1, 0.4], opacity: [0, 1, 1, 0], rotate: 70 }} transition={{ duration: SIGNING_MS / 1000, times }} />
      )}
      <motion.span className={cn("absolute -ml-12 -mt-16 flex h-32 w-24 flex-col items-center justify-between rounded-2xl bg-gradient-to-b px-1.5 py-2 text-center shadow-2xl ring-2", CARD[look])} style={{ transformPerspective: 600 }}
        initial={{ left: "50%", top: "62%", scale: 0.3, rotateY: 180, opacity: 0 }}
        animate={{ left: ["50%", "50%", "50%", `${slot.x}%`, `${slot.x}%`], top: ["62%", "46%", "46%", `${slot.y}%`, `${slot.y}%`], scale: [0.3, 1.08, 1, 0.26, 0.26], rotateY: [180, 0, 0, 0, 0], opacity: [0, 1, 1, 1, 0] }}
        transition={{ duration: SIGNING_MS / 1000, times: landing, ease: ["backOut", "linear", "easeIn", "linear"] }}>
        <span className="w-full text-left text-[10px] font-black leading-none opacity-80" style={poppins}>{slot.label}</span>
        <span className="text-4xl font-black leading-none tabular-nums" style={poppins}>{hidden ? "✓" : rating}</span>
        <span className="line-clamp-2 w-full break-words text-xs font-black leading-tight" style={poppins}>{pick.academy ? academy : name}</span>
        <span className="w-full truncate text-[9px] font-bold leading-none opacity-75">{pick.academy ? " " : pick.price != null ? `€${pick.price}M` : " "}</span>
      </motion.span>
      {[0, 0.07].map((delay) => (
        <motion.span key={delay} className={cn("absolute -ml-6 -mt-6 size-12 rounded-full border-[3px]", look === "star" ? "border-brand-yellow" : "border-white")} style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
          initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: [0.4, 0.4, 2.4], opacity: [0, 0.9, 0] }} transition={{ delay: TOUCHDOWN_S + delay, duration: 0.24, times: [0, 0.05, 1] }} />
      ))}
    </span>
  );
}

/** A number that runs to its new value instead of jumping. */
export function useRunningNumber(to: number, ms = 600): number {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(to);
  const at = useRef(to);
  useEffect(() => {
    const from = at.current;
    if (from === to) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = reduce ? 1 : Math.min(1, (now - start) / ms);
      at.current = Math.round(from + (to - from) * (1 - (1 - t) ** 3));
      setShown(at.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, ms, reduce]);
  return shown;
}

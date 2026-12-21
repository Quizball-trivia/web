"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence, useSnippetFrame } from "../snippetFrame";

/*
 * Shared pieces of the gameplay snippets (320×200 stage). Invented players, clubs and questions only — quiz content
 * never goes in code.
 */

export const P = ["Okafor", "Lindqvist", "Marín", "Petrescu", "Haddad", "Kowal", "Sørby", "Vidal", "Achterberg", "Nkemelu", "Ibarra", "Romandi", "Tavane", "Morrow", "Ulkari", "Fenwick", "Drago", "Quillon", "Esteve", "Brannick"];

export const CLUBS = [
  { name: "Valdora", c: "#E04242", c2: "#ffffff" },
  { name: "Port Arlen", c: "#1645FF", c2: "#FFE500" },
  { name: "Kestrel", c: "#111111", c2: "#ffffff" },
  { name: "Brennow", c: "#38B60E", c2: "#ffffff" },
  { name: "Calloway", c: "#FF9600", c2: "#111111" },
  { name: "Ostend R.", c: "#6B2FB3", c2: "#ffffff" },
];

export const FLAGS = [["#E04242", "#ffffff", "#1645FF"], ["#38B60E", "#ffffff", "#FF9600"], ["#111111", "#E04242", "#FFE500"], ["#1CB0F6", "#ffffff", "#1CB0F6"]];

export const GREEN = "#38B60E";

export const RED = "#E04242";

export const YELLOW = "#FFE500";

/** Steps 0..n-1, one every `ms`, forever. Reduced motion holds on `still`; a snapshot holds on (or starts from) its frame. */

export function useLoop(n: number, ms: number, still = n - 1) {
  const reduce = useReducedMotion();
  const frame = useSnippetFrame();
  const [step, setStep] = useState(() => (frame ? frame.at % n : 0));
  const frozen = frame?.frozen ?? false;
  useEffect(() => {
    if (reduce || frozen) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % n), ms);
    return () => window.clearInterval(id);
  }, [n, ms, reduce, frozen]);
  if (frame?.frozen) return frame.at % n;
  return reduce ? still : step;
}

export const pop = { initial: { scale: 0.3, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { type: "spring", stiffness: 520, damping: 26 } } as const;

export const typed = (word: string, step: number, from: number, per = 3) => word.slice(0, Math.max(0, (step - from + 1) * per));

export function Crest({ c, c2, label, size = 34 }: { c: string; c2: string; label?: string; size?: number }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <svg viewBox="0 0 40 46" width={size} height={size * 1.15} aria-hidden>
        <path d="M20 2 L37 8 V24 C37 35 29 41 20 44 C11 41 3 35 3 24 V8 Z" fill={c} stroke="rgba(255,255,255,0.7)" strokeWidth="2" />
        <path d="M20 2 V44" stroke={c2} strokeWidth="6" opacity="0.85" />
      </svg>
      {label && <span className="text-[9px] font-bold uppercase text-white/70">{label}</span>}
    </div>
  );
}

export function Flag({ i, className }: { i: number; className?: string }) {
  const [a, b, c] = FLAGS[i % FLAGS.length];
  return <span className={cn("inline-flex h-3.5 w-5 overflow-hidden rounded-[2px] ring-1 ring-white/30", className)}><span className="flex-1" style={{ background: a }} /><span className="flex-1" style={{ background: b }} /><span className="flex-1" style={{ background: c }} /></span>;
}

export function Hud({ left, mid, right }: { left?: React.ReactNode; mid?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex h-5 items-center justify-between text-[10px] font-bold uppercase text-white/60">
      <span className="flex items-center gap-1">{left}</span><span className="flex items-center gap-1">{mid}</span><span className="flex items-center gap-1">{right}</span>
    </div>
  );
}

export function Answer({ text, ok, bad, placeholder = "Type a player…" }: { text: string; ok?: boolean; bad?: boolean; placeholder?: string }) {
  return (
    <div className={cn("flex h-8 items-center justify-between rounded-lg px-2.5 text-[12px] font-bold transition-colors",
      ok ? "bg-brand-green text-white" : bad ? "bg-brand-red text-white" : "bg-white text-black")}>
      <span className="truncate">{text || <span className="font-semibold text-black/35">{placeholder}</span>}{!ok && !bad && text && <span className="ml-px inline-block h-3.5 w-px animate-pulse bg-black align-middle" />}</span>
      {ok && <Check className="size-4" strokeWidth={3} />}
      {bad && <X className="size-4" strokeWidth={3} />}
    </div>
  );
}

export function Pts({ show, children, className }: { show: boolean; children: React.ReactNode; className?: string }) {
  return <Presence>{show && <motion.span initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className={cn("rounded-full bg-brand-yellow px-2 py-0.5 text-[11px] font-black text-black", className)}>{children}</motion.span>}</Presence>;
}

export const CYAN = "#1CB0F6";

export const BLUE = "#1645FF";

export const XI: [number, number][] = [[50, 90], [18, 70], [39, 74], [61, 74], [82, 70], [50, 52], [28, 46], [72, 46], [20, 22], [50, 16], [80, 22]];

export function PitchBox({ children, className, label }: { children?: React.ReactNode; className?: string; label?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-brand-green-deep", className)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full text-white/30" aria-hidden>
        <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke"><rect x="3" y="3" width="94" height="94" /><line x1="3" y1="50" x2="97" y2="50" /><ellipse cx="50" cy="50" rx="14" ry="10" /><rect x="28" y="82" width="44" height="15" /><rect x="28" y="3" width="44" height="15" /></g>
      </svg>
      {children}
      {label && <span className="absolute right-1.5 top-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-bold text-white">{label}</span>}
    </div>
  );
}

export function Dot({ x, y, n, hot, color = "#ffffff", text = "#000", size = 18, ring }: { x: number; y: number; n?: React.ReactNode; hot?: boolean; color?: string; text?: string; size?: number; ring?: string }) {
  return (
    <motion.span {...pop} className={cn("absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[9px] font-black", hot && "ring-2 ring-brand-yellow")}
      style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, background: color, color: text, boxShadow: ring ? `inset 0 0 0 2.5px ${ring}` : undefined }}>{n}</motion.span>
  );
}

/** The app's answer button: yellow outline, fills green when right, red when wrong. */

export function Choice({ children, state, className }: { children: React.ReactNode; state?: "pick" | "ok" | "bad"; className?: string }) {
  return (
    <motion.div animate={{ backgroundColor: state === "ok" ? GREEN : state === "bad" ? RED : state === "pick" ? "rgba(255,229,0,0.18)" : "rgba(255,255,255,0.04)" }}
      className={cn("relative flex items-center justify-center rounded-lg border-[1.5px] text-[12px] font-bold text-white", state === "ok" || state === "bad" ? "border-transparent" : "border-brand-yellow/80", className)}>
      {children}
    </motion.div>
  );
}

export function Splash({ show, ok = true }: { show: boolean; ok?: boolean }) {
  return (
    <Presence>
      {show && (
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ scale: { type: "spring", stiffness: 420, damping: 22 }, opacity: { duration: 0.1 } }}
          className={cn("absolute inset-0 z-20 flex items-center justify-center text-[30px] font-black uppercase italic tracking-wide text-white", ok ? "bg-brand-green" : "bg-brand-red")}>
          {ok ? "Correct!" : "Wrong!"}
        </motion.div>
      )}
    </Presence>
  );
}

export function TimeBar({ pct, className }: { pct: number; className?: string }) {
  return <div className={cn("h-1.5 overflow-hidden rounded-full bg-white/10", className)}><motion.div className="h-full rounded-full" animate={{ width: `${pct}%`, backgroundColor: pct < 25 ? RED : BLUE }} transition={{ duration: 0.5, ease: "linear" }} /></div>;
}

export function Slider({ value, max }: { value: number; max: number }) {
  return (
    <div className="relative h-2 rounded-full bg-white/15">
      <motion.div className="absolute inset-y-0 left-0 rounded-full bg-brand-yellow/60" animate={{ width: `${(value / max) * 100}%` }} transition={{ type: "spring", stiffness: 180, damping: 22 }} />
      <motion.div className="absolute -top-1.5 size-5 -translate-x-1/2 rounded-full border-2 border-black bg-brand-yellow" animate={{ left: `${(value / max) * 100}%` }} transition={{ type: "spring", stiffness: 180, damping: 22 }} />
    </div>
  );
}

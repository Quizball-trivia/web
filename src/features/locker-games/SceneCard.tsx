"use client";

import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { PlayMode } from "./clock";

export interface Loadout {
  celebration: string;
  ball: string;
  tifo: string;
}

export interface SceneProps {
  items: Loadout;
  mode: PlayMode;
  replay: number;
}

/** One game's line per item: how it wears it, and what the other player sees. */
export interface Translation {
  entrance: string;
  ball: string;
  celebration: string;
  rival: string;
}

const poppins = { fontFamily: "'Poppins', sans-serif" };

export function SceneCard({ game, tagline, translation, onReplay, children, testId }: {
  game: string;
  tagline: string;
  translation: Translation;
  onReplay: () => void;
  children: ReactNode;
  testId: string;
}) {
  const rows: [string, string][] = [
    ["Entrance", translation.entrance],
    ["Ball", translation.ball],
    ["Celebration", translation.celebration],
    ["Rival sees", translation.rival],
  ];
  return (
    <section data-locker-scene={testId} className="flex w-full max-w-[390px] flex-col gap-3 justify-self-center">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-black uppercase leading-tight text-white" style={poppins}>{game}</h2>
          <p className="text-xs font-semibold text-white/55">{tagline}</p>
        </div>
        <button type="button" onClick={onReplay} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20" aria-label={`Replay ${game}`}>
          <RotateCcw className="size-3.5" /> Replay
        </button>
      </header>
      <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center text-white shadow-xl shadow-black/40" style={{ height: 720 }}>
        {children}
      </div>
      <dl className="grid gap-1.5 rounded-2xl bg-white/[0.04] p-3 text-[12px] leading-snug">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[84px_1fr] gap-2">
            <dt className={cn("font-black uppercase tracking-wide", k === "Rival sees" ? "text-brand-cyan" : "text-brand-yellow")} style={poppins}>{k}</dt>
            <dd className="text-white/75">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The beat names along the top of a scene; the one playing lights up (set through refs by the scene). */
export function BeatStrip({ beats, refs }: { beats: string[]; refs: (i: number) => (el: HTMLSpanElement | null) => void }) {
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-1 z-30 flex justify-center gap-1">
      {beats.map((b, i) => (
        <span key={b} ref={refs(i)} className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white/40 transition-colors" style={poppins}>
          {i + 1} · {b}
        </span>
      ))}
    </div>
  );
}

/** Lights the beat that is playing (data attribute → CSS), without a React render. */
export function lightBeat(els: (HTMLSpanElement | null)[], index: number) {
  els.forEach((el, i) => {
    if (!el) return;
    const on = i === index;
    if ((el.dataset.on === "1") === on) return;
    el.dataset.on = on ? "1" : "0";
    el.style.color = on ? "#000" : "";
    el.style.background = on ? "#FFE500" : "";
  });
}

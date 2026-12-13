"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWebGL } from "@/features/zone-match/zoneMatch3d.webgl";
import { poppins } from "@/features/wordgames/ui";
import { ScorePanel, useCountTo } from "./D501Board";
import type { D501SceneState } from "./D501Scene";
import { d501Copy } from "./d501.copy";
import { checkoutWindow } from "./d501.rules";
import type { Dart } from "./d501.view";

const D501Scene = dynamic(() => import("./D501Scene"), { ssr: false, loading: () => null });

export const D501_TONES = { you: "#FFE500", mine: "#38B60E", rival: "#1645FF" } as const;

/**
 * Can this device show the 3D oche? null while the page hydrates, false without WebGL 2 or when the player asked for
 * less motion (the flat board stands in).
 */
export function useD501Stage(): boolean | null {
  const webgl = useWebGL();
  const still = useSyncExternalStore(watchStill, readStill, () => false);
  return still ? false : webgl;
}

const STILL = "(prefers-reduced-motion: reduce)";
const readStill = () => typeof window.matchMedia === "function" && window.matchMedia(STILL).matches;
/** Follows the setting while the page is open, so turning it on mid-leg swaps the flat board in. */
function watchStill(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** The 3D board with the leg's darts in it. Whatever is passed as children is laid over the picture. */
export function D501Stage({ darts, tone, ring, ringOf, side = false, className, children }: {
  darts: readonly Dart[]; tone: (seat: number) => string; ring: string; ringOf?: (seat: number) => string; side?: boolean; className?: string; children?: React.ReactNode;
}) {
  const stage = useRef<D501SceneState>({ darts, tone, ring, ringOf, side });
  useEffect(() => {
    stage.current = { darts, tone, ring, ringOf, side };
  });
  return (
    <div data-d501-stage className={cn("relative isolate overflow-hidden rounded-3xl bg-surface-page ring-1 ring-white/10", className)}>
      <div className="absolute inset-0 -z-10" aria-hidden><D501Scene stage={stage} /></div>
      {children}
    </div>
  );
}

const soloTone = () => D501_TONES.you;

/** The solo leg's panel: the board in 3D with the score over it, or the flat panel where 3D is not on. */
export function D501ScoreStage(props: {
  locale: string; remaining: number; dartsUsed: number; maxDarts: number; darts: readonly Dart[]; outs?: number | null;
}) {
  const on = useD501Stage();
  const { locale, remaining, dartsUsed, maxDarts, darts, outs } = props;
  const c = d501Copy(locale);
  const shown = useCountTo(remaining);
  if (on === false) return <ScorePanel {...props} />;
  const window_ = remaining > 0 ? checkoutWindow(remaining) : null;
  const out = remaining <= 0;
  const overlay = (
    <>
      <div className="pointer-events-none absolute inset-y-0 right-0 w-3/5 bg-gradient-to-l from-black/70 via-black/25 to-transparent" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 to-transparent" aria-hidden />
      <div className="absolute right-4 top-3 text-right text-white">
        <p className="text-[11px] font-black uppercase tracking-[0.18em] text-white/60" style={poppins}>{c.left}</p>
        <p data-d501-remaining className={cn("text-7xl font-black leading-none tabular-nums drop-shadow-[0_4px_18px_rgba(0,0,0,0.7)]", out && "text-brand-green-light")} style={poppins}>{shown}</p>
        <p className="mt-1 text-xs font-bold text-white/70">{c.dartsLeft(Math.max(0, maxDarts - dartsUsed))}</p>
      </div>
      <div className="absolute inset-x-4 bottom-3 text-white">
        {!out && (
          <p className="mb-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-bold text-white/85">
            <Target className="size-3.5 shrink-0 text-brand-green-light" aria-hidden />
            {window_ ? <span>{c.window(window_.low, window_.high)}</span> : <span>{c.maxHint}</span>}
            {window_ && outs != null && <span className="ml-auto shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[11px] text-white/85">{c.outs(outs)}</span>}
          </p>
        )}
        <div className="flex gap-1" aria-hidden>
          {Array.from({ length: maxDarts }, (_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < dartsUsed ? (out ? "bg-brand-green-light" : "bg-brand-yellow") : "bg-white/20")} />)}
        </div>
      </div>
    </>
  );
  return (
    <div data-d501-panel>
      {on ? (
        <D501Stage darts={darts} tone={soloTone} ring={out ? D501_TONES.you : D501_TONES.mine} side className="h-[clamp(240px,42dvh,400px)]">{overlay}</D501Stage>
      ) : (
        <div className="relative isolate h-[clamp(240px,42dvh,400px)] overflow-hidden rounded-3xl bg-surface-page ring-1 ring-white/10">{overlay}</div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import { useReducedMotion } from "motion/react";
import { Check, RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils";
import { TICKET_STRIPES } from "@/features/season-road/SeasonRoadBanners";
import { BowlDraw } from "./BowlDraw";
import { EnvelopeScene, EnvelopeSheet } from "./EnvelopeSheet";
import { makePack, summarize, type PackSticker } from "./fixtures";
import { PacketTear } from "./PacketTear";
import { Spread, spreadSlots, type Place, type PlayProps, type Size } from "./shared";
import { TunnelScene, TunnelWalkout } from "./TunnelWalkout";

const STYLES = {
  packet: { letter: "A", label: "Packet", place: "top", Play: PacketTear },
  bowl: { letter: "B", label: "Bowl", place: "center", Play: BowlDraw },
  tunnel: { letter: "C", label: "Tunnel", place: "bottom", Play: TunnelWalkout },
  envelope: { letter: "D", label: "Envelope", place: "top", Play: EnvelopeSheet },
} as const satisfies Record<string, { letter: string; label: string; place: Place; Play: ComponentType<PlayProps> }>;

type StyleKey = keyof typeof STYLES;
const KEYS = Object.keys(STYLES) as StyleKey[];
type Stage = "play" | "done" | "skipped";

/** /dev/sticker-pack: four ways to open a Season 3 sticker pack, side by side for the owner to pick one. */
export function StickerPackLab() {
  const params = new URLSearchParams(window.location.search);
  const reduce = useReducedMotion() ?? false;
  const [style, setStyle] = useState<StyleKey>(() => (KEYS as string[]).includes(params.get("style") ?? "") ? (params.get("style") as StyleKey) : "packet");
  const [extra, setExtra] = useState(params.get("extra") === "1");
  const [allSpares, setAllSpares] = useState(params.get("spares") === "1");
  const [run, setRun] = useState(0);
  const [stage, setStage] = useState<Stage>(reduce ? "skipped" : "play");
  const [size, setSize] = useState<Size | null>(null);

  useEffect(() => {
    const q = new URLSearchParams({ style });
    if (extra) q.set("extra", "1");
    if (allSpares) q.set("spares", "1");
    window.history.replaceState(null, "", `?${q}`);
  }, [style, extra, allSpares]);

  const stageRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e!.contentRect.width), h: Math.round(e!.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const restart = () => {
    setRun((r) => r + 1);
    setStage(reduce ? "skipped" : "play");
  };
  const onDone = useCallback(() => setStage((s) => (s === "play" ? "done" : s)), []);

  const pack = useMemo(() => makePack(run, { extra, allSpares }), [run, extra, allSpares]);
  const def = STYLES[style];
  const slots = useMemo(() => (size ? spreadSlots(pack.length, size, def.place) : []), [pack.length, size, def.place]);
  const Play = def.Play;

  return (
    <div className="flex min-h-dvh flex-col items-center gap-3 bg-surface-page px-3 py-4 font-poppins text-white sm:gap-4 sm:px-6 sm:py-6">
      <div className="flex w-full max-w-[1040px] items-center justify-between gap-3">
        <div>
          <h1 className="text-[16px] font-extrabold uppercase leading-tight tracking-[0.06em] sm:text-[18px]">Sticker pack</h1>
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">Opening prototype · 4 options</div>
        </div>
        <button type="button" onClick={restart} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-yellow px-4 text-[12px] font-extrabold uppercase text-[#0B1220] hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70" data-play-again>
          <RotateCcw className="size-3.5" aria-hidden />
          Play again
        </button>
      </div>

      <div className="grid w-full max-w-[1040px] grid-cols-4 gap-1 rounded-full bg-white/[0.06] p-1 sm:max-w-[560px]" role="tablist" aria-label="Opening style">
        {KEYS.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={style === k} onClick={() => { setStyle(k); restart(); }} data-style-tab={k}
            className={cn("h-8 rounded-full text-[11px] font-bold uppercase tracking-[0.04em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:text-[12px]", style === k ? "bg-white text-[#0B1220]" : "text-white/70 hover:text-white")}>
            <span className={style === k ? "text-[#0B1220]/50" : "text-white/35"}>{STYLES[k].letter}</span> {STYLES[k].label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <Toggle on={extra} onClick={() => { setExtra((v) => !v); restart(); }} label="With Extra · Gold bonus" id="extra" />
        <Toggle on={allSpares} onClick={() => { setAllSpares((v) => !v); restart(); }} label="All spares" id="spares" />
      </div>

      <div ref={stageRef} className="relative h-[clamp(440px,calc(100dvh-270px),560px)] w-full max-w-[1040px] overflow-hidden rounded-[20px]"
        style={{ backgroundColor: "#070D1F", backgroundImage: TICKET_STRIPES }} data-stage={style} data-state={stage}>
        {size && slots.length > 0 && (stage === "play" ? (
          <Play key={`${style}-${run}`} pack={pack} size={size} slots={slots} onDone={onDone} />
        ) : (
          <>
            {style === "tunnel" && <TunnelScene size={size} slots={slots} live={false} />}
            {style === "envelope" && <EnvelopeScene size={size} pack={pack} />}
            <Spread key={`spread-${run}`} pack={pack} slots={slots} sweep={stage === "skipped" && !reduce} />
          </>
        ))}
      </div>

      <div className="flex min-h-11 w-full max-w-[1040px] items-center justify-center">
        {stage === "play" ? (
          <button type="button" onClick={() => setStage("skipped")} className="h-10 rounded-full bg-white/10 px-6 text-[12px] font-bold uppercase tracking-wide text-white/80 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60" data-skip>
            Skip
          </button>
        ) : (
          <Summary pack={pack} />
        )}
      </div>
    </div>
  );
}

function Toggle({ on, onClick, label, id }: { on: boolean; onClick: () => void; label: string; id: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onClick} data-toggle={id}
      className={cn("inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[11px] font-bold uppercase tracking-[0.04em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60", on ? "border-white/40 bg-white/10 text-white" : "border-white/15 text-white/60 hover:text-white")}>
      <span className={cn("flex size-4 items-center justify-center rounded-[4px] border", on ? "border-brand-yellow bg-brand-yellow text-[#0B1220]" : "border-white/30")}>
        {on && <Check className="size-3" strokeWidth={3} aria-hidden />}
      </span>
      {label}
    </button>
  );
}

function Summary({ pack }: { pack: PackSticker[] }) {
  const { fresh, spares, extra } = summarize(pack);
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[13px] font-bold sm:text-[14px]" data-summary>
      <span>
        <span className="text-brand-yellow">{fresh} new</span>
        <span className="text-white/35"> · </span>
        <span>{spares} {spares === 1 ? "spare" : "spares"}</span>
      </span>
      {spares > 0 && <span className="text-[12px] font-semibold text-white/50">Spares → +{spares} {spares === 1 ? "point" : "points"}</span>}
      {extra > 0 && <span className="rounded-full bg-[#E2B53A] px-2.5 py-1 text-[11px] font-extrabold uppercase leading-none tracking-[0.08em] text-[#2A1D00]">+ Extra · Gold</span>}
    </div>
  );
}

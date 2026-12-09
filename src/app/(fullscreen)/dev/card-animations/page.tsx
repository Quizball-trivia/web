"use client";

/**
 * Dev harness: every Season 3 card animation side by side, on the real profile card at profile size and at the
 * store's phone size, with a replay button each and slow motion. `?strip=1` swaps the live cards for frozen frames
 * across each move (contact sheets); `&n=` frames per move, `&id=` one move only. Guarded by NODE_ENV.
 */

import Image from "next/image";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { useLocale } from "@/contexts/LocaleContext";
import { CardFigure, CardRig, headTopOf } from "@/features/card-animations/CardFigure";
import { CARD_ANIMATIONS, CARD_ANIMATION_NAME_KEY, CARD_ANIMATION_RARITY_KEY, type CardAnimationId } from "@/features/card-animations/catalog";
import { moveFor, playFrame } from "@/features/card-animations/moves";
import { RARITY_TEXT } from "@/features/card-animations/RarityDot";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { getTierFrameSrc } from "@/utils/tierVisuals";

const LOOKS: { label: string; customization: AvatarCustomization }[] = [
  { label: "Light · green", customization: { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" } },
  { label: "Brown · red, navy kit", customization: { skin: "skin_male_dark", jersey: "jersey_red", hair: "hair_short_twists", shorts: "shorts_navy", socks: "socks_navy" } },
  { label: "Dark · blue", customization: { skin: "skin_male_dark_alt", jersey: "jersey_blue", hair: "hair_boy_basic", shorts: "shorts_black", socks: "socks_black" } },
  { label: "Tan · tall hair", customization: { skin: "skin_male_white_alt", jersey: "jersey_yellow", hair: "hair_high_afro" } },
];
const SPEEDS = [1, 0.5, 0.25];

export default function DevCardAnimationsPage() {
  if (process.env.NODE_ENV !== "development") {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return (
    <Suspense>
      <Lab />
    </Suspense>
  );
}

function Lab() {
  const params = useSearchParams();
  const strip = params.get("strip") === "1";
  const only = params.get("id") as CardAnimationId | null;
  const n = Math.min(24, Math.max(1, Math.round(Number(params.get("n") ?? 8)) || 8));
  const [look, setLook] = useState(Number(params.get("look") ?? 0));
  const [speed, setSpeed] = useState(1);
  const [replays, setReplays] = useState<Record<string, number>>({});
  const customization = LOOKS[look]?.customization ?? LOOKS[0].customization;
  const defs = CARD_ANIMATIONS.filter((d) => !only || d.id === only);

  return (
    <div className="min-h-dvh bg-surface-page px-4 py-6 font-poppins text-white">
      <div className="mx-auto max-w-[1400px]">
        <h1 className="text-[22px] font-semibold">Card animations</h1>
        <p className="mt-1 text-[13px] text-white/60">Profile card (180 px) and store phone size (112 px). Hover a card or press replay.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {LOOKS.map((l, i) => (
            <button key={l.label} type="button" onClick={() => setLook(i)} className={cn("rounded-full px-3 py-1.5 text-[12px] font-bold", i === look ? "bg-white text-black" : "bg-white/10")}>
              {l.label}
            </button>
          ))}
          <span className="mx-2 h-5 w-px bg-white/20" />
          {SPEEDS.map((s) => (
            <button key={s} type="button" onClick={() => setSpeed(s)} className={cn("rounded-full px-3 py-1.5 text-[12px] font-bold", s === speed ? "bg-brand-yellow text-black" : "bg-white/10")} data-speed={s}>
              {s === 1 ? "Normal" : `${s}× slow`}
            </button>
          ))}
          <button type="button" onClick={() => setReplays(Object.fromEntries(defs.map((d) => [d.id, Date.now()])))} className="rounded-full bg-brand-green px-3 py-1.5 text-[12px] font-bold" data-replay-all>
            Replay all
          </button>
        </div>
        {strip ? (
          <div className="mt-6 space-y-3">
            {defs.map((def) => (
              <Strip key={def.id} id={def.id} n={n} customization={customization} />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {defs.map((def) => (
              <Entry
                key={def.id}
                id={def.id}
                customization={customization}
                speed={speed}
                replay={replays[def.id]}
                onReplay={() => setReplays((r) => ({ ...r, [def.id]: Date.now() }))}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Entry({ id, customization, speed, replay, onReplay }: { id: CardAnimationId; customization: AvatarCustomization; speed: number; replay?: number; onReplay: () => void }) {
  const { t } = useLocale();
  const def = CARD_ANIMATIONS.find((d) => d.id === id)!;
  return (
    <div className="flex flex-wrap gap-4 rounded-[18px] bg-white/[0.04] p-4" data-lab-move={id}>
      <CardFrame width={180}>
        <CardFigure customization={customization} animation={id} gap={[2, 3]} speed={speed} replay={replay} />
      </CardFrame>
      <div className="flex min-w-[112px] flex-1 flex-col">
        <div className="text-[16px] font-semibold uppercase leading-tight">{t(CARD_ANIMATION_NAME_KEY[id])}</div>
        <div className={cn("mt-1 text-[11px] font-bold uppercase", RARITY_TEXT[def.rarity])}>
          {t(CARD_ANIMATION_RARITY_KEY[def.rarity])} · {def.price.toLocaleString()} · {moveFor(id).duration.toFixed(1)} s
        </div>
        <div className="mt-1 font-mono text-[10px] text-white/40">{id}</div>
        <button type="button" onClick={onReplay} className="mt-3 w-fit rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-bold hover:bg-white/20" data-replay={id}>
          Replay
        </button>
        <div className="mt-auto pt-3">
          <RankFrameCard tier="Academy" tierLabel="" customization={customization} animation={id} animationGap={[2, 3]} className="w-[112px] sm:w-[112px]" sizes="112px" />
        </div>
      </div>
    </div>
  );
}

/** The rank card's frame with the figure placed as RankFrameCard places it (so slow motion and replay can reach it). */
function CardFrame({ width, children }: { width: number; children: React.ReactNode }) {
  return (
    <div className="relative aspect-[200/320] shrink-0 self-start" style={{ width }}>
      <Image src={getTierFrameSrc("Starting XI")} alt="" fill sizes={`${width}px`} className="object-contain" />
      <div className="absolute left-1/2 top-[1.25%] w-[49%] -translate-x-1/2">{children}</div>
    </div>
  );
}

/** Frozen frames across a move, each on the card's frame the way RankFrameCard places the figure. */
function Strip({ id, n, customization }: { id: CardAnimationId; n: number; customization: AvatarCustomization }) {
  const { t } = useLocale();
  const headTop = headTopOf(customization);
  const move = moveFor(id, headTop);
  const frames = useMemo(() => Array.from({ length: n }, (_, i) => {
    const at = (move.duration * (i + 0.5)) / n;
    return { at, frame: playFrame(id, at, 0, headTop) };
  }), [id, n, move.duration, headTop]);
  return (
    <div data-strip={id}>
      <div className="mb-1 text-[12px] font-bold uppercase text-white/70">{t(CARD_ANIMATION_NAME_KEY[id])} <span className="font-mono text-white/40">{id}</span></div>
      <div className="flex flex-wrap gap-1.5">
        {frames.map(({ at, frame }) => (
          <div key={at} className="relative">
            <CardFrame width={128}>
              <CardRig customization={customization} frame={frame} />
            </CardFrame>
            <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1 font-mono text-[10px]">{at.toFixed(2)}s</span>
          </div>
        ))}
      </div>
    </div>
  );
}

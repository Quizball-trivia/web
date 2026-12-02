"use client";

/**
 * Dev harness: the 12-01 store content wave on one page — the six new celebrations as frame strips (the store card's
 * figure frozen across each move) and playing, the six new card moves as strips on the profile card, and the Home Kit
 * frames on your card and in a row next to the store's earlier frames. `?only=celebrations|moves|frames` shows one
 * section, `&n=` frames per strip. Guarded by NODE_ENV.
 */

import Image from "next/image";
import { Suspense, useCallback, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

import { useLocale } from "@/contexts/LocaleContext";
import { CardRig, headTopOf } from "@/features/card-animations/CardFigure";
import { CARD_ANIMATIONS, CARD_ANIMATION_NAME_KEY, type CardAnimationId } from "@/features/card-animations/catalog";
import { moveFor, playFrame } from "@/features/card-animations/moves";
import { STORE_FRAMES, type StoreFrameDef } from "@/features/flair/catalog";
import { RowFlairAvatar } from "@/features/flair/FlairCards";
import { CELEBRATION_ITEMS } from "@/features/play-redesign/helplines/locker";
import { CelebrationFigure } from "@/features/play-redesign/helplines/CosmeticsShop";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { CELEBRATION_LIST } from "@/features/zone-match/zoneMatch.celebrations";
import { FULL_GROUND, FULL_H, FULL_W } from "@/features/zone-match/zoneMatch.fullBody";
import type { AvatarCustomization } from "@/types/game";
import { getTierFrameSrc } from "@/utils/tierVisuals";

const LOOK: AvatarCustomization = { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" };
const LOOK_B: AvatarCustomization = { skin: "skin_male_dark", jersey: "jersey_red", hair: "hair_short_twists", shorts: "shorts_navy", socks: "socks_navy" };

/** This wave's items (ids), and the store's best earlier ones to compare against. */
const NEW_CELEBRATIONS = ["phone", "robot", "cradle", "ear", "archer", "cornerflag"];
const OLD_CELEBRATIONS = ["siu", "aeroplane", "sky"];
const NEW_MOVES: string[] = ["knee-juggle", "laces-stall", "chest-trap", "rabona-lift", "shoulder-roll", "scorpion-kick"];
const OLD_MOVES: CardAnimationId[] = ["rainbow-flick", "headphones"];
const isNewFrame = (f: StoreFrameDef) => f.id.startsWith("frame_kit_");

export default function DevNewItemsPage() {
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
  const only = params.get("only");
  const n = Math.min(16, Math.max(2, Math.round(Number(params.get("n") ?? 8)) || 8));
  const w = Math.min(240, Math.max(60, Number(params.get("w") ?? 92) || 92));
  const id = params.get("id");
  const show = (s: string) => !only || only === s;
  return (
    <div className="min-h-dvh bg-surface-page px-4 py-6 font-poppins text-white">
      <div className="mx-auto max-w-[1500px] space-y-10">
        {show("celebrations") && <Celebrations n={n} w={w} id={id} />}
        {show("moves") && <Moves n={n} cw={Math.round(w * 1.4)} id={id} />}
        {show("frames") && <Frames />}
      </div>
    </div>
  );
}

/* ── celebrations ─────────────────────────────────────────────────────── */

const CELEBRATION_BY_ID = new Map(CELEBRATION_LIST.map((c) => [c.id, c]));

/** One celebration frozen at `t`, as the store card's figure draws it. */
function CelebrationStill({ id, t, customization, width }: { id: string; t: number; customization: AvatarCustomization; width: number }) {
  const [els, setEls] = useState<FullBodyEls | null>(null);
  const fig = useRef<HTMLDivElement>(null);
  const onEls = useCallback((next: FullBodyEls) => setEls(next), []);
  useLayoutEffect(() => {
    const c = CELEBRATION_BY_ID.get(id);
    if (!els || !c) return;
    const f = c.frame(Math.min(t, c.length));
    applyFullBodyPose(els, f.body);
    if (fig.current) fig.current.style.transform = `translate(${f.shift.toFixed(1)}%, ${(-f.lift).toFixed(1)}%) rotate(${f.tilt.toFixed(1)}deg) rotateY(${f.spin.toFixed(0)}deg)`;
  }, [els, id, t]);
  return (
    <div className="relative" style={{ width, aspectRatio: `${FULL_W} / ${FULL_H}` }}>
      <div ref={fig} className="size-full" style={{ transformOrigin: `50% ${(FULL_GROUND * 100).toFixed(1)}%` }}>
        <AvatarFullBody customization={customization} seed={0} onEls={onEls} style={{ height: "100%" }} movingArms="auto" />
      </div>
      <div className="absolute inset-x-[-2px] h-px bg-brand-yellow/50" style={{ top: `${FULL_GROUND * 100}%` }} />
    </div>
  );
}

function Celebrations({ n, w, id: only }: { n: number; w: number; id: string | null }) {
  const { t } = useLocale();
  return (
    <section data-shot="celebrations">
      <h2 className="text-[22px] font-semibold">Celebrations · new</h2>
      <div className="mt-4 space-y-4">
        {[...NEW_CELEBRATIONS, ...OLD_CELEBRATIONS].filter((id) => !only || id === only).map((id) => {
          const c = CELEBRATION_BY_ID.get(id)!;
          const item = CELEBRATION_ITEMS.find((i) => i.id === id);
          const times = Array.from({ length: n }, (_, i) => (c.length * (i + 0.5)) / n);
          return (
            <div key={id} className="flex items-end gap-3 rounded-2xl bg-white/[0.04] p-3" data-celebration-strip={id}>
              <div className="w-40 shrink-0 self-center">
                <div className="text-[14px] font-semibold uppercase">{item?.name ?? id}</div>
                <div className="text-[11px] uppercase text-white/50">{item?.rarity} · {c.length.toFixed(1)} s{OLD_CELEBRATIONS.includes(id) ? " · existing" : ""}</div>
                <div className="mt-1 text-[11px] text-white/60">{t(`cosmetics.celebration.${id}` as never)}</div>
              </div>
              <div className="w-[120px] shrink-0 rounded-xl bg-store-card px-2 pt-2">
                <CelebrationFigure id={id} playing className="w-full" />
              </div>
              {times.map((at) => (
                <div key={at} className="relative">
                  <CelebrationStill id={id} t={at} customization={LOOK} width={w} />
                  <span className="absolute bottom-0 left-0 rounded bg-black/70 px-1 font-mono text-[9px]">{at.toFixed(2)}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ── card moves ───────────────────────────────────────────────────────── */

function CardFrame({ width, children }: { width: number; children: React.ReactNode }) {
  return (
    <div className="relative aspect-[200/320] shrink-0 self-start" style={{ width }}>
      <Image src={getTierFrameSrc("Starting XI")} alt="" fill sizes={`${width}px`} className="object-contain" />
      <div className="absolute left-1/2 top-[1.25%] w-[49%] -translate-x-1/2">{children}</div>
    </div>
  );
}

function Moves({ n, cw, id: only }: { n: number; cw: number; id: string | null }) {
  const { t } = useLocale();
  const ids = [...NEW_MOVES, ...OLD_MOVES].filter((id) => CARD_ANIMATIONS.some((d) => d.id === id) && (!only || only === id)) as CardAnimationId[];
  return (
    <section data-shot="moves">
      <h2 className="text-[22px] font-semibold">Card moves · new</h2>
      <div className="mt-4 space-y-4">
        {ids.map((id) => (
          <MoveStrip key={id} id={id} n={n} cw={cw} label={`${t(CARD_ANIMATION_NAME_KEY[id])} · ${CARD_ANIMATIONS.find((d) => d.id === id)!.rarity}${OLD_MOVES.includes(id) ? " · existing" : ""}`} />
        ))}
      </div>
    </section>
  );
}

function MoveStrip({ id, n, cw, label }: { id: CardAnimationId; n: number; cw: number; label: string }) {
  const headTop = headTopOf(LOOK_B);
  const move = moveFor(id, headTop);
  const params = useSearchParams();
  const t0 = Number(params.get("t0") ?? 0);
  const t1 = Number(params.get("t1") ?? move.duration);
  const frames = Array.from({ length: n }, (_, i) => {
    const at = t0 + ((t1 - t0) * (i + 0.5)) / n;
    return { at, frame: playFrame(id, at, 0, headTop) };
  });
  return (
    <div className="rounded-2xl bg-white/[0.04] p-3" data-move-strip={id}>
      <div className="mb-1 text-[13px] font-semibold uppercase">{label} <span className="font-mono text-white/40">{id} · {move.duration.toFixed(1)} s</span></div>
      <div className="flex flex-wrap gap-1.5">
        {frames.map(({ at, frame }) => (
          <div key={at} className="relative">
            <CardFrame width={cw}>
              <CardRig customization={LOOK_B} frame={frame} />
            </CardFrame>
            <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1 font-mono text-[9px]">{at.toFixed(2)}s</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── frames ───────────────────────────────────────────────────────────── */

function Frames() {
  const fresh = STORE_FRAMES.filter(isNewFrame);
  const earlier = STORE_FRAMES.filter((f) => f.group === "country").filter((f) => !isNewFrame(f));
  const card = (f: StoreFrameDef) => (
    <div key={f.id} className="flex w-[150px] flex-col items-center gap-1.5 rounded-2xl bg-store-card p-3" data-frame-card={f.id}>
      <RankFrameCard tier="Key Player" tierLabel="Key Player" rpLabel="1,240RP" customization={LOOK} flairFrame={{ kind: "store", id: f.id }} className="w-[124px]" sizes="124px" />
      <div className="text-center text-[11px] font-semibold uppercase leading-tight">{f.name}</div>
      <div className="text-[10px] uppercase text-white/50">{f.rarity} · {f.price.toLocaleString()}</div>
    </div>
  );
  return (
    <section data-shot="frames" className="space-y-6">
      <h2 className="text-[22px] font-semibold">Home Kit frames · new</h2>
      <div className="flex flex-wrap gap-3" data-shot="frames-cards">{fresh.map(card)}</div>
      <div data-shot="frames-rows">
        <div className="mb-2 text-[12px] uppercase text-white/60">Row size (44 px), new then earlier</div>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/[0.04] p-3">
          {fresh.map((f) => <RowFlairAvatar key={f.id} frame={{ kind: "store", id: f.id }} customization={LOOK} />)}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 rounded-2xl bg-white/[0.04] p-3">
          {earlier.map((f) => <RowFlairAvatar key={f.id} frame={{ kind: "store", id: f.id }} customization={LOOK} />)}
        </div>
        <div className="mt-3 space-y-1 rounded-2xl bg-white/[0.04] p-3">
          {fresh.slice(0, 6).map((f, i) => (
            <div key={f.id} className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-2">
              <span className="w-5 text-right font-mono text-[12px] text-white/50">{i + 1}</span>
              <RowFlairAvatar frame={{ kind: "store", id: f.id }} customization={i % 2 ? LOOK_B : LOOK} />
              <span className="text-[13px] font-semibold">Rival {i + 1}</span>
              <span className="ml-auto font-mono text-[12px] text-white/60">{(2400 - i * 130).toLocaleString()} RP</span>
            </div>
          ))}
        </div>
      </div>
      <div data-shot="frames-compare">
        <div className="mb-2 text-[12px] uppercase text-white/60">Earlier country frames (for comparison)</div>
        <div className="flex flex-wrap gap-3">{earlier.map(card)}</div>
      </div>
    </section>
  );
}

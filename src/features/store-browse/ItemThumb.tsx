"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { Lock } from "lucide-react";

import { FigureItemIcon } from "@/components/AvatarFigure";
import { MannequinPreview } from "@/features/store/components/ItemCard";
import { CardRig } from "@/features/card-animations/CardFigure";
import { moveFor, playFrame } from "@/features/card-animations/moves";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { PlayerTitle } from "@/features/flair/PlayerTitle";
import { TifoPatch } from "@/features/locker-games/art";
import { celebrationOf, tifoSignature } from "@/features/locker-games/items";
import { YOU } from "@/features/locker-games/fixtures";
import { celebrationRigFrame, LockerRig } from "@/features/locker-games/LockerRig";
import { peakTime } from "@/features/locker-games/scenes/shared";
import { isKitSlot } from "@/lib/avatars/kit";
import type { AvatarCustomization } from "@/types/game";
import type { BrowseItem } from "./catalog";

/* ── mount only near the screen: one shared observer, a thumb mounts once and stays ─────────────────────────── */

const watchers = new Map<Element, () => void>();
let observer: IntersectionObserver | null = null;

function watch(el: Element, onNear: () => void) {
  if (typeof IntersectionObserver === "undefined") {
    onNear();
    return () => {};
  }
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        watchers.get(e.target)?.();
        watchers.delete(e.target);
        observer?.unobserve(e.target);
      }
    },
    { rootMargin: "300px 300px" },
  );
  watchers.set(el, onNear);
  observer.observe(el);
  return () => {
    watchers.delete(el);
    observer?.unobserve(el);
  };
}

/** `eager`: mount on the first frame after hydration (never in the server HTML, whose account state differs). */
export function useNearScreen(eager = false): [(el: HTMLElement | null) => void, boolean] {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!el || near) return;
    if (eager) {
      const id = requestAnimationFrame(() => setNear(true));
      return () => cancelAnimationFrame(id);
    }
    return watch(el, () => setNear(true));
  }, [el, near, eager]);
  return [setEl, near];
}

/**
 * The item's still picture for grids and shelves: never animated, never WebGL (a ball is its webp, a celebration its
 * peak pose, a tifo its final tableau, a card animation one frame of the trick). `ghost`: an earn-only item you
 * don't have, drawn as a dark silhouette.
 */
export const ItemThumb = memo(function ItemThumb({ item, customization, ghost = false, eager = false }: { item: BrowseItem; customization: AvatarCustomization; ghost?: boolean; /** Short shelves: draw at once (a shelf clips its cards horizontally, which the viewport observer can't see). */ eager?: boolean }) {
  const [ref, near] = useNearScreen(eager);
  return (
    <div ref={ref} className="relative flex size-full items-center justify-center overflow-hidden">
      {near && (
        <div className={ghost ? "flex size-full items-center justify-center opacity-60 [filter:brightness(0.18)_saturate(0)]" : "flex size-full items-center justify-center"}>
          <Art item={item} customization={customization} />
        </div>
      )}
      {ghost && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Lock className="size-5 text-white/70" />
        </span>
      )}
    </div>
  );
});

export function Art({ item, customization }: { item: BrowseItem; customization: AvatarCustomization }) {
  const art = item.art;
  switch (art.kind) {
    case "ball":
      // eslint-disable-next-line @next/next/no-img-element -- static webp render of the ball
      return <img src={art.src} alt="" loading="lazy" decoding="async" className="aspect-square max-h-[72%] w-[64%] max-w-[120px] object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]" />;
    case "tifo":
      return <TifoThumb id={art.id} />;
    case "celebration":
      return <CelebrationStill id={art.id} customization={customization} />;
    case "cardAnimation":
      return <CardAnimStill id={art.id} customization={customization} />;
    case "frame":
      return (
        <RankFrameCard previewFrame tier="Academy" tierLabel="" customization={customization} flairFrame={art.frame} className="w-[58%] max-w-[104px] sm:w-[58%]" sizes="104px" />
      );
    case "title":
      return (
        <span className="flex w-[92%] items-center justify-center rounded-[8px] bg-black/35 px-1.5 py-2">
          <PlayerTitle title={{ text: art.text, seal: art.seal }} size="sm" className="max-w-full" />
        </span>
      );
    case "kit": {
      const part = art.part;
      if (isKitSlot(part.slot) && part.kit) return <FigureItemIcon garment={part.slot} colors={part.kit} art={part.art} className="max-h-[78%] w-[78%]" />;
      if (part.slot === "jersey" || !part.asset) {
        // eslint-disable-next-line @next/next/no-img-element -- flat part art
        return <img src={part.asset} alt="" loading="lazy" decoding="async" className="max-h-[86%] w-[86%] object-contain" />;
      }
      return (
        <div className="h-[118%] translate-y-[2%]">
          <MannequinPreview part={part} />
        </div>
      );
    }
    case "image":
      return (
        <span className="flex size-full items-center justify-center" style={art.tint ? { background: `radial-gradient(circle at 50% 45%, ${art.tint[0]}55, transparent 70%)` } : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element -- static item art */}
          <img src={art.src} alt="" loading="lazy" decoding="async" className="max-h-[74%] w-[74%] object-contain" />
        </span>
      );
  }
}

function TifoThumb({ id }: { id: string }) {
  const sig = useMemo(() => tifoSignature(id === "matchday-mix" ? "roaring-lion" : id, YOU.colors), [id]);
  return (
    <span className="relative flex size-full items-center justify-center">
      <TifoPatch sig={sig} cols={sig.sprite ? 40 : 26} rows={sig.sprite ? 13 : 10} className="h-[62%] w-[92%] rounded-[4px] shadow-[0_4px_10px_rgba(0,0,0,0.45)]" />
      {id === "matchday-mix" && <span className="absolute bottom-[10%] rounded-full bg-black/70 px-1.5 text-[9px] font-bold uppercase text-white">Mix</span>}
    </span>
  );
}

function CelebrationStill({ id, customization }: { id: string; customization: AvatarCustomization }) {
  const frame = useMemo(() => {
    const c = celebrationOf(id);
    return celebrationRigFrame(c.frame(peakTime(c)));
  }, [id]);
  return (
    <LockerRig customization={customization} ball="classic" frame={frame} className="h-full" />
  );
}

function CardAnimStill({ id, customization }: { id: string; customization: AvatarCustomization }) {
  const frame = useMemo(() => playFrame(id as Parameters<typeof playFrame>[0], moveFor(id as Parameters<typeof moveFor>[0]).duration * 0.45, 0), [id]);
  return (
    <CardRig customization={customization} frame={frame} className="h-full" />
  );
}

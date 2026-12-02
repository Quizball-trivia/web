"use client";

import { useEffect, useMemo, useRef } from "react";

import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { PlayerTitle } from "@/features/flair/PlayerTitle";
import type { FrameRef } from "@/features/flair/FlairFrame";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { onFigureFrame } from "@/features/card-animations/ticker";
import { PREVIEW_PLAY_GAP_S, type CardAnimationId } from "@/features/card-animations/catalog";
import { TifoPatch } from "@/features/locker-games/art";
import { ballSrc, celebrationOf, tifoSignature } from "@/features/locker-games/items";
import { YOU } from "@/features/locker-games/fixtures";
import { celebrationRigFrame, LockerRig, STILL_FRAME } from "@/features/locker-games/LockerRig";
import { MoveChip, peakTime, useRig } from "@/features/locker-games/scenes/shared";
import { MATCHDAY_MIX } from "@/features/zone-match/zoneMatch.tifos";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { BrowseItem, SlotId } from "./catalog";

/** What you'd look like: every worn slot, as equipped or as tried on. */
export interface Look {
  customization: AvatarCustomization;
  frame: FrameRef | null;
  title: string | null;
  cardAnimation: string | null;
  celebration: string;
  tifo: string;
  ball: string;
}

export type Scene = "card" | "vs" | "results";
export const SCENES: Scene[] = ["card", "vs", "results"];
/** Prototype labels: "See it in…" */
export const SCENE_LABEL: Record<Scene, string> = { card: "Card", vs: "VS", results: "Results" };

/** The scene that shows a slot best. */
export const sceneFor = (slot: SlotId | undefined): Scene => (slot === "celebrations" ? "results" : slot === "entrances" || slot === "balls" ? "vs" : "card");

/** The look with one item put on (a bundle tries its first item). */
export function lookWith(look: Look, item: BrowseItem, byKey?: Map<string, BrowseItem>): Look {
  const target = item.bundle && byKey ? byKey.get(item.bundle.items[0]) ?? item : item;
  const art = target.art;
  switch (art.kind) {
    case "kit":
      return { ...look, customization: { ...look.customization, [art.part.slot]: art.part.id } };
    case "frame":
      return { ...look, frame: art.frame };
    case "title":
      return { ...look, title: art.text };
    case "cardAnimation":
      return { ...look, cardAnimation: art.id };
    case "celebration":
      return { ...look, celebration: art.id };
    case "tifo":
      return { ...look, tifo: art.id };
    case "ball":
      return { ...look, ball: art.id };
    default:
      return look;
  }
}

const RIVAL: AvatarCustomization = { skin: "skin_male_white", jersey: "jersey_blue", hair: "hair_boy_basic" } as AvatarCustomization;

/**
 * The look in one of three real places it shows: your profile card (the card animation plays), the found/VS screen
 * (your entrance behind your card, your ball at your feet) and a result (your celebration plays once). One moving
 * figure at most.
 */
export function LookPreview({ look, scene, replay = 0, name = "You", compact = false, overlay = false }: { look: Look; scene: Scene; replay?: number; name?: string; compact?: boolean; /** Scene tabs float over the bottom. */ overlay?: boolean }) {
  const sig = useMemo(() => tifoSignature(look.tifo === MATCHDAY_MIX ? "roaring-lion" : look.tifo, YOU.colors), [look.tifo]);
  const animation = look.cardAnimation && look.cardAnimation !== "idle-bounce" ? (look.cardAnimation as CardAnimationId) : null;
  const card = (animated: boolean, width: string) => (
    <RankFrameCard
      tier="Academy"
      tierLabel=""
      customization={look.customization}
      flairFrame={look.frame}
      animation={animated ? animation : null}
      animationGap={PREVIEW_PLAY_GAP_S}
      className={width}
      sizes="200px"
    />
  );
  const title = look.title ? <PlayerTitle title={{ text: look.title, seal: "gold" }} size={compact ? "sm" : "md"} className="max-w-[90%]" /> : null;

  if (scene === "card") {
    return (
      <div className={cn("flex h-full flex-col items-center justify-center gap-2 py-2", overlay && "pb-12")}>
        {card(true, compact ? "w-[112px]" : "w-[150px] sm:w-[170px]")}
        <span className="font-poppins text-[14px] font-bold text-white">{name}</span>
        {title}
      </div>
    );
  }
  if (scene === "vs") {
    return (
      <div className={cn("relative flex h-full items-center justify-center gap-3 overflow-hidden px-3 py-3", overlay && "pb-12")}>
        <div className="relative flex flex-col items-center gap-1.5">
          <TifoPatch sig={sig} cols={sig.sprite ? 44 : 26} rows={13} className="absolute -inset-x-6 -top-2 h-[72%] w-[calc(100%+48px)] rounded-[6px] opacity-90" />
          <div className="relative">{card(false, compact ? "w-[96px]" : "w-[124px] sm:w-[140px]")}</div>
          {/* eslint-disable-next-line @next/next/no-img-element -- your ball at your feet */}
          <img src={ballSrc(look.ball)} alt="" className={cn("absolute bottom-[18%] right-[-10px] drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]", compact ? "size-6" : "size-8")} />
          <span className="relative font-poppins text-[13px] font-bold text-white">{name}</span>
          {title}
        </div>
        <span className="relative z-[1] font-poppins text-[22px] font-black italic text-brand-yellow [text-shadow:0_2px_6px_rgba(0,0,0,0.7)]">VS</span>
        <div className="flex flex-col items-center gap-1.5 opacity-80">
          <RankFrameCard tier="Rotation" tierLabel="" customization={RIVAL} className={compact ? "w-[80px]" : "w-[104px] sm:w-[118px]"} sizes="120px" />
          <span className="font-poppins text-[13px] font-bold text-white/70">Rival</span>
        </div>
      </div>
    );
  }
  return <ResultScene look={look} replay={replay} overlay={overlay} name={name} sigPatch={<TifoPatch sig={sig} cols={sig.sprite ? 44 : 30} rows={13} className="h-full w-full" />} />;
}

/** A win: the stand holds your tifo, you do your move once, then hold its peak. */
function ResultScene({ look, replay, overlay, name, sigPatch }: { look: Look; replay: number; overlay: boolean; name: string; sigPatch: React.ReactNode }) {
  const [rig, setRig] = useRig();
  const reduce = usePrefersReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const celebration = useMemo(() => celebrationOf(look.celebration), [look.celebration]);
  const peakFrame = useMemo(() => celebrationRigFrame(celebration.frame(peakTime(celebration))), [celebration]);

  useEffect(() => {
    const peak = celebrationRigFrame(celebration.frame(peakTime(celebration)));
    if (reduce) {
      rig.current?.apply(peak);
      return;
    }
    let start = -1;
    // The figure mounts with the effect: pose it on the next ticks until the move ends, then hold the peak.
    const stop = onFigureFrame((ms) => {
      if (start < 0) start = ms;
      const t = (ms - start) / 1000 - 0.25;
      if (t < 0) {
        rig.current?.apply(STILL_FRAME);
        return;
      }
      if (t >= celebration.length) {
        rig.current?.apply(peak);
        stop();
        return;
      }
      rig.current?.apply(celebrationRigFrame(celebration.frame(t)));
    });
    return stop;
  }, [celebration, replay, reduce, rig]);

  return (
    <div ref={box} className="relative flex h-full flex-col overflow-hidden">
      <div className="h-[30%] shrink-0 opacity-90">{sigPatch}</div>
      <div className={cn("relative flex flex-1 items-end justify-center bg-[linear-gradient(180deg,#1d6b37,#14522a)]", overlay && "pb-10")}>
        <span className="absolute left-3 top-2 font-poppins text-[12px] font-black uppercase tracking-wide text-brand-yellow">Full time · {name} win</span>
        <LockerRig customization={look.customization} ball={look.ball} onRig={setRig} rest={reduce ? peakFrame : STILL_FRAME} className="h-[92%]" />
        <MoveChip id={look.celebration} className={cn("absolute right-2", overlay ? "bottom-12" : "bottom-2")} />
      </div>
    </div>
  );
}

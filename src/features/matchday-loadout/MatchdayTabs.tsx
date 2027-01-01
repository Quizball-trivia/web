"use client";

/** The avatar editor's Ball, Celebrations and Tifos tabs (owner 12-16): tap one item you own and it plays in every game. */

import { markStoreSource } from "@/lib/analytics/storeSource";
import Link from "next/link";
import { Check } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { RARITY_COLOR, type CosmeticItem, type CosmeticKind } from "@/features/play-redesign/cosmetics/locker";
import { cosmeticName } from "@/features/play-redesign/cosmetics/cosmeticNames";
import { ROAD_COPY } from "@/features/season-road/copy";
import { Art } from "@/features/store-browse/ItemThumb";
import { useEffect, useMemo } from "react";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { onFigureFrame } from "@/features/card-animations/ticker";
import { celebrationOf } from "@/features/locker-games/items";
import { celebrationRigFrame, idleRigFrame, LockerRig, STILL_FRAME } from "@/features/locker-games/LockerRig";
import { peakTime, useRig } from "@/features/locker-games/scenes/shared";
import { TifoPreview } from "@/features/play-redesign/cosmetics/TifoPreview";
import { cn } from "@/lib/utils";
import type { BrowseItem } from "@/features/store-browse/catalog";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import type { AvatarCustomization } from "@/types/game";
import { darkArtName } from "@/features/zone-match/dark-arts/names";
import { clipOf, isToxicGoal } from "@/features/store/toxic/catalog";
import type { Moment } from "@/features/zone-match/dark-arts/moments";
import { MomentPreview, type MomentTap } from "./MomentPicker";
import { starName, starPackOfItem } from "@/features/star-packs/catalog";
import { useMatchdayEquipped, useMatchdaySlot } from "./state";
import type { MessageKey } from "@/lib/i18n/messages";

const SELECTED = "var(--color-white)";
const IDLE_BORDER = "rgba(255,255,255,0.1)";

export const MATCHDAY_TABS = ["ball", "celebration", "tifo"] as const;
export type MatchdayTab = (typeof MATCHDAY_TABS)[number];
export const MATCHDAY_TAB_LABEL_KEY: Record<MatchdayTab, MessageKey> = {
  ball: "profile.avatarPicker.tabBall",
  celebration: "profile.avatarPicker.tabCelebrations",
  tifo: "profile.avatarPicker.tabTifos",
};
export const isMatchdayTab = (tab: string): tab is MatchdayTab => (MATCHDAY_TABS as readonly string[]).includes(tab);

const HINT_KEY: Record<MatchdayTab, MessageKey> = {
  ball: "profile.avatarPicker.hintBall",
  celebration: "profile.avatarPicker.hintCelebration",
  tifo: "profile.avatarPicker.hintTifo",
};

const artOf = (kind: CosmeticKind, id: string) =>
  ({ art: kind === "ball" ? { kind: "ball", id, src: ballImage(id as BallStyle) } : { kind, id } }) as unknown as BrowseItem;

/** The editor's top preview for these tabs: only the item itself, the way a match shows it. */
export function MatchdayPreview({ kind, customization, replay, moment, onMomentDone }: { kind: MatchdayTab; customization: AvatarCustomization; replay: number; moment?: MomentTap | null; onMomentDone?: () => void }) {
  const equipped = useMatchdayEquipped(kind);
  return (
    <div className="relative h-[230px] w-full overflow-hidden rounded-2xl" data-matchday-preview={kind}>
      {kind === "celebration" && <CelebrationStage id={equipped} customization={customization} replay={replay} />}
      {kind === "celebration" && moment && onMomentDone && <MomentPreview tap={moment} customization={customization} onDone={onMomentDone} />}
      {kind === "tifo" && <TifoStage id={equipped} />}
      {kind === "ball" && <BallStage id={equipped} customization={customization} />}
    </div>
  );
}

const PITCH_BG = "bg-[radial-gradient(ellipse_at_50%_100%,#2a8a49_0%,#1d6b37_45%,#123f22_100%)]";

/** Your player alone on the pitch, doing the move; it plays again every few seconds. */
function CelebrationStage({ id, customization, replay }: { id: string; customization: AvatarCustomization; replay: number }) {
  const [rig, setRig] = useRig();
  const reduce = usePrefersReducedMotion();
  const celebration = useMemo(() => celebrationOf(id), [id]);
  const peakFrame = useMemo(() => celebrationRigFrame(celebration.frame(peakTime(celebration))), [celebration]);

  useEffect(() => {
    if (reduce) {
      rig.current?.apply(peakFrame);
      return;
    }
    let start = -1;
    const hold = 1.4;
    return onFigureFrame((ms) => {
      if (start < 0) start = ms;
      const t = ((ms - start) / 1000) % (celebration.length + hold + 0.4) - 0.4;
      if (t < 0) rig.current?.apply(STILL_FRAME);
      else if (t >= celebration.length) rig.current?.apply(peakFrame);
      else rig.current?.apply(celebrationRigFrame(celebration.frame(t)));
    });
  }, [celebration, peakFrame, replay, reduce, rig]);

  return (
    <div className={cn("flex h-full items-end justify-center", PITCH_BG)}>
      <span className="absolute inset-x-0 bottom-[3%] mx-auto h-2.5 w-24 rounded-full bg-black/25 blur-[2px]" aria-hidden />
      <LockerRig customization={customization} ball="classic" onRig={setRig} rest={reduce ? peakFrame : STILL_FRAME} className="relative h-[92%]" />
    </div>
  );
}

/** The far stand raising the tifo, card by card, as at kick-off. */
function TifoStage({ id }: { id: string }) {
  return (
    <div className="flex h-full items-center justify-center bg-surface-page">
      <TifoPreview key={id} id={id} className="h-full w-full object-cover" />
    </div>
  );
}

/** Your player standing with the ball at his feet, the way the match shows you. */
function BallStage({ id, customization }: { id: string; customization: AvatarCustomization }) {
  const [rig, setRig] = useRig();
  const reduce = usePrefersReducedMotion();

  useEffect(() => {
    if (reduce) {
      rig.current?.apply(STILL_FRAME);
      return;
    }
    return onFigureFrame((ms) => rig.current?.apply(idleRigFrame(ms / 1000, true)));
  }, [reduce, rig]);

  return (
    <div className={cn("flex h-full items-end justify-center", PITCH_BG)}>
      <LockerRig key={id} customization={customization} ball={id} onRig={setRig} rest={STILL_FRAME} className="relative h-[92%]" />
    </div>
  );
}

export function MatchdayTabContent({ kind, customization, onPicked }: { kind: MatchdayTab; customization: AvatarCustomization; onPicked: () => void; onMoment?: (moment: Moment, art: string) => void }) {
  const { locale, t } = useLocale();
  const { owned: rawOwned, equipped, ready, failed, saveFailed, equip } = useMatchdaySlot(kind);
  // Toxic goal celebrations have their own dedicated Toxic Cards tab.
  const owned = kind === "celebration" ? rawOwned.filter((item) => !isToxicGoal(item.id) || item.id === equipped) : rawOwned;
  const star = (id: string) => { const pack = starPackOfItem(id); return pack && starName(pack, locale); };
  const name = (item: CosmeticItem) => (kind === "celebration" ? darkArtName(item.id, locale) : null) ?? cosmeticName(kind, item.id, locale) ?? (ROAD_COPY[locale]?.items as Record<string, string> | undefined)?.[item.id] ?? (star(item.id) ?? item.name);

  return (
    <div className="space-y-4" data-matchday-tab={kind}>
      <p className="font-poppins text-xs font-semibold text-white/70">{t(HINT_KEY[kind])}</p>
      {failed ? (
        <p className="font-poppins text-xs font-semibold text-brand-red" role="alert">{t("profile.avatarPicker.lockerError")}</p>
      ) : !ready ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4" aria-busy>
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-[140px] animate-pulse rounded-2xl bg-surface-card sm:h-[156px]" />)}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {owned.map((item) => {
            const inUse = equipped === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={inUse}
                onClick={() => {
                  if (inUse) return;
                  onPicked();
                  equip(item.id);
                }}
                className="relative flex flex-col items-center gap-1 overflow-hidden rounded-2xl bg-surface-card pb-2.5 outline-none transition-all focus-visible:ring-2 focus-visible:ring-white/70 active:translate-y-[1px]"
                style={{ border: `2px solid ${inUse ? SELECTED : IDLE_BORDER}` }}
                data-matchday-item={item.id}
              >
                <span className="relative flex h-[96px] w-full items-center justify-center sm:h-[112px]">
                  {kind === "celebration" && isToxicGoal(item.id)
                    // eslint-disable-next-line @next/next/no-img-element -- static recorded still
                    ? <img src={clipOf(item.id).still} alt="" className="size-full object-cover" />
                    : <Art item={artOf(kind, item.id)} customization={customization} />}
                </span>
                <span className="max-w-full px-1 text-center text-xs font-black leading-tight text-white/70">{name(item)}</span>
                <span className="text-xs font-bold" style={{ color: RARITY_COLOR[item.rarity] }}>{t(`cosmetics.rarity.${item.rarity}` as MessageKey)}</span>
                {inUse && (
                  <span className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full" style={{ backgroundColor: SELECTED }}>
                    <Check className="size-3 text-black" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {saveFailed && <p className="font-poppins text-xs font-semibold text-brand-red" role="alert">{t("profile.avatarPicker.equipFailed")}</p>}

      <Link href="/store" onClick={() => markStoreSource("customise")} className="inline-block font-poppins text-xs font-semibold text-white/70 underline decoration-white/30 underline-offset-2 hover:text-white">
        {t("profile.avatarPicker.getMore")}
      </Link>
    </div>
  );
}

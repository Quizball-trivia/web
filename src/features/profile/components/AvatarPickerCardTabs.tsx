"use client";

import { markStoreSource } from "@/lib/analytics/storeSource";
import { useId } from "react";
import Link from "next/link";
import { Check, Loader2, Lock, X } from "lucide-react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { useLocale } from "@/contexts/LocaleContext";
import { useCardAnimationCatalogue, useSetCardAnimation, type CardAnimationLocker } from "@/features/card-animations/api";
import { CardFigure } from "@/features/card-animations/CardFigure";
import {
  CARD_ANIMATIONS,
  CARD_ANIMATION_FREE_DEFAULT,
  CARD_ANIMATION_RARITY_KEY,
  EARNED_CARD_MOVE_IDS,
  PREVIEW_PLAY_GAP_S,
  cardMoveRarity,
  type CardMoveId,
} from "@/features/card-animations/catalog";
import { useCardMoveName } from "@/features/card-animations/names";
import { RARITY_TEXT } from "@/features/card-animations/RarityDot";
import { WlFrameAvatar } from "@/features/weekend-league/rewards/WlFrame";
import { WL_FRAME_PARTS, wlFramePlace, type WlFramePart } from "@/lib/avatars/frames";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";

const PURPLE = "#BA02E8";
const IDLE_BORDER = "rgba(255,255,255,0.1)";

function Tick() {
  return (
    <div className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full" style={{ backgroundColor: PURPLE }}>
      <Check className="size-3 text-white" strokeWidth={3} />
    </div>
  );
}

/**
 * Frames grid: every Weekend League frame in its real colours, dimmed with a lock while not won. A tap previews it on
 * the card above (owned or not); only owned ones can be equipped, from the preview. Never purchasable.
 */
export function FrameTiles({
  ballId,
  owned,
  ownershipKnown,
  customization,
  equipped,
  previewing,
  disabled,
  onNone,
  onPreview,
}: {
  ballId?: string | null;
  owned: (id: string) => boolean;
  /** False while the inventory loads: no frame is drawn locked yet. */
  ownershipKnown: boolean;
  /** The draft look, standing in each frame. */
  customization: AvatarCustomization;
  /** The frame on the draft look. */
  equipped: string | undefined;
  /** The frame shown on the preview card. */
  previewing: string | null;
  disabled: boolean;
  onNone: () => void;
  onPreview: (id: WlFramePart["id"]) => void;
}) {
  const { t } = useLocale();
  const noFrame = !wlFramePlace(equipped);
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4" data-avatar-frames>
      <button
        type="button"
        disabled={disabled}
        aria-pressed={!previewing}
        aria-label={noFrame ? `${t("profile.avatarPicker.none")} · ${t("wlRewards.equipped")}` : t("profile.avatarPicker.none")}
        onClick={onNone}
        className="group relative flex flex-col items-center justify-center gap-2 rounded-2xl bg-surface-card py-3 outline-none transition-all focus-visible:ring-2 focus-visible:ring-white/70 active:translate-y-[1px]"
        style={{ border: `2px solid ${noFrame ? PURPLE : IDLE_BORDER}` }}
      >
        <div className="flex h-[134px] w-[84px] items-center justify-center rounded-xl border-2 border-dashed border-white/20">
          <X className="size-7 text-white/40" strokeWidth={2.5} />
        </div>
        <span className="text-[10px] font-black uppercase tracking-wider text-white/70">{t("profile.avatarPicker.none")}</span>
        {noFrame && <Tick />}
      </button>
      {WL_FRAME_PARTS.map((frame) => {
        const has = owned(frame.id);
        const locked = ownershipKnown && !has;
        const selected = equipped === frame.id;
        const shown = previewing === frame.id;
        const name = locked ? `${t(frame.nameKey)} — ${t(frame.unlockKey)}` : t(frame.nameKey);
        return (
          <button
            key={frame.id}
            type="button"
            disabled={disabled}
            aria-pressed={shown}
            aria-label={selected ? `${name} · ${t("wlRewards.equipped")}` : name}
            data-avatar-frame={frame.id}
            data-locked={locked ? "" : undefined}
            onClick={() => onPreview(frame.id)}
            className="group relative flex flex-col items-center gap-2 rounded-2xl bg-surface-card px-1 py-3 outline-none transition-all focus-visible:ring-2 focus-visible:ring-white/70 active:translate-y-[1px]"
            style={{ border: `2px solid ${selected ? PURPLE : shown ? "rgba(255,255,255,0.7)" : has ? "rgba(255,215,0,0.55)" : IDLE_BORDER}` }}
          >
            {has && (
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-gold px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-black">
                {t("wlRewards.eyebrow")}
              </span>
            )}
            <div className={cn("relative", locked && "opacity-60 saturate-[.8]")}>
              <WlFrameAvatar ballId={ballId} place={frame.place} customization={customization} size="md" />
            </div>
            {locked && (
              <span className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-black/70" aria-hidden>
                <Lock className="size-3.5 text-white/85" />
              </span>
            )}
            {selected && <Tick />}
            <span className={cn("text-center text-[10px] font-black uppercase leading-tight tracking-wider", has ? "text-brand-gold" : "text-white/60")}>
              {t(frame.nameKey)}
            </span>
            {locked && <span className="text-center text-[9px] leading-tight text-white/45">{t(frame.unlockKey)}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Under the preview card: the previewed frame's name and either how to win it, Equip, or Equipped. */
export function FramePreviewStatus({
  frame,
  owned,
  equipped,
  disabled,
  onEquip,
}: {
  frame: WlFramePart;
  owned: boolean;
  equipped: boolean;
  disabled: boolean;
  onEquip: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="flex min-h-[64px] flex-col items-center justify-center gap-2 text-center" data-avatar-frame-status={owned ? (equipped ? "equipped" : "owned") : "locked"} aria-live="polite">
      <span className={cn("font-poppins text-[12px] font-black uppercase tracking-wider", owned ? "text-brand-gold" : "text-white")}>{t(frame.nameKey)}</span>
      {!owned ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 font-poppins text-[12px] font-semibold text-white/80" data-avatar-frame-locked>
          <Lock className="size-3.5 shrink-0" aria-hidden />
          {t("profile.avatarPicker.frameLocked", { how: t(frame.howKey) })}
        </span>
      ) : (
        <button
          type="button"
          disabled={disabled}
          aria-disabled={equipped || undefined}
          onClick={() => {
            if (!equipped) onEquip();
          }}
          className={cn(
            "inline-flex h-10 items-center gap-1.5 rounded-full px-6 font-poppins text-[12px] font-bold uppercase tracking-wide outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-50",
            equipped ? "cursor-default bg-brand-green/15 text-brand-green-light" : "text-white",
          )}
          style={equipped ? undefined : { backgroundColor: PURPLE }}
          data-avatar-frame-equip={equipped ? "equipped" : "equip"}
        >
          {equipped && <Check className="size-3.5" aria-hidden />}
          {t(equipped ? "wlRewards.equipped" : "store.equip")}
        </button>
      )}
    </div>
  );
}

/**
 * Animation tab: the moves the player owns as small live previews (the in-use one ticked), the Animate-my-card switch
 * and the store link. Picks save at once, as the Preferences row does; the look's Save button is not involved.
 */
export function AnimationTab({
  locker,
  failed,
  customization,
}: {
  locker: CardAnimationLocker | null;
  failed: boolean;
  customization: AvatarCustomization;
}) {
  const { t } = useLocale();
  const nameOf = useCardMoveName();
  const { set, busy } = useSetCardAnimation();
  const catalogue = useCardAnimationCatalogue();
  const switchId = useId();

  if (failed) return <p className="py-6 text-center font-poppins text-[13px] font-semibold text-white/55">{t("cardAnimations.loadFailed")}</p>;
  if (!locker) {
    return (
      <div className="flex justify-center py-8" role="status" aria-label={t("common.loading")}>
        <Loader2 className="size-5 animate-spin text-white/50" aria-hidden />
      </div>
    );
  }

  const owned = new Set<CardMoveId>([CARD_ANIMATION_FREE_DEFAULT, ...locker.owned]);
  const moves = [...CARD_ANIMATIONS.map((def) => def.id), ...EARNED_CARD_MOVE_IDS]
    .filter((id) => owned.has(id))
    .map((id) => ({ id, rarity: cardMoveRarity(id) }));
  const anyForSale = Object.keys(catalogue.items).length > 0;

  const save = async (body: { animation?: CardMoveId; on?: boolean }, done: (name: string) => string) => {
    const next = await set(body);
    if (!next) {
      toast.error(t("cardAnimations.saveFailed"));
      return;
    }
    toast.success(done(nameOf(next.equipped)));
  };

  return (
    <div className="space-y-4" data-avatar-animation-tab>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-card px-4 py-3">
        <div className="min-w-0">
          <label htmlFor={switchId} className="font-poppins text-[13px] font-bold uppercase text-white">{t("cardAnimations.animateMyCard")}</label>
          {!locker.on && <p className="mt-0.5 font-poppins text-[11px] font-medium text-white/50">{t("cardAnimations.offHint")}</p>}
        </div>
        <Switch
          id={switchId}
          className="data-[state=unchecked]:bg-white/25"
          checked={locker.on}
          disabled={busy}
          data-card-anim-toggle
          onCheckedChange={(on) => void save({ on }, () => t(on ? "cardAnimations.turnedOn" : "cardAnimations.turnedOff"))}
        />
      </div>

      <div>
        <div className="mb-2 font-poppins text-[10px] font-black uppercase tracking-[0.18em] text-white/45">{t("cardAnimations.pick")}</div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {moves.map((def) => {
            const inUse = locker.on && locker.equipped === def.id;
            return (
              <button
                key={def.id}
                type="button"
                aria-pressed={inUse}
                aria-disabled={busy || undefined}
                data-card-anim-pick={def.id}
                onClick={() => {
                  if (busy || inUse) return;
                  void save({ animation: def.id, on: true }, (name) => t("cardAnimations.nowOnCard", { name }));
                }}
                className="relative flex flex-col items-center gap-1 rounded-2xl bg-surface-card px-1 pb-3 pt-2 outline-none transition-all focus-visible:ring-2 focus-visible:ring-white/70 active:translate-y-[1px] aria-disabled:cursor-progress"
                style={{ border: `2px solid ${inUse ? PURPLE : IDLE_BORDER}` }}
              >
                <CardFigure customization={customization} animation={def.id} gap={PREVIEW_PLAY_GAP_S} className="w-[60px] sm:w-[68px]" />
                <span className="mt-1 max-w-full px-1 text-center text-[10px] font-black uppercase leading-tight tracking-wider text-white/80">{nameOf(def.id)}</span>
                <span className={cn("text-[9px] font-bold uppercase tracking-wide", RARITY_TEXT[def.rarity])}>{t(CARD_ANIMATION_RARITY_KEY[def.rarity])}</span>
                {inUse && <Tick />}
              </button>
            );
          })}
        </div>
      </div>

      {anyForSale && (
        <Link
          href="/store#card-animations"
          onClick={() => markStoreSource("customise")}
          className="inline-block font-poppins text-[12px] font-semibold text-white/65 underline decoration-white/30 underline-offset-2 transition-colors hover:text-white hover:decoration-white focus-visible:text-white focus-visible:decoration-white focus-visible:outline-none"
          data-card-anim-store
        >
          {t("cardAnimations.getMore")}
        </Link>
      )}
    </div>
  );
}

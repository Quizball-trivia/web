"use client";

/**
 * Customise → Toxic Cards tab: one place for everything in the Toxic pack—goal/win celebrations (with real clips),
 * match moments (visual cards + "All, in turns"), and owned emote sets.
 */

import Link from "next/link";
import { Check, Lock, Sparkles } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { EMOTE_FACE, EMOTE_SETS, EMOTE_TEXT, isEmoteFace, type EmoteSetId } from "@/features/emotes/emotes";
import { useToxicOnSale } from "@/features/store/toxic/onSale";
import { markStoreSource } from "@/lib/analytics/storeSource";
import type { MessageKey } from "@/lib/i18n/messages";
import { useStoreInventory } from "@/lib/queries/store.queries";
import { clipOf, isToxicGoal, TOXIC } from "@/features/store/toxic/catalog";
import { ToxicClip } from "@/features/store/toxic/ToxicClip";
import { ToxicReel } from "@/features/store/toxic/ToxicReel";
import { darkArtName, momentCopy } from "@/features/zone-match/dark-arts/names";
import type { Moment } from "@/features/zone-match/dark-arts/moments";
import type { AvatarCustomization } from "@/types/game";
import { MomentPreview, type MomentTap } from "./MomentPicker";
import { useMomentSlots } from "./moments";
import { useMatchdayEquipped, useMatchdaySlot } from "./state";

const SET_LABEL: Record<EmoteSetId, MessageKey> = {
  auction: "store.toxic.set.auction",
  match: "store.toxic.set.match",
  whistle: "store.toxic.set.whistle",
  faces: "store.toxic.set.faces",
};
const SET_IDS: readonly EmoteSetId[] = ["match", "whistle", "auction", "faces"];

/** Top preview stage when the Toxic Cards tab is active: live 3D moment, equipped Toxic goal clip, or the Toxic reel. */
export function ToxicPreview({ customization, moment, previewGoal, onMomentDone }: {
  customization: AvatarCustomization;
  moment?: MomentTap | null;
  previewGoal?: string | null;
  onMomentDone?: () => void;
}) {
  const equipped = useMatchdayEquipped("celebration");
  const { owned } = useMatchdaySlot("celebration");
  const firstOwnedToxic = owned.find((item) => isToxicGoal(item.id))?.id ?? null;
  const activeGoal = (previewGoal && isToxicGoal(previewGoal) ? previewGoal : null)
    ?? (isToxicGoal(equipped) ? equipped : null)
    ?? firstOwnedToxic;

  return (
    <div className="relative flex h-[200px] w-full items-center justify-center overflow-hidden rounded-2xl" style={{ backgroundColor: TOXIC.floor }} data-matchday-preview="toxic">
      {moment && onMomentDone ? (
        <MomentPreview tap={moment} customization={customization} onDone={onMomentDone} />
      ) : activeGoal ? (
        <ToxicClip key={activeGoal} id={activeGoal} className="h-full aspect-[6/5] max-w-full" />
      ) : (
        <ToxicReel className="h-full aspect-[6/5] max-w-full" emote={58} />
      )}
    </div>
  );
}

export function ToxicTabContent({ onPicked, onMoment }: {
  onPicked: (id: string) => void;
  onMoment: (moment: Moment, art: string) => void;
}) {
  const { locale, t } = useLocale();
  const { owned: allOwned, equipped, ready, failed, saveFailed, equip } = useMatchdaySlot("celebration");
  const { slots, equip: equipMoment, saveFailed: momentSaveFailed } = useMomentSlots();
  const { data: inventory, isError: inventoryFailed } = useStoreInventory(true);
  const ownedSlugs = new Set((inventory?.items ?? []).map((item) => item.slug));
  const toxicGoals = allOwned.filter((item) => isToxicGoal(item.id));
  const ownedSets = SET_IDS.filter((id) => ownedSlugs.has(`toxic_emotes_${id}`));
  const sold = useToxicOnSale();
  const copy = momentCopy(locale);
  const hasAnything = toxicGoals.length > 0 || slots.length > 0 || ownedSets.length > 0;

  return (
    <div className="space-y-5 font-poppins" data-matchday-tab="toxic">
      {/* 1. Goal & Win Celebrations */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-black uppercase tracking-wide text-white">{t("store.toxic.onGoal")}</h3>
          <span className="text-[11px] font-semibold text-white/55">{t("store.toxic.choose")}</span>
        </div>
        {failed ? (
          <p className="text-[12px] font-semibold text-brand-red" role="alert">{t("profile.avatarPicker.lockerError")}</p>
        ) : !ready ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-busy>
            {Array.from({ length: 3 }, (_, i) => <div key={i} className="h-[118px] animate-pulse rounded-2xl bg-surface-card" />)}
          </div>
        ) : toxicGoals.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {toxicGoals.map((item) => {
              const inUse = equipped === item.id;
              const name = darkArtName(item.id, locale) ?? item.name;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={inUse}
                  onClick={() => {
                    onPicked(item.id);
                    if (!inUse) equip(item.id);
                  }}
                  className="group relative flex flex-col overflow-hidden rounded-2xl text-start outline-none transition-all focus-visible:ring-2 focus-visible:ring-white/80 active:translate-y-px"
                  style={{ backgroundColor: TOXIC.floor, border: `2px solid ${inUse ? TOXIC.main : `${TOXIC.main}40`}` }}
                  data-matchday-item={item.id}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- static recorded still */}
                  <img src={clipOf(item.id).still} alt="" className="aspect-[16/10] w-full object-cover" />
                  <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
                    <span className="truncate text-[11px] font-black uppercase leading-tight text-white">{name}</span>
                    {inUse && (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full text-black" style={{ backgroundColor: TOXIC.main }}>
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed p-3.5 text-center" style={{ borderColor: `${TOXIC.main}55`, backgroundColor: `${TOXIC.floor}cc` }}>
            <p className="text-[12px] font-semibold text-white/75">{t("store.toxic.celebrationsSub")}</p>
            {sold.pack && <Link href="/store?offer=s3_toxic_cards" onClick={() => markStoreSource("customise")}
              className="mt-2.5 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-black uppercase text-black" style={{ backgroundColor: TOXIC.main }}>
              <Sparkles className="size-3.5" aria-hidden />{t("store.rm.toxicCards")}
            </Link>}
          </div>
        )}
        {saveFailed && <p className="text-[12px] font-semibold text-brand-red" role="alert">{t("profile.avatarPicker.equipFailed")}</p>}
      </div>

      {/* 2. Match Moments — visual cards instead of text pills */}
      {slots.length > 0 && (
        <div className="space-y-4 border-t border-white/10 pt-4" data-moment-picker>
          <p className="text-[12px] font-semibold text-white/55">{copy.hint}</p>
          {slots.map(({ moment, owned, pick }) => {
            const allActive = owned.length > 1 && pick === null;
            return (
              <fieldset key={moment} className="space-y-2" data-moment={moment}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <legend className="text-[13px] font-black uppercase tracking-wide text-white">{copy.moments[moment]}</legend>
                  {owned.length > 1 && (
                    <button
                      type="button"
                      aria-pressed={allActive}
                      onClick={() => { if (!allActive) equipMoment(moment, null); }}
                      className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition-colors"
                      style={{
                        backgroundColor: allActive ? TOXIC.main : "rgba(255,255,255,0.08)",
                        color: allActive ? "#000000" : "rgba(255,255,255,0.8)",
                      }}
                      data-moment-item="all"
                    >
                      {allActive && <Check className="size-3" strokeWidth={3} aria-hidden />}
                      {copy.all}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {owned.map((art) => {
                    const inUse = owned.length === 1 || pick === art;
                    return (
                      <button
                        key={art}
                        type="button"
                        aria-pressed={inUse}
                        onClick={() => {
                          onMoment(moment, art);
                          if (!inUse) equipMoment(moment, art);
                        }}
                        className="relative flex flex-col overflow-hidden rounded-2xl text-start outline-none transition-all focus-visible:ring-2 focus-visible:ring-white/80 active:translate-y-px"
                        style={{ backgroundColor: TOXIC.floor, border: `2px solid ${inUse ? TOXIC.main : `${TOXIC.main}35`}` }}
                        data-moment-item={art}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- static recorded still */}
                        <img src={clipOf(art).still} alt="" className="aspect-[16/10] w-full object-cover" />
                        <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
                          <span className="truncate text-[11px] font-black uppercase leading-tight text-white">{darkArtName(art, locale) ?? art}</span>
                          {inUse && (
                            <span className="flex size-5 shrink-0 items-center justify-center rounded-full text-black" style={{ backgroundColor: TOXIC.main }}>
                              <Check className="size-3" strokeWidth={3} aria-hidden />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
          {momentSaveFailed && <p className="text-[12px] font-semibold text-brand-red" role="alert">{t("profile.avatarPicker.equipFailed")}</p>}
        </div>
      )}

      {/* 3. Emotes */}
      <div className="space-y-2.5 border-t border-white/10 pt-4" data-toxic-emotes-picker>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-black uppercase tracking-wide text-white">{t("emotes.title")}</h3>
          {ownedSets.length > 0 && <span className="text-[11px] font-semibold" style={{ color: TOXIC.main }}>{t("store.toxic.ready")}</span>}
        </div>
        {/* Nothing is called locked before the server has said what the player owns. */}
        {!inventory && inventoryFailed && <p className="text-[12px] font-semibold text-brand-red" role="alert">{t("profile.avatarPicker.lockerError")}</p>}
        {!inventory && !inventoryFailed && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-busy>
            {SET_IDS.map((id) => <div key={id} className="h-[72px] animate-pulse rounded-2xl bg-surface-card" />)}
          </div>
        )}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {inventory && SET_IDS.map((setId) => {
            const unlocked = ownedSets.includes(setId);
            const items = EMOTE_SETS[setId];
            const few = setId === "faces" ? 5 : 3;
            return (
              <div
                key={setId}
                className="flex flex-col gap-1.5 rounded-2xl p-3"
                style={{
                  backgroundColor: unlocked ? TOXIC.floor : "rgba(255,255,255,0.04)",
                  border: `1.5px solid ${unlocked ? `${TOXIC.main}70` : "rgba(255,255,255,0.08)"}`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-black uppercase text-white">{t(SET_LABEL[setId])}</span>
                  {unlocked ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase" style={{ color: TOXIC.main }}>
                      <Check className="size-3" strokeWidth={3} aria-hidden />{t("store.toxic.lines", { count: items.length })}
                    </span>
                  ) : sold.singles && (
                    <Link href="/store#toxic-emotes" onClick={() => markStoreSource("customise")} className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-white/55 hover:text-white">
                      <Lock className="size-3" aria-hidden />{t("playProfile.store")}
                    </Link>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {items.slice(0, few).map((kind) => (
                    <span key={kind} className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${unlocked ? "bg-white/10 text-white/90" : "bg-white/5 text-white/40"}`}>
                      {isEmoteFace(kind) ? EMOTE_FACE[kind] : t(EMOTE_TEXT[kind])}
                    </span>
                  ))}
                  {items.length > few && (
                    <span className="rounded-lg bg-white/5 px-1.5 py-0.5 text-[10px] font-bold text-white/45">+{items.length - few}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {hasAnything && sold.pack && (
        <Link href="/store?offer=s3_toxic_cards" onClick={() => markStoreSource("customise")} className="inline-block text-[12px] font-semibold text-white/65 underline decoration-white/30 underline-offset-2 hover:text-white">
          {t("profile.avatarPicker.getMore")}
        </Link>
      )}
    </div>
  );
}

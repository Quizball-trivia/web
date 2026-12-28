"use client";

/**
 * The avatar editor's Season 3 identity tabs, each saving at once through the profile loadout (like card animations):
 * Frames (none, earned with a stamp picker, owned store frames, store frames to buy), Title (earned only) and Badges
 * (pin up to 3, in order; pin 1 shows on match cards).
 */

import { markStoreSource } from "@/lib/analytics/storeSource";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Lock, Pin, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { BadgeMedal } from "../BadgeMedal";
import { PlayerTitle } from "../PlayerTitle";
import { RowFlairAvatar } from "../FlairCards";
import { STORE_FRAME_BY_ID, STORE_FRAMES, RARITY_TEXT } from "../catalog";
import { fill, useFlairCopy, type FlairCopy } from "../copy";
import { awardFrameOf, badgeArtOf, badgeGradeOf, badgeName, frameRefOf, titleView } from "../display";
import { useBadgeCabinet, useFrameCatalogue, useIdentityLoadout, useSetIdentityLoadout, type IdentityLoadout, type LoadoutChange, type LoadoutFailure } from "../api";

const tile = "relative flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-50";
const tileState = (on: boolean) => (on ? "border-brand-green bg-brand-green/10" : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]");

function failureText(copy: FlairCopy, reason: LoadoutFailure) {
  return reason === "not_owned" ? copy.ui.notOwned : copy.ui.saveFailed;
}

/** Saves a change; the player's avatar in the session follows a frame change at once. */
function useSave() {
  const { copy } = useFlairCopy();
  const { set, busy } = useSetIdentityLoadout();
  const save = async (change: LoadoutChange): Promise<IdentityLoadout | null> => {
    const result = await set(change);
    if (!result.ok) {
      toast.error(failureText(copy, result.reason));
      return null;
    }
    if (change.frame !== undefined) {
      const { user, setAuthenticated } = useAuthStore.getState();
      if (user) {
        const current = (user.avatar_customization ?? {}) as AvatarCustomization;
        const next = { ...current };
        if (change.frame) next.frame = change.frame;
        else delete next.frame;
        setAuthenticated({ ...user, avatar_customization: next });
      }
    }
    return result.loadout;
  };
  return { save, busy };
}

export function IdentityFramesTab({ customization, ballId, previewing, onPreview, onEquipped }: {
  ballId?: string | null;
  customization: AvatarCustomization;
  /** The frame on the preview card (the tapped one). */
  previewing: string | null;
  onPreview: (item: string | null) => void;
  /** After an equip: the editor's draft keeps the new frame, so its Save never puts back the old one. */
  onEquipped: (item: string | null) => void;
}) {
  const { copy, locale } = useFlairCopy();
  const { loadout } = useIdentityLoadout();
  const catalogue = useFrameCatalogue();
  const { save, busy } = useSave();
  if (!loadout) return <div className="h-40 animate-pulse rounded-2xl bg-white/[0.04]" />;
  const equipped = loadout.frame.equipped?.item ?? null;
  const owned = new Map(loadout.frame.owned.map((f) => [f.item, f]));
  // Season award frames come filed as "store" (no stamp): they are earned all the same.
  const earned = loadout.frame.owned.filter((f) => f.kind !== "store" || awardFrameOf(f.item));
  const ownedStore = STORE_FRAMES.filter((f) => owned.has(f.id));
  const forSale = STORE_FRAMES.filter((f) => !owned.has(f.id) && catalogue.items[f.id]);

  const equip = async (item: string | null) => {
    onPreview(item);
    if (item === equipped) return;
    if ((await save({ frame: item })) !== null) onEquipped(item);
  };
  const preview = (item: string) => {
    const f = owned.get(item);
    const ref = f ? frameRefOf({ item, kind: f.kind, stamp: f.stamps[0] ? { ref: f.stamps[0].ref, kind: f.kind === "season" ? "season" : "wl", params: f.stamps[0].params } : null }, copy, locale) : STORE_FRAME_BY_ID[item as keyof typeof STORE_FRAME_BY_ID] ? { kind: "store" as const, id: item as keyof typeof STORE_FRAME_BY_ID } : null;
    return ref ? <RowFlairAvatar ballId={ballId} frame={ref} customization={customization} width={52} /> : null;
  };
  const shownStamps = previewing ? owned.get(previewing)?.stamps ?? [] : [];

  return (
    <div className="space-y-5" data-identity-frames>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        <button type="button" className={cn(tile, tileState(equipped === null))} disabled={busy} onClick={() => equip(null)} aria-pressed={equipped === null} data-frame-tile="none">
          <div className="flex h-[73px] items-center justify-center text-[11px] font-bold uppercase text-white/50">—</div>
          <span className="text-[10px] font-black uppercase tracking-wider text-white/80">{copy.ui.noFrame}</span>
        </button>
      </div>

      {earned.length > 0 && (
        <section>
          <h3 className="mb-2 font-poppins text-[11px] font-black uppercase tracking-wider text-brand-gold">{copy.ui.earnedFrames}</h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {earned.map((f) => (
              <button key={f.item} type="button" className={cn(tile, tileState(equipped === f.item))} disabled={busy} onClick={() => equip(f.item)} aria-pressed={equipped === f.item} data-frame-tile={f.item}>
                {preview(f.item)}
                <span className="text-[10px] font-black uppercase tracking-wider text-brand-gold">{f.kind === "wl" ? copy.badges.wl : awardFrameOf(f.item) ? copy.families.season : copy.families.rank}</span>
                {equipped === f.item && <Check className="absolute right-1.5 top-1.5 size-4 text-brand-green" strokeWidth={3} />}
              </button>
            ))}
          </div>
          {previewing && shownStamps.length > 1 && equipped === previewing && (
            <div className="mt-3" data-frame-stamps>
              <div className="mb-1.5 font-poppins text-[10px] font-black uppercase tracking-wider text-white/50">{copy.ui.stamp}</div>
              <div className="flex flex-wrap gap-1.5">
                {shownStamps.map((s) => {
                  const on = loadout.frame.equipped?.stampRef === s.ref;
                  const text = s.params.date ? new Date(`${s.params.date}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : `S${s.params.season}`;
                  return (
                    <button key={s.ref} type="button" disabled={busy || on} onClick={() => save({ frameStamp: s.ref })} aria-pressed={on}
                      className={cn("rounded-full border px-3 py-1 font-poppins text-[11px] font-bold", on ? "border-brand-gold bg-brand-gold/15 text-brand-gold" : "border-white/15 text-white/75 hover:bg-white/[0.06]")}>
                      {text}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {loadout.enabled && (ownedStore.length > 0 || forSale.length > 0) && (
        <section>
          <h3 className="mb-2 font-poppins text-[11px] font-black uppercase tracking-wider text-white/60">{copy.ui.storeFrames}</h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {ownedStore.map((f) => (
              <button key={f.id} type="button" className={cn(tile, tileState(equipped === f.id))} disabled={busy} onClick={() => equip(f.id)} aria-pressed={equipped === f.id} data-frame-tile={f.id}>
                {preview(f.id)}
                <span className="line-clamp-2 text-[10px] font-black uppercase tracking-wider text-white/85">{f.name}</span>
                {equipped === f.id && <Check className="absolute right-1.5 top-1.5 size-4 text-brand-green" strokeWidth={3} />}
              </button>
            ))}
            {forSale.map((f) => (
              <Link key={f.id} href="/store#frames" onClick={() => markStoreSource("customise")} className={cn(tile, "border-white/10 bg-white/[0.02] hover:bg-white/[0.06]")} onMouseEnter={() => onPreview(f.id)} onFocus={() => onPreview(f.id)} data-frame-tile={f.id} data-frame-locked>
                <div className="opacity-70">{preview(f.id)}</div>
                <span className="line-clamp-2 text-[10px] font-black uppercase tracking-wider text-white/60">{f.name}</span>
                <span className={cn("inline-flex items-center gap-1 text-[9px] font-black uppercase", RARITY_TEXT[f.rarity])}>
                  <Lock className="size-2.5" aria-hidden /> {catalogue.items[f.id]!.price.toLocaleString(locale)}
                </span>
              </Link>
            ))}
          </div>
          {forSale.length > 0 && (
            <Link href="/store#frames" onClick={() => markStoreSource("customise")} className="mt-3 inline-flex items-center gap-1.5 font-poppins text-[12px] font-bold uppercase tracking-wide text-brand-yellow hover:underline">
              <ShoppingBag className="size-3.5" aria-hidden /> {copy.ui.getInStore}
            </Link>
          )}
        </section>
      )}
    </div>
  );
}

export function IdentityTitleTab() {
  const { copy, locale } = useFlairCopy();
  const { loadout } = useIdentityLoadout();
  const cabinet = useBadgeCabinet();
  const { save, busy } = useSave();
  if (!loadout) return <div className="h-40 animate-pulse rounded-2xl bg-white/[0.04]" />;
  const equipped = loadout.title.equipped;
  const locked = cabinet.data?.titles.locked ?? [];
  const rules = copy.titleRules as Record<string, string>;
  return (
    <div className="space-y-5" data-identity-titles>
      <p className="font-poppins text-[12px] font-semibold text-white/55">{copy.ui.titlesEarned}</p>
      <div className="flex flex-col gap-2">
        <button type="button" disabled={busy} onClick={() => save({ title: null })} aria-pressed={!equipped}
          className={cn("flex h-12 items-center justify-between rounded-2xl border px-4 text-left", tileState(!equipped))} data-title-option="none">
          <span className="font-poppins text-[12px] font-bold uppercase tracking-wide text-white/70">{copy.ui.noTitle}</span>
          {!equipped && <Check className="size-4 text-brand-green" strokeWidth={3} />}
        </button>
        {loadout.title.owned.map((title) => {
          const on = equipped?.id === title.id && equipped.ref === title.ref;
          return (
            <button key={`${title.id}|${title.ref}`} type="button" disabled={busy} onClick={() => save({ title: { id: title.id, ref: title.ref } })} aria-pressed={on}
              className={cn("flex min-h-12 items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left", tileState(on))} data-title-option={title.id}>
              <span className="flex min-w-0 flex-col gap-1">
                <PlayerTitle title={titleView(title, copy, locale)} size="md" />
                {rules[title.id] && <span className="font-poppins text-[11px] font-medium text-white/45">{rules[title.id]}</span>}
              </span>
              {on && <Check className="size-4 shrink-0 text-brand-green" strokeWidth={3} />}
            </button>
          );
        })}
      </div>
      {locked.length > 0 && (
        <section>
          <h3 className="mb-2 font-poppins text-[11px] font-black uppercase tracking-wider text-white/45">{copy.ui.lockedTitles}</h3>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {locked.map((t) => (
              <li key={t.id} className="flex items-center gap-2 rounded-xl bg-white/[0.03] px-3 py-2 opacity-70" data-title-locked={t.id}>
                <Lock className="size-3.5 shrink-0 text-white/50" aria-hidden />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-poppins text-[11px] font-extrabold uppercase tracking-wide text-white/70">
                    {fill((copy.titles as Record<string, string>)[t.id] ?? t.id, {}).replace(/ · [^·]*\{\w+\}.*$/, "")}
                  </span>
                  {rules[t.id] && <span className="truncate font-poppins text-[10.5px] text-white/45">{rules[t.id]}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function IdentityBadgesTab() {
  const { copy, locale } = useFlairCopy();
  const { loadout } = useIdentityLoadout();
  const cabinet = useBadgeCabinet();
  const { save, busy } = useSave();
  const { t } = useLocale();
  if (!loadout || !cabinet.data) return <div className="h-40 animate-pulse rounded-2xl bg-white/[0.04]" />;
  const earned = cabinet.data.badges.filter((b) => !b.locked && b.ref);
  const byRef = new Map(earned.map((b) => [b.ref!, b]));
  // A pin whose badge is no longer held neither shows nor holds a slot.
  const pins = loadout.pins.filter((p) => byRef.has(p));
  const toggle = (ref: string) => {
    const next = pins.includes(ref) ? pins.filter((p) => p !== ref) : pins.length >= 3 ? null : [...pins, ref];
    if (next) void save({ pins: next });
  };
  const move = (i: number, by: -1 | 1) => {
    const next = [...pins];
    const j = i + by;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j]!, next[i]!];
    void save({ pins: next });
  };
  const medal = (b: { badge: string; grade: number; params: Record<string, string> }, size: number, label?: string) => {
    return <BadgeMedal art={badgeArtOf(b.badge)} grade={badgeGradeOf(b.badge, b.grade)} size={size} label={label} />;
  };
  return (
    <div className="space-y-5" data-identity-badges>
      <p className="font-poppins text-[12px] font-semibold text-white/55">{copy.ui.pinsHint}</p>
      <ol className="grid grid-cols-3 gap-2" aria-label={copy.ui.pinned}>
        {[0, 1, 2].map((i) => {
          const b = pins[i] ? byRef.get(pins[i]!) : undefined;
          return (
            <li key={i} className={cn("relative flex min-h-[118px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-2", b ? "border-white/15 bg-white/[0.05]" : "border-dashed border-white/15")} data-pin-slot={i + 1}>
              <span className="absolute left-2 top-1.5 font-poppins text-[11px] font-black text-white/40">{i + 1}</span>
              {b ? (
                <>
                  {medal(b, 48, badgeName(b, copy, locale))}
                  <span className="line-clamp-2 text-center font-poppins text-[10px] font-bold uppercase leading-tight text-white/80">{badgeName(b, copy, locale)}</span>
                  {i === 0 && <span className="rounded-full bg-brand-yellow/15 px-2 py-px font-poppins text-[9px] font-black uppercase text-brand-yellow">{copy.ui.onMatchCards}</span>}
                  <div className="flex gap-1">
                    <button type="button" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={t("profileS3.pinMoveEarlier", { badge: badgeName(b, copy, locale) })} className="rounded-full p-1 text-white/60 hover:bg-white/10 disabled:opacity-30"><ArrowLeft className="size-3.5" aria-hidden /></button>
                    <button type="button" disabled={busy || i === pins.length - 1} onClick={() => move(i, 1)} aria-label={t("profileS3.pinMoveLater", { badge: badgeName(b, copy, locale) })} className="rounded-full p-1 text-white/60 hover:bg-white/10 disabled:opacity-30"><ArrowRight className="size-3.5" aria-hidden /></button>
                  </div>
                </>
              ) : (
                <Pin className="size-5 text-white/25" aria-hidden />
              )}
            </li>
          );
        })}
      </ol>
      {earned.length === 0 ? (
        <p className="font-poppins text-[13px] text-white/55">{copy.ui.noBadges}</p>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {earned.map((b) => {
            const on = pins.includes(b.ref!);
            const name = badgeName(b, copy, locale);
            return (
              <button key={b.ref} type="button" disabled={busy || (!on && pins.length >= 3)} onClick={() => toggle(b.ref!)} aria-pressed={on}
                className={cn(tile, tileState(on))} data-badge-pick={b.badge}>
                {medal(b, 44, name)}
                <span className="line-clamp-2 text-[10px] font-bold uppercase leading-tight text-white/80">{name}</span>
                {b.editions.length > 1 && <span className="text-[9px] font-black text-white/50">{fill(copy.ui.editions, { n: b.editions.length })}</span>}
                {on && <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-brand-green font-poppins text-[10px] font-black text-black">{pins.indexOf(b.ref!) + 1}</span>}
              </button>
            );
          })}
        </div>
      )}
      <Link href="/badges" className="inline-flex font-poppins text-[12px] font-bold uppercase tracking-wide text-brand-yellow hover:underline">{copy.ui.seeAll}</Link>
    </div>
  );
}

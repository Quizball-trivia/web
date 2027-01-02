"use client";

import { nativeStore, useDeviceStore } from "@/features/store/nativeBilling";
import { Check, Lock } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { AuctionFriendlyPack, AuctionPackBundle } from "@/lib/queries/auctionFriendly.queries";
import { formatUsd } from "@/features/store/coins/realMoney";
import { cn } from "@/lib/utils";
import { PackWrapper, Snowfall } from "./PackWrapper";
import { PACK_BLOCKERS, bundleSavePercent, bundleSeparateCents, bundleWorthIt, packTitle } from "./packs";
import styles from "./packWrapper.module.css";

export interface AuctionPacksPanelProps {
  packs: readonly AuctionFriendlyPack[];
  bundle: AuctionPackBundle | null;
  /** The pack the room plays as things stand; null while the table settles it by blocking (`draft`). */
  playing: string | null;
  /** The table can block packs in turns, as in ranked: "on" when that is how this room settles its pack. Absent: it cannot. */
  draft?: "on" | "off";
  /** The pick stored on the room (may differ from `playing`: a pack the host may not use plays its fallback). */
  chosen?: string | null;
  /** The host may change the pick now (false while everyone is ready); buying stays open. Default: the host. */
  canPick?: boolean;
  /** Paid packs the host may use (theirs). */
  unlocked: ReadonlySet<string>;
  isHost: boolean;
  memberCount: number;
  /** The pack this member asked the host for, until the host answers. */
  asked: string | null;
  /** Null: no pack of the host's, the table blocks. */
  onSelect: (slug: string | null) => void;
  onOpenPack: (slug: string) => void;
  onOpenBundle: () => void;
  onAsk: (slug: string) => void;
}

type Tag = { kind: "playing" | "free" | "yours" | "hostOwns" | "price" | "locked" | "ask" | "asked" | "full" | "seats"; label: string };

export function BundleBanner({ packs, bundle, unlocked, onOpen }: { packs: readonly AuctionFriendlyPack[]; bundle: AuctionPackBundle; unlocked: ReadonlySet<string>; onOpen: () => void }) {
  const { t } = useLocale();
  const device = useDeviceStore();
  const save = nativeStore ? 0 : bundleSavePercent(packs, bundle, unlocked);
  const separate = bundleSeparateCents(packs, bundle, unlocked);
  return (
    <button type="button" onClick={onOpen} data-auction-bundle="" className={cn(styles.bundle, "w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-white")}>
      <span className={cn(styles.bundleInner, "flex items-center gap-2.5 py-4 pl-2 pr-3.5 sm:gap-4 sm:pl-3 sm:pr-5")}>
        <span className="absolute inset-0 overflow-hidden rounded-xl"><Snowfall count={22} /></span>
        <Sparkles />
        <MiniFan slugs={bundle.packs} size={50} />
        <span className="relative min-w-0 flex-1">
          <span className="block text-xs font-black text-brand-yellow">{t("auctionPacks.bestValue")}</span>
          <b className="mt-0.5 block text-base font-black leading-tight text-white sm:text-xl">{t("auctionPacks.bundleTitle", { count: bundle.packs.length })}</b>
          <span className="mt-0.5 block text-xs font-semibold leading-snug text-white/70 sm:text-sm">{t("auctionPacks.bundleSub")}</span>
        </span>
        <span className="relative flex shrink-0 flex-col items-end">
          {!nativeStore && separate > bundle.priceCents && <s className="text-xs font-bold text-white/50 tabular-nums">{formatUsd(separate)}</s>}
          <b className="text-3xl font-black leading-none text-brand-yellow tabular-nums sm:text-3xl">{nativeStore ? device.price(bundle.productSlug) ?? "—" : formatUsd(bundle.priceCents)}</b>
          {save > 0 && <span className={cn(styles.stamp, "mt-1.5 rounded-md bg-brand-yellow px-1.5 py-0.5 text-xs font-black text-black")}>{t("auctionPacks.save", { percent: save })}</span>}
        </span>
      </span>
    </button>
  );
}

/** In place of a pack: the managers block packs in turns and play the one left, as in ranked. */
function DraftTile({ packs, on, disabled, memberCount, onClick }: { packs: readonly AuctionFriendlyPack[]; on: boolean; disabled: boolean; memberCount: number; onClick: () => void }) {
  const { t } = useLocale();
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} data-auction-option="pack:draft"
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl border-2 px-3 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white sm:gap-5 sm:px-5",
        on ? "border-brand-yellow bg-raised" : "border-line bg-transparent",
        !on && !disabled && "hover:bg-line/50",
        disabled && "cursor-default",
      )}>
      <MiniFan slugs={packs.slice(0, 5).map((pack) => pack.slug)} size={38} />
      <span className="min-w-0 flex-1">
        <b className="block text-base font-black leading-tight text-white sm:text-xl">{t("auctionPacks.draftTitle")}</b>
        <span className="mt-1 block text-xs font-semibold leading-snug text-white/70 sm:text-sm">{t(memberCount > PACK_BLOCKERS ? "auctionPacks.draftSubDrawn" : "auctionPacks.draftSub")}</span>
      </span>
      {on && <Check className="size-6 shrink-0 text-brand-yellow" strokeWidth={3.25} aria-hidden="true" />}
    </button>
  );
}

function Sparkles() {
  const spots = [{ l: "6%", t: "14%", s: 9, d: "0s" }, { l: "21%", t: "72%", s: 7, d: ".7s" }, { l: "58%", t: "18%", s: 8, d: "1.3s" }, { l: "80%", t: "78%", s: 6, d: ".4s" }];
  return (
    <>
      {spots.map((spot) => (
        <svg key={spot.l} viewBox="0 0 10 10" className={styles.spark} style={{ left: spot.l, top: spot.t, width: spot.s, height: spot.s, "--d": spot.d } as React.CSSProperties} aria-hidden="true">
          <path d="M5 0 6 4 10 5 6 6 5 10 4 6 0 5 4 4z" fill="currentColor" />
        </svg>
      ))}
    </>
  );
}

/** Up to five packs fanned like a hand of cards; they spread when the bundle is hovered. */
export function MiniFan({ slugs, size = 34 }: { slugs: readonly string[]; size?: number }) {
  const shown = slugs.slice(0, 5);
  const middle = (shown.length - 1) / 2;
  return (
    <span className={styles.fan} style={{ width: size * 2.5, height: size * 1.5 }} aria-hidden="true">
      {shown.map((slug, index) => (
        <span key={slug} className={styles.fanPack} style={{ "--k": index - middle, zIndex: 10 - Math.abs(Math.round(index - middle)), width: size } as React.CSSProperties}>
          <PackWrapper slug={slug} size="sm" delay={300 + index * 90} />
        </span>
      ))}
    </span>
  );
}

function PackTile({ pack, tag, index, selected, disabled, onClick }: { pack: AuctionFriendlyPack; tag: Tag; index: number; selected: boolean; disabled: boolean; onClick: () => void }) {
  const { t, locale } = useLocale();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${packTitle(pack, locale)}, ${tag.label}`}
      data-auction-option={`pack:${pack.slug}`}
      data-pack-tag={tag.kind}
      data-playing={selected || undefined}
      className={cn(styles.tile, "group flex min-w-0 flex-col items-center gap-2 rounded-2xl p-1 pb-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-white", disabled && !selected && "cursor-default", tag.kind === "full" && "opacity-45 grayscale")}
      style={{ "--i": index } as React.CSSProperties}
    >
      <PackWrapper
        slug={pack.slug}
        title={packTitle(pack, locale)}
        countLabel={t("auctionPacks.cards", { count: pack.cards.toLocaleString(locale) })}
        faces={pack.cover}
        lit={selected}
        locked={tag.kind === "price" || tag.kind === "locked" || tag.kind === "ask"}
        tilt
        delay={200 + index * 60}
        className="w-full"
      />
      <TagPill tag={tag} />
    </button>
  );
}

function TagPill({ tag }: { tag: Tag }) {
  const base = "inline-flex h-7 max-w-full items-center justify-center gap-1 truncate rounded-full px-2.5 text-xs font-black transition-transform group-hover:scale-105";
  switch (tag.kind) {
    case "playing":
      return <span className={cn(base, "bg-brand-yellow text-black")}><Check className="size-3.5" strokeWidth={3.25} aria-hidden="true" />{tag.label}</span>;
    case "price":
      return <span className={cn(base, "bg-white px-3 text-sm text-black tabular-nums")}>{tag.label}</span>;
    case "free":
      return <span className={cn(base, "bg-brand-green text-play-ink")}>{tag.label}</span>;
    case "yours":
    case "hostOwns":
      return <span className={cn(base, "bg-line/50 text-white ring-1 ring-line")}><Check className="size-3.5" strokeWidth={3} aria-hidden="true" />{tag.label}</span>;
    case "ask":
      return <span className={cn(base, "bg-transparent text-white ring-1 ring-line")}>{tag.label}</span>;
    case "asked":
      return <span className={cn(base, "bg-line/80 text-white")}><Check className="size-3.5" strokeWidth={3} aria-hidden="true" />{tag.label}</span>;
    case "locked":
      return <span className={cn(base, "bg-line/50 text-white/70")}><Lock className="size-3" strokeWidth={2.75} aria-hidden="true" />{tag.label}</span>;
    case "seats":
    case "full":
      return <span className={cn(base, "h-auto bg-transparent px-0 text-xs font-bold text-white/70")}>{tag.label}</span>;
  }
}

/** The host picks and buys; everyone else sees what plays and can ask the host for a pack. */
export function AuctionPacksPanel({ packs, bundle, playing, draft, chosen, canPick, unlocked, isHost, memberCount, asked, onSelect, onOpenPack, onOpenBundle, onAsk }: AuctionPacksPanelProps) {
  const { t } = useLocale();
  const device = useDeviceStore();
  const picks = isHost && canPick !== false;
  // The fallback playing in place of a pick the host may not use: picking it makes it the room's own pick.
  const pickable = (pack: AuctionFriendlyPack, tag: Tag) =>
    picks && (tag.kind === "free" || tag.kind === "yours" || tag.kind === "seats" || (tag.kind === "playing" && chosen !== undefined && pack.slug !== chosen));
  const anyPaid = packs.some((pack) => pack.paid);
  const tagOf = (pack: AuctionFriendlyPack): Tag => {
    if (pack.slug === playing) return { kind: "playing", label: t("auctionPacks.playing") };
    if (pack.maxPlayers < memberCount) return { kind: "full", label: t("auctionPacks.fits", { players: pack.maxPlayers }) };
    // With nothing for sale (paid packs off) "Free" says nothing: the table size does.
    if (!pack.paid) return anyPaid ? { kind: "free", label: t("auctionPacks.free") } : { kind: "seats", label: t("auctionPacks.fits", { players: pack.maxPlayers }) };
    if (unlocked.has(pack.slug)) return isHost ? { kind: "yours", label: t("auctionPacks.yours") } : { kind: "hostOwns", label: t("auctionPacks.hostOwns") };
    if (!pack.productSlug || (nativeStore && isHost && !device.price(pack.productSlug))) return { kind: "locked", label: t("auctionPacks.locked") };
    if (isHost) return { kind: "price", label: nativeStore ? device.price(pack.productSlug) ?? "—" : formatUsd(pack.priceCents) };
    return asked === pack.slug ? { kind: "asked", label: t("auctionPacks.asked") } : { kind: "ask", label: t("auctionPacks.askHost") };
  };
  const click = (pack: AuctionFriendlyPack, tag: Tag) => {
    if (tag.kind === "price") onOpenPack(pack.slug);
    else if (tag.kind === "ask") onAsk(pack.slug);
    else if (pickable(pack, tag)) onSelect(pack.slug);
  };
  const offeredBundle = isHost ? bundleWorthIt(packs, bundle, unlocked) : null;
  return (
    <section className="flex w-full min-w-0 flex-col gap-3" aria-label={t("auctionPacks.title")}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-xl font-black text-white">{t("auctionPacks.title")}</h3>
        <span className="text-xs font-bold text-white/70">{t("auctionPacks.packCount", { count: packs.length })}</span>
      </div>
      {offeredBundle && (!nativeStore || device.price(offeredBundle.productSlug)) && <BundleBanner packs={packs} bundle={offeredBundle} unlocked={unlocked} onOpen={onOpenBundle} />}
      {draft && <DraftTile packs={packs} on={draft === "on"} disabled={!picks || draft === "on"} memberCount={memberCount} onClick={() => onSelect(null)} />}
      <div className="grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4 sm:gap-x-3 xl:grid-cols-5">
        {packs.map((pack, index) => {
          const tag = tagOf(pack);
          const actionable = tag.kind === "price" || tag.kind === "ask" || pickable(pack, tag);
          return <PackTile key={pack.slug} pack={pack} tag={tag} index={index} selected={tag.kind === "playing"} disabled={!actionable} onClick={() => click(pack, tag)} />;
        })}
      </div>
    </section>
  );
}

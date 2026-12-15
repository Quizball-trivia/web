"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import type { AuctionFriendlyOptions, AuctionFriendlyPack } from "@/lib/queries/auctionFriendly.queries";
import { formatMoney } from "@/features/auction/data";
import { cn } from "@/lib/utils";

/**
 * A friendly Auction 2.0 room's table: the pack, what every manager starts with, the bid clock, and whether managers
 * are auctioned. Mirrors the backend's auction2FriendlyOptionsSchema (strict: these four keys and no others).
 */
export interface AuctionRoomOptionsValue {
  /** Null: the host has not chosen, so the server deals the first pack that seats the room. */
  pack: string | null;
  /** Millions. */
  budget: number;
  /** Seconds. */
  clock: number;
  managers: boolean;
}

/** The room's stored options as this game reads them; anything missing or no longer offered is the default. */
export function readAuctionRoomOptions(raw: Record<string, unknown> | null | undefined, catalog: AuctionFriendlyOptions): AuctionRoomOptionsValue {
  return {
    pack: typeof raw?.pack === "string" && raw.pack ? raw.pack : null,
    budget: catalog.budgets.find((value) => value === raw?.budget) ?? catalog.defaults.budget,
    clock: catalog.clocks.find((value) => value === raw?.clock) ?? catalog.defaults.clock,
    managers: typeof raw?.managers === "boolean" ? raw.managers : catalog.defaults.managers,
  };
}

/** What is sent to the room: always in this key order, so the same choice is the same string on both sides. */
export function writeAuctionRoomOptions(value: AuctionRoomOptionsValue): Record<string, unknown> {
  return { ...(value.pack ? { pack: value.pack } : {}), budget: value.budget, clock: value.clock, managers: value.managers };
}

/** The first pack that can seat this many: what the server deals when the host's pack cannot (or none was chosen). */
export function auctionPackFor(packs: readonly AuctionFriendlyPack[], memberCount: number): AuctionFriendlyPack | null {
  return packs.find((pack) => pack.maxPlayers >= memberCount) ?? null;
}

/**
 * The pack the room will be dealt as things stand, and whether that is not the one the host chose (the room grew
 * past it, or it is gone).
 */
export function auctionPackInPlay(packs: readonly AuctionFriendlyPack[], chosenSlug: string | null, memberCount: number): {
  chosen: AuctionFriendlyPack | null;
  played: AuctionFriendlyPack | null;
  replaced: boolean;
} {
  const chosen = packs.find((pack) => pack.slug === chosenSlug) ?? null;
  const fits = chosen !== null && chosen.maxPlayers >= memberCount;
  const played = fits ? chosen : auctionPackFor(packs, memberCount);
  return { chosen, played, replaced: chosen !== null && !fits };
}

const chip = (selected: boolean, canEdit: boolean) => cn(
  "min-h-9 rounded-full px-3 text-xs font-bold transition-colors",
  selected ? "bg-brand-blue text-white" : "bg-white/[0.07] text-white/75",
  canEdit && !selected && "hover:bg-white/[0.12]",
  !canEdit && !selected && "opacity-45",
);
const LEGEND = "mb-1.5 text-[11px] font-bold uppercase tracking-wide text-white/55";

/** Read in event handlers and effects only (never while rendering). */
const wallClock = () => Date.now();
const keyOf = (o: AuctionRoomOptionsValue) => `${o.pack ?? ""}:${o.budget}:${o.clock}:${o.managers ? 1 : 0}`;

/** The host picks; everyone else sees what was picked. */
export function AuctionRoomOptions({ compact, options, catalog, memberCount, canEdit, onChange }: {
  compact?: boolean;
  options: Record<string, unknown> | null;
  /** What the server offers (`GET /auction/friendly-options`). */
  catalog: AuctionFriendlyOptions;
  /** People in the room now: a pack that cannot seat them cannot be chosen. */
  memberCount: number;
  canEdit: boolean;
  onChange: (options: Record<string, unknown>) => void;
}) {
  const { t, locale } = useLocale();
  const [showAll,setShowAll] = useState(false);
  const current = readAuctionRoomOptions(options, catalog);
  // The host's latest choice, ahead of the server's echo: a second choice made before the first comes back builds
  // on it (pack, then budget) instead of undoing it.
  const latest = useRef(current);
  /** The choice sent last and not echoed yet: echoes of older choices arriving meanwhile do not overwrite it. */
  const awaiting = useRef<{ key: string; since: number } | null>(null);
  const echoed = keyOf(current);
  useEffect(() => {
    const waiting = awaiting.current;
    // Taken from the server when nothing is outstanding, when this is the echo waited for, or when that echo never
    // came (refused, connection lost).
    if (waiting && waiting.key !== echoed && wallClock() - waiting.since < 4_000) return;
    awaiting.current = null;
    latest.current = readAuctionRoomOptions(options, catalog);
  }, [echoed]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (change: Partial<AuctionRoomOptionsValue>) => {
    if (!canEdit) return;
    if (awaiting.current && wallClock() - awaiting.current.since >= 4_000) {
      awaiting.current = null;
      latest.current = current;
    }
    const next = { ...latest.current, ...change };
    latest.current = next;
    awaiting.current = { key: keyOf(next), since: wallClock() };
    onChange(writeAuctionRoomOptions(next));
  };

  const titleOf = (pack: AuctionFriendlyPack) => pack.title[locale] ?? pack.title.en ?? pack.slug;
  const { chosen, played, replaced } = auctionPackInPlay(catalog.packs, current.pack, memberCount);
  const chips = <T extends number | boolean>(legend: MessageKey, field: "budget" | "clock" | "managers", values: readonly T[], label: (value: T) => string) => (
    <fieldset disabled={!canEdit} className="min-w-0">
      <legend className={LEGEND}>{t(legend)}</legend>
      <div className="flex flex-wrap gap-1.5">
        {values.map((value) => (
          <button key={String(value)} type="button" aria-pressed={current[field] === value} data-auction-option={`${field}:${value}`}
            onClick={() => set({ [field]: value } as Partial<AuctionRoomOptionsValue>)} className={chip(current[field] === value, canEdit)}>
            {label(value)}
          </button>
        ))}
      </div>
    </fieldset>
  );
  const firstFour = catalog.packs.slice(0, 4);
  const packs = !compact || showAll ? catalog.packs
    : played && !firstFour.includes(played) ? [...firstFour.slice(0, 3), played] : firstFour;
  return (
    <div className="mt-1 flex w-full flex-col gap-3 text-left">
      {catalog.packs.length > 0 && (
        <fieldset disabled={!canEdit} className="min-w-0">
          <legend className={LEGEND}>{t("friend.auctionOptionPack")}</legend>
          <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {packs.map((pack) => {
              // What the room plays is marked: the host's pack, or the one dealt while none is chosen.
              const selected = played?.slug === pack.slug;
              const tooSmall = pack.maxPlayers < memberCount;
              return (
                <button
                  key={pack.slug}
                  type="button"
                  aria-pressed={selected}
                  // Never a pack the server would swap out at the start.
                  disabled={!canEdit || tooSmall}
                  data-auction-option={`pack:${pack.slug}`}
                  title={tooSmall ? t("friend.auctionPackTooSmall", { players: pack.maxPlayers, count: memberCount }) : undefined}
                  onClick={() => set({ pack: pack.slug })}
                  className={cn(
                    "flex min-h-11 w-full flex-col items-start justify-center gap-0.5 rounded-xl px-3 py-2 text-left transition-colors",
                    selected ? "bg-brand-blue text-white" : "bg-white/[0.07] text-white/80",
                    canEdit && !selected && !tooSmall && "hover:bg-white/[0.12]",
                    (tooSmall || (!canEdit && !selected)) && "opacity-45",
                    tooSmall && "cursor-not-allowed",
                  )}
                >
                  <span className="min-w-0 text-xs font-bold">{titleOf(pack)}</span>
                  <span className={cn("shrink-0 text-right text-[11px] font-semibold tabular-nums", selected ? "text-white/85" : "text-white/55")}>
                    {tooSmall
                      ? t("friend.auctionPackTooSmall", { players: pack.maxPlayers, count: memberCount })
                      : t("friend.auctionPackMeta", { cards: pack.cards, players: pack.maxPlayers })}
                  </span>
                </button>
              );
            })}
          </div>
          {compact && catalog.packs.length > 4 && (
            <button type="button" data-more="" aria-expanded={showAll} onClick={()=>setShowAll(!showAll)}>
              {showAll ? t("friend.gridFewer") : t("friend.gridPacks", { count: catalog.packs.length })}
            </button>
          )}
          {replaced && chosen && (
            <p role="alert" className="mt-1.5 rounded-lg bg-brand-yellow/15 px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-brand-yellow">
              {played
                ? t("friend.auctionPackWarning", { pack: titleOf(chosen), players: chosen.maxPlayers, count: memberCount, fallback: titleOf(played) })
                : t("friend.auctionNoPackWarning", { count: memberCount })}
            </p>
          )}
          {!chosen && !played && (
            <p role="alert" className="mt-1.5 rounded-lg bg-brand-yellow/15 px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-brand-yellow">
              {t("friend.auctionNoPackWarning", { count: memberCount })}
            </p>
          )}
        </fieldset>
      )}
      {chips("friend.auctionOptionBudget", "budget", catalog.budgets, (value) => formatMoney(value * 1_000_000))}
      {chips("friend.auctionOptionClock", "clock", catalog.clocks, (value) => t("friend.gridTurnSeconds", { n: value }))}
      {chips("friend.auctionOptionManagers", "managers", [true, false] as const, (value) => t(value ? "friend.auctionManagersOn" : "friend.auctionManagersOff"))}
      {!canEdit && <p className="text-[11px] text-white/50">{t("friend.roomOptionsHostOnly")}</p>}
    </div>
  );
}

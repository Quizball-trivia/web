"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { useAuctionFriendlyOptions, type AuctionFriendlyOptions } from "@/lib/queries/auctionFriendly.queries";
import { formatMoney } from "@/features/auction/data";
import { AuctionRoomPacks } from "@/features/auction-packs/AuctionRoomPacks";
import { packDraftPossible, packInPlay, packTitle } from "@/features/auction-packs/packs";
import { cn } from "@/lib/utils";

/**
 * A friendly Auction 2.0 room's table: the pack, what every manager starts with, the bid clock, whether managers
 * are auctioned, and the tournament after it (one round or home and away; semi-finals or straight to the final).
 * Untouched it plays the ranked rules; the host changes what they like. Mirrors the backend's auction2FriendlyOptionsSchema (strict: these keys and no others).
 */
export interface AuctionRoomOptionsValue {
  /** Null: the host has not chosen, so the table blocks packs in turns (an older server: the first pack that seats the room). */
  pack: string | null;
  /** Millions. */
  budget: number;
  /** Seconds. */
  clock: number;
  managers: boolean;
  /** Silent auctions in the match (two), as in ranked. */
  silent: boolean;
  /** The January transfer window: money left over pays for a signing between the two rounds. Ranked has none. */
  transfers: boolean;
  /** Null: not chosen, the table's default when the match starts (home and away up to six players). */
  rounds: 1 | 2 | null;
  /** Null: not chosen, the table's default (semi-finals for five or six players). */
  knockout: "final" | "semis" | null;
}

/** The format a table of this size plays when nothing is chosen (the backend's auction2DefaultFormat). */
export function defaultAuctionFormat(players: number): { rounds: 1 | 2; knockout: "final" | "semis" } {
  return { rounds: players <= 6 ? 2 : 1, knockout: players >= 5 && players <= 6 ? "semis" : "final" };
}

/** The room's stored options as this game reads them; anything missing or no longer offered is the default. */
export function readAuctionRoomOptions(raw: Record<string, unknown> | null | undefined, catalog: AuctionFriendlyOptions): AuctionRoomOptionsValue {
  return {
    pack: typeof raw?.pack === "string" && raw.pack ? raw.pack : null,
    budget: catalog.budgets.find((value) => value === raw?.budget) ?? catalog.defaults.budget,
    clock: catalog.clocks.find((value) => value === raw?.clock) ?? catalog.defaults.clock,
    managers: typeof raw?.managers === "boolean" ? raw.managers : catalog.defaults.managers,
    silent: typeof raw?.silent === "boolean" ? raw.silent : catalog.defaults.silent ?? false,
    transfers: typeof raw?.transfers === "boolean" ? raw.transfers : catalog.defaults.transfers ?? false,
    rounds: raw?.rounds === 1 || raw?.rounds === 2 ? raw.rounds : null,
    knockout: raw?.knockout === "final" || raw?.knockout === "semis" ? raw.knockout : null,
  };
}

/**
 * What is sent to the room: always in this key order, so the same choice is the same string on both sides. A key the
 * server does not know would be refused with the whole choice, so those are sent only to a server that names them.
 */
export function writeAuctionRoomOptions(value: AuctionRoomOptionsValue, catalog: Pick<AuctionFriendlyOptions, "defaults">): Record<string, unknown> {
  return {
    ...(value.pack ? { pack: value.pack } : {}), budget: value.budget, clock: value.clock, managers: value.managers,
    ...(catalog.defaults.silent !== undefined ? { silent: value.silent } : {}),
    ...(catalog.defaults.transfers !== undefined ? { transfers: value.transfers } : {}),
    ...(value.rounds ? { rounds: value.rounds } : {}), ...(value.knockout ? { knockout: value.knockout } : {}),
  };
}

/** The January window comes between the two rounds: a league played once has no place for it. */
const windowPossible = (value: AuctionRoomOptionsValue, memberCount: number) => (value.rounds ?? defaultAuctionFormat(Math.max(2, memberCount)).rounds) === 2;

/** What the host has set apart from the ranked rules is nothing: the room plays them as they are. */
export function playsRankedRules(value: AuctionRoomOptionsValue, catalog: AuctionFriendlyOptions, memberCount: number): boolean {
  const { defaults } = catalog;
  const format = defaultAuctionFormat(Math.max(2, memberCount));
  return value.pack === null && value.budget === defaults.budget && value.clock === defaults.clock && value.managers === defaults.managers
    && value.silent === (defaults.silent ?? false) && (value.transfers && windowPossible(value, memberCount)) === (defaults.transfers ?? false)
    && (value.rounds ?? format.rounds) === format.rounds && (memberCount < 4 || (value.knockout ?? format.knockout) === format.knockout);
}

const chip = (selected: boolean, canEdit: boolean) => cn(
  "min-h-9 rounded-full px-3 text-xs font-bold transition-colors",
  selected ? "bg-white text-black" : "bg-line/50 text-white/70",
  canEdit && !selected && "hover:bg-line/50",
  !canEdit && !selected && "opacity-45",
);
const LEGEND = "mb-1.5 text-xs font-bold text-white/70";

/** Read in event handlers and effects only (never while rendering). */
const wallClock = () => Date.now();
const keyOf = (o: AuctionRoomOptionsValue) => `${o.pack ?? ""}:${o.budget}:${o.clock}:${o.managers ? 1 : 0}:${o.silent ? 1 : 0}:${o.transfers ? 1 : 0}:${o.rounds ?? ""}:${o.knockout ?? ""}`;

/** The host picks; everyone else sees what was picked. */
export function AuctionRoomOptions({ lobbyId = null, hostUserId = null, options, catalog, unlocked, memberCount, canEdit, isHost = canEdit, onChange }: {
  lobbyId?: string | null;
  /** Who hosts the room now: a member's ask for a pack goes to that host. */
  hostUserId?: string | null;
  options: Record<string, unknown> | null;
  /** The paid packs the room's host holds (the room's state). */
  unlocked?: readonly string[];
  /** What the server offers (`GET /auction/friendly-options`). */
  catalog: AuctionFriendlyOptions;
  /** People in the room now: a pack that cannot seat them cannot be chosen. */
  memberCount: number;
  canEdit: boolean;
  /** The host (may be unable to edit right now, e.g. everyone is ready): buys packs, is never asked for one. */
  isHost?: boolean;
  onChange: (options: Record<string, unknown>) => void;
}) {
  const { t, locale } = useLocale();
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
    // A pick the host may not play (handed the room, or a refund) is not sent back with another change: the room
    // plays its fallback, which the server accepts.
    const pickedPack = catalog.packs.find((pack) => pack.slug === next.pack);
    if (!("pack" in change) && pickedPack?.paid && !new Set(unlocked ?? []).has(pickedPack.slug)) next.pack = null;
    latest.current = next;
    awaiting.current = { key: keyOf(next), since: wallClock() };
    onChange(writeAuctionRoomOptions(next, catalog));
  };

  const unlockedSet = new Set(unlocked ?? []);
  const chosen = catalog.packs.find((pack) => pack.slug === current.pack) ?? null;
  const played = packInPlay(catalog.packs, current.pack, unlockedSet, memberCount);
  // No pack of the host's: the table settles it by blocking, where the server does that and enough packs fit.
  const draft = catalog.defaults.draft === true && packDraftPossible(catalog.packs, unlockedSet, memberCount);
  const ranked = playsRankedRules(current, catalog, memberCount);
  const chosenLocked = chosen !== null && chosen.paid && !unlockedSet.has(chosen.slug);
  const chips = <T extends number | boolean>(legend: MessageKey, field: "budget" | "clock" | "managers" | "silent", values: readonly T[], label: (value: T) => string, note?: MessageKey) => (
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
      {note && <p className="mt-1.5 text-xs leading-snug text-white/70">{t(note)}</p>}
    </fieldset>
  );
  return (
    <div className="mt-1 flex w-full flex-col gap-3 text-left">
      {catalog.defaults.draft && (
        <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border-2 border-line px-3 py-1.5" data-auction-rules={ranked ? "ranked" : "own"}>
          <span className="text-sm font-bold text-white">{t(ranked ? "friend.auctionRulesRanked" : "friend.auctionRulesOwn")}</span>
          {!ranked && canEdit && (
            <button type="button" className="min-h-9 shrink-0 text-xs font-bold text-brand-yellow underline underline-offset-4" data-auction-option="reset"
              onClick={() => set({ pack: null, budget: catalog.defaults.budget, clock: catalog.defaults.clock, managers: catalog.defaults.managers, silent: catalog.defaults.silent ?? false, transfers: catalog.defaults.transfers ?? false, rounds: null, knockout: null })}>
              {t("friend.auctionRulesReset")}
            </button>
          )}
        </div>
      )}
      {catalog.enabled && catalog.packs.length === 0 && <EmptyCatalog count={memberCount} />}
      {catalog.packs.length > 0 && (
        <AuctionRoomPacks
          lobbyId={lobbyId}
          hostUserId={hostUserId}
          packs={catalog.packs}
          bundle={catalog.bundle}
          chosen={current.pack}
          unlocked={unlocked}
          memberCount={memberCount}
          isHost={isHost}
          canPick={canEdit}
          draft={catalog.defaults.draft === true}
          onSelect={(pack) => set({ pack })}
        />
      )}
      {chosen && played?.slug !== chosen.slug && (
        <p role="alert" className="rounded-lg bg-brand-yellow/15 px-2.5 py-1.5 text-xs font-semibold leading-snug text-brand-yellow">
          {!played
            ? t("friend.auctionNoPackWarning", { count: memberCount })
            : chosenLocked
              ? t("auctionPacks.lockedStart", { fallback: packTitle(played, locale) })
              : t("friend.auctionPackWarning", { pack: packTitle(chosen, locale), players: chosen.maxPlayers, count: memberCount, fallback: packTitle(played, locale) })}
        </p>
      )}
      {catalog.packs.length > 0 && !chosen && !played && !draft && (
        <p role="alert" className="rounded-lg bg-brand-yellow/15 px-2.5 py-1.5 text-xs font-semibold leading-snug text-brand-yellow">
          {t("friend.auctionNoPackWarning", { count: memberCount })}
        </p>
      )}
      {chips("friend.auctionOptionBudget", "budget", catalog.budgets, (value) => formatMoney(value * 1_000_000))}
      {chips("friend.auctionOptionClock", "clock", catalog.clocks, (value) => t("friend.gridTurnSeconds", { n: value }), catalog.defaults.draft ? "friend.auctionClockNote" : undefined)}
      {chips("friend.auctionOptionManagers", "managers", [true, false] as const, (value) => t(value ? "friend.auctionManagersOn" : "friend.auctionManagersOff"))}
      {/* Only on a server that knows it: an older one would refuse the whole choice. */}
      {catalog.defaults.silent !== undefined && chips("friend.auctionOptionSilent", "silent", [true, false] as const, (value) => t(value ? "friend.auctionSilentOn" : "friend.auctionSilentOff"))}
      <FormatChips current={current} memberCount={memberCount} canEdit={canEdit} transfers={catalog.defaults.transfers !== undefined} onPick={set} />
      {!canEdit && <p className="text-xs text-white/70">{t("friend.roomOptionsHostOnly")}</p>}
    </div>
  );
}

/** The tournament after the auction: what the host chose, else what this many players play by default. */
function FormatChips({ current, memberCount, canEdit, transfers, onPick }: {
  current: AuctionRoomOptionsValue; memberCount: number; canEdit: boolean; /** The server lets the host choose the January window. */ transfers: boolean; onPick: (change: Partial<AuctionRoomOptionsValue>) => void;
}) {
  const { t } = useLocale();
  const fallback = defaultAuctionFormat(memberCount);
  const windowFits = windowPossible(current, memberCount);
  const rounds = current.rounds ?? fallback.rounds;
  // Semi-finals need four players: below that the final is all there is.
  const semisPossible = memberCount >= 4;
  const knockout = semisPossible ? current.knockout ?? fallback.knockout : "final";
  const group = <T extends string | number | boolean>(legend: MessageKey, field: "rounds" | "knockout" | "transfers", values: ReadonlyArray<{ value: T; label: string; disabled?: boolean }>, selected: T) => (
    <fieldset disabled={!canEdit} className="min-w-0">
      <legend className={LEGEND}>{t(legend)}</legend>
      <div className="flex flex-wrap gap-1.5">
        {values.map(({ value, label, disabled }) => (
          <button key={String(value)} type="button" aria-pressed={selected === value} data-auction-option={`${field}:${value}`} disabled={disabled}
            onClick={() => onPick({ [field]: value } as Partial<AuctionRoomOptionsValue>)} className={cn(chip(selected === value, canEdit), disabled && "opacity-35")}>
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <>
      {group("friend.auctionOptionRounds", "rounds", [{ value: 1, label: t("friend.auctionRoundsOne") }, { value: 2, label: t("friend.auctionRoundsTwo") }], rounds)}
      {group("friend.auctionOptionKnockout", "knockout", [
        { value: "final", label: t("friend.auctionKnockoutFinal") },
        { value: "semis", label: t("friend.auctionKnockoutSemis"), disabled: !semisPossible },
      ], knockout)}
      {transfers && group("friend.auctionOptionTransfers", "transfers", [
        { value: false, label: t("friend.auctionSilentOff") },
        { value: true, label: t("friend.auctionTransfersOn"), disabled: !windowFits },
      ], current.transfers && windowFits)}
      {transfers && <p className="-mt-1.5 text-xs leading-snug text-white/70">{t(windowFits ? "friend.auctionTransfersNote" : "friend.auctionTransfersNeedsTwo")}</p>}
    </>
  );
}

function EmptyCatalog({ count }: { count: number }) {
  const { t } = useLocale();
  const { isFetching, refetch } = useAuctionFriendlyOptions(false);
  return (
    <div role="alert" className="flex items-center gap-2 rounded-lg bg-brand-yellow/15 px-3 text-xs text-brand-yellow">
      <span className="flex-1">{t("friend.auctionNoPackWarning", { count })}</span>
      <button className="min-h-11 font-bold underline" disabled={isFetching} onClick={() => void refetch()} type="button">
        {t("friend.retry")}
      </button>
    </div>
  );
}

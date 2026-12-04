"use client";

import { useSyncExternalStore } from "react";

import { SEASON_3_ENABLED } from "@/lib/config";
import { readStandard } from "@/features/store/coins/CoinsSection";
import { useRealMoneyOffers, type RealMoneyOffer } from "@/features/store/coins/realMoney";
import type { PassState } from "./pass";
import { useRoad, useRoadFixture } from "./useRoad";

/* ── a tiny store: the dev override and the moments the Road plays ────── */

export interface PassMoments {
  /** Dev (/dev pages only): force the pass state (no purchase). */
  forced: Exclude<PassState, "unavailable" | "refunded"> | null;
  /** The pass was just bought (or a dev replay): the big unlock, then the tile cascade. */
  unlock: number | null;
  /** The tile cascade after the unlock (its start time). */
  cascade: number | null;
  /** Levels just reached by playing: their tiles flip and a small card shows the reward. */
  levelUp: { levels: number[]; at: number } | null;
  /** The buy sheet is open (since), for the account that opened it (null: a guest); another account sees it closed. */
  sheet: { at: number; owner: string | null } | null;
}

let state: PassMoments = { forced: null, unlock: null, cascade: null, levelUp: null, sheet: null };
const listeners = new Set<() => void>();

export function setPassMoments(patch: Partial<PassMoments>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const SERVER: PassMoments = state;

export function usePassMoments(): PassMoments {
  return useSyncExternalStore(subscribe, () => state, () => SERVER);
}

/* ── the pass ──────────────────────────────────────────────────────────── */

/** A /dev preview's price (no offer behind it). */
export const PLACEHOLDER_PRICE_CENTS = 799;

export interface SeasonPass {
  state: PassState;
  offer: RealMoneyOffer | null;
  priceCents: number;
  loading: boolean;
  /** A /dev preview: no real offer behind it, paying is simulated. */
  dev: boolean;
}

const isPassOffer = (offer: RealMoneyOffer) => offer.quote.kind === "season_pass";

/**
 * The Season Pass for this member: owned as the server's Road says (`passOwned`), else on sale while the store offers
 * it. A guest sees it locked (buying asks them to sign in). On /dev pages its state can be forced.
 */
export function useSeasonPass(): SeasonPass {
  const dev = useRoadFixture();
  const { road, member } = useRoad();
  const moments = usePassMoments();
  const query = useRealMoneyOffers(SEASON_3_ENABLED && member && !dev, typeof window !== "undefined" && readStandard());
  const offer = dev ? null : query.data?.offers.find(isPassOffer) ?? null;
  if (dev) {
    return { state: moments.forced ?? (road?.passOwned ? "owned" : "locked"), offer: null, priceCents: PLACEHOLDER_PRICE_CENTS, loading: false, dev: true };
  }
  const state: PassState = !member
    ? "locked"
    : road?.passOwned
      ? "owned"
      : !offer
        ? "unavailable"
        : offer.claimRefunded
          ? "refunded"
          : offer.claimed
            ? "owned"
            : "locked";
  return { state, offer, priceCents: offer?.quote.priceCents ?? PLACEHOLDER_PRICE_CENTS, loading: member && query.isLoading, dev: false };
}

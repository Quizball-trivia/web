"use client";

import { useSyncExternalStore } from "react";

import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { readStandard } from "@/features/store/coins/CoinsSection";
import { useRealMoneyOffers, type RealMoneyOffer } from "@/features/store/coins/realMoney";
import type { PassState } from "./pass";

/** Dev builds only: the pass state and its moments can be forced to watch them (?state=, the dev panel). */
export const PASS_DEV = process.env.NODE_ENV !== "production";

/* ── a tiny store: the dev override and the moments the Road plays ────── */

export interface PassMoments {
  /** Dev: force the pass state (no purchase). */
  forced: Exclude<PassState, "unavailable" | "refunded"> | null;
  /** The pass was just bought (or a dev replay): the big unlock, then the tile cascade. */
  unlock: number | null;
  /** The tile cascade after the unlock (its start time). */
  cascade: number | null;
  /** Levels just reached by playing: their tiles flip and a small card shows the reward. */
  levelUp: { levels: number[]; at: number } | null;
  /** The buy sheet is open (since). */
  sheet: number | null;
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

/** Shown until the offer loads, and in a dev preview without one (the Season Set's numbers: the price is a placeholder). */
export const PLACEHOLDER_PRICE_CENTS = 799;

export interface SeasonPass {
  state: PassState;
  offer: RealMoneyOffer | null;
  priceCents: number;
  loading: boolean;
  /** Dev-forced state: no real offer behind it. */
  forced: boolean;
}

const isPassOffer = (offer: RealMoneyOffer) => offer.quote.kind === "season_pass";

export function useSeasonPass(): SeasonPass {
  const member = useAuthStore((s) => s.status === "authenticated");
  const moments = usePassMoments();
  const query = useRealMoneyOffers(SEASON_3_ENABLED && member, typeof window !== "undefined" && readStandard());
  const offer = query.data?.offers.find(isPassOffer) ?? null;
  // A guest sees the pass locked (buying asks them to sign in); a member sees it only while it is on sale to them.
  const real: PassState = !member ? "locked" : !offer ? "unavailable" : offer.claimRefunded ? "refunded" : offer.claimed ? "owned" : "locked";
  const forced = PASS_DEV && moments.forced !== null;
  return {
    state: forced ? moments.forced! : real,
    offer,
    priceCents: offer?.quote.priceCents ?? PLACEHOLDER_PRICE_CENTS,
    loading: member && query.isLoading,
    forced,
  };
}

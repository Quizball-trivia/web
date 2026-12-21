"use client";

import { useSyncExternalStore } from "react";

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

// Only the Road can offer a pass. A Premium subscription never changes its ownership.
export function useSeasonPass() {
  const dev = useRoadFixture();
  const { road, loading } = useRoad();
  const { forced } = usePassMoments();
  // Inventory can also be complete through free levels or previous grants.
  const allHeld = !!road?.passItems.length && road.passItems.every(({ entry }) =>
    dev ? entry.server.state !== "locked" : !!entry.server.equip
  );
  const offer = allHeld ? undefined : dev ? { slug: "s3_season_pass", price: 10000 } : road?.coinPass;
  const state: PassState = dev && forced ? forced : road?.passOwned ? "owned" : offer ? "locked" : "unavailable";
  return { state, offer, loading, dev, allHeld };
}

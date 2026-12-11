"use client";

import { useSyncExternalStore } from "react";

import { HELPLINES, type HelplineId } from "./helplineDefs";

/* Prototype wallet + helpline bag, shared by /dev/store-new and /dev/helplines through localStorage. Prices follow
   docs/season3/ECONOMY.md v3 (still to be confirmed). */

export const SINGLE_PRICE = Object.fromEntries(HELPLINES.map((h) => [h.id, h.coins])) as Record<HelplineId, number>;

export interface HelplinePack {
  id: string;
  name: string;
  tagline: string;
  price: number;
  contents: Partial<Record<HelplineId, number>>;
  colors: [string, string];
}

export const PACKS: HelplinePack[] = [
  { id: "starter", name: "Starter Pack", tagline: "One of each", price: 1500, contents: { fifty: 1, fans: 1, freeze: 1, second: 1, swap: 1, noise: 1, shuffle: 1, fog: 1 }, colors: ["#1645FF", "#0b1a52"] },
  { id: "matchday", name: "Matchday Pack", tagline: "Two of each", price: 2700, contents: { fifty: 2, fans: 2, freeze: 2, second: 2, swap: 2, noise: 2, shuffle: 2, fog: 2 }, colors: ["#2fd27a", "#0b4a2a"] },
  { id: "mind-games", name: "Mind Games", tagline: "Get in their head", price: 1800, contents: { noise: 3, shuffle: 3, fog: 3 }, colors: ["#ff5a5a", "#5a0f18"] },
  { id: "safe-hands", name: "Safe Hands", tagline: "Never get caught out", price: 1500, contents: { fifty: 2, fans: 2, freeze: 2, second: 2 }, colors: ["#5cc8ff", "#0b3a5a"] },
];

export const packCount = (pack: HelplinePack) => Object.values(pack.contents).reduce((a, b) => a + (b ?? 0), 0);
export const packWorth = (pack: HelplinePack) =>
  (Object.entries(pack.contents) as [HelplineId, number][]).reduce((sum, [id, n]) => sum + SINGLE_PRICE[id] * n, 0);

export interface BagState {
  coins: number;
  owned: Record<HelplineId, number>;
}

const KEY = "qb.proto.helplineBag.v2";
const START: BagState = { coins: 5000, owned: { fifty: 1, fans: 1, freeze: 0, second: 0, swap: 0, noise: 1, shuffle: 0, fog: 0 } };

let state: BagState = START;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BagState;
      if (typeof parsed.coins === "number" && parsed.owned) state = { coins: parsed.coins, owned: { ...START.owned, ...parsed.owned } };
    }
  } catch {
    // Private mode or blocked storage: the bag lives in memory only.
  }
}

function commit(next: BagState) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Memory only.
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    loaded = false;
    load();
    fn();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

function snapshot() {
  load();
  return state;
}

export function useHelplineBag(): BagState {
  return useSyncExternalStore(subscribe, snapshot, () => START);
}

export const bag = {
  buySingle(id: HelplineId): boolean {
    const price = SINGLE_PRICE[id];
    if (state.coins < price) return false;
    commit({ coins: state.coins - price, owned: { ...state.owned, [id]: state.owned[id] + 1 } });
    return true;
  },
  buyPack(pack: HelplinePack): boolean {
    if (state.coins < pack.price) return false;
    const owned = { ...state.owned };
    for (const [id, n] of Object.entries(pack.contents) as [HelplineId, number][]) owned[id] += n;
    commit({ coins: state.coins - pack.price, owned });
    return true;
  },
  /** Coins for something else sold beside helplines (the locker's balls and celebrations). */
  spend(amount: number): boolean {
    // Re-read first: another tab may have spent since this one last looked.
    loaded = false;
    load();
    if (state.coins < amount) return false;
    commit({ ...state, coins: state.coins - amount });
    return true;
  },
  useOne(id: HelplineId): boolean {
    if (state.owned[id] < 1) return false;
    commit({ ...state, owned: { ...state.owned, [id]: state.owned[id] - 1 } });
    return true;
  },
  /** Prototype only: test coins, to try the dearer items. */
  grant(amount: number) {
    loaded = false;
    load();
    commit({ ...state, coins: state.coins + amount });
  },
  reset() {
    commit({ ...START, owned: { ...START.owned } });
  },
};

export const ALL_IDS = HELPLINES.map((h) => h.id);

"use client";

import { useSyncExternalStore } from "react";

export interface BagState {
  coins: number;
}

const KEY = "qb.proto.prototypeWallet.v2";
const START: BagState = { coins: 5000 };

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
      if (typeof parsed.coins === "number") state = { coins: parsed.coins };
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

export function usePrototypeWallet(): BagState {
  return useSyncExternalStore(subscribe, snapshot, () => START);
}

export const bag = {
  spend(amount: number): boolean {
    // Re-read first: another tab may have spent since this one last looked.
    loaded = false;
    load();
    if (state.coins < amount) return false;
    commit({ ...state, coins: state.coins - amount });
    return true;
  },
  /** Prototype only: test coins, to try the dearer items. */
  grant(amount: number) {
    loaded = false;
    load();
    commit({ ...state, coins: state.coins + amount });
  },
  reset() {
    commit({ ...START });
  },
};

"use client";

import { useSyncExternalStore } from "react";

import { useAuthStore } from "@/stores/auth.store";

const KEY = "qb.starGoal.";
/** Where storage is blocked the goal lasts for this visit. */
const visit = new Map<string, string | null>();
const listeners = new Set<() => void>();

const read = (userId: string): string | null => {
  const here = visit.get(userId);
  if (here !== undefined) return here;
  try {
    return localStorage.getItem(KEY + userId);
  } catch {
    return null;
  }
};

/** The star outfit a player saves coins for, on this device; null: none. */
export function writeStarGoal(userId: string, packId: string | null): void {
  try {
    if (packId) localStorage.setItem(KEY + userId, packId);
    else localStorage.removeItem(KEY + userId);
    visit.delete(userId);
  } catch {
    visit.set(userId, packId);
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (changed: () => void) => {
  listeners.add(changed);
  window.addEventListener("storage", changed);
  return () => {
    listeners.delete(changed);
    window.removeEventListener("storage", changed);
  };
};

/** The pack id of the signed-in player's goal. */
export function useStarGoal(): string | null {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  return useSyncExternalStore(subscribe, () => (userId ? read(userId) : null), () => null);
}

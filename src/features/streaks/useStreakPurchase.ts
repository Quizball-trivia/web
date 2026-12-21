"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useAuthStore } from "@/stores/auth.store";
import { REWARDS_QUERY_KEY, rewardsQueryKey } from "@/features/rewards/useRewards";
import { StreakPurchaseError, buyStreakFreeze, repairStreak, type RewardsState, type StreakState } from "@/features/rewards/rewards.api";
import { newRequestId } from "./streakMoments";

const INTENT_PREFIX = "qb.streak.intent.";
const memoryIntents = new Map<string, string>();

/**
 * One request id per purchase intent, per account and action (`freeze`, `repair:<lostDay>`), kept in session storage
 * until a reply settles that id: a lost response, a reload or a retry turned away before the purchase ran reuses it,
 * so the server charges once.
 */
export function streakIntent(account: string, action: string): string {
  const key = `${INTENT_PREFIX}${account}.${action}`;
  const id = readStorage(key) ?? memoryIntents.get(key) ?? newRequestId();
  memoryIntents.set(key, id);
  try {
    window.sessionStorage.setItem(key, id);
  } catch {
    // Storage unavailable (private mode): the in-memory copy still covers a remount.
  }
  return id;
}

function readStorage(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Forgets the intent only if it still holds `requestId`: an older reply never erases a newer intent. */
export function clearStreakIntent(account: string, action: string, requestId: string): void {
  const key = `${INTENT_PREFIX}${account}.${action}`;
  if (memoryIntents.get(key) === requestId) memoryIntents.delete(key);
  try {
    if (window.sessionStorage.getItem(key) === requestId) window.sessionStorage.removeItem(key);
  } catch {
    // Storage unavailable: the in-memory copy is already gone.
  }
}

/** Account + action pairs with a purchase on the wire (across every mounted copy of the hook). */
const inFlight = new Set<string>();
const signedInAccount = () => {
  const st = useAuthStore.getState();
  return st.status === "authenticated" ? st.user?.id : undefined;
};

/**
 * Refusals the purchase itself returns after it looked the id up (or that the same body always gets): the id was
 * never charged. Anything else (no reply, 5xx, 401, 408, 429, account_mismatch, a 404 from a switched-off route…) may have come before
 * the purchase saw this id, so the id is kept.
 */
const SETTLING_CODES: ReadonlySet<string> = new Set(["not_enough_coins", "freezes_full", "not_repairable", "VALIDATION_ERROR"]);
const settles = (error: unknown) =>
  error instanceof StreakPurchaseError && error.status >= 400 && error.status < 500 && SETTLING_CODES.has(error.code);

/**
 * Buy a freeze / repair the streak for `owner`, the account whose offer the confirmation was opened on; the rewards state
 * and wallet refreshed after. Nothing is sent once another account (or nobody) is signed in.
 */
export function useStreakPurchase() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<"freeze" | "repair" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = (owner: string, state: StreakState) => {
    queryClient.setQueryData<RewardsState | null>(rewardsQueryKey(owner), (old) => (old ? { ...old, streak: { ...old.streak, ...state } } : old));
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
    void queryClient.invalidateQueries({ queryKey: REWARDS_QUERY_KEY });
    if (state.rule === "sky_shot") void queryClient.invalidateQueries({ queryKey: ["sky-shot", "streak", owner] });
  };

  const run = async (
    kind: "freeze" | "repair",
    action: string,
    owner: string | undefined,
    call: (requestId: string, owner: string) => Promise<{ state: StreakState }>,
  ): Promise<boolean> => {
    setError(null);
    if (!owner) {
      setError("signed_out");
      return false;
    }
    if (signedInAccount() !== owner) {
      setError("session_changed");
      return false;
    }
    const slot = `${owner}.${action}`;
    if (inFlight.has(slot)) return false;
    inFlight.add(slot);
    setPending(kind);
    let requestId: string | null = null;
    try {
      requestId = streakIntent(owner, action);
      // The server refuses (account_mismatch) if the session already belongs to another account: nothing is charged.
      const { state } = await call(requestId, owner);
      clearStreakIntent(owner, action, requestId);
      apply(owner, state);
      return true;
    } catch (e) {
      if (requestId && settles(e)) clearStreakIntent(owner, action, requestId);
      const code = e instanceof StreakPurchaseError ? e.code : "failed";
      setError(code === "account_mismatch" ? "session_changed" : code);
      return false;
    } finally {
      inFlight.delete(slot);
      setPending(null);
    }
  };

  return {
    pending,
    error,
    buyFreeze: (owner: string | undefined) => run("freeze", "freeze", owner, (id, account) => buyStreakFreeze(id, account)),
    repair: (lostDay: string, owner: string | undefined) =>
      run("repair", `repair:${lostDay}`, owner, (id, account) => repairStreak(id, lostDay, account)),
  };
}

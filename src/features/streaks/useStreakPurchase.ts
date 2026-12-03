"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/queryKeys";
import { REWARDS_QUERY_KEY } from "@/features/rewards/useRewards";
import { StreakPurchaseError, buyStreakFreeze, repairStreak, type RewardsState, type StreakState } from "@/features/rewards/rewards.api";
import { newRequestId } from "./streakMoments";

/** Buy a freeze / repair the streak: one request id per tap, the rewards state and wallet refreshed after. */
export function useStreakPurchase() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<"freeze" | "repair" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = (state: StreakState) => {
    queryClient.setQueryData<RewardsState | null>(REWARDS_QUERY_KEY, (old) => (old ? { ...old, streak: { ...old.streak, ...state } } : old));
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
    void queryClient.invalidateQueries({ queryKey: REWARDS_QUERY_KEY });
  };

  const run = async (kind: "freeze" | "repair", call: () => Promise<{ state: StreakState }>): Promise<boolean> => {
    setPending(kind);
    setError(null);
    try {
      apply((await call()).state);
      return true;
    } catch (e) {
      setError(e instanceof StreakPurchaseError ? e.code : "failed");
      return false;
    } finally {
      setPending(null);
    }
  };

  return {
    pending,
    error,
    buyFreeze: () => run("freeze", () => buyStreakFreeze(newRequestId())),
    repair: (lostDay: string) => run("repair", () => repairStreak(newRequestId(), lostDay)),
  };
}

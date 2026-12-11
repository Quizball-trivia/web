"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";
import { isSessionOwnerChange, resetAccountScope } from "@/lib/auth/accountScope";

/** Keeps this tab's cached data on the signed-in account when the account changes here or in another tab. */
export function AccountScopeSync() {
  const queryClient = useQueryClient();

  useEffect(
    () =>
      useAuthStore.subscribe((state, prev) => {
        const prevId = prev.user?.id ?? null;
        const nextId = state.user?.id ?? null;
        if (prevId === null || prevId === nextId) return;
        resetAccountScope(queryClient, nextId);
      }),
    [queryClient],
  );

  useEffect(() => {
    // Supabase only tells other tabs about changes its own client makes; a session written straight into storage
    // (or by a tab whose client has not started yet) would otherwise reach this tab late.
    const onStorage = (event: StorageEvent) => {
      if (!isSessionOwnerChange(event)) return;
      const { status } = useAuthStore.getState();
      if (status === "banned") return;
      if (event.key === null && status !== "authenticated") return;
      void useAuthStore.getState().bootstrap({ force: true });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return null;
}

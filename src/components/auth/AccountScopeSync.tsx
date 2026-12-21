"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getMe } from "@/lib/api/endpoints";
import { useAuthStore } from "@/stores/auth.store";
import { isSessionOwnerChange, resetAccountScope } from "@/lib/auth/accountScope";

// Only account data can change on another device. Leave active game, room,
// catalog and checkout queries alone when the player returns.
const accountGroups = new Set(["ranked", "rank", "season-road", "rewards", "profile-items", "profile-s3", "badges", "stickers"]);

function isAccountQuery([group, kind, detail]: readonly unknown[]) {
  if (group === "store") return kind === "wallet" || kind === "inventory";
  if (group === "auction") return kind === "packs" && detail === "mine";
  if (group === "zone-match") return kind === "locker";
  if (group === "sky-shot") return kind === "streak";
  return typeof group === "string" && accountGroups.has(group);
}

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

  useEffect(() => {
    let generation = 0;
    const resume = () => {
      const { status, user } = useAuthStore.getState();
      if (status !== "authenticated" || !user) return;
      const request = ++generation;
      void queryClient.invalidateQueries({ predicate: (query) => isAccountQuery(query.queryKey) });
      // The header and wardrobe use the session user directly. Never apply a
      // late response over a switch, sign-out or newer local edit.
      void getMe().then((fresh) => {
        const current = useAuthStore.getState();
        if (request === generation && current.status === "authenticated" && current.user === user && fresh.id === user.id) {
          current.setAuthenticated(fresh);
        }
      }).catch(() => {
        // Keep the current profile when returning offline.
      });
    };
    const visible = () => {
      if (document.visibilityState === "visible") resume();
    };
    // The native host signals once after refreshing its access token. A
    // WebView visibility change may arrive before that token is ready.
    const native = process.env.NEXT_PUBLIC_NATIVE_APP === "1";
    if (native) window.addEventListener("quizball-resume", resume);
    else document.addEventListener("visibilitychange", visible);
    return () => {
      generation++;
      window.removeEventListener("quizball-resume", resume);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [queryClient]);

  return null;
}

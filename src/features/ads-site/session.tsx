"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/api";
import { getSupabaseClient } from "@/lib/auth/supabase";
import { adsApi } from "./api/adsApi";
import { useAdsMemory } from "./context";
import type { AdvertiserAccount, AdvertiserSummary } from "./api/adsTypes";

export type AdsSessionStatus =
  /** Still finding out who this is. */
  | "loading"
  | "signed-out"
  /** Signed in, no ad account yet: the "Open your ad account" form. */
  | "needs-account"
  | "ready"
  /** Signed in, but the API did not answer. */
  | "error";

export type AdsSession = {
  status: AdsSessionStatus;
  user: { id: string; email: string } | null;
  advertisers: AdvertiserSummary[];
  /** The advertiser being worked in, with the caller's role and the wallet. */
  account: AdvertiserAccount | null;
  error: unknown;
  retry: () => void;
  selectAdvertiser: (id: string) => void;
  /** Re-reads the list of advertisers and the wallet (after a top-up, a submit, a new account). */
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SIGNED_OUT: AdsSession = {
  status: "signed-out", user: null, advertisers: [], account: null, error: null,
  retry: () => {}, selectAdvertiser: () => {}, refresh: async () => {}, signOut: async () => {},
};

/** Exported so a test can render any signed-in screen with a session of its choosing. */
export const AdsSessionContext = createContext<AdsSession>(SIGNED_OUT);
export const useAdsSession = () => useContext(AdsSessionContext);

const SELECTED_KEY = "qb-ads-advertiser";
const PROVISIONED_KEY = "qb-ads-user";
/** Who last used the ads manager in this browser, and since when: `{id, at}`. */
const LAST_USER_KEY = "qb-ads-last-user";

type AuthUser = { id: string; email: string };

/** The backend keeps its own user record; the player sign-in creates it with this same call. Once per browser. */
async function ensureBackendUser(userId: string) {
  try {
    if (window.localStorage.getItem(PROVISIONED_KEY) === userId) return;
    await api.GET("/api/v1/users/me");
    window.localStorage.setItem(PROVISIONED_KEY, userId);
  } catch {
    // The ads API answers for itself below; this call only makes sure the record exists.
  }
}

export function AdsSessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // undefined = not known yet
  const [authUser, setAuthUser] = useState<AuthUser | null | undefined>(undefined);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { forgetPerson } = useAdsMemory();

  useEffect(() => {
    let active = true;
    const apply = (user: { id: string; email?: string | null } | null | undefined) => {
      if (!active) return;
      setAuthUser((current) => {
        const next = user ? { id: user.id, email: user.email ?? "" } : null;
        return current && next && current.id === next.id && current.email === next.email ? current : next;
      });
    };
    try {
      const { auth } = getSupabaseClient();
      void auth.getSession().then(({ data }) => apply(data.session?.user), () => apply(null));
      const { data } = auth.onAuthStateChange((_event, session) => apply(session?.user));
      setSelectedId(window.localStorage.getItem(SELECTED_KEY));
      return () => { active = false; data.subscription.unsubscribe(); };
    } catch {
      // Sign-in is not configured in this environment: the public pages still work.
      apply(null);
      return () => { active = false; };
    }
  }, []);

  const userId = authUser?.id ?? null;

  // Someone else signs in on this browser: the last person's draft, chosen account and invite are not theirs.
  useEffect(() => {
    if (!userId) return;
    try {
      const last = JSON.parse(window.localStorage.getItem(LAST_USER_KEY) ?? "null") as { id?: string; at?: number } | null;
      if (last?.id === userId) return;
      if (last?.id) {
        window.localStorage.removeItem(SELECTED_KEY);
        setSelectedId(null);
        forgetPerson(last.at ?? Date.now());
      }
      window.localStorage.setItem(LAST_USER_KEY, JSON.stringify({ id: userId, at: Date.now() }));
    } catch {
      // Storage is blocked: nothing was kept, so there is nothing to clear.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the signed-in person changes
  }, [userId]);
  const me = useQuery({
    queryKey: ["ads", "me", userId],
    enabled: !!userId,
    queryFn: async () => {
      await ensureBackendUser(userId as string);
      return adsApi.me();
    },
  });

  const advertisers = useMemo(() => me.data?.advertisers ?? [], [me.data]);
  const currentId = advertisers.find((advertiser) => advertiser.id === selectedId)?.id ?? advertisers[0]?.id ?? null;

  const account = useQuery({
    queryKey: ["ads", "account", currentId],
    enabled: !!currentId,
    queryFn: () => adsApi.account(currentId as string),
  });

  const selectAdvertiser = useCallback((id: string) => {
    setSelectedId(id);
    try { window.localStorage.setItem(SELECTED_KEY, id); } catch { /* remembered for this visit only */ }
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["ads", "me"] }),
      queryClient.invalidateQueries({ queryKey: ["ads", "account"] }),
    ]);
  }, [queryClient]);

  const signOut = useCallback(async () => {
    try {
      await getSupabaseClient().auth.signOut({ scope: "local" });
    } finally {
      setAuthUser(null);
      setSelectedId(null);
      try { window.localStorage.removeItem(SELECTED_KEY); } catch { /* nothing kept */ }
      forgetPerson();
      queryClient.removeQueries({ queryKey: ["ads"] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- forgetPerson changes identity with every draft edit
  }, [queryClient]);

  const retry = useCallback(() => { void me.refetch(); void account.refetch(); }, [me, account]);

  const value = useMemo<AdsSession>(() => {
    const shared = { advertisers, retry, selectAdvertiser, refresh, signOut };
    if (authUser === undefined) return { ...shared, status: "loading", user: null, account: null, error: null };
    if (authUser === null) return { ...shared, status: "signed-out", user: null, account: null, error: null };
    const user = { id: authUser.id, email: me.data?.user.email || authUser.email };
    if (me.isError) return { ...shared, status: "error", user, account: null, error: me.error };
    if (!me.data) return { ...shared, status: "loading", user, account: null, error: null };
    if (!currentId) return { ...shared, status: "needs-account", user, account: null, error: null };
    if (account.isError && !account.data) return { ...shared, status: "error", user, account: null, error: account.error };
    if (!account.data) return { ...shared, status: "loading", user, account: null, error: null };
    return { ...shared, status: "ready", user, account: account.data, error: null };
  }, [authUser, me.data, me.isError, me.error, currentId, account.data, account.isError, account.error, advertisers, retry, selectAdvertiser, refresh, signOut]);

  return <AdsSessionContext.Provider value={value}>{children}</AdsSessionContext.Provider>;
}

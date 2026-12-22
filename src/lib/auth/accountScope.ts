import type { QueryClient, QueryState } from "@tanstack/react-query";
import { storage, STORAGE_KEYS } from "@/utils/storage";

type Identity = string | null;

const EMPTY_QUERY_STATE: QueryState<unknown, Error> = {
  data: undefined,
  dataUpdateCount: 0,
  dataUpdatedAt: 0,
  error: null,
  errorUpdateCount: 0,
  errorUpdatedAt: 0,
  fetchFailureCount: 0,
  fetchFailureReason: null,
  fetchMeta: null,
  isInvalidated: false,
  status: "pending",
  fetchStatus: "idle",
};

let lastResetFor: Identity | undefined;

/**
 * Forget everything the query cache holds for the previous account and load it again for `next`.
 *
 * Every query is reset, not a list of "account" keys: many keys (wallet, ranked profile, stats, notifications,
 * friends, objectives, daily completions) carry no account id, so no allowlist can be proven complete. Public
 * queries simply load once more on a rare event.
 *
 * Observed queries are emptied in place rather than removed: a removed query stays attached to its observer until
 * that component happens to re-render, so it would keep showing the old account. Cancelling drops any response
 * still in flight for the old account. The refetch waits one tick so components first move to their new keys
 * (keys that carry the old owner would otherwise be read again with the new session).
 */
export function resetAccountScope(queryClient: QueryClient, next: Identity): void {
  lastResetFor = next;
  // A balance fetched while the tab was between accounts may be saved under the wrong owner: drop the saved copy.
  storage.remove(STORAGE_KEYS.STORE_WALLET);
  const cache = queryClient.getQueryCache();
  for (const query of cache.getAll()) {
    if (query.getObserversCount() === 0) {
      cache.remove(query);
      continue;
    }
    void query.cancel({ silent: true });
    query.setState(EMPTY_QUERY_STATE);
  }
  queryClient.getMutationCache().clear();
  setTimeout(() => {
    void queryClient.refetchQueries({ type: "active" });
  }, 0);
}

/** For a second observer of the same switch (the realtime connection): skip a reset already done for `next`. */
export function resetAccountScopeOnce(queryClient: QueryClient, next: Identity): void {
  if (lastResetFor === next) {
    lastResetFor = undefined;
    return;
  }
  resetAccountScope(queryClient, next);
}

function isSupabaseSessionKey(key: string): boolean {
  return key.startsWith("sb-") && key.endsWith("-auth-token");
}

/** A sign-in saved on this device. Known at once, while the account itself is still being read. */
export function hasSavedSession(): boolean {
  try {
    const saved = window.localStorage;
    for (let i = 0; i < saved.length; i += 1) {
      const key = saved.key(i);
      if (key && isSupabaseSessionKey(key) && sessionSubject(saved.getItem(key))) return true;
    }
  } catch {
    // Storage is blocked: nothing can be saved.
  }
  return false;
}

function jwtSubject(token: unknown): string | null {
  if (typeof token !== "string") return null;
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const sub = (JSON.parse(json) as { sub?: unknown }).sub;
    return typeof sub === "string" ? sub : null;
  } catch {
    return null;
  }
}

function sessionSubject(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as { user?: { id?: unknown }; access_token?: unknown };
    return typeof session.user?.id === "string" ? session.user.id : jwtSubject(session.access_token);
  } catch {
    return null;
  }
}

/**
 * A `storage` event from another tab that changes who is signed in (sign-in as someone else, sign-out, or the whole
 * storage cleared). A token refresh for the same account is not a change.
 */
export function isSessionOwnerChange(event: Pick<StorageEvent, "key" | "oldValue" | "newValue">): boolean {
  if (event.key === null) return true;
  if (!isSupabaseSessionKey(event.key)) return false;
  return sessionSubject(event.oldValue) !== sessionSubject(event.newValue);
}

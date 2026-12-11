"use client";

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { fetchFavourites, PlayApiError, saveFavourites, type ServerFavourites } from "./playApi";

/** The pinned games of this browser: a guest's list, and what a member's account imports once. */
export const FAVOURITES_KEY = "qb-play-favs";
/** The account this browser's list was imported into; no other account imports it after that. */
export const FAVOURITES_IMPORTED_BY_KEY = "qb-play-favs-imported-by";

const NONE: readonly string[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedValue: readonly string[] = NONE;
/** Where favourites live for this visit when the browser refuses storage. */
let memory: readonly string[] = NONE;
let memoryImportedBy: string | null = null;

export function parseFavourites(raw: string | null): readonly string[] {
  if (!raw) return NONE;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((slug): slug is string => typeof slug === "string") : NONE;
  } catch {
    return NONE;
  }
}

function read(): readonly string[] {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(FAVOURITES_KEY);
  } catch {
    // Storage blocked (private mode, site data off): favourites last for this visit only.
    return memory;
  }
  // Same string, same array: useSyncExternalStore needs a stable snapshot.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parseFavourites(raw);
  }
  return cachedValue;
}

function readImportedBy(): string | null {
  try {
    return window.localStorage.getItem(FAVOURITES_IMPORTED_BY_KEY);
  } catch {
    return memoryImportedBy;
  }
}

function markImportedBy(accountId: string): void {
  try {
    window.localStorage.setItem(FAVOURITES_IMPORTED_BY_KEY, accountId);
  } catch {
    memoryImportedBy = accountId;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => { if (event.key === FAVOURITES_KEY) listener(); };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function toggleFavourite(favs: readonly string[], slug: string): string[] {
  return favs.includes(slug) ? favs.filter((entry) => entry !== slug) : [...favs, slug];
}

/**
 * Whether this browser's list goes to the account: only into an account that never saved a list, only a non-empty
 * list, and never into a second account once one took it.
 */
export function shouldImportFavourites(input: {
  server: ServerFavourites;
  local: readonly string[];
  importedBy: string | null;
  accountId: string;
}): boolean {
  const { server, local, importedBy, accountId } = input;
  return server.updatedAt === null && server.games.length === 0 && local.length > 0 && (importedBy === null || importedBy === accountId);
}

export const favouritesQueryKey = (accountId: string | null) => ["play", "favourites", accountId] as const;

/**
 * The player's pinned games. Members (Season 3): the account's list on the server, the browser's list imported once;
 * guests: this browser only. `knownSlugs`: the cards on the page; an imported list keeps only those (the server refuses
 * a game it does not know).
 */
export function useFavourites(knownSlugs?: readonly string[]) {
  const status = useAuthStore((state) => state.status);
  const accountId = useAuthStore((state) => state.user?.id ?? null);
  // The server render and the first client render have none, so both agree.
  const local = useSyncExternalStore(subscribe, read, () => NONE);
  const queryClient = useQueryClient();
  const signedIn = SEASON_3_ENABLED && status === "authenticated" && accountId !== null;
  const key = favouritesQueryKey(accountId);
  const query = useQuery({
    queryKey: key,
    queryFn: () => fetchFavourites(accountId!),
    enabled: signedIn,
    staleTime: 60_000,
    retry: (count, error) => !(error instanceof PlayApiError && error.status < 500) && count < 2,
  });
  // An account that cannot keep favourites (a guest account), or a server with Play sync off (404), uses the browser's
  // list like a guest.
  const member = signedIn && !(query.error instanceof PlayApiError && (query.error.status === 403 || query.error.syncOff));
  // Keyed by content: the page rebuilds its card list every render.
  const knownKey = knownSlugs?.join("\n") ?? null;
  const known = useMemo(() => (knownKey === null ? null : new Set(knownKey.split("\n"))), [knownKey]);

  const importing = useRef<string | null>(null);
  useEffect(() => {
    if (!member || !accountId || !query.data || importing.current === accountId) return;
    const games = read().filter((slug) => !known || known.has(slug));
    if (!shouldImportFavourites({ server: query.data, local: games, importedBy: readImportedBy(), accountId })) return;
    importing.current = accountId;
    const owner = accountId;
    saveFavourites(owner, games, { onlyIfNew: true })
      .then((saved) => {
        markImportedBy(owner);
        queryClient.setQueryData(favouritesQueryKey(owner), saved);
      })
      .catch((error: unknown) => {
        // Signed in as someone else meanwhile: nothing was written; that account imports on its own.
        if (error instanceof PlayApiError && error.accountMismatch) return;
        // Another device saved first (409) or the save failed: the server's list stands; read it again.
        void queryClient.invalidateQueries({ queryKey: favouritesQueryKey(owner) });
      });
  }, [member, accountId, query.data, known, queryClient]);

  // One save queue per account: a sign-in change drops the old account's queued saves.
  const saving = useRef<{ owner: string | null; chain: Promise<unknown> }>({ owner: null, chain: Promise.resolve() });
  useEffect(() => {
    if (saving.current.owner !== accountId) saving.current = { owner: accountId, chain: Promise.resolve() };
  }, [accountId]);
  const toggle = useCallback((slug: string) => {
    if (!member) {
      const next = toggleFavourite(read(), slug);
      try {
        window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(next));
      } catch {
        memory = next;
      }
      listeners.forEach((listener) => listener());
      return;
    }
    if (!accountId) return;
    const owner = accountId;
    const accountKey = favouritesQueryKey(owner);
    const before = queryClient.getQueryData<ServerFavourites>(accountKey);
    // Never save a list computed from one that has not loaded: it would wipe the account's.
    if (!before) return;
    const games = toggleFavourite(before.games, slug);
    queryClient.setQueryData<ServerFavourites>(accountKey, { ...before, games });
    if (saving.current.owner !== owner) saving.current = { owner, chain: Promise.resolve() };
    const queue = saving.current;
    const current = () => saving.current === queue && useAuthStore.getState().user?.id === owner;
    // Saves go out one after another, so the server ends on the last tap.
    queue.chain = queue.chain.then(() => (current() ? saveFavourites(owner, games) : null)).then(
      (saved) => {
        // Dropped (signed in as someone else): this account reads its list again when it comes back.
        if (!saved) return void queryClient.invalidateQueries({ queryKey: accountKey, refetchType: "none" });
        const now = queryClient.getQueryData<ServerFavourites>(accountKey);
        if (now && now.games.join() === saved.games.join()) queryClient.setQueryData(accountKey, saved);
      },
      (error: unknown) => {
        // The server refused it for another account's session: dropped and not retried; the signed-in account's
        // cache is untouched.
        if (error instanceof PlayApiError && error.accountMismatch) {
          return void queryClient.invalidateQueries({ queryKey: accountKey, refetchType: "none" });
        }
        queryClient.setQueryData(accountKey, before);
        void queryClient.invalidateQueries({ queryKey: accountKey });
      },
    );
  }, [member, accountId, queryClient]);

  const favs = member ? (query.data?.games ?? NONE) : local;
  return { favs, toggle };
}

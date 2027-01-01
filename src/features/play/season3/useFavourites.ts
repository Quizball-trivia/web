"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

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
/** The browser reads its storage but takes nothing more (full): this visit's list is the one in memory. */
let readOnly = false;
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
  if (readOnly) return memory;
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
    return window.localStorage.getItem(FAVOURITES_IMPORTED_BY_KEY) ?? memoryImportedBy;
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

/** `games` with each tap in place: added at the end, or taken out. */
function withTaps(games: readonly string[], taps: ReadonlyMap<string, boolean>): string[] {
  const next = games.filter((slug) => taps.get(slug) !== false);
  for (const [slug, on] of taps) if (on && !next.includes(slug)) next.push(slug);
  return next;
}

/**
 * One account's saves, one after another, so the server ends on the last tap. Kept with the page's cache and not with
 * the component: leaving Play and coming back must not start a second line beside the first.
 */
interface SaveQueue {
  chain: Promise<unknown>;
  waiting: number;
  /** Stars set (true) or taken off (false) that the server does not have yet. */
  taps: Map<string, boolean>;
  /** The list the server was last known to have: what a refused tap goes back to. */
  served: ServerFavourites | null;
}
const queues = new WeakMap<QueryClient, Map<string, SaveQueue>>();
function queueOf(client: QueryClient, accountId: string): SaveQueue {
  let byAccount = queues.get(client);
  if (!byAccount) queues.set(client, (byAccount = new Map()));
  let queue = byAccount.get(accountId);
  if (!queue) byAccount.set(accountId, (queue = { chain: Promise.resolve(), waiting: 0, taps: new Map(), served: null }));
  return queue;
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
    queryFn: async () => {
      // Never a list from before a save that is still on its way.
      const queue = queueOf(queryClient, accountId!);
      await queue.chain;
      return (queue.served = await fetchFavourites(accountId!));
    },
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

  // A browser's list on its way into a new account: the stars wait for it, so no tap can race it.
  const [importFailed, setImportFailed] = useState<string | null>(null);
  const toImport = useMemo(() => {
    if (!member || !accountId || !query.data || importFailed === accountId) return null;
    const games = local.filter((slug) => !known || known.has(slug));
    return shouldImportFavourites({ server: query.data, local: games, importedBy: readImportedBy(), accountId }) ? games : null;
  }, [member, accountId, query.data, known, local, importFailed]);
  const importing = useRef<string | null>(null);
  useEffect(() => {
    if (!toImport || !accountId || importing.current === accountId) return;
    importing.current = accountId;
    const owner = accountId;
    saveFavourites(owner, toImport, { onlyIfNew: true })
      .then((saved) => {
        markImportedBy(owner);
        queueOf(queryClient, owner).served = saved;
        // A read that left before the import would bring the empty list back.
        void queryClient.cancelQueries({ queryKey: favouritesQueryKey(owner) });
        queryClient.setQueryData(favouritesQueryKey(owner), saved);
      })
      .catch((error: unknown) => {
        // Not taken for a passing reason: the next star brings the list along (and the next visit tries again).
        if (!(error instanceof PlayApiError && error.status < 500)) for (const slug of toImport) queueOf(queryClient, owner).taps.set(slug, true);
        setImportFailed(owner);
        // Signed in as someone else meanwhile: nothing was written; that account imports on its own.
        if (error instanceof PlayApiError && error.accountMismatch) return;
        // Another device saved first (409) or the save failed: the server's list stands; read it again.
        void queryClient.invalidateQueries({ queryKey: favouritesQueryKey(owner) });
      });
  }, [toImport, accountId, queryClient]);

  // While the account or its list is still being read, a star would go to the wrong list or nowhere.
  const ready = status !== "loading" && (!member || (query.data !== undefined && toImport === null));
  const toggle = useCallback((slug: string) => {
    if (!member) {
      const next = toggleFavourite(read(), slug);
      try {
        window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(next));
        readOnly = false;
      } catch {
        memory = next;
        readOnly = true;
      }
      listeners.forEach((listener) => listener());
      return;
    }
    if (!accountId || toImport) return;
    const owner = accountId;
    const accountKey = favouritesQueryKey(owner);
    const before = queryClient.getQueryData<ServerFavourites>(accountKey);
    // Never save a list computed from one that has not loaded: it would wipe the account's.
    if (!before) return;
    const games = toggleFavourite(before.games, slug);
    // A read on its way knows nothing of this tap.
    void queryClient.cancelQueries({ queryKey: accountKey });
    queryClient.setQueryData<ServerFavourites>(accountKey, { ...before, games });
    const queue = queueOf(queryClient, owner);
    queue.waiting += 1;
    queue.taps.set(slug, games.includes(slug));
    const save = async () => {
      // Signed in as someone else meanwhile: dropped; this account reads its list again when it comes back.
      const drop = () => {
        queue.taps.clear();
        void queryClient.invalidateQueries({ queryKey: accountKey, refetchType: "none" });
      };
      if (useAuthStore.getState().user?.id !== owner) return drop();
      try {
        // Onto the list as it is now: another tab or phone may have added to it since this page read it.
        const sent = new Map(queue.taps);
        const now = await fetchFavourites(owner);
        queue.served = await saveFavourites(owner, withTaps(now.games, sent));
        for (const [tapped, on] of sent) if (queue.taps.get(tapped) === on) queue.taps.delete(tapped);
        queryClient.setQueryData<ServerFavourites>(accountKey, { ...queue.served, games: withTaps(queue.served.games, queue.taps) });
      } catch (error) {
        // The server refused it for another account's session: not retried; the signed-in account's cache is untouched.
        if (error instanceof PlayApiError && error.accountMismatch) return drop();
        // A later tap carries this one too; the last one that fails shows what the server has.
        if (queue.waiting > 1) return;
        queue.taps.clear();
        queryClient.setQueryData(accountKey, queue.served ?? before);
        void queryClient.invalidateQueries({ queryKey: accountKey });
      }
    };
    queue.chain = queue.chain.then(save).finally(() => { queue.waiting -= 1; });
  }, [member, accountId, queryClient, toImport]);

  const favs = member ? (query.data?.games ?? NONE) : local;
  return { favs, toggle, ready };
}

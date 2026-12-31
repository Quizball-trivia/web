import { useCallback, useContext, useRef, useSyncExternalStore } from "react";
import { QueryClientContext, type Query, type QueryClient } from "@tanstack/react-query";

/** What an offer for real money rests on: the balance, what the player owns, the prices, this bundle's price for them, and the offers themselves (an owned item in one pays coins instead). */
const isFact = ({ queryKey }: Query, slug: string | undefined) => {
  const [scope, name] = queryKey;
  if (scope === "store") return name === "wallet" || name === "inventory" || name === "products" || (name === "real-money" && (queryKey[2] === "offers" || (queryKey[2] === "star-packs" && slug?.startsWith("s3_star_"))));
  // Shirts, faces and hair are in the inventory; the other lists say nothing about them.
  if ((scope !== "zone-match" && scope !== "profile-items") || slug?.startsWith("avatar_")) return false;
  return name === "quote" ? queryKey.includes(slug) : scope === "profile-items" || name === "locker";
};

const facts = (client: QueryClient, slug: string | undefined) => client.getQueryCache().getAll().filter((query) => isFact(query, slug) && query.isActive());
const isFresh = ({ queryHash, state }: Query, since: number, before: ReadonlyMap<string, number>) => {
  if (state.data === undefined || state.status === "error" || state.isInvalidated) return false;
  const count = before.get(queryHash);
  return count === undefined ? state.dataUpdatedAt > since : state.dataUpdateCount > count;
};

/**
 * Every fact on screen has been read from the server since this opened, or since the player came back to the tab
 * (they may have bought on another device). An old, failed or outdated copy counts as unknown, and is asked for again, once.
 * A request already on its way may carry an old answer: it is replaced, or, as a first load, followed by another.
 */
export function useFreshFacts(slug: string | undefined): boolean {
  const client = useContext(QueryClientContext);
  const since = useRef<number | null>(null);
  /** Answers a fact had when it was asked for again: only a later one counts. Infinity while a first load is still on its way. */
  const before = useRef(new Map<string, number>());

  const subscribe = useCallback((changed: () => void) => {
    const ask = () => {
      if (!client || since.current === null) return;
      for (const query of facts(client, slug)) {
        const { queryHash, queryKey, state } = query;
        const count = before.current.get(queryHash);
        const loading = state.data === undefined && state.fetchStatus !== "idle";
        if (count === undefined ? isFresh(query, since.current, before.current) : count !== Infinity || loading) continue;
        before.current.set(queryHash, loading ? Infinity : state.dataUpdateCount);
        if (!loading) void client.refetchQueries({ queryKey, exact: true, type: "active" });
      }
    };
    const start = () => {
      since.current = Date.now();
      before.current.clear();
      ask();
    };
    const back = () => {
      if (document.visibilityState !== "visible") return;
      start();
      changed();
    };
    start();
    const stop = client?.getQueryCache().subscribe(() => {
      ask();
      changed();
    });
    document.addEventListener("visibilitychange", back);
    return () => {
      since.current = null;
      stop?.();
      document.removeEventListener("visibilitychange", back);
    };
  }, [client, slug]);
  return useSyncExternalStore(
    subscribe,
    () => since.current !== null && (!client || facts(client, slug).every((query) => isFresh(query, since.current!, before.current))),
    () => false,
  );
}

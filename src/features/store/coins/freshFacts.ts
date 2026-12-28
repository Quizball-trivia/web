import { useCallback, useContext, useRef, useSyncExternalStore } from "react";
import { QueryClientContext, type Query, type QueryClient } from "@tanstack/react-query";

/** What an offer for real money rests on: the balance, what the player owns, the prices, and this bundle's price for them. */
const isFact = ({ queryKey }: Query, slug: string | undefined) => {
  const [scope, name] = queryKey;
  if (scope === "store") return name === "wallet" || name === "inventory" || name === "products";
  if (scope !== "zone-match" && scope !== "profile-items") return false;
  return name === "quote" ? queryKey.includes(slug) : scope === "profile-items" || name === "locker";
};

const facts = (client: QueryClient, slug: string | undefined) => client.getQueryCache().getAll().filter((query) => isFact(query, slug) && query.isActive());
const readSince = ({ state }: Query, since: number) =>
  state.data !== undefined && state.status !== "error" && !state.isInvalidated && state.dataUpdatedAt >= since;

/**
 * Every fact on screen has been read from the server since this opened, or since the player came back to the tab
 * (they may have bought on another device). An old, failed or outdated copy counts as unknown, and is asked for again, once.
 */
export function useFreshFacts(slug: string | undefined): boolean {
  const client = useContext(QueryClientContext);
  const since = useRef<number | null>(null);
  const subscribe = useCallback((changed: () => void) => {
    let asked = new Set<string>();
    const ask = () => {
      if (!client || since.current === null) return;
      for (const query of facts(client, slug)) {
        if (asked.has(query.queryHash) || readSince(query, since.current)) continue;
        asked.add(query.queryHash);
        void client.refetchQueries({ queryKey: query.queryKey, exact: true, type: "active" }, { cancelRefetch: false });
      }
    };
    const start = () => {
      since.current = Date.now();
      asked = new Set();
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
    () => since.current !== null && (!client || facts(client, slug).every((query) => readSince(query, since.current!))),
    () => false,
  );
}

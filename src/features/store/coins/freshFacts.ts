import { useCallback, useContext, useRef, useSyncExternalStore } from "react";
import { QueryClientContext, type Query, type QueryClient } from "@tanstack/react-query";

/** An answer this recent needs no second question. */
const JUST_READ_MS = 5_000;

/** What an offer for real money rests on: the balance, what the player owns, and a bundle's price for them. */
const isFact = ({ queryKey: [scope, name] }: Query) =>
  (scope === "store" && (name === "wallet" || name === "inventory"))
  || (scope === "zone-match" && (name === "locker" || name === "quote"))
  || scope === "profile-items";

const facts = (client: QueryClient) => client.getQueryCache().getAll().filter((query) => isFact(query) && query.isActive());
const readSince = ({ state }: Query, since: number) =>
  state.data !== undefined && state.status !== "error" && !state.isInvalidated && state.dataUpdatedAt >= since;

/**
 * Every fact on screen has been read from the server since this opened, or since the player came back to the tab
 * (they may have bought on another device). An old, failed or outdated copy counts as unknown, and is asked for again, once.
 */
export function useFreshFacts(): boolean {
  const client = useContext(QueryClientContext);
  const since = useRef<number | null>(null);
  const subscribe = useCallback((changed: () => void) => {
    let asked = new Set<string>();
    const ask = () => {
      if (!client || since.current === null) return;
      for (const query of facts(client)) {
        if (asked.has(query.queryHash) || readSince(query, since.current)) continue;
        asked.add(query.queryHash);
        void client.refetchQueries({ queryKey: query.queryKey, exact: true, type: "active" }, { cancelRefetch: false });
      }
    };
    const start = () => {
      since.current = Date.now() - JUST_READ_MS;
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
  }, [client]);
  return useSyncExternalStore(
    subscribe,
    () => since.current !== null && (!client || facts(client).every((query) => readSince(query, since.current!))),
    () => false,
  );
}

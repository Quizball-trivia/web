import { useCallback, useContext, useSyncExternalStore } from "react";
import { QueryClientContext, type QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/api";
import { useAuthStore } from "@/stores/auth.store";

const items = new Set<string>();
/** The last purchase that went through, or may have. */
let boughtAt = 0;
const key = (slug: string) => `${useAuthStore.getState().user?.id ?? ""}:${slug}`;

/** The store itself said no. Anything else (no answer, a failing server, 401, 429) leaves open what became of the purchase. */
const refused = (error: unknown) => error instanceof ApiError && [400, 404, 409].includes(error.status);
const isOwned = (error: unknown) => error instanceof ApiError && (error.data as { code?: unknown } | null)?.code === "already_owned";

/** Follows a coin purchase to its answer. `once`: an item that is bought a single time. */
export async function noted<T>(slug: string, request: Promise<T>, once = true): Promise<T> {
  const mark = key(slug);
  try {
    const result = await request;
    boughtAt = Date.now();
    if (once) items.add(mark);
    else items.delete(mark);
    return result;
  } catch (error) {
    if (isOwned(error) || !refused(error)) {
      items.add(mark);
      boughtAt = Date.now();
    } else items.delete(mark);
    throw error;
  }
}

/** Theirs, or perhaps theirs, whatever the lists say (they may have failed to load): never offer coins for it, let the server answer. */
export function maybeOwned(slug: string | undefined): boolean {
  return slug !== undefined && items.has(key(slug));
}

const ownedList = ([scope, name]: readonly unknown[]) =>
  (scope === "store" && name === "inventory") || (scope === "zone-match" && name === "locker") || (scope === "profile-items" && name !== "quote");

const listsBehind = (client: QueryClient | undefined) => boughtAt > 0 && Boolean(client?.getQueryCache().getAll()
  .some((query) => ownedList(query.queryKey) && query.isActive() && query.state.dataUpdatedAt < boughtAt));

/** Something was bought, and a list of what they own on this screen is still the one from before: an item in it may be theirs by now (a bundle's, too). */
export function useOwnedListsBehind(): boolean {
  const client = useContext(QueryClientContext);
  return useSyncExternalStore(
    useCallback((changed) => client?.getQueryCache().subscribe(changed) ?? (() => undefined), [client]),
    () => listsBehind(client),
    () => false,
  );
}

/** For tests: as after a reload. */
export function forgetMaybeOwned(): void {
  boughtAt = 0;
  items.clear();
}

import { useCallback, useContext, useSyncExternalStore } from "react";
import { QueryClientContext, type QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/api";
import { useAuthStore } from "@/stores/auth.store";

const items = new Set<string>();
const key = (slug: string) => `${useAuthStore.getState().user?.id ?? ""}:${slug}`;

/** The store itself said no. Anything else (no answer, a failing server, 401, 429) leaves open what became of the purchase. */
const refused = (error: unknown) => error instanceof ApiError && [400, 404, 409].includes(error.status);
const isOwned = (error: unknown) => error instanceof ApiError && (error.data as { code?: unknown } | null)?.code === "already_owned";

/** Looks and match items are bought a single time; tickets and the like again and again. */
const once = (slug: string) => /^(avatar|zm|card_anim|profile)_/.test(slug);

/** Follows a coin purchase to its answer. */
export async function noted<T>(slug: string, request: Promise<T>): Promise<T> {
  const mark = key(slug);
  try {
    const result = await request;
    if (once(slug)) items.add(mark);
    else items.delete(mark);
    return result;
  } catch (error) {
    if (isOwned(error) || !refused(error)) items.add(mark);
    else items.delete(mark);
    throw error;
  }
}

/** Theirs, or perhaps theirs, whatever the lists say (they may have failed to load): never offer coins for it, let the server answer. */
export function maybeOwned(slug: string | undefined): boolean {
  return slug !== undefined && items.has(key(slug));
}

const ownedList = ([scope, name]: readonly unknown[]) =>
  (scope === "store" && name === "inventory") || (scope === "zone-match" && name === "locker") || (scope === "profile-items" && name !== "quote");

const listsBehind = (client: QueryClient | undefined) => Boolean(client?.getQueryCache().getAll()
  .some((query) => ownedList(query.queryKey) && query.isActive() && (query.state.data === undefined || query.state.isInvalidated)));

/** A list of what they own has not loaded yet, or waits to load again, as after every purchase: until it has, an item in it may be theirs (a bundle's, too). */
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
  items.clear();
}

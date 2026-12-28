import { ApiError } from "@/lib/api/api";
import { useAuthStore } from "@/stores/auth.store";

const items = new Set<string>();
const key = (slug: string) => `${useAuthStore.getState().user?.id ?? ""}:${slug}`;

/** The request may have gone through all the same: no answer came, or the server failed on the way. */
const unanswered = (error: unknown) => !(error instanceof ApiError && error.status >= 400 && error.status < 500);
const isOwned = (error: unknown) => error instanceof ApiError && (error.data as { code?: unknown } | null)?.code === "already_owned";

/** Follows a coin purchase to its answer. `once`: an item that is bought a single time. */
export async function noted<T>(slug: string, request: Promise<T>, once = true): Promise<T> {
  const mark = key(slug);
  try {
    const result = await request;
    if (once) items.add(mark);
    else items.delete(mark);
    return result;
  } catch (error) {
    if (unanswered(error) || isOwned(error)) items.add(mark);
    else items.delete(mark);
    throw error;
  }
}

/** Theirs, or perhaps theirs, whatever the lists say (they may have failed to load): never offer coins for it, let the server answer. */
export function maybeOwned(slug: string | undefined): boolean {
  return slug !== undefined && items.has(key(slug));
}

/** For tests: as after a reload. */
export function forgetMaybeOwned(): void {
  items.clear();
}

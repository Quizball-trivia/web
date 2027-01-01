import { ApiError } from "@/lib/api/api";
import { useAuthStore } from "@/stores/auth.store";

const items = new Set<string>();
const key = (slug: string) => `${useAuthStore.getState().user?.id ?? ""}:${slug}`;

/** The store itself said no. Anything else (no answer, a failing server, 401, 429) leaves open what became of the purchase. */
const refused = (error: unknown) => error instanceof ApiError && [400, 404, 409].includes(error.status);
const isOwned = (error: unknown) => error instanceof ApiError && (error.data as { code?: unknown } | null)?.code === "already_owned";

/** Looks and match items are bought a single time; tickets and the like again and again. */
const once = (slug: string) => /^(avatar|zm|card_anim|profile|s3_star)_/.test(slug);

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

/** For tests: as after a reload. */
export function forgetMaybeOwned(): void {
  items.clear();
}

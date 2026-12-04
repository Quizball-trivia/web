import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { timeoutSignal } from "@/lib/timeoutSignal";
import type { components } from "@/types/api.generated";

type Schemas = components["schemas"];

export type CoinBundle = Schemas["CoinBundlesResponse"]["bundles"][number];
export type CoinBundleLine = CoinBundle["lines"][number];
/** `price`: the coins this member pays now; null when every line is already theirs (not sold). */
export type CoinBundleQuote = CoinBundle["quote"];
export type CoinBundlePurchase = Schemas["CoinBundlePurchaseResponse"];
export type CoinBundleReceipt = CoinBundlePurchase["receipt"];

/** A refusal from the store (it read the request and said no: nothing was charged), or `status` 0 for no reply. */
export class BundleError extends Error {
  constructor(readonly code: string, message: string, readonly status: number, readonly details: { reason?: string; price?: number } = {}) {
    super(message);
  }
}

/** `work`, or the signal's reason once it aborts (the same as crates.api.ts's helper). */
function within<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    work.then(
      (v) => { signal.removeEventListener("abort", onAbort); resolve(v); },
      (e: unknown) => { signal.removeEventListener("abort", onAbort); reject(e); },
    );
  });
}

/**
 * Every bundle call names the account it is for: the server refuses it (409 account_mismatch) under another one. One
 * deadline covers the token lookup and the request.
 */
async function authed(path: string, owner: string, init: RequestInit = {}): Promise<Response | null> {
  const signal = timeoutSignal(15_000);
  const token = await within(getSupabaseAccessToken().catch(() => null), signal);
  if (!token) return null;
  return fetch(`${API_BASE_URL}/api/v1/store${path}`, {
    ...init,
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...expectedUserHeaders(owner) },
    signal,
  });
}

async function failure(res: Response, fallback: string): Promise<BundleError> {
  const body = (await res.json().catch(() => null)) as { code?: string; message?: string; details?: { reason?: string; price?: number } | null } | null;
  return new BundleError(body?.code ?? "ERROR", body?.message ?? fallback, res.status, body?.details ?? {});
}

/** The member's bundles with their price for this member. Throws on a refusal (404 when Season 3 items are off). */
export async function fetchBundles(owner: string): Promise<{ bundles: CoinBundle[] }> {
  const res = await authed("/bundles", owner).catch(() => {
    throw new BundleError("NO_REPLY", "No reply from the store", 0);
  });
  if (!res) throw new BundleError("SIGNED_OUT", "Sign in to see bundles", 401);
  if (!res.ok) throw await failure(res, "Could not load bundles");
  return (await res.json()) as { bundles: CoinBundle[] };
}

/**
 * Buys a bundle for coins. `requestId` is this confirmation's: a retry with it returns the first receipt, never a second
 * charge; a refusal charged nothing. `maxPrice`: the price the member confirmed (a higher one is refused).
 */
export async function purchaseBundle(slug: string, input: { requestId: string; maxPrice: number; choice: string | null }, owner: string): Promise<CoinBundlePurchase> {
  const res = await authed(`/bundles/${encodeURIComponent(slug)}/purchase`, owner, {
    method: "POST",
    body: JSON.stringify(input.choice ? input : { requestId: input.requestId, maxPrice: input.maxPrice }),
  }).catch(() => {
    throw new BundleError("NO_REPLY", "No reply from the store", 0);
  });
  if (!res) throw new BundleError("SIGNED_OUT", "Sign in to buy", 401);
  if (!res.ok) throw await failure(res, "Could not buy the bundle");
  return (await res.json()) as CoinBundlePurchase;
}

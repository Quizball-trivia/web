import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { timeoutSignal } from "@/lib/timeoutSignal";
import type { components } from "@/types/api.generated";

// Hand-written until the API types are regenerated; each type mirrors its backend schema in store.schemas.ts
// (CratesListResponse, OpenCrateResponse, CrateHistoryResponse) so it can be swapped for components["schemas"][…].

export type CrateRarity = "common" | "rare" | "epic" | "legendary";
export type CrateSlot = "frame" | "jersey" | "kit" | "ball" | "celebration" | "card_animation" | "tifo" | "stadium";

/** A crate item, shaped like a Collection entry so the Collection's thumbnails draw it; `chance` in percent (0 on a receipt). */
export interface CrateItem {
  key: string;
  kind: "item";
  slot: CrateSlot;
  part: string;
  itemId: string;
  name: { [key: string]: string };
  rarity: CrateRarity;
  earnedOnly: false;
  acquire: "buy";
  owned: boolean;
  chance: number;
}

export interface Crate {
  id: string;
  version: number;
  name: { [key: string]: string };
  price: number;
  odds: { common: number; rare: number; epic: number; legendary: number };
  duplicateCoins: number;
  available: boolean;
  duplicateChance: number;
  /** Common to epic; the legendary tier is secret (`special`). */
  items: CrateItem[];
  /** The rare special item, CS2 style: its odds and how many, never which. */
  special: { chance: number; count: number } | null;
}

/** `blocked`: refused in this country (crates is then empty). */
export interface CratesState {
  blocked: boolean;
  crates: Crate[];
}

export interface CrateReceipt {
  requestId: string;
  crateId: string;
  version: number;
  prize: CrateItem;
  duplicate: boolean;
  coinsSpent: number;
  /** Duplicate coins that reached the wallet. */
  coinsBack: number;
  /** Duplicate coins that paid off the member's coin debt instead. */
  coinsToDebt: number;
  replayed: boolean;
}

export type StoreWallet = components["schemas"]["StoreWalletResponse"];

export interface OpenCrateResponse {
  wallet: StoreWallet;
  receipt: CrateReceipt;
}

export type CrateHistoryEntry = Omit<CrateReceipt, "replayed"> & { openedAt: string };

export interface CrateHistoryResponse {
  opens: CrateHistoryEntry[];
}

/** `settled`: the server refused this request id for good (details.intent "refused"); it will never charge. */
export class CrateOpenError extends Error {
  constructor(readonly code: string, message: string, readonly status: number, readonly reason: string | null = null, readonly settled = false) {
    super(message);
  }
}

/** The server's pending open of a crate for this member: every tab and device gets the same request id. */
export interface CrateIntent {
  requestId: string;
  crateId: string;
  version: number;
}

async function failure(res: Response, fallback: string): Promise<CrateOpenError> {
  const body = (await res.json().catch(() => null)) as { code?: string; message?: string; details?: { reason?: string; intent?: string } } | null;
  return new CrateOpenError(body?.code ?? "ERROR", body?.message ?? fallback, res.status, body?.details?.reason ?? null, body?.details?.intent === "refused");
}

/** Rejects with the signal's reason once it aborts, whatever `work` is still doing. */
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
 * Every crate call names the account it is for: the server refuses (409 account_mismatch) if another is signed in.
 * One 15 s budget covers the token lookup and the request, so a stalled token refresh can't hold an open past it.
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

/** Null when crates are off (404), signed out, another account is signed in, or unreachable. */
export async function fetchCrates(owner: string): Promise<CratesState | null> {
  const res = await authed("/crates", owner).catch(() => null);
  if (!res?.ok) return null;
  return (await res.json()) as CratesState;
}

/** The member's own opens, newest first. */
export async function fetchCrateHistory(owner: string, limit = 20): Promise<CrateHistoryResponse> {
  const res = await authed(`/crates/history?limit=${limit}`, owner);
  if (!res?.ok) throw new Error(`Crate history failed (${res?.status ?? "signed out"})`);
  return (await res.json()) as CrateHistoryResponse;
}

/** The member's pending open of this crate, made by the server if there is none. No coins move. */
export async function createCrateIntent(crateId: string, version: number, owner: string): Promise<CrateIntent> {
  const res = await authed(`/crates/${encodeURIComponent(crateId)}/intent`, owner, { method: "POST", body: JSON.stringify({ version }) });
  if (!res) throw new CrateOpenError("SIGNED_OUT", "Sign in to open crates", 401);
  if (!res.ok) throw await failure(res, "Could not open the crate");
  const body = (await res.json()) as CrateIntent & { created: boolean };
  return { requestId: body.requestId, crateId: body.crateId, version: body.version };
}

/** The member's confirmed opens that have not settled (the server's list); readable while the shelf is off. */
export async function fetchPendingCrates(owner: string): Promise<CrateIntent[]> {
  const res = await authed("/crates/pending", owner);
  if (!res?.ok) throw new Error(`Crate pending failed (${res?.status ?? "signed out"})`);
  return ((await res.json()) as { pending: CrateIntent[] }).pending.map(({ requestId, crateId, version }) => ({ requestId, crateId, version }));
}

/**
 * One open of a server intent: the server draws, charges once per `requestId`, and returns the receipt (a retry returns
 * the same one, or the same refusal). `replayOnly` never runs a pending intent: only a paid one comes back.
 */
export async function openCrate(crateId: string, version: number, requestId: string, owner: string, opts: { replayOnly?: boolean } = {}): Promise<OpenCrateResponse> {
  const res = await authed(`/crates/${encodeURIComponent(crateId)}/open`, owner, {
    method: "POST",
    body: JSON.stringify(opts.replayOnly ? { requestId, version, replayOnly: true } : { requestId, version }),
  });
  if (!res) throw new CrateOpenError("SIGNED_OUT", "Sign in to open crates", 401);
  if (!res.ok) throw await failure(res, "Could not open the crate");
  return (await res.json()) as OpenCrateResponse;
}

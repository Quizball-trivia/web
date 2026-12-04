import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { timeoutSignal } from "@/lib/timeoutSignal";
import type { CollectionEntry } from "@/features/profile/season3/collection/api";

export type CrateRarity = "common" | "rare" | "epic" | "legendary";

/** A crate item, shaped like a Collection entry so the Collection's thumbnails draw it; `chance` in percent. */
export type CrateItem = CollectionEntry & { rarity: CrateRarity; chance: number };

export interface Crate {
  id: string;
  version: number;
  name: Record<string, string>;
  price: number;
  odds: Record<CrateRarity, number>;
  duplicateCoins: number;
  available: boolean;
  duplicateChance: number;
  /** Common to epic; the legendary tier is secret (`special`). */
  items: CrateItem[];
  /** The rare special item, CS2 style: its odds and how many, never which. */
  special: { chance: number; count: number } | null;
}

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
  coinsBack: number;
  replayed: boolean;
}

export class CrateOpenError extends Error {
  constructor(readonly code: string, message: string, readonly status: number) {
    super(message);
  }
}

async function authed(path: string, init: RequestInit = {}): Promise<Response | null> {
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) return null;
  return fetch(`${API_BASE_URL}/api/v1/store${path}`, {
    ...init,
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    signal: timeoutSignal(15_000),
  });
}

/** Null when crates are off (404), signed out or unreachable. */
export async function fetchCrates(): Promise<CratesState | null> {
  const res = await authed("/crates").catch(() => null);
  if (!res?.ok) return null;
  return (await res.json()) as CratesState;
}

/** One open: the server draws, charges once per `requestId`, and returns the receipt (a retry returns the same one). */
export async function openCrate(crateId: string, version: number, requestId: string): Promise<{ receipt: CrateReceipt; wallet: { coins: number } }> {
  const res = await authed(`/crates/${encodeURIComponent(crateId)}/open`, { method: "POST", body: JSON.stringify({ requestId, version }) });
  if (!res) throw new CrateOpenError("SIGNED_OUT", "Sign in to open crates", 401);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { code?: string; message?: string } | null;
    throw new CrateOpenError(body?.code ?? "ERROR", body?.message ?? "Could not open the crate", res.status);
  }
  return (await res.json()) as { receipt: CrateReceipt; wallet: { coins: number } };
}

import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { expectedUserHeaders, isAccountMismatch } from "@/lib/auth/expectedUser";
import { timeoutSignal } from "@/lib/timeoutSignal";

/** Backend `src/modules/play` (members only). Typed here until the API types are regenerated. */
export interface ServerFavourites {
  games: string[];
  /** Null until this account first saved a list. */
  updatedAt: string | null;
}

export interface DoneToday {
  day: string;
  games: string[];
}

export const DONE_TODAY_QUERY_KEY = ["play", "done-today"] as const;

export class PlayApiError extends Error {
  constructor(public readonly status: number, public readonly code: string | null = null) { super(`play api ${status}`); }
  /** The server has Play sync switched off: the page keeps favourites in the browser and shows no server data. */
  get syncOff(): boolean { return this.status === 404; }
  /** The session now belongs to another account than the one the request was made for. */
  get accountMismatch(): boolean { return isAccountMismatch(this.status, this.code); }
}

/** Every call names the account it is made for (`owner`); the server refuses it once another account is signed in. */
async function call<T>(path: string, owner: string, init: RequestInit = {}): Promise<T> {
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) throw new PlayApiError(401);
  const response = await fetch(`${API_BASE_URL}/api/v1/play${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...expectedUserHeaders(owner),
    },
    signal: timeoutSignal(10_000),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { code?: unknown } | null;
    throw new PlayApiError(response.status, typeof body?.code === "string" ? body.code : null);
  }
  return (await response.json()) as T;
}

export const fetchFavourites = (owner: string) => call<ServerFavourites>("/favourites", owner);
/** `onlyIfNew`: a browser's one-time import, refused (409) once the account has saved a list. */
export const saveFavourites = (owner: string, games: readonly string[], opts: { onlyIfNew?: boolean } = {}) =>
  call<ServerFavourites>("/favourites", owner, {
    method: "PUT",
    body: JSON.stringify(opts.onlyIfNew ? { games, onlyIfNew: true } : { games }),
  });
export const fetchDoneToday = (owner: string) => call<DoneToday>("/done-today", owner);

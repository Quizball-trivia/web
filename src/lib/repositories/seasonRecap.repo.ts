import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { ApiError } from "@/lib/api/api";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import type { components } from "@/types/api.generated";

export type SeasonRecapResponse = components["schemas"]["SeasonRecapResponse"];
export type SeasonHonoursResponse = components["schemas"]["SeasonHonoursResponse"];
export type SeasonTeamResponse = components["schemas"]["SeasonTeamResponse"];

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getSupabaseAccessToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { ...(init?.headers ?? {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError("Request failed", res.status, data);
  }
  return res.json();
}

/** The member's recap; `owner`: the account it is read for (the server refuses another account's session). */
export const getMySeasonRecap = (owner: string) =>
  requestJson<SeasonRecapResponse>("/api/v1/users/me/season-recap", { headers: expectedUserHeaders(owner) });
/** Acknowledges `owner`'s recap of that season, never another account's. */
export const ackSeasonRecap = (season: number, owner: string, trophyIds: string[] = []) =>
  requestJson<{ acknowledged: boolean }>(`/api/v1/users/me/season-recap/${season}/seen`, {
    method: "POST",
    headers: { ...expectedUserHeaders(owner), "Content-Type": "application/json" },
    body: JSON.stringify({ trophyIds }),
  });
export const getSeasonHonours = (userId: string) => requestJson<SeasonHonoursResponse>(`/api/v1/users/${encodeURIComponent(userId)}/season-honours`);
export const getSeasonTeam = (season: number) => requestJson<SeasonTeamResponse>(`/api/v1/seasons/${season}/team`);

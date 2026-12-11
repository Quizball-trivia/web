import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { ApiError } from "@/lib/api/api";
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

export const getMySeasonRecap = () => requestJson<SeasonRecapResponse>("/api/v1/users/me/season-recap");
export const ackSeasonRecap = (season: number) =>
  requestJson<{ acknowledged: boolean }>(`/api/v1/users/me/season-recap/${season}/seen`, { method: "POST" });
export const getSeasonHonours = (userId: string) => requestJson<SeasonHonoursResponse>(`/api/v1/users/${encodeURIComponent(userId)}/season-honours`);
export const getSeasonTeam = (season: number) => requestJson<SeasonTeamResponse>(`/api/v1/seasons/${season}/team`);

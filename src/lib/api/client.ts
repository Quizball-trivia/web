import {
  ApiError,
  api,
  type ApiRequestOptions,
  type ApiResponse,
  type HttpMethod,
  type PathsWithMethod,
} from "@/lib/api/api";
import { getSupabaseClient, getSupabaseSession } from "@/lib/auth/supabase";

type ApiFetchOptions<
  M extends HttpMethod,
  P extends PathsWithMethod<M>,
> = ApiRequestOptions<M, P> & {
  skipRefresh?: boolean;
};

type Session = NonNullable<Awaited<ReturnType<typeof getSupabaseSession>>>;
const refreshing = new Map<string, Promise<Session | null>>();

async function renew(session: Session) {
  const current = await getSupabaseSession();
  if (!current || current.user.id !== session.user.id) return null;
  if (current.access_token !== session.access_token) return current;

  // Let the SDK handle rotation and terminal refresh failures. Never pass an
  // old refresh token back in after a sign-out or cross-tab account switch.
  const { data, error } = await getSupabaseClient().auth.refreshSession();
  if (error) throw error;
  return data.session;
}

function recover(session: Session) {
  const token = session.access_token;
  const pending = refreshing.get(token);
  if (pending) return pending;
  const renewal = renew(session).finally(() => refreshing.delete(token));
  refreshing.set(token, renewal);
  return renewal;
}

export async function apiFetch<
  M extends HttpMethod,
  P extends PathsWithMethod<M>,
>(method: M, path: P, options: ApiFetchOptions<M, P> = {}): Promise<ApiResponse<M, P>> {
  const headers = new Headers(options.headers);
  if (method !== "get" || options.skipRefresh || options.auth === false ||
      headers.has("Authorization") || String(path).startsWith("/api/v1/auth/")) {
    return api.request(method, path, options);
  }

  const session = await getSupabaseSession();
  if (!session?.access_token) return api.request(method, path, options);

  // Bind the recovery decision to the bearer actually sent.
  headers.set("Authorization", `Bearer ${session.access_token}`);
  try {
    return await api.request(method, path, { ...options, headers });
  } catch (error) {
    // Guest, missing-token, ban and deletion responses do not invalidate
    // the browser session. Account state belongs to the auth store.
    if (!(error instanceof ApiError) || error.status !== 401 || options.signal?.aborted ||
        (error.data as { message?: string } | null)?.message !== "Invalid or expired token") {
      throw error;
    }
    const next = await recover(session);
    if (!next?.access_token || next.user.id !== session.user.id ||
        next.access_token === session.access_token) throw error;
    headers.set("Authorization", `Bearer ${next.access_token}`);
    return api.request(method, path, { ...options, headers });
  }
}

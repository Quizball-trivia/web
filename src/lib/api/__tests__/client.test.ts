import { describe, it, expect, vi, beforeEach } from "vitest";
import { ApiError } from "@/lib/api/api";

const supabaseMocks = vi.hoisted(() => ({
  getSupabaseSession: vi.fn(),
  signOutLocal: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/api/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/api")>("@/lib/api/api");
  return {
    ...actual,
    api: {
      ...actual.api,
      request: vi.fn(),
    },
  };
});

vi.mock("@/lib/auth/supabase", () => ({
  getSupabaseSession: (...args: unknown[]) => supabaseMocks.getSupabaseSession(...args),
  getSupabaseAccessToken: async () => (await supabaseMocks.getSupabaseSession())?.access_token,
  getSupabaseClient: () => ({ auth: { refreshSession: supabaseMocks.refresh } }),
  signOutLocal: (...args: unknown[]) => supabaseMocks.signOutLocal(...args),
}));

import { api } from "@/lib/api/api";
import { apiFetch } from "@/lib/api/client";

const mockedRequest = api.request as unknown as ReturnType<typeof vi.fn>;

const session = (access_token: string, id = "one") => ({ access_token, user: { id } });

beforeEach(() => {
  vi.resetAllMocks();
  supabaseMocks.getSupabaseSession.mockResolvedValue(session("token-a"));
});

describe("apiFetch — refresh recursion guard", () => {
  it("does NOT attempt refresh when the failing request is /api/v1/auth/refresh", async () => {
    mockedRequest.mockRejectedValue?.(undefined);
    mockedRequest.mockRejectedValue(new ApiError("Request failed", 401, null));

    await expect(
      apiFetch("post", "/api/v1/auth/refresh", { auth: false }),
    ).rejects.toBeInstanceOf(ApiError);

    expect(supabaseMocks.getSupabaseSession).not.toHaveBeenCalled();
    expect(mockedRequest).toHaveBeenCalledTimes(1); // no retry
  });

  it("does NOT attempt refresh when the failing request is /api/v1/auth/social-login-token", async () => {
    mockedRequest.mockRejectedValue(new ApiError("Request failed", 401, null));

    await expect(
      apiFetch("post", "/api/v1/auth/social-login-token"),
    ).rejects.toBeInstanceOf(ApiError);

    expect(supabaseMocks.signOutLocal).not.toHaveBeenCalled();
    expect(mockedRequest).toHaveBeenCalledTimes(1);
  });

  it("does NOT attempt refresh for auth:false requests", async () => {
    mockedRequest.mockRejectedValue(new ApiError("Request failed", 401, null));

    await expect(
      apiFetch("get", "/api/v1/users/me", { auth: false }),
    ).rejects.toBeInstanceOf(ApiError);

    expect(supabaseMocks.getSupabaseSession).not.toHaveBeenCalled();
  });

  it("does NOT attempt refresh when skipRefresh is set", async () => {
    mockedRequest.mockRejectedValue(new ApiError("Request failed", 401, null));

    await expect(
      apiFetch("get", "/api/v1/users/me", { skipRefresh: true }),
    ).rejects.toBeInstanceOf(ApiError);

    expect(supabaseMocks.signOutLocal).not.toHaveBeenCalled();
  });
});

describe("apiFetch — 401 recovery", () => {
  const expired = new ApiError("Request failed", 401, { message: "Invalid or expired token" });

  it("uses an already rotated token once and preserves custom headers", async () => {
    supabaseMocks.getSupabaseSession.mockResolvedValueOnce(session("a")).mockResolvedValue(session("b"));
    mockedRequest.mockRejectedValueOnce(expired).mockResolvedValueOnce({ id: "user-1" });
    await expect(apiFetch("get", "/api/v1/users/me", { headers: { "X-Test": "ok" } }))
      .resolves.toEqual({ id: "user-1" });
    const headers = mockedRequest.mock.calls[1][2].headers;
    expect(headers.get("Authorization")).toBe("Bearer b");
    expect(headers.get("X-Test")).toBe("ok");
    expect(supabaseMocks.refresh).not.toHaveBeenCalled();
  });

  it("shares one refresh across a burst and stops on a second rejection", async () => {
    mockedRequest.mockRejectedValue(expired);
    supabaseMocks.refresh.mockResolvedValue({ data: { session: session("new") }, error: null });
    await Promise.all(Array.from({ length: 8 }, () =>
      expect(apiFetch("get", "/api/v1/store/wallet")).rejects.toBe(expired)));
    expect(supabaseMocks.refresh).toHaveBeenCalledTimes(1);
    expect(mockedRequest).toHaveBeenCalledTimes(16);
    expect(supabaseMocks.signOutLocal).not.toHaveBeenCalled();
  });

  it.each([null, session("other", "two")])("does not replay across logout or account switch", async next => {
    supabaseMocks.getSupabaseSession.mockResolvedValueOnce(session("a")).mockResolvedValue(next);
    mockedRequest.mockRejectedValue(expired);
    await expect(apiFetch("get", "/api/v1/users/me")).rejects.toBe(expired);
    expect(mockedRequest).toHaveBeenCalledTimes(1);
    expect(supabaseMocks.refresh).not.toHaveBeenCalled();
    expect(supabaseMocks.signOutLocal).not.toHaveBeenCalled();
  });

  it.each(["Missing auth token", "Unknown guest token", "Account is scheduled for deletion", "Banned"])(
    "does not log out or refresh for %s", async message => {
      const error = new ApiError("Request failed", 401, { message });
      mockedRequest.mockRejectedValue(error);
      await expect(apiFetch("get", "/api/v1/store/wallet")).rejects.toBe(error);
      expect(supabaseMocks.signOutLocal).not.toHaveBeenCalled();
      expect(supabaseMocks.refresh).not.toHaveBeenCalled();
    });

  it("never replays writes, explicit credentials or anonymous requests", async () => {
    mockedRequest.mockRejectedValue(expired);
    await expect(apiFetch("post", "/api/v1/users/me/deletion")).rejects.toBe(expired);
    await expect(apiFetch("get", "/api/v1/users/me", { headers: { Authorization: "Bearer manual" } })).rejects.toBe(expired);
    supabaseMocks.getSupabaseSession.mockResolvedValue(null);
    await expect(apiFetch("get", "/api/v1/users/me")).rejects.toBe(expired);
    expect(mockedRequest).toHaveBeenCalledTimes(3);
    expect(supabaseMocks.refresh).not.toHaveBeenCalled();
    expect(supabaseMocks.signOutLocal).not.toHaveBeenCalled();
  });
});

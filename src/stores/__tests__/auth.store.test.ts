import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/api";
import type { User } from "@/lib/types";

const fetchCurrentUserMock = vi.fn();
const getSupabaseSessionMock = vi.fn();
const signOutLocalMock = vi.fn();
const clearTokensMock = vi.fn();
const storageRemoveMock = vi.fn();
const identifyUserMock = vi.fn();
const resetUserMock = vi.fn();
const logoutServiceMock = vi.fn();
const disconnectSocketMock = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  fetchCurrentUser: (...args: unknown[]) => fetchCurrentUserMock(...args),
}));

vi.mock("@/lib/auth/auth.service", () => ({
  logout: (...args: unknown[]) => logoutServiceMock(...args),
  isBannedAuthError: () => false,
}));

vi.mock("@/lib/auth/supabase", () => ({
  getSupabaseSession: (...args: unknown[]) => getSupabaseSessionMock(...args),
  signOutLocal: (...args: unknown[]) => signOutLocalMock(...args),
}));

vi.mock("@/lib/auth/tokenStorage", () => ({
  clearTokens: () => clearTokensMock(),
}));

vi.mock("@/lib/realtime/socket-client", () => ({
  disconnectSocket: () => disconnectSocketMock(),
}));

vi.mock("@/lib/posthog", () => ({
  identifyUser: (...args: unknown[]) => identifyUserMock(...args),
  resetUser: () => resetUserMock(),
}));

vi.mock("@/lib/analytics/game-events", () => ({
  trackLogout: vi.fn(),
}));

vi.mock("@/utils/storage", () => ({
  STORAGE_KEYS: {
    STORE_WALLET: "store_wallet",
  },
  storage: {
    remove: (...args: unknown[]) => storageRemoveMock(...args),
  },
}));

import { useAuthStore } from "@/stores/auth.store";

const USER: User = {
  id: "u1",
  email: "user@example.com",
  phone_number: null,
  phone_verified_at: null,
  role: "user",
  nickname: null,
  country: null,
  avatar_url: null,
  avatar_customization: null,
  favorite_club: null,
  preferred_language: null,
  onboarding_complete: true,
  progression: {
    level: 1,
    currentLevelXp: 0,
    xpForNextLevel: 100,
    totalXp: 0,
    progressPct: 0,
  },
  created_at: "2026-06-02T00:00:00.000Z",
};

async function runBootstrapWithRetry(): Promise<void> {
  const promise = useAuthStore.getState().bootstrap();
  await vi.advanceTimersByTimeAsync(300);
  await promise;
}

describe("auth store bootstrap", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    useAuthStore.setState({
      status: "loading",
      user: null,
      hasBootstrapped: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("clears legacy tokens and sets anonymous when Supabase has no session", async () => {
    getSupabaseSessionMock.mockResolvedValueOnce(null);

    await useAuthStore.getState().bootstrap();

    expect(fetchCurrentUserMock).not.toHaveBeenCalled();
    expect(clearTokensMock).toHaveBeenCalledTimes(2);
    expect(storageRemoveMock).toHaveBeenCalledWith("store_wallet");
    expect(useAuthStore.getState()).toMatchObject({
      status: "anonymous",
      user: null,
      hasBootstrapped: true,
    });
  });

  it("ignores an old profile 401 after a new sign-in", async () => {
    getSupabaseSessionMock.mockResolvedValueOnce({ access_token: "old" });
    fetchCurrentUserMock.mockImplementationOnce(async () => {
      useAuthStore.getState().setAuthenticated(USER, "owner-a");
      throw new ApiError("Request failed", 401, null);
    });
    await useAuthStore.getState().bootstrap();
    expect(signOutLocalMock).not.toHaveBeenCalled();
    expect(useAuthStore.getState()).toMatchObject({ status: "authenticated", user: USER });
  });

  it("reads the profile once when the page and the sign-in client start together, and keeps nothing afterwards", async () => {
    getSupabaseSessionMock.mockResolvedValue({ access_token: "token-a" });
    let answer!: (user: User) => void;
    fetchCurrentUserMock.mockReturnValueOnce(new Promise<User>((resolve) => { answer = resolve; }));
    const both = [useAuthStore.getState().bootstrap(), useAuthStore.getState().bootstrap({ force: true, share: true })];
    await vi.waitFor(() => expect(fetchCurrentUserMock).toHaveBeenCalled());
    answer(USER);
    await Promise.all(both);
    expect(fetchCurrentUserMock).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState()).toMatchObject({ status: "authenticated", user: USER });

    fetchCurrentUserMock.mockResolvedValueOnce(USER);
    await useAuthStore.getState().bootstrap({ force: true, share: true });
    expect(fetchCurrentUserMock).toHaveBeenCalledTimes(2);
  });

  it("a read begun before a sign-in completed is never shared, so its late refusal signs nobody out", async () => {
    getSupabaseSessionMock.mockResolvedValue({ access_token: "token-a" });
    let refuse!: (error: unknown) => void;
    fetchCurrentUserMock.mockReturnValueOnce(new Promise<User>((_, reject) => { refuse = reject; }));
    const first = useAuthStore.getState().bootstrap();
    await vi.waitFor(() => expect(fetchCurrentUserMock).toHaveBeenCalledTimes(1));
    useAuthStore.getState().setAuthenticated(USER, "owner-a");
    fetchCurrentUserMock.mockResolvedValueOnce(USER);
    const second = useAuthStore.getState().bootstrap({ force: true, share: true });
    refuse(new ApiError("Request failed", 401, null));
    await Promise.all([first, second]);
    expect(signOutLocalMock).not.toHaveBeenCalled();
    expect(useAuthStore.getState()).toMatchObject({ status: "authenticated", user: USER });
  });

  it("a forced start never settles for a read already under way, nor another session's", async () => {
    getSupabaseSessionMock.mockResolvedValueOnce({ access_token: "token-a" }).mockResolvedValue({ access_token: "token-b" });
    let answer!: (user: User) => void;
    fetchCurrentUserMock.mockReturnValueOnce(new Promise<User>((resolve) => { answer = resolve; }));
    const first = useAuthStore.getState().bootstrap();
    await vi.waitFor(() => expect(fetchCurrentUserMock).toHaveBeenCalledTimes(1));
    const other = { ...USER, id: "u2" } as User;
    fetchCurrentUserMock.mockResolvedValue(other);
    await useAuthStore.getState().bootstrap({ force: true, share: true });
    await useAuthStore.getState().bootstrap({ force: true });
    expect(fetchCurrentUserMock).toHaveBeenCalledTimes(3);
    answer(USER);
    await first;
    expect(useAuthStore.getState().user?.id).toBe("u2");
  });

  it("signs out locally and sets anonymous when users/me rejects the Supabase token", async () => {
    getSupabaseSessionMock.mockResolvedValueOnce({ access_token: "token-a" });
    fetchCurrentUserMock.mockRejectedValueOnce(new ApiError("Request failed", 401, null));

    await useAuthStore.getState().bootstrap();

    expect(signOutLocalMock).toHaveBeenCalledTimes(1);
    expect(clearTokensMock).toHaveBeenCalledTimes(2);
    expect(storageRemoveMock).toHaveBeenCalledWith("store_wallet");
    expect(useAuthStore.getState()).toMatchObject({
      status: "anonymous",
      user: null,
      hasBootstrapped: true,
    });
  });

  it("stays loading when users/me still fails transiently after a valid session", async () => {
    getSupabaseSessionMock
      .mockResolvedValueOnce({ access_token: "token-a" })
      .mockResolvedValueOnce({ access_token: "token-a" });
    fetchCurrentUserMock
      .mockRejectedValueOnce(new Error("profile timeout"))
      .mockRejectedValueOnce(new Error("profile still slow"));

    await runBootstrapWithRetry();

    expect(clearTokensMock).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState()).toMatchObject({
      status: "loading",
      user: null,
    });
  });

  it("reads the profile again later after a rate-limited start, and authenticates once it answers", async () => {
    getSupabaseSessionMock.mockResolvedValue({ access_token: "token-a" });
    const limited = new ApiError("Too many requests", 429, { code: "RATE_LIMIT_EXCEEDED" });
    fetchCurrentUserMock
      .mockRejectedValueOnce(limited)
      .mockRejectedValueOnce(limited)
      .mockRejectedValueOnce(limited)
      .mockResolvedValueOnce(USER);

    await runBootstrapWithRetry();
    expect(useAuthStore.getState().status).toBe("loading");
    expect(fetchCurrentUserMock).toHaveBeenCalledTimes(2);

    // One more refusal (backing off), then the profile answers: no page reload needed.
    await vi.advanceTimersByTimeAsync(30_000);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(fetchCurrentUserMock).toHaveBeenCalledTimes(4);
    expect(useAuthStore.getState()).toMatchObject({ status: "authenticated", user: USER });

    // Recovered: nothing else is scheduled.
    await vi.advanceTimersByTimeAsync(120_000);
    expect(fetchCurrentUserMock).toHaveBeenCalledTimes(4);
    getSupabaseSessionMock.mockReset();
  });

  it("authenticates when the single retry succeeds", async () => {
    getSupabaseSessionMock
      .mockResolvedValueOnce({ access_token: "token-a" })
      .mockResolvedValueOnce({ access_token: "token-a" });
    fetchCurrentUserMock
      .mockRejectedValueOnce(new Error("profile timeout"))
      .mockResolvedValueOnce(USER);

    await runBootstrapWithRetry();

    expect(clearTokensMock).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState()).toMatchObject({
      status: "authenticated",
      user: USER,
      hasBootstrapped: true,
    });
    expect(identifyUserMock).toHaveBeenCalledWith(
      "u1",
      expect.objectContaining({
        $email: "user@example.com",
        $name: "user@example.com",
        email: "user@example.com",
        name: "user@example.com",
      }),
      // Person properties now ride on the $identify call (no separate $set
      // event); the 3rd arg is the $set_once block.
      expect.objectContaining({
        signup_date: expect.anything(),
        first_email: "user@example.com",
      }),
    );
  });

  it("keeps authenticated UI visible when forced background bootstrap has transient failures", async () => {
    getSupabaseSessionMock
      .mockRejectedValueOnce(new Error("session read failed"))
      .mockRejectedValueOnce(new Error("still failed"));
    useAuthStore.setState({
      status: "authenticated",
      user: USER,
      hasBootstrapped: true,
    });

    await runBootstrapWithRetry();

    expect(useAuthStore.getState()).toMatchObject({
      status: "authenticated",
      user: USER,
      hasBootstrapped: true,
    });
  });
});

describe("auth store with another account's session", () => {
  const OTHER = { ...USER, id: "u2" } as User;
  const sessionOf = (owner: string) => ({ access_token: `token-${owner}`, user: { id: owner } });
  const busy = new ApiError("Service unavailable", 503, null);

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.resetAllMocks();
    useAuthStore.setState({ status: "loading", user: null, hasBootstrapped: false });
    useAuthStore.getState().setAuthenticated(USER, "owner-a");
  });
  afterEach(() => { vi.useRealTimers(); });

  it("does not keep the first account when the second one's profile fails: it waits, then shows the second", async () => {
    getSupabaseSessionMock.mockResolvedValue(sessionOf("owner-b"));
    fetchCurrentUserMock.mockRejectedValueOnce(busy).mockRejectedValueOnce(busy).mockResolvedValue(OTHER);
    const start = useAuthStore.getState().bootstrap({ force: true });
    await vi.advanceTimersByTimeAsync(300);
    await start;
    expect(useAuthStore.getState()).toMatchObject({ status: "loading", user: null });
    expect(resetUserMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(useAuthStore.getState()).toMatchObject({ status: "authenticated", user: OTHER });
  });

  it("keeps the same account through the same failures, also after its profile was edited here", async () => {
    getSupabaseSessionMock.mockResolvedValue(sessionOf("owner-a"));
    fetchCurrentUserMock.mockRejectedValue(busy);
    const edited = { ...USER, nickname: "New name" } as User;
    useAuthStore.getState().setAuthenticated(edited);
    const start = useAuthStore.getState().bootstrap({ force: true });
    await vi.advanceTimersByTimeAsync(300);
    await start;
    expect(useAuthStore.getState()).toMatchObject({ status: "authenticated", user: edited });
  });

  it("an edit the first account saved late neither replaces the second one nor stops its start", async () => {
    getSupabaseSessionMock.mockResolvedValue(sessionOf("owner-b"));
    let answer!: (user: User) => void;
    fetchCurrentUserMock.mockReturnValueOnce(new Promise<User>((resolve) => { answer = resolve; }));
    const start = useAuthStore.getState().bootstrap({ force: true });
    await vi.advanceTimersByTimeAsync(0);
    useAuthStore.getState().setAuthenticated({ ...USER, nickname: "Late" });
    answer(OTHER);
    await start;
    expect(useAuthStore.getState().user).toEqual(OTHER);
    useAuthStore.getState().setAuthenticated({ ...USER, nickname: "Later" });
    expect(useAuthStore.getState().user).toEqual(OTHER);
  });

  it("an edit saved late does not sign the player back in after they signed out", () => {
    useAuthStore.getState().setAnonymous();
    useAuthStore.getState().setAuthenticated({ ...USER, nickname: "Late" });
    expect(useAuthStore.getState()).toMatchObject({ status: "anonymous", user: null });
  });

  it("a replaced start settles only once the newest one has", async () => {
    getSupabaseSessionMock.mockResolvedValue(sessionOf("owner-b"));
    const answers: Array<(user: User) => void> = [];
    fetchCurrentUserMock.mockImplementation(() => new Promise<User>((resolve) => { answers.push(resolve); }));
    let settled = false;
    const first = useAuthStore.getState().bootstrap({ force: true }).then(() => { settled = true; });
    await vi.advanceTimersByTimeAsync(0);
    const second = useAuthStore.getState().bootstrap({ force: true });
    await vi.advanceTimersByTimeAsync(0);
    answers[0]!(OTHER);
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);
    answers[1]!(OTHER);
    await Promise.all([first, second]);
    expect(useAuthStore.getState()).toMatchObject({ status: "authenticated", user: OTHER });
  });
});

describe("auth store logout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      status: "authenticated",
      user: USER,
      hasBootstrapped: true,
    });
  });

  it("disconnects realtime socket before clearing the auth session", async () => {
    const calls: string[] = [];
    disconnectSocketMock.mockImplementationOnce(() => calls.push("disconnectSocket"));
    logoutServiceMock.mockImplementationOnce(async () => {
      calls.push("logoutService");
    });

    await useAuthStore.getState().logout();

    expect(calls).toEqual(["disconnectSocket", "logoutService"]);
    expect(disconnectSocketMock).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState()).toMatchObject({
      status: "anonymous",
      user: null,
      hasBootstrapped: true,
    });
  });
});

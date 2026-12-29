import { afterEach, beforeEach, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ token: "member-jwt" as string | null }));
const finish = vi.hoisted(() => ({ notify: vi.fn() }));

vi.mock("@/lib/config", () => ({ API_BASE_URL: "https://api.test", CLIENT_PLATFORM: "web", SEASON_3_ENABLED: true }));
vi.mock("@/lib/auth/supabase", () => ({ getSupabaseAccessToken: async () => session.token }));
vi.mock("@/lib/guest/guestSession", () => ({ GUEST_TOKEN_HEADER: "x-guest-token" }));
vi.mock("@/features/rewards/finishEvents", () => ({ notifyFinish: finish.notify }));

import { LONGSHOT_PRACTICE_KEY, claimPracticeLongshot, resetPracticeClaimForTests } from "../practiceClaim";

const answer = (status: number, body: unknown = null) => vi.fn(async (_url: string, init?: RequestInit) => ({ sent: init, ok: status >= 200 && status < 300, status, json: async () => body }) as unknown as Response);
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  session.token = "member-jwt";
  finish.notify.mockClear();
  resetPracticeClaimForTests();
  window.sessionStorage.clear();
});
afterEach(() => vi.unstubAllGlobals());

it("hands the tab's practice session to the server once, announces the counted run and drops the session", async () => {
  window.sessionStorage.setItem(LONGSHOT_PRACTICE_KEY, "practice-1");
  const fetchMock = answer(200, { claimed: true, ref: "run-9" });
  vi.stubGlobal("fetch", fetchMock);
  claimPracticeLongshot("user-1");
  claimPracticeLongshot("user-1");
  await settle();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0]!;
  expect(url).toBe("https://api.test/api/v1/guest/practice/sky-shot/claim");
  expect(init?.method).toBe("POST");
  expect(init?.headers).toMatchObject({ "x-guest-token": "practice-1", Authorization: "Bearer member-jwt", "x-journey-member-id": "user-1" });
  expect(finish.notify).toHaveBeenCalledWith({ source: "sky_shot", ref: "run-9" });
  expect(window.sessionStorage.getItem(LONGSHOT_PRACTICE_KEY)).toBeNull();
});

it("a final no drops the session and announces nothing", async () => {
  for (const fetchMock of [answer(200, { claimed: false, ref: null }), answer(401)]) {
    resetPracticeClaimForTests();
    window.sessionStorage.setItem(LONGSHOT_PRACTICE_KEY, "practice-2");
    vi.stubGlobal("fetch", fetchMock);
    claimPracticeLongshot("user-1");
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem(LONGSHOT_PRACTICE_KEY)).toBeNull();
  }
  expect(finish.notify).not.toHaveBeenCalled();
});

it("a server that is busy or unreachable keeps the session for the next session read", async () => {
  window.sessionStorage.setItem(LONGSHOT_PRACTICE_KEY, "practice-3");
  const busy = answer(503);
  vi.stubGlobal("fetch", busy);
  claimPracticeLongshot("user-1");
  await settle();
  expect(window.sessionStorage.getItem(LONGSHOT_PRACTICE_KEY)).toBe("practice-3");
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
  claimPracticeLongshot("user-1");
  await settle();
  expect(window.sessionStorage.getItem(LONGSHOT_PRACTICE_KEY)).toBe("practice-3");
  const ok = answer(200, { claimed: true, ref: "run-3" });
  vi.stubGlobal("fetch", ok);
  claimPracticeLongshot("user-1");
  await settle();
  expect(ok).toHaveBeenCalledTimes(1);
  expect(finish.notify).toHaveBeenCalledWith({ source: "sky_shot", ref: "run-3" });
});

it("asks nothing in a tab that practised no Longshot, or without a member session", async () => {
  const fetchMock = answer(200, { claimed: true, ref: "run-1" });
  vi.stubGlobal("fetch", fetchMock);
  claimPracticeLongshot("user-1");
  await settle();
  window.sessionStorage.setItem(LONGSHOT_PRACTICE_KEY, "practice-4");
  session.token = null;
  claimPracticeLongshot("user-1");
  await settle();
  expect(fetchMock).not.toHaveBeenCalled();
  expect(window.sessionStorage.getItem(LONGSHOT_PRACTICE_KEY)).toBe("practice-4");
});

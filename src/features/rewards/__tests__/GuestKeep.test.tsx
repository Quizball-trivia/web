import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const guest = vi.hoisted(() => ({ token: null as string | null, kind: "guest" as "guest" | "member" }));
const auth = vi.hoisted(() => ({ open: vi.fn() }));

vi.mock("@/lib/config", () => ({ API_BASE_URL: "https://api.test", SEASON_3_ENABLED: true }));
vi.mock("@/lib/guest/guestSession", () => ({ GUEST_TOKEN_HEADER: "x-guest-token", peekGuestToken: () => guest.token }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ useRealtimePrincipal: () => ({ kind: guest.kind }) }));
vi.mock("@/stores/authPrompt.store", () => ({ useAuthPromptStore: (select: (s: typeof auth) => unknown) => select(auth) }));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: string, values?: Record<string, unknown>) => (values ? `${key} ${JSON.stringify(values)}` : key) }),
}));
vi.mock("@/hooks/useTierLabel", () => ({ useTierLabel: () => (tier: string) => `tier:${tier}` }));
vi.mock("@/features/store/components/CoinIcon", () => ({ CoinIcon: () => null }));

import { GuestResultsCta } from "@/features/friend/components/GuestResultsCta";
import { resetGuestKeepForTests } from "../GuestKeep";

const answers = (tray: unknown, progress: unknown, status = 200) => vi.fn(async (url: string, init?: { headers: Record<string, string> }) => ({
  sent: init,
  ok: status === 200,
  status,
  json: async () => (url.endsWith("/rewards/guest-tray") ? tray : progress),
}) as unknown as Response);

beforeEach(() => {
  guest.token = "tok-1";
  guest.kind = "guest";
  auth.open.mockClear();
  resetGuestKeepForTests();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("names what the server holds for the guest and opens sign-up", async () => {
  const fetchMock = answers(
    { matchday: true, debut: true, coins: 100, cap: 3000, claimed: false },
    { games: [{ game: "zone_match", placed: true, placement: { played: 3, needed: 3 }, rp: 581, tier: "Bench" }], coins: 300 },
  );
  vi.stubGlobal("fetch", fetchMock);
  const { container } = render(<GuestResultsCta />);
  await waitFor(() => expect(container.querySelector("[data-guest-results-keep]")).not.toBeNull());
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock.mock.calls.every(([, init]) => init?.headers["x-guest-token"] === "tok-1")).toBe(true);
  expect(container.querySelector('[data-guest-keep-item="rank"]')?.textContent).toContain("tier:Bench · 581");
  // The tray's coins and the ranked ones are one promise.
  expect(container.querySelector('[data-guest-keep-item="coins"]')?.textContent).toContain('"count":400');
  expect(container.querySelector('[data-guest-keep-item="matchday"]')).not.toBeNull();
  expect(container.querySelector('[data-guest-keep-item="debut"]')).not.toBeNull();
  fireEvent.click(screen.getByTestId("guest-results-cta"));
  expect(auth.open).toHaveBeenCalledWith("signup");
});

it("never promises more coins than the cap, and shows placement before a tier", async () => {
  vi.stubGlobal("fetch", answers(
    { matchday: false, debut: false, coins: 2900, cap: 3000, claimed: false },
    { games: [{ game: "zone_match", placed: false, placement: { played: 1, needed: 3 } }], coins: 900 },
  ));
  const { container } = render(<GuestResultsCta />);
  await waitFor(() => expect(container.querySelector('[data-guest-keep-item="coins"]')).not.toBeNull());
  expect(container.querySelector('[data-guest-keep-item="coins"]')?.textContent).toContain('"count":3000');
  expect(container.querySelector('[data-guest-keep-item="rank"]')?.textContent).toContain("1");
  expect(container.querySelector('[data-guest-keep-item="matchday"]')).toBeNull();
});

it("keeps the plain line when nothing is held, a tray is already claimed, or the reads fail", async () => {
  for (const fetchMock of [
    answers({ enabled: false }, null),
    answers({ matchday: true, debut: true, coins: 100, cap: 3000, claimed: true }, null),
    answers(null, null, 500),
  ]) {
    resetGuestKeepForTests();
    vi.stubGlobal("fetch", fetchMock);
    const { container, unmount } = render(<GuestResultsCta />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await Promise.resolve();
    expect(container.querySelector("[data-guest-results-keep]")).toBeNull();
    expect(screen.getByTestId("guest-results-cta").textContent).toBe("friend.guestKeepResults");
    unmount();
  }
});

it("asks nothing without a guest session, and draws nothing for a member", () => {
  const fetchMock = answers({}, null);
  vi.stubGlobal("fetch", fetchMock);
  guest.token = null;
  const first = render(<GuestResultsCta />);
  expect(screen.getByTestId("guest-results-cta").textContent).toBe("friend.guestKeepResults");
  first.unmount();
  guest.token = "tok-1";
  guest.kind = "member";
  const { container } = render(<GuestResultsCta />);
  expect(container.firstChild).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

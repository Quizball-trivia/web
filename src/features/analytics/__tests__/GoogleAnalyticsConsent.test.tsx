import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const path = vi.hoisted(() => ({ now: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.now }));
vi.mock("@/lib/analytics/google-analytics", () => ({
  googleAnalyticsChoice: () => null, googleAnalyticsId: () => "G-TEST", isGoogleAnalyticsPath: () => true,
  setGoogleAnalyticsChoice: vi.fn(), subscribeToGoogleAnalyticsChoice: () => () => undefined, trackGooglePageView: vi.fn(),
}));

import { GoogleAnalyticsConsent } from "../GoogleAnalyticsConsent";

describe("the analytics notice", () => {
  it.each(["/free-kicks", "/trivia-mines", "/ranked2", "/orshabatoba", "/online/football-treble", "/online/tenable", "/sala/00000000-0000-4000-8000-000000000000", "/sky-shot", "/tic-tac-toe", "/auction", "/game/123", "/pistas", "/daily/challenges/countdown", "/friend/room/AB1234"])("never covers a search or a game: %s", (at) => {
    path.now = at;
    render(<GoogleAnalyticsConsent />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each(["/en", "/play", "/football-treble", "/en/football-games/football-treble", "/en/football-games/auction", "/daily/challenges", "/play/game/sky-shot", "/play/friend"])("still asks on %s", (at) => {
    path.now = at;
    render(<GoogleAnalyticsConsent />);
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });
});

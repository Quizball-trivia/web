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
  it.each(["/online/football-treble", "/online/tenable", "/sala/00000000-0000-4000-8000-000000000000"])("never covers a search or a game: %s", (at) => {
    path.now = at;
    render(<GoogleAnalyticsConsent />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each(["/en", "/play", "/football-treble", "/en/football-games/football-treble"])("still asks on %s", (at) => {
    path.now = at;
    render(<GoogleAnalyticsConsent />);
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });
});

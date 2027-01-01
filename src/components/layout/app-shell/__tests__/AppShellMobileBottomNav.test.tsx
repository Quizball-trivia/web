import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import { LOCALES } from "@/lib/i18n/locale";
import { messages } from "@/lib/i18n/messages";
import { AppShellMobileBottomNav } from "../AppShellMobileBottomNav";

const audience = vi.hoisted(() => ({ shown: true }));
vi.mock("@/features/live-event/useShowsEventsTab", () => ({ useShowsEventsTab: () => audience.shown }));
const unlocks = vi.hoisted(() => ({ fresh: false }));
vi.mock("@/features/unlock/newUnlocks", () => ({ useHasNewUnlocks: () => unlocks.fresh, openOwnCollection: vi.fn() }));

// The tabs share the width by the length of their words (measured 2026-12-30: six fit on a 375px phone in every language).
const MAX_LABEL_CHARS = 12;

describe("AppShellMobileBottomNav labels", () => {
  beforeEach(() => { audience.shown = true; unlocks.fresh = false; });

  it.each(LOCALES)("%s: every tab label is short enough for one line", (locale) => {
    const nav = messages[locale].navigation;
    for (const label of [nav.home, nav.friends, nav.leaderboardShort, nav.events, nav.store, nav.profile]) {
      expect(label.trim().length, `${locale}: "${label}"`).toBeGreaterThan(0);
      expect(label.length, `${locale}: "${label}"`).toBeLessThanOrEqual(MAX_LABEL_CHARS);
    }
  });

  it("is announced by the label it shows (Spanish shows \"Ranking\")", () => {
    render(
      <FixedLocaleProvider locale="es">
        <AppShellMobileBottomNav isPathActive={() => false} socialBadgeCount={0} />
      </FixedLocaleProvider>,
    );
    for (const link of screen.getAllByRole("link")) expect(link).toHaveAccessibleName(link.querySelector("span")?.textContent ?? "");
  });

  it("never breaks a label mid-word: one line, cut with an ellipsis if it must be", () => {
    render(
      <FixedLocaleProvider locale="en">
        <AppShellMobileBottomNav isPathActive={() => false} socialBadgeCount={0} />
      </FixedLocaleProvider>,
    );
    expect(screen.getByRole("link", { name: "Leaderboard" })).toHaveAttribute("href", "/leaderboard");
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(6);
    for (const link of links) {
      const text = link.querySelector("span");
      expect(text?.className).toContain("truncate");
      expect(text?.className).not.toContain("overflow-wrap");
    }
  });

  it("has no Events tab for people the show is not for", () => {
    audience.shown = false;
    render(
      <FixedLocaleProvider locale="en">
        <AppShellMobileBottomNav isPathActive={() => false} socialBadgeCount={0} />
      </FixedLocaleProvider>,
    );
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/play", "/social", "/leaderboard", "/store", "/profile"]);
  });

  it("Profile carries the red dot and opens the Collection while something new waits there", () => {
    unlocks.fresh = true;
    const { container } = render(
      <FixedLocaleProvider locale="en">
        <AppShellMobileBottomNav isPathActive={() => false} socialBadgeCount={0} />
      </FixedLocaleProvider>,
    );
    const profile = screen.getByRole("link", { name: /Profile/ });
    expect(profile).toHaveAttribute("href", "/profile?tab=collection");
    expect(container.querySelectorAll("[data-new-dot]")).toHaveLength(1);
    expect(profile.querySelector("[data-new-dot]")).not.toBeNull();
  });
});

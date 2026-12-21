import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import { LOCALES } from "@/lib/i18n/locale";
import { messages } from "@/lib/i18n/messages";
import { AppShellMobileBottomNav } from "../AppShellMobileBottomNav";

// A fifth of a 390px phone holds about 12 characters at the nav's 10px type (Georgian and Greek run wider).
const MAX_LABEL_CHARS = 11;

describe("AppShellMobileBottomNav labels", () => {
  it.each(LOCALES)("%s: every tab label is short enough for one line", (locale) => {
    const nav = messages[locale].navigation;
    for (const label of [nav.home, nav.friends, nav.leaderboardShort, nav.events, nav.store]) {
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
    expect(links).toHaveLength(5);
    for (const link of links) {
      const text = link.querySelector("span");
      expect(text?.className).toContain("truncate");
      expect(text?.className).not.toContain("overflow-wrap");
    }
  });
});

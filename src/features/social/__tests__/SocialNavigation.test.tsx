import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppShellMobileBottomNav } from "@/components/layout/app-shell/AppShellMobileBottomNav";
import { isPathActive, navPathOf } from "@/components/layout/app-shell/appShell.helpers";
import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import { SocialNavigation } from "../SocialNavigation";

describe("Social navigation", () => {
  it("keeps friends and rooms under Lobbies while leaving game links under Play", () => {
    expect(navPathOf("/play/friend")).toBe("/play/friend");
    expect(navPathOf("/friend/room/ABCD12")).toBe("/play/friend");
    expect(navPathOf("/social")).toBe("/play/friend");
    expect(navPathOf("/play")).toBe("/play");
    render(
      <FixedLocaleProvider locale="en">
        <SocialNavigation active="rooms" incomingCount={2} />
      </FixedLocaleProvider>,
    );
    expect(screen.getByRole("link", { name: /lobbies/i, current: "page" })).toHaveAttribute(
      "href",
      "/play/friend",
    );
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("link", { name: /friends.*2/i })).toHaveAttribute("href", "/social#friends");
  });

  it.each(["/play/friend", "/social", "/friend/room/ABCD12"])(
    "keeps one active mobile destination on %s",
    (path) => {
      render(
        <FixedLocaleProvider locale="en">
          <AppShellMobileBottomNav
            isPathActive={(item) => isPathActive(navPathOf(path), item)}
            socialBadgeCount={3}
          />
        </FixedLocaleProvider>,
      );
      const active = screen.getByRole("link", { current: "page" });
      expect(active).toHaveAccessibleName(/lobbies.*3/i);
      expect(active).toHaveAttribute("href", "/play/friend");
      expect(screen.getAllByRole("link")).toHaveLength(5);
    },
  );
});

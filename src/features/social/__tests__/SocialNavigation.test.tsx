import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppShellMobileBottomNav } from "@/components/layout/app-shell/AppShellMobileBottomNav";
import { isPathActive, navPathOf } from "@/components/layout/app-shell/appShell.helpers";
import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import { SocialNavigation } from "../SocialNavigation";

vi.mock("@/features/live-event/useShowsEventsTab", () => ({ useShowsEventsTab: () => true }));
vi.mock("@/features/unlock/newUnlocks", () => ({ useHasNewUnlocks: () => false, openOwnCollection: () => {} }));

describe("Social navigation", () => {
  it("keeps friends and rooms under Friends while leaving game links under Play", () => {
    expect(navPathOf("/social")).toBe("/social");
    expect(navPathOf("/play/friend")).toBe("/social");
    expect(navPathOf("/friend/room/ABCD12")).toBe("/social");
    expect(navPathOf("/play")).toBe("/play");
    render(
      <FixedLocaleProvider locale="en">
        <SocialNavigation active="rooms" incomingCount={2} />
      </FixedLocaleProvider>,
    );
    expect(screen.getByRole("link", { name: /rooms/i, current: "page" })).toHaveAttribute("href", "/play/friend");
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("link", { name: /friends.*2/i })).toHaveAttribute("href", "/social");
  });

  it.each(["/social", "/play/friend", "/friend/room/ABCD12"])("keeps one active mobile destination on %s", (path) => {
    render(
      <FixedLocaleProvider locale="en">
        <AppShellMobileBottomNav isPathActive={(item) => isPathActive(navPathOf(path), item)} socialBadgeCount={3} />
      </FixedLocaleProvider>,
    );
    const active = screen.getByRole("link", { current: "page" });
    expect(active).toHaveAccessibleName(/friends.*3/i);
    expect(active).toHaveAttribute("href", "/social");
    expect(screen.getAllByRole("link")).toHaveLength(6);
  });
});

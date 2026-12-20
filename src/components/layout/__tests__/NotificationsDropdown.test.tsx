import { render, screen } from "@testing-library/react";
import type React from "react";
import { describe, expect, it, vi } from "vitest";

const notifications = vi.hoisted(() => ({
  items: [
    {
      id: "n-ticket-only",
      type: "wallet",
      title: { en: "Wallet update" },
      body: { en: "Your balance changed." },
      data: { ticketsDelta: 1 },
      createdAt: "2026-11-01T10:00:00.000Z",
      readAt: "2026-11-01T10:05:00.000Z",
    },
    {
      id: "n-mixed",
      type: "wallet",
      title: { en: "Admin grant" },
      body: { en: "You received a grant." },
      data: { coinsDelta: 50, ticketsDelta: 2, xpDelta: 10 },
      createdAt: "2026-11-02T10:00:00.000Z",
      readAt: "2026-11-02T10:05:00.000Z",
    },
  ],
  unreadCount: 0,
}));

vi.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
// eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
vi.mock("next/image", () => ({ default: ({ src, alt }: { src: string; alt?: string }) => <img src={src} alt={alt ?? ""} /> }));
vi.mock("motion/react", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: new Proxy({}, {
    get: () => (props: Record<string, unknown> & { children?: React.ReactNode }) => {
      const { children, initial, animate, exit, transition, layout, ...rest } = props;
      void initial; void animate; void exit; void transition; void layout;
      return <div {...rest}>{children}</div>;
    },
  }),
}));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key, locale: "en" }) }));
vi.mock("@/lib/queries/notifications.queries", () => ({
  useNotifications: () => ({ data: notifications }),
  useMarkAllNotificationsRead: () => ({ mutate: vi.fn() }),
}));
vi.mock("@/lib/queries/social.queries", () => ({ useFriendRequests: () => ({ data: { incoming: [] } }) }));
vi.mock("@/features/social/hooks/useFriendRequestMutations", () => ({
  useFriendRequestMutations: () => ({
    acceptRequestMutation: { mutateAsync: vi.fn() },
    declineRequestMutation: { mutateAsync: vi.fn() },
  }),
}));
vi.mock("@/stores/realtimeMatch.store", () => {
  const state = { challengeInvites: [], removeChallengeInvite: vi.fn(), beginLobbyHandoff: vi.fn() };
  return { useRealtimeMatchStore: (selector: (s: typeof state) => unknown) => selector(state) };
});
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => ({ on: vi.fn(), off: vi.fn(), emit: vi.fn() }) }));
vi.mock("@/lib/analytics/game-events", () => ({
  trackChallengeInviteAccepted: vi.fn(),
  trackChallengeInviteDeclined: vi.fn(),
}));

import { NotificationsDropdown } from "../NotificationsDropdown";

describe("NotificationsDropdown historical wallet notifications", () => {
  it("hides ticket-only notices and shows mixed ones without ticket chips or text", () => {
    const { container } = render(<NotificationsDropdown badgeCount={0} />);

    expect(screen.queryByText("Wallet update")).not.toBeInTheDocument();
    expect(screen.queryByText("Your balance changed.")).not.toBeInTheDocument();

    expect(screen.getByText("Admin grant")).toBeInTheDocument();
    expect(screen.queryByText("You received a grant.")).not.toBeInTheDocument();
    expect(screen.getByText(/\+50/)).toBeInTheDocument();
    expect(screen.getByText(/\+10/)).toBeInTheDocument();
    expect(screen.queryByText(/\+2\b/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\+1\b/)).not.toBeInTheDocument();

    const imageSources = Array.from(container.querySelectorAll("img")).map((img) => img.getAttribute("src") ?? "");
    expect(imageSources.some((src) => src.includes("ticket"))).toBe(false);
  });
});

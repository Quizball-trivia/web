import type { AnchorHTMLAttributes } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { storage, STORAGE_KEYS } from "@/utils/storage";
import { PlayNowLink } from "../PlayNowLink";
import { SignInLink } from "../PublicLinks";

const mocks = vi.hoisted(() => ({ push: vi.fn(), signup: vi.fn(), principal: vi.fn(async () => null) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }), usePathname: () => "/en/football-games/auction" }));
vi.mock("next/link", () => ({ default: ({ prefetch, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { prefetch?: boolean }) => <a {...props} data-prefetch={String(prefetch)} /> }));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (selector: (s: { status: string }) => unknown) => selector({ status: "anonymous" }) }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ ensureGuestPrincipal: mocks.principal }));
vi.mock("@/lib/posthog", () => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/analytics/public-games.analytics", () => ({ trackGameCardClick: vi.fn(), trackPlayNowClick: vi.fn(), trackGamesSignupClick: mocks.signup }));

// A browser that blocks site data: every touch of the storage throws.
beforeEach(() => {
  vi.clearAllMocks();
  const blocked = () => { throw new DOMException("blocked", "SecurityError"); };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
});
afterEach(() => { vi.unstubAllGlobals(); });

it("removing and clearing throw nothing", () => {
  expect(() => storage.remove(STORAGE_KEYS.POST_AUTH_REDIRECT)).not.toThrow();
  expect(() => storage.clear()).not.toThrow();
});

it("a guest who cannot play leads on to the sign-in", async () => {
  mocks.principal.mockResolvedValueOnce(null);
  render(<PlayNowLink modeId="auction" locale="en" guestHref="/auction?source=practice_bot" memberHref="/auction">Play now</PlayNowLink>);
  fireEvent.click(screen.getByRole("button", { name: /Play now/ }));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/play?signin=1"));
});

it("the sign-in link leads on to the sign-in", () => {
  render(<SignInLink placement="test" returnTo="/auction">Join</SignInLink>);
  const link = screen.getByRole("link");
  expect(link).toHaveAttribute("href", "/play?signin=1");
  // The handler ran to its end: the press is counted after the place to return to is written.
  fireEvent.click(link);
  expect(mocks.signup).toHaveBeenCalledOnce();
});

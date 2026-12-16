import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { StoreOffers } from "../PremiumStoreOffer";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: () => "Coins" }) }));
vi.mock("@/features/season-road/SeasonRoadEntry", () => ({ StoreRoadBoundary: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/features/season-road/SeasonRoadBanners", () => ({ TicketBanner: () => null, seasonRoadHref: () => "/store/road" }));
vi.mock("@/features/season-road/useRoad", () => ({ useRoad: () => ({ road: { passItems: Array(13) } }) }));
const passState = vi.hoisted(() => ({ state: "locked", offer: { price: 10000 }, allHeld: false }));
vi.mock("@/features/season-road/usePass", () => ({ useSeasonPass: () => passState }));

it("keeps standalone routes and the quoted pass price separate from subscription prices", () => {
  render(<StoreOffers />);
  const banner = screen.getByRole("button", { name: /View plans/ });
  expect(banner).toHaveTextContent("$39.99 / year");
  expect(banner).toHaveTextContent("$4.99 / month");
  const pass = screen.getByRole("link", { name: /10,000/ });
  expect(pass).toHaveTextContent("Unlock all");
  expect(banner).not.toHaveTextContent(/season pass/i);
  expect(pass).toHaveAttribute("href", "/store/road?pass=buy");
  expect(screen.queryByRole("link", { name: /1 ticket/ })).toBeNull();
  expect(screen.getByRole("link", { name: /Coin packs/ })).toHaveAttribute("href", "#coins");
});

it("offers the same coin unlock to an active Premium member", () => {
  const membership = { active: true, state: "active", plan: "year" as const, paidUntil: "2030-01-01", cancelAtEnd: false };
  const client = new QueryClient();
  render(<QueryClientProvider client={client}><StoreOffers membership={membership} /></QueryClientProvider>);
  expect(screen.getByRole("link", { name: /10,000/ })).toHaveAttribute("href", "/store/road?pass=buy");
  expect(screen.getByText(/Quizball Premium/)).toBeVisible();
});

it("shows a completed collection without claiming the player purchased a pass", () => {
  passState.state = "unavailable";
  passState.allHeld = true;
  render(<StoreOffers />);
  expect(screen.getByRole("link", { name: /13\/13/ })).toHaveAttribute("href", "/store/road");
  expect(screen.queryByText("Unlock all")).toBeNull();
});

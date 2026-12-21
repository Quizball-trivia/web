import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { IDLE } from "../zoneMatch.machine";
import { FullTime } from "../ZoneMatchPrototype";

it("full time shows the rank card once (it was drawn twice on launch night)", () => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() })) as never;
  const seat = (name: string) => ({ name, avatarCustomization: null, rankPoints: null }) as never;
  render(<QueryClientProvider client={new QueryClient()}><FullTime state={{ ...IDLE, stage: "fulltime" } as never} player={seat("You")} opponent={seat("Them")} onPlayAgain={vi.fn()} onExit={vi.fn()} rankResult={<p>rank card</p>} /></QueryClientProvider>);
  expect(screen.getAllByText("rank card")).toHaveLength(1);
});

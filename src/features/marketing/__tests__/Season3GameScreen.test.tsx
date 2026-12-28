import { render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PublicGame } from "@/lib/seo/public-games";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/en/football-games/quiz-match",
}));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (selector: (s: { status: string }) => unknown) => selector({ status: "anonymous" }) }));
vi.mock("@/lib/posthog", () => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ ensureGuestPrincipal: vi.fn(async () => null) }));
vi.mock("@/features/play-redesign/v2/ArtPanel", () => ({ ArtPanel: ({ slug }: { slug: string }) => <div data-testid="art">{slug}</div> }));
vi.mock("@/features/demos/DemoModeArt", () => ({ DemoModeArt: () => <div /> }));
vi.mock("../public/DeferredCardArt", () => ({ DeferredCardArt: () => <div /> }));
vi.mock("../public/PublicPageBoard", () => ({ PublicPageBoard: ({ modeId, title }: { modeId: string; title?: string }) => <div data-testid="top-ten">{modeId}:{title}</div> }));

const rank = vi.hoisted(() => ({ open: true }));
vi.mock("@/features/online-kit/useRankState", () => ({ useRankedOpen: (key: string) => rank.open && key === "zone_match" }));

let PracticeScreen: typeof import("../PublicGameScreen").PublicGameScreen;
let Screen: typeof import("../Season3GameScreen").Season3GameScreen;
let game: (modeId: string) => PublicGame;

beforeAll(async () => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SEASON_3", "1");
  for (const key of ["NEXT_PUBLIC_S3_FOOTBALL_CHESS", "NEXT_PUBLIC_RANKED_V2", "NEXT_PUBLIC_ZONE_BOT", "NEXT_PUBLIC_GUEST_LOBBIES"]) vi.stubEnv(key, "1");
  ({ PublicGameScreen: PracticeScreen } = await import("../PublicGameScreen"));
  ({ Season3GameScreen: Screen } = await import("../Season3GameScreen"));
  const { findPublicGameByModeId } = await import("@/lib/seo/public-games");
  game = (modeId) => findPublicGameByModeId(modeId)!;
});
afterAll(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Season3GameScreen", () => {
  it("Kick Off: quick match, Play ranked sign-up above today's ranked Top 10", () => {
    render(<Screen game={game("quizMatch")} locale="en" />);
    expect(screen.getByRole("heading", { level: 1, name: "Kick Off" })).toBeInTheDocument();
    expect(screen.getByText("Quick match")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Play now/ })).toBeInTheDocument();
    expect(screen.getByText(/Your guest rank is temporary/)).toBeInTheDocument();
    const ranked = screen.getByRole("link", { name: "Sign up" });
    expect(ranked.getAttribute("href")).toBe("/play?signin=1&signup=1");
    const board = screen.getByTestId("top-ten");
    expect(board).toHaveTextContent("ranked:Top 10 — Kick Off");
    expect(ranked.compareDocumentPosition(board) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("link", { name: "Full leaderboard" }).getAttribute("href")).toBe("/leaderboard?game=match");
  });

  it("does not promise a provisional rank while Kick Off is unrated", () => {
    rank.open = false;
    try {
      render(<Screen game={game("quizMatch")} locale="en" />);
      expect(screen.queryByText(/Your guest rank is temporary/)).toBeNull();
      expect(screen.getByText(/Sign up to earn ranked points/, { selector: "[data-season3-ranked] p" })).toBeInTheDocument();
    } finally {
      rank.open = true;
    }
  });

  it.each(["auction", "grid"])("%s distinguishes guest practice from saved ranked progress", (mode) => {
    render(<PracticeScreen game={game(mode)} locale="en" />);
    expect(screen.getByText(/Practice scores don’t carry over/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute("href", "/play?signin=1&signup=1");
    expect(screen.queryByText(/Your guest rank is temporary/)).toBeNull();
  });

  it("treble: online with coins, nothing about the computer or a ranking", () => {
    render(<Screen game={game("treble")} locale="en" />);
    expect(screen.getByRole("heading", { level: 1, name: "Football Treble" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Play now/ })).toBeInTheDocument();
    expect(screen.getByText("Top 2 win coins: 1st 500 · 2nd 300")).toBeInTheDocument();
    expect(screen.queryByText(/against the computer/i)).toBeNull();
    expect(screen.queryByText("Ranked starts with Season 3")).toBeNull();
    expect(screen.queryByRole("heading", { name: /Top 10/ })).toBeNull();
  });

  it.each([["chess", "Football Chess"]])("%s: against the computer, no fake ranked numbers", (modeId, title) => {
    render(<Screen game={game(modeId)} locale="en" />);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText("Against the computer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Play now/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Play ranked" })).toBeNull();
    expect(screen.queryByTestId("top-ten")).toBeNull();
    expect(screen.getByRole("heading", { name: `Top 10 — ${title}` })).toBeInTheDocument();
    expect(screen.getByText("Ranked starts with Season 3")).toBeInTheDocument();
  });

  it.each(["ka", "es", "tr", "ru", "pt", "de", "fr", "el", "it", "id", "ar"] as const)("renders every page in %s", (locale) => {
    for (const modeId of ["quizMatch", "treble", "chess"]) {
      const view = render(<Screen game={game(modeId)} locale={locale} />);
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      view.unmount();
    }
  });
});

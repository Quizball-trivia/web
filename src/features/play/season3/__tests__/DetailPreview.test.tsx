import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useGameSeasonBoard } from "../gamePage/seasonBoard";
import { Season3GamePage } from "../gamePage/GamePage";
import { ranked, library } from "../redesign/art";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { id: "member" } }) }));
// The desktop layout (jsdom has no matchMedia).
vi.mock("@/hooks/useMobile", () => ({ useIsMobile: () => false }));
const auth = vi.hoisted(() => ({ status: "authenticated" }));
vi.mock("@/features/marketing/public/PublicLinks", () => ({ SignInLink: () => <button>Sign up</button> }));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (select: (s: unknown) => unknown) => select(auth),
}));
vi.mock("@/features/online-kit/useOpenOnlineGames", () => ({ useOpenOnlineSlugs: () => new Set() }));
const queries = vi.hoisted(() => ({ rows: vi.fn(), rank: vi.fn(), failed: false }));
vi.mock("@/lib/queries/leaderboard.queries", () => ({
  useBoard: () => ({ data: [], refetch: queries.rows }),
  useBoardRank: () => ({ data: queries.failed ? undefined : null, isError: queries.failed, refetch: queries.rank }),
}));
vi.mock("../gamePage/SkyShotDailyBoard", () => ({ SkyShotStreakSummary: () => <div>Sky Shot streak</div>, SkyShotDailyBoard: () => <div>Daily board</div> }));
vi.mock("../useSeason3Cards", () => ({
  useSeason3Cards: () => ({
    cards: [...ranked, ...library, { slug: "sky-shot" }].map(({ slug }) => ({ slug, title: slug, kind: "quiz", href: "/game" })),
  }),
}));

beforeEach(() => { vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {}); });
afterEach(() => { auth.status = "authenticated"; cleanup(); vi.restoreAllMocks(); });

it("shows each signed-in game’s own recording immediately, without a hover", () => {
  const client = new QueryClient();
  const view = render(<Season3GamePage slug="sky-shot" />, {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  for (const { slug } of [...ranked, ...library, { slug: "sky-shot" }]) {
    view.rerender(<Season3GamePage slug={slug} />);
    expect(!!view.queryByText("Sky Shot streak")).toBe(slug === "sky-shot");
    const video = view.container.querySelector("[data-game-page-hero] video");
    expect(video).toHaveAttribute("poster", `${recordingPath(slug)}.webp`);
    expect(video).toHaveAttribute("src", `${recordingPath(slug)}.mp4`);
    expect(video).toHaveAttribute("controls");
    if (slug === "auction") expect(view.container.querySelectorAll("ol li")).toHaveLength(7);
  }
});

it("offers guests Sky Shot rules, free play, a preview and today's board without promising saved streaks", () => {
  auth.status = "anonymous";
  const view = render(<Season3GamePage slug="sky-shot" />);
  expect(view.container.querySelector('a[href="/sky-shot"]')).toBeInTheDocument();
  expect(view.container.querySelector("video")).toHaveAttribute("src", "/assets/play-previews/v5/sky-shot.mp4");
  expect(view.getAllByRole("listitem")).toHaveLength(3);
  expect(view.queryByText(/keep your streak/i)).toBeNull();
  expect(view.getByText(/sign up to keep a streak and join the leaderboard/i)).toBeInTheDocument();
  expect(view.getByText("Daily board")).toBeInTheDocument();
});

// Pin both clip generations. Older games still use v5 artwork.
function recordingPath(slug: string) {
  if (slug === "football-codenames") return "/assets/play-previews/v6/football-codenames-wordboard";
  if (slug === "pistas") return "/assets/play-previews/v6/pistas-who-am-i";
  const version = ["buscaminas", "daily-statSniper", "football-darts-501", "football-horserace",
    "mini-football-grid", "minuto", "ultimo"].includes(slug) ? "v6" : "v5";
  return `/assets/play-previews/${version}/${slug}`;
}


it("does not label a failed member rank as unplayed and retries both requests", () => {
  const client = new QueryClient();
  queries.failed = true;
  const view = renderHook(() => useGameSeasonBoard("auction", "member"), {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  expect(view.result.current.data).toBeNull();
  expect(view.result.current.isError).toBe(true);
  view.result.current.refetch();
  expect(queries.rows).toHaveBeenCalledOnce();
  expect(queries.rank).toHaveBeenCalledOnce();
  queries.failed = false;
  view.rerender();
  expect(view.result.current.data?.me).toBeNull();
});

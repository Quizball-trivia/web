import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import updatedPreviews from "../previewVersions.json";
import { useGameSeasonBoard } from "../gamePage/seasonBoard";
import { Season3GamePage } from "../gamePage/GamePage";
import { ranked, library } from "../redesign/art";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { id: "member" } }) }));
const viewport = vi.hoisted(() => ({ phone: false }));
vi.mock("@/hooks/useMobile", () => ({ useIsMobile: () => viewport.phone }));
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
afterEach(() => { viewport.phone = false; auth.status = "authenticated"; cleanup(); vi.restoreAllMocks(); });

it("shows each signed-in game’s own recording immediately, without a hover", () => {
  const client = new QueryClient();
  const view = render(<Season3GamePage slug="sky-shot" />, {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  for (const { slug } of [...ranked, ...library, { slug: "sky-shot" }]) {
    view.rerender(<Season3GamePage slug={slug} />);
    expect(!!view.queryByText("Sky Shot streak")).toBe(slug === "sky-shot");
    const version = updatedPreviews.includes(slug) ? "v6" : "v5";
    const video = view.container.querySelector("[data-game-page-hero] video");
    expect(video).toHaveAttribute("poster", `/assets/play-previews/${version}/${slug}.webp`);
    expect(video).toHaveAttribute("src", `/assets/play-previews/${version}/${slug}.mp4`);
    expect(video).toHaveAttribute("controls");
    if (slug === "auction") expect(view.container.querySelectorAll("ol li")).toHaveLength(7);
  }
});

it("places the phone Sky Shot action before its tall recording", () => {
  viewport.phone = true;
  const client = new QueryClient();
  const view = render(<QueryClientProvider client={client}><Season3GamePage slug="sky-shot" /></QueryClientProvider>);
  const controls = view.container.querySelectorAll("[data-game-action], [data-game-page-hero] video");
  expect(controls[0]).toHaveAttribute("data-game-action");
  expect(controls[1]?.tagName).toBe("VIDEO");
});

it("offers guests Sky Shot rules, free play, a preview and today's board without promising saved streaks", () => {
  auth.status = "anonymous";
  const view = render(<Season3GamePage slug="sky-shot" />);
  expect(view.container.querySelector('a[href="/sky-shot"]')).toBeInTheDocument();
  expect(view.container.querySelector("video")).toHaveAttribute("src", "/assets/play-previews/v5/sky-shot.mp4");
  expect(view.getAllByRole("listitem")).toHaveLength(3);
  expect(view.queryByText(/keep your streak/i)).toBeNull();
  expect(view.getByText(/sign up to save your progress/i)).toBeInTheDocument();
  expect(view.getByText("Daily board")).toBeInTheDocument();
});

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

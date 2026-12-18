import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PlayOrderProvider } from "../../PlayOrderProvider";
import { IllustratedPlay } from "../redesign/IllustratedPlay";
import { DAILY_CHALLENGE_MODES } from "@/features/play/playCards";
import { buildSeason3Cards } from "../season3Cards";

const session = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (select: (s: typeof session) => unknown) => select(session) }));
vi.mock("@/lib/config", async (original) => ({ ...(await original<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("../BandsPlay", () => ({ useRoomEntry: () => ({ code: "" }) }));
vi.mock("../Season3Card", () => ({ useCardPlay: () => vi.fn() }));
vi.mock("@/features/leaderboard/rankLayerBoards", () => ({ useRankDiscovery: () => ({ games: [] }), useRankLayerBoardRank: () => ({}) }));
vi.mock("@/lib/queries/leaderboard.queries", () => ({ useBoardRank: () => ({ data: { entry: { rank: 12 } } }) }));
vi.mock("../GameplayPreview", () => ({ GameplayPreview: ({ slug }: { slug: string }) => <video data-preview={slug} /> }));

afterEach(cleanup);

it.each([true, false])("previews ranked and library games on keyboard focus with isGuest=%s", (isGuest) => {
  session.user = isGuest ? null : { id: "member" };
  const cards = buildSeason3Cards({
    online: [{ id: "auction", title: "Auction", description: "" }],
    pages: [{ slug: "football-chess", title: "Football Chess", description: "", href: "/chess" }],
    dailyModes: [], coinModes: [], newSlugs: [], locale: "en",
    isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const env = { isGuest, favs: [], onToggleFav: vi.fn(), onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false };
  const { container } = render(<IllustratedPlay cards={cards} env={env} preview={false} />);
  const badge = container.querySelector('[data-play-card="auction"] em');
  if (isGuest) expect(badge).toBeNull();
  else expect(badge).toHaveTextContent("playSeason3.position");
  for (const slug of ["auction", "football-chess"]) {
    const button = container.querySelector<HTMLButtonElement>(`[data-play-card="${slug}"]`)!;
    act(() => button.focus());
    expect(button.querySelector("video")).toHaveAttribute("data-preview", slug);
    act(() => button.blur());
    expect(button.querySelector("video")).toBeNull();
  }
});

it("sorts featured and library cards independently by favourites then weekly players", () => {
  session.user = null;
  const cards = buildSeason3Cards({
    online: [
      { id: "ranked", title: "Kick Off", description: "" },
      { id: "grid", title: "Tic Tac Toe", description: "" },
      { id: "auction", title: "Auction", description: "" },
    ],
    pages: ["football-chess", "football-treble"].map(slug => ({ slug, title: slug, description: "", href: "/" + slug })),
    dailyModes: [], coinModes: [], newSlugs: [], locale: "en",
    isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const weeklyPlayers = { auction: 32, match: 17, "mini-football-grid": 3, "football-chess": 80, "football-treble": 8 };
  const page = (favs: string[]) => (
    <PlayOrderProvider value={{ weeklyPlayers, daily: null, coins: null, hot: null, newSlugs: [] }}>
      <IllustratedPlay cards={cards} preview={false} env={{
        isGuest: true, favs, onToggleFav: vi.fn(), onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false,
      }} />
    </PlayOrderProvider>
  );
  const { container, rerender } = render(page([]));
  for (const slug of ["auction", "match", "mini-football-grid"]) {
    const card = container.querySelector(`[data-play-card="${slug}"]`)!;
    expect(card.parentElement?.querySelector("[aria-pressed]")).toBeNull();
  }
  expect(container.querySelector('[data-play-card="football-chess"]')?.parentElement?.querySelector("[aria-pressed]")).toBeTruthy();
  const slugs = () => Array.from(container.querySelectorAll<HTMLElement>("[data-play-card]"), el => el.dataset.playCard);
  expect(slugs()).toEqual(["auction", "match", "mini-football-grid", "football-chess", "football-treble"]);
  const auction = container.querySelector<HTMLButtonElement>('[data-play-card="auction"]')!;
  const kickOff = container.querySelector<HTMLButtonElement>('[data-play-card="match"]')!;
  act(() => auction.focus());
  expect(auction.querySelector("video")).toBeTruthy();
  fireEvent.pointerMove(kickOff, { pointerType: "mouse" });
  expect(auction.querySelector("video")).toBeNull();
  expect(kickOff.querySelector("video")).toBeTruthy();
  fireEvent.pointerLeave(kickOff);
  expect(container.querySelector("video")).toBeNull();
  rerender(page(["mini-football-grid", "football-treble"]));
  expect(slugs()).toEqual(["mini-football-grid", "auction", "match", "football-treble", "football-chess"]);
});

it("Online lists only games with an opponent search (a friends room alone is not one) and combines with favourites", () => {
  session.user = null;
  const cards = buildSeason3Cards({
    online: [{ id: "codenames", title: "Football Codenames", description: "" }],
    pages: [{ slug: "football-chess", title: "Football Chess", description: "", href: "/chess" }],
    dailyModes: DAILY_CHALLENGE_MODES.filter((mode) => mode.slug === "pistas"), coinModes: [], newSlugs: [], locale: "en",
    isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const env = { isGuest: true, favs: ["football-chess"], onToggleFav: vi.fn(), onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false };
  // Preview: every ranked queue is open.
  const { container, getByTitle } = render(<IllustratedPlay cards={cards} env={env} preview />);
  const online = getByTitle("playSeason3.online");
  expect(online).toHaveTextContent("1");
  fireEvent.click(online);
  expect(container.querySelector('[data-play-card="pistas"]')).toBeInTheDocument();
  expect(container.querySelector('[data-play-card="football-codenames"]')).toBeNull();
  expect(container.querySelector('[data-play-card="football-chess"]')).toBeNull();
  fireEvent.click(getByTitle("playSeason3.favourites"));
  expect(container.querySelector('[data-play-card="pistas"]')).toBeNull();
  fireEvent.click(online);
  expect(container.querySelector('[data-play-card="football-chess"]')).toBeInTheDocument();
});

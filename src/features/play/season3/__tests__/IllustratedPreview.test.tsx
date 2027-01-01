import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PlayOrderProvider } from "../../PlayOrderProvider";
import { IllustratedPlay } from "../redesign/IllustratedPlay";
import { DAILY_CHALLENGE_MODES } from "@/features/play/playCards";
import { skyShotBoardQuery, skyShotStreakQuery } from "../gamePage/skyShotBoardQuery";
import { rewardsQueryKey } from "@/features/rewards/useRewards";
import { addDays, releaseDay } from "@/features/wordgames/daily/wordDaily.logic";
import { buildSeason3Cards } from "../season3Cards";

const session = vi.hoisted(() => ({ user: null as { id: string } | null, get status() { return this.user ? "authenticated" : "anonymous"; } }));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (select: (s: typeof session) => unknown) => select(session) }));
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/config", async (original) => ({ ...(await original<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string, values?: { title?: string; count?: number }) => key === "playSeason3.longshotTitle" ? `The Daily ${values?.title}` : key === "playSeason3.streak" ? `${key}:${values?.count}` : key }) }));
vi.mock("../BandsPlay", () => ({ useRoomEntry: () => ({ code: "" }) }));
vi.mock("../Season3Card", () => ({ useCardPlay: () => vi.fn() }));
vi.mock("@/features/leaderboard/rankLayerBoards", () => ({ useRankGames: () => ranks.games, useRankLayerBoardRank: () => ({ data: ranks.layerEntry ? { entry: ranks.layerEntry } : null }) }));
const ranks = vi.hoisted(() => ({
  entry: { rank: 12, rankPoints: 875 } as { rank: number; rankPoints: number } | null,
  games: [] as string[],
  layerEntry: null as { rank: number; rankPoints: number } | null,
  standings: undefined as Record<string, { placed: boolean; placement: { played: number; needed: number }; rank?: number; rp?: number }> | undefined,
}));
vi.mock("@/lib/queries/leaderboard.queries", () => ({ useBoardRank: () => ({ data: ranks.entry ? { entry: ranks.entry } : null }) }));
vi.mock("@/features/profile/season3/useOwnBestRank", () => ({ useOwnStandings: () => ranks.standings }));
vi.mock("@/features/profile/season3/collection/api", () => ({
  usePlayStats: () => ({ data: { visible: true, games: [{ game: "auction", wins: 3, decided: 4 }] } }),
}));
vi.mock("../redesign/PlayProfile", () => ({ PlayProfile: () => <div data-play-profile /> }));
vi.mock("../GameplayPreview", () => ({ GameplayPreview: ({ slug }: { slug: string }) => <video data-preview={slug} /> }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  ranks.entry = { rank: 12, rankPoints: 875 };
  ranks.games = [];
  ranks.layerEntry = null;
  ranks.standings = undefined;
});

it.each([true, false])("previews ranked and library games on keyboard focus with isGuest=%s", (isGuest) => {
  session.user = isGuest ? null : { id: "member" };
  const cards = buildSeason3Cards({
    online: [{ id: "auction", title: "Auction", description: "" }],
    pages: [{ slug: "football-treble", title: "Football Treble", description: "", href: "/treble" }],
    dailyModes: [], coinModes: [], newSlugs: [],
    isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const env = { isGuest, favs: [], onToggleFav: vi.fn(), onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false };
  const { container } = render(<IllustratedPlay cards={cards} env={env} preview={false} />);
  const badge = container.querySelector('[data-play-card="auction"] em');
  const auction = container.querySelector('[data-play-card="auction"]');
  expect(auction).toHaveTextContent("playSeason3.auctionFormat");
  if (isGuest) {
    expect(badge).toBeNull();
  } else {
    expect(badge).toHaveTextContent("playSeason3.position");
    expect(badge).toHaveTextContent("875 leaderboard.colAP");
    expect(auction).toHaveTextContent("75%");
  }
  for (const slug of ["auction", "football-treble"]) {
    const button = container.querySelector<HTMLButtonElement>(`[data-play-card="${slug}"]`)!;
    act(() => button.focus());
    expect(button.querySelector("video")).toHaveAttribute("data-preview", slug);
    act(() => button.blur());
    expect(button.querySelector("video")).toBeNull();
  }
});

it("shows placement progress on the ranked cards until the rank is there", () => {
  session.user = { id: "member" };
  ranks.games = ["zone_match", "football_grid", "auction"];
  const at = (played: number) => ({ placed: played >= 3, placement: { played, needed: 3 } });
  ranks.standings = { match: at(2), auction: at(1), "mini-football-grid": at(0) };
  const cards = buildSeason3Cards({
    online: [
      { id: "ranked", title: "Kick Off", description: "" },
      { id: "grid", title: "Tic Tac Toe", description: "" },
      { id: "auction", title: "Auction", description: "" },
    ],
    pages: [], dailyModes: [], coinModes: [], newSlugs: [],
    isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const env = { isGuest: false, favs: [], onToggleFav: vi.fn(), onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false };
  const page = () => <IllustratedPlay cards={cards} env={{ ...env }} preview={false} />;
  const { container, rerender } = render(page());
  const card = (slug: string) => container.querySelector(`[data-play-card="${slug}"]`)!;
  const placement = (slug: string) => card(slug).querySelector("[data-placement]");
  expect(placement("match")).toHaveAttribute("data-placement", "2");
  expect(placement("match")).toHaveTextContent("play.matchesLeft");
  expect(placement("match")).not.toHaveTextContent("Plural");
  expect(placement("auction")).toHaveTextContent("play.rankedPlacement");
  expect(placement("auction")).toHaveTextContent("play.matchesLeftPlural");
  expect(placement("match")!.querySelectorAll("[data-on]")).toHaveLength(2);
  expect(placement("mini-football-grid")).toHaveAttribute("data-placement", "0");
  expect(placement("mini-football-grid")!.querySelectorAll("[data-on]")).toHaveLength(0);
  // Players and length stay on the card; the win rate waits for the rank.
  expect(card("auction")).toHaveTextContent("playSeason3.auctionFormat");
  expect(card("mini-football-grid")).toHaveTextContent("profileCollection.playStats.minutes");
  expect(card("auction")).not.toHaveTextContent("75%");

  // Placed while the table's row is not in yet: the rank takes its place at once.
  ranks.standings = { ...ranks.standings, match: { ...at(3), rank: 41, rp: 1096 } };
  rerender(page());
  expect(placement("match")).toBeNull();
  ranks.standings = { ...ranks.standings, auction: { ...at(3), rank: 8, rp: 1010 } };
  rerender(page());
  expect(card("auction")).toHaveTextContent("75%");
  ranks.standings = { ...ranks.standings, auction: at(1) };
  expect(card("match")).toHaveTextContent("#41");
  expect(card("match")).toHaveTextContent("1,096");

  // An old table row never hides placement progress.
  ranks.layerEntry = { rank: 7, rankPoints: 1500 };
  rerender(page());
  expect(placement("auction")).toHaveAttribute("data-placement", "1");
  expect(card("auction")).not.toHaveTextContent("#7");

  // Standings not read yet: nothing is claimed.
  ranks.layerEntry = null;
  ranks.standings = undefined;
  rerender(page());
  expect(container.querySelector("[data-placement]")).toBeNull();
  expect(card("auction")).not.toHaveTextContent("75%");
  expect(card("auction")).toHaveTextContent("profileCollection.playStats.minutes");
});

it("keeps the ranked cards in their fixed places and sorts the library by favourites, then weekly players", () => {
  session.user = null;
  const cards = buildSeason3Cards({
    online: [
      { id: "ranked", title: "Kick Off", description: "" },
      { id: "grid", title: "Tic Tac Toe", description: "" },
      { id: "auction", title: "Auction", description: "" },
    ],
    pages: ["football-horserace", "football-treble"].map(slug => ({ slug, title: slug, description: "", href: "/" + slug })),
    dailyModes: [], coinModes: [], newSlugs: [],
    isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const weeklyPlayers = { auction: 32, match: 17, "mini-football-grid": 3, "football-horserace": 80, "football-treble": 8 };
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
  expect(container.querySelector('[data-play-card="football-treble"]')!.parentElement!.querySelector("[aria-pressed]")).toHaveAttribute("aria-pressed", "false");
  const slugs = () => Array.from(container.querySelectorAll<HTMLElement>('[data-play-card]:not([data-play-card="friendly"])'), el => el.dataset.playCard);
  // Auction has the most players this week and still comes third: a ranked card does not move.
  expect(slugs()).toEqual(["match", "mini-football-grid", "auction", "football-horserace", "football-treble"]);
  for (const slug of ["match", "mini-football-grid"]) {
    expect(container.querySelector(`[data-play-card="${slug}"]`)).toHaveTextContent("1v1");
  }
  const auction = container.querySelector<HTMLButtonElement>('[data-play-card="auction"]')!;
  const kickOff = container.querySelector<HTMLButtonElement>('[data-play-card="match"]')!;
  act(() => auction.focus());
  expect(auction.querySelector("video")).toBeTruthy();
  vi.useFakeTimers();
  fireEvent.pointerMove(kickOff, { pointerType: "mouse" });
  expect(auction.querySelector("video")).toBeNull();
  expect(kickOff.querySelector("video")).toBeNull();
  act(() => { vi.advanceTimersByTime(600); });
  expect(kickOff.querySelector("video")).toBeTruthy();
  fireEvent.pointerLeave(kickOff);
  expect(container.querySelector("video")).toBeNull();
  rerender(page(["mini-football-grid", "football-treble"]));
  expect(slugs()).toEqual(["match", "mini-football-grid", "auction", "football-treble", "football-horserace"]);
});

it("lists every game by weekly players with its line and count, board games in their own section", () => {
  session.user = { id: "member" };
  const cards = buildSeason3Cards({
    online: [{ id: "codenames", title: "Football Codenames", description: "Give clues, find your players" }],
    pages: [{ slug: "football-treble", title: "Football Treble", description: "", href: "/treble" }],
    dailyModes: DAILY_CHALLENGE_MODES.filter((mode) => mode.slug === "pistas" || mode.slug === "tenable"), coinModes: [], newSlugs: [],
    isDailyCompleted: (mode) => mode.slug === "tenable", coinRewardFor: () => undefined,
  });
  const weeklyPlayers = { "football-codenames": 2535, pistas: 1542, tenable: 5359, "football-treble": 12 };
  const env = { isGuest: false, favs: [], onToggleFav: vi.fn(), onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false };
  const { container } = render(
    <PlayOrderProvider value={{ weeklyPlayers, daily: null, coins: null, hot: null, newSlugs: [] }}>
      <IllustratedPlay cards={cards} env={env} preview={false} />
    </PlayOrderProvider>,
  );
  expect(container.querySelector("[data-play-profile]")).toBeInTheDocument();
  expect(container).toHaveTextContent("playSeason3.ways.title");
  const slugs = Array.from(container.querySelectorAll<HTMLElement>('[data-play-card]:not([data-play-card="friendly"])'), el => el.dataset.playCard);
  expect(slugs).toEqual(["tenable", "pistas", "football-codenames", "football-treble"]);
  const board = Array.from(container.querySelectorAll("h2")).find(h => h.textContent === "playSeason3.boardGames")!;
  expect(board.compareDocumentPosition(container.querySelector('[data-play-card="football-codenames"]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(board.compareDocumentPosition(container.querySelector('[data-play-card="pistas"]')!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  expect(container.querySelector('[data-play-card="football-codenames"]')).toHaveTextContent("Give clues, find your players");
  expect(container.querySelector('[data-play-card="tenable"]')).toHaveTextContent("playSeason3.dailyBadgeDone");
  expect(container.querySelector('[data-play-card="pistas"]')).toHaveTextContent("playSeason3.dailyBadgeNew");
  expect(container.querySelector('[data-play-card="tenable"]')).toHaveTextContent("playSeason3.weekly");
  // Too few players to show a count.
  expect(container.querySelector('[data-play-card="football-treble"]')).not.toHaveTextContent("playSeason3.weekly");
});

it("finds a game by any part of its name, a ranked one too, and shows the favourites alone", () => {
  session.user = null;
  const cards = buildSeason3Cards({
    online: [{ id: "ranked", title: "ქიქ ოფი", description: "" }, { id: "codenames", title: "Football Codenames", description: "" }],
    pages: [{ slug: "football-treble", title: "Football Treble", description: "", href: "/treble" }],
    dailyModes: DAILY_CHALLENGE_MODES.filter((mode) => mode.slug === "tenable" || mode.slug === "sky-shot"), coinModes: [], newSlugs: [],
    isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const onToggleFav = vi.fn();
  const client = new QueryClient();
  const page = (favs: string[]) => <QueryClientProvider client={client}><IllustratedPlay cards={cards} preview={false} env={{ isGuest: true, favs, onToggleFav, onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false }} /></QueryClientProvider>;
  const { container, rerender, getByRole } = render(page([]));
  const found = () => Array.from(container.querySelectorAll<HTMLElement>('[class*="lib"] [data-play-card]'), (el) => el.dataset.playCard);
  const search = getByRole("searchbox");
  fireEvent.change(search, { target: { value: "codena" } });
  expect(found()).toEqual(["football-codenames"]);
  // By its English name, whatever the language of the page.
  fireEvent.change(search, { target: { value: "kick of" } });
  expect(found()).toEqual(["match"]);
  fireEvent.change(search, { target: { value: "longsh" } });
  expect(found()).toEqual(["sky-shot"]);
  expect(container.querySelector('[class*="lib"] [aria-pressed]')).toBeNull();
  fireEvent.change(search, { target: { value: "zzz" } });
  expect(container).toHaveTextContent("playSeason3.noMatches");
  fireEvent.click(getByRole("button", { name: "store.search.clear" }));
  expect(found()).toHaveLength(3);

  const filter = getByRole("button", { name: /playSeason3.favourites/ });
  fireEvent.click(filter);
  expect(container).toHaveTextContent("playSeason3.noFavourites");
  rerender(page(["football-treble"]));
  expect(found()).toEqual(["football-treble"]);
  fireEvent.click(container.querySelector('[class*="lib"] [aria-pressed]')!);
  expect(onToggleFav).toHaveBeenCalledWith("football-treble");
  fireEvent.click(filter);
  expect(found()[0]).toBe("football-treble");
  // The card moves up when it is starred; the keyboard stays on its star.
  const star = () => container.querySelector<HTMLElement>('[data-star="football-codenames"]')!;
  star().focus();
  fireEvent.click(star());
  rerender(page(["football-treble", "football-codenames"]));
  expect(document.activeElement).toBe(star());
});

it("shows the daily challenge under the ranked games with its streak, pay and result", () => {
  session.user = null;
  const cards = buildSeason3Cards({
    online: [{ id: "ranked", title: "Kick Off", description: "" }],
    pages: [], dailyModes: DAILY_CHALLENGE_MODES.filter(mode => mode.slug === "sky-shot"),
    coinModes: [], newSlugs: [], isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const env = { isGuest: true, favs: [], onToggleFav: vi.fn(), onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false };
  const client = new QueryClient();
  const page = (preview: "new" | true | "done") => (
    <QueryClientProvider client={client}>
      <IllustratedPlay cards={cards} env={env} preview={preview} />
    </QueryClientProvider>
  );
  const { container, rerender, queryByRole } = render(page("new"));
  const sky = () => container.querySelector('[data-play-card="sky-shot"]');
  const match = () => container.querySelector('[data-play-card="match"]');
  expect(sky()).toHaveAccessibleName(/The Daily Longshot/);
  expect(sky()).toHaveTextContent("The rarer the answer, the higher the ball");
  // No streak yet: the card still says this is the streak game, what today pays and that the pay grows.
  expect(sky()).toHaveTextContent("playSeason3.startStreak");
  expect(sky()).toHaveTextContent("rewards.calendarToday");
  expect(sky()).toHaveTextContent("+300");
  expect(sky()).toHaveTextContent("streak.payGrows");
  expect(match()).toHaveTextContent("1v1");
  expect(sky()).not.toHaveTextContent(/ticket/i);
  expect(match()).not.toHaveTextContent("%");
  rerender(page(true));
  // A streak: its length, what today pays at that length, and the next step up.
  expect(sky()).toHaveTextContent("playSeason3.streak");
  expect(sky()).toHaveTextContent("+500");
  expect(sky()).toHaveTextContent("streak.payNext");
  expect(sky()).not.toHaveTextContent("streak.payGrows");
  expect(match()).toHaveTextContent("68%");
  expect(match()).toHaveTextContent("1v1");
  expect(match()).toHaveTextContent("1,840 leaderboard.colRP");
  expect(queryByRole("link", { name: "playSeason3.seeRanked" })).toBeNull();
  rerender(page("done"));
  // The banner sits under the ranked games here: nothing to send the player down to.
  expect(queryByRole("link", { name: "playSeason3.seeRanked" })).toBeNull();
  const heading = container.querySelector("h2#ranked-games")!;
  expect(heading.compareDocumentPosition(sky()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(sky()).toHaveTextContent("playSeason3.table");
  expect(container).toHaveTextContent("400 km · 500/700 pts");
  // Played: the streak stays on the card with what tomorrow pays.
  expect(container).toHaveTextContent("playSeason3.streak");
  expect(container).toHaveTextContent("streak.payTomorrow");
  expect(container).not.toHaveTextContent("rewards.calendarToday");
});

it("only previews a settled pointer, and cancels pending or open clips when browsing", () => {
  vi.useFakeTimers();
  session.user = null;
  const cards = buildSeason3Cards({
    online: [{ id: "auction", title: "Auction", description: "" }],
    pages: [{ slug: "football-treble", title: "Football Treble", description: "", href: "/treble" }],
    dailyModes: [], coinModes: [], newSlugs: [],
    isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const env = { isGuest: true, favs: [], onToggleFav: vi.fn(), onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false };
  const { container } = render(<IllustratedPlay cards={cards} env={env} preview={false} />);
  const auction = container.querySelector<HTMLButtonElement>('[data-play-card="auction"]')!;
  const treble = container.querySelector<HTMLButtonElement>('[data-play-card="football-treble"]')!;
  const move = (button: HTMLButtonElement, clientX: number) => fireEvent.pointerMove(button, { pointerType: "mouse", clientX, clientY: 50 });
  const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
  const clip = () => container.querySelector("video");

  move(auction, 12);
  wait(300);
  fireEvent.pointerLeave(auction);
  move(treble, 20);
  wait(400);
  expect(clip()).toBeNull();
  move(treble, 70);
  wait(400);
  expect(clip()).toBeNull();
  move(treble, 72);
  wait(160);
  expect(clip()).toHaveAttribute("data-preview", "football-treble");
  fireEvent.keyDown(window, { key: "Escape" });
  expect(clip()).toBeNull();

  move(auction, 32);
  fireEvent.scroll(window);
  wait(650);
  expect(clip()).toBeNull();
  move(auction, 48);
  fireEvent.pointerDown(auction, { pointerType: "mouse" });
  wait(650);
  expect(clip()).toBeNull();
  fireEvent.pointerDown(auction, { pointerType: "touch", isPrimary: true });
  wait(360);
  expect(clip()).toHaveAttribute("data-preview", "auction");
  fireEvent.pointerUp(auction, { pointerType: "touch" });
  expect(clip()).toBeNull();
});

it("uses the account's own streak pay and today's own altitude only in the regular view", () => {
  const cards = buildSeason3Cards({
    online: [], pages: [], dailyModes: DAILY_CHALLENGE_MODES.filter(mode => mode.slug === "sky-shot"),
    coinModes: [], newSlugs: [], isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const client = new QueryClient();
  const page = (id: string | null) => {
    session.user = id ? { id } : null;
    const env = { isGuest: !id, favs: [], onToggleFav: vi.fn(), onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false };
    return <QueryClientProvider client={client}><IllustratedPlay cards={cards} env={env} preview={false} /></QueryClientProvider>;
  };
  const { container, rerender } = render(page(null));
  // A visitor: Longshot leads the page as the one game that starts without an account, and Play starts it.
  const lead = container.querySelector("[data-play-lead]")!;
  expect(lead.compareDocumentPosition(container.querySelector("h2#ranked-games")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(container.querySelector('[data-play-card="sky-shot"]')).toHaveAccessibleName(/The Daily Longshot/);
  expect(lead).toHaveTextContent("weekendLeague.playNow");
  expect(lead).toHaveTextContent("playSeason3.gamePage.freePlay");
  fireEvent.click(container.querySelector('[data-play-card="sky-shot"]')!);
  expect(router.push).toHaveBeenCalledWith("/sky-shot");
  expect(container).not.toHaveTextContent("rewards.calendarToday");
  expect(container).not.toHaveTextContent(/playSeason3\.(startS|s)treak/);
  const tiers = [{ from: 1, coins: 300 }, { from: 3, coins: 400 }, { from: 7, coins: 500 }];
  const streak = { rule: "sky_shot", today: releaseDay(), days: 2, countedToday: false, milestones: [], pay: { today: 400, todayDays: 3, next: { days: 7, coins: 500, inDays: 4 }, tiers } };
  client.setQueryData(rewardsQueryKey("a"), { streak });
  client.setQueryData(skyShotStreakQuery("a", "en").queryKey, { current: 2, playedToday: false });
  rerender(page("a"));
  expect(container.querySelector('[data-play-card="sky-shot"]')).toHaveTextContent("playSeason3.streak:2");
  expect(container).toHaveTextContent("rewards.calendarToday");
  expect(container).toHaveTextContent("+400");
  expect(container).toHaveTextContent("streak.payNext");
  // A member whose streak is not known yet sees no streak line, not "start a streak".
  client.setQueryData(rewardsQueryKey("unknown"), null);
  client.setQueryData(skyShotStreakQuery("unknown", "en").queryKey, null);
  rerender(page("unknown"));
  expect(container.querySelector('[data-play-card="sky-shot"] em')).toBeNull();
  client.setQueryData(skyShotStreakQuery("unknown", "en").queryKey, { current: 0, playedToday: false });
  rerender(page("unknown"));
  expect(container.querySelector('[data-play-card="sky-shot"] em')).toHaveTextContent("playSeason3.startStreak");
  const refresh = vi.spyOn(client, "invalidateQueries").mockResolvedValue(undefined);
  client.setQueryData(rewardsQueryKey("stale"), { streak: { ...streak, today: addDays(releaseDay(), -1), countedToday: true } });
  client.setQueryData(skyShotStreakQuery("stale", "en").queryKey, { current: 2, playedToday: false });
  rerender(page("stale"));
  expect(container).toHaveTextContent("playSeason3.questionsToday");
  expect(container).not.toHaveTextContent("playSeason3.seeRanked");
  expect(refresh).toHaveBeenCalledWith({ queryKey: rewardsQueryKey("stale") }, { cancelRefetch: false });
  refresh.mockRestore();
  for (const id of ["b", "c"]) {
    client.setQueryData(rewardsQueryKey(id), { streak: { ...streak, days: 6, countedToday: true, pay: { today: 400, todayDays: 6, next: { days: 7, coins: 500, inDays: 1 }, tiers } } });
    client.setQueryData(skyShotStreakQuery(id, "en").queryKey, { current: 2, playedToday: id === "c" });
    client.setQueryData(skyShotBoardQuery(id, "en").queryKey, { day: releaseDay(), me: { userId: "b", score: 400 } });
    rerender(page(id));
    // Played: tomorrow's coins (day 7 pays 500), no longer today's.
    expect(container).toHaveTextContent("streak.payTomorrow");
    expect(container).toHaveTextContent("+500");
    expect(container).not.toHaveTextContent("rewards.calendarToday");
    if (id === "b") expect(container).toHaveTextContent("100 km · 400/700 pts");
    else expect(container).not.toHaveTextContent("400/700");
  }
});

it("opens the rooms page from the Friendly card, puts no buttons on the ranked and Friendly cards, and lists no Football Chess", () => {
  session.user = { id: "member" };
  const cards = buildSeason3Cards({
    online: [{ id: "ranked", title: "Kick Off", description: "" }, { id: "auction", title: "Auction", description: "" }],
    pages: [{ slug: "football-chess", title: "Football Chess", description: "", href: "/chess" }],
    dailyModes: [], coinModes: [], newSlugs: [],
    isDailyCompleted: () => false, coinRewardFor: () => undefined,
  });
  const env = { isGuest: false, favs: [], onToggleFav: vi.fn(), onOpenOnline: vi.fn(), onOpenMode: vi.fn(), unlockLabel: () => "", showDevReset: false };
  const { container } = render(<IllustratedPlay cards={cards} env={env} preview={false} />);
  const friendly = container.querySelector('[data-play-card="friendly"]')!;
  expect(friendly.tagName).toBe("A");
  expect(friendly).toHaveAttribute("href", "/play/friend");
  expect(friendly.querySelector("button")).toBeNull();
  // The cards are the buttons (owner 12-29): no Create room, Join by code or Play on top of them.
  expect(container.querySelectorAll('[href^="/play/friend"]')).toHaveLength(1);
  expect(container.querySelector('[data-play-card="auction"]')!.parentElement!.querySelectorAll("a, button")).toHaveLength(1);
  expect(container.querySelector('[data-play-card="auction"]')!.tagName).toBe("BUTTON");
  expect(container.querySelector("dialog")).toBeNull();
  expect(container.querySelector('[data-play-card="football-chess"]')).toBeNull();
});

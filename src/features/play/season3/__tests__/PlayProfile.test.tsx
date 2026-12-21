import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PlayProfile } from "../redesign/PlayProfile";
import { CARD_ANIMATION_FREE_DEFAULT } from "@/features/card-animations/catalog";

const session = vi.hoisted(() => ({ user: null as { id: string; country?: string } | null }));
const auth = vi.hoisted(() => ({ open: vi.fn() }));
const streak = vi.hoisted(() => ({ days: 0, known: true, enabled: [] as boolean[] }));
const rankMock = vi.hoisted(() => ({ layer: false }));
const redirect = vi.hoisted(() => ({ remembered: [] as string[] }));
const figure = vi.hoisted(() => ({ animations: [] as (string | null)[], customizations: [] as unknown[], reduce: false }));
const locker = vi.hoisted(() => ({ value: null as { enabled: boolean; on: boolean; equipped: string } | null }));
const player = vi.hoisted(() => ({ avatarCustomization: null as Record<string, string> | null, xp: undefined as number | undefined, xpToNextLevel: undefined as number | undefined }));
const roadFlag = vi.hoisted(() => ({ on: true }));

vi.mock("@/stores/auth.store", () => ({ useAuthStore: (select: (s: typeof session) => unknown) => select(session) }));
vi.mock("@/stores/authPrompt.store", () => ({ useAuthPromptStore: (select: (s: typeof auth) => unknown) => select(auth) }));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: string, values?: Record<string, unknown>) => (values ? `${key} ${JSON.stringify(values)}` : key) }),
}));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { username: "striker9", level: 4, avatar: "a1", avatarCustomization: player.avatarCustomization, xp: player.xp, xpToNextLevel: player.xpToNextLevel } }) }));
vi.mock("@/features/season-road/flag", () => ({ get SEASON_ROAD_ENABLED() { return roadFlag.on; }, SEASON_ROAD_ROUTE: "/store/road" }));
vi.mock("@/features/card-animations/api", () => ({ useCardAnimationLocker: () => ({ locker: locker.value }) }));
vi.mock("@/lib/queries/ranked.queries", () => ({ useRankedProfile: () => ({ data: { tier: "Champion" } }) }));
vi.mock("@/lib/queries/users.queries", () => ({ usePublicProfile: () => ({ data: { cardAnimation: "keepy-ups", flair: null } }) }));
vi.mock("@/features/zone-match/api/zoneItems", () => ({ useOwnedBall: () => null }));
vi.mock("@/features/season-road/useRoad", () => ({
  useRoad: () => (roadFlag.on ? { road: { level: 26 }, progress: { nextLevel: { fraction: 0.5, xpLeft: 120 } } } : { road: null, progress: null }),
}));
vi.mock("@/features/streaks/usePlayerStreak", () => ({
  usePlayerStreak: (enabled: boolean) => {
    streak.enabled.push(enabled);
    return { days: enabled ? streak.days : 0, known: enabled && streak.known };
  },
}));
vi.mock("@/features/leaderboard/rankLayerBoards", () => ({ useRankGames: () => [] }));
vi.mock("@/hooks/useTierLabel", () => ({ useTierLabel: () => (tier: string) => `tier:${tier}` }));
vi.mock("@/features/stadiums/ProfileStadiumBackdrop", () => ({ useHomeStadium: () => "tbilisi" }));
vi.mock("@/features/stadiums/StadiumPicture", () => ({ StadiumPicture: ({ id }: { id: string }) => <div data-stadium={id} /> }));
vi.mock("@/features/stadium/timeOfDay", () => ({ useMatchTimeOfDay: () => "day" }));
vi.mock("@/features/stadiums/stadiumNames", () => ({ useStadiumCatalogue: () => ({}), localStadiumName: (id: string) => `ground:${id}` }));
vi.mock("@/features/card-animations/CardFigure", () => ({
  usePrefersReducedMotion: () => figure.reduce,
  CardFigure: ({ animation, customization }: { animation: string | null; customization: unknown }) => {
    figure.animations.push(animation);
    figure.customizations.push(customization);
    return <div data-figure={animation ?? "still"} />;
  },
}));
vi.mock("../redesign/useModeRank", () => ({
  useModeRank: (slug: string) => (slug === "auction" ? { rank: 5, points: 505, layer: rankMock.layer }
    : slug === "mini-football-grid" ? { rank: 8888, points: 40, layer: rankMock.layer } : { rank: null, points: null, layer: rankMock.layer }),
}));
vi.mock("@/lib/auth/postAuthRedirect", () => ({ rememberPostAuthRedirect: (path: string) => redirect.remembered.push(path) }));

beforeEach(() => {
  localStorage.clear();
  auth.open.mockReset();
  streak.days = 0;
  streak.known = true;
  streak.enabled = [];
  rankMock.layer = false;
  redirect.remembered = [];
  figure.animations = [];
  figure.customizations = [];
  figure.reduce = false;
  locker.value = null;
  player.avatarCustomization = null;
  player.xp = undefined;
  player.xpToNextLevel = undefined;
  roadFlag.on = true;
});

afterEach(cleanup);

it("shows a member their player, the one streak, level, ranks, Customise and Store, without coins", () => {
  session.user = { id: "member", country: "GE" };
  streak.days = 3;
  const { container } = render(<PlayProfile />);
  expect(container.querySelector('[data-play-profile="member"]')).toBeInTheDocument();
  expect(screen.getByText("striker9")).toBeInTheDocument();
  expect(container.querySelector("[data-profile-streak]")).toHaveTextContent('playSeason3.streak {"count":3}');
  expect(container.querySelector('[data-profile-level="26"]')).toBeInTheDocument();
  expect(container.querySelector('[data-profile-rank="auction"]')).toHaveTextContent("#5");
  expect(container.querySelector('[data-profile-rank="auction"]')).toHaveTextContent("505 leaderboard.colAP");
  expect(container.querySelector('[data-profile-rank="auction"]')).toHaveTextContent("auction2.title");
  expect(container.querySelector('[data-profile-rank="mini-football-grid"]')).toHaveTextContent("leaderboard.tabTicTacToe");
  expect(container.querySelector('[data-profile-rank="mini-football-grid"]')).toHaveTextContent("40 leaderboard.colTP");
  expect(container.querySelector('a[href="/store/road"]')).toBeInTheDocument();
  expect(container.querySelector("[data-stadium]")).toHaveAttribute("data-stadium", "tbilisi");
  expect(screen.getByText("tier:Champion · ground:tbilisi")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "playProfile.customise" })).toHaveAttribute("href", "/profile");
  expect(screen.getByRole("link", { name: "playProfile.store" })).toHaveAttribute("href", "/store");
  expect(container.querySelector('a[href="/store#coins"]')).toBeNull();
  expect(streak.enabled.every(Boolean)).toBe(true);
});

it("asks a member with no streak yet to start one", () => {
  session.user = { id: "member" };
  const { container } = render(<PlayProfile />);
  expect(container.querySelector("[data-profile-streak]")).toHaveTextContent("playSeason3.startStreak");
});

it("shows no streak while it is unknown, rather than asking to start one", () => {
  session.user = { id: "member" };
  streak.known = false;
  const { container } = render(<PlayProfile />);
  expect(container.querySelector("[data-profile-streak]")).toBeNull();
});

it("shows Tic Tac Toe in RP once its rank layer table is in use", () => {
  session.user = { id: "member" };
  rankMock.layer = true;
  const { container } = render(<PlayProfile />);
  expect(container.querySelector('[data-profile-rank="mini-football-grid"]')).toHaveTextContent("40 leaderboard.colRP");
});

it("shows guests the default player and account buttons instead of ranks and the streak", () => {
  session.user = null;
  player.avatarCustomization = { base: "saved-guest-look", shirt: "red" };
  const { container } = render(<PlayProfile />);
  expect(container.querySelector('[data-play-profile="guest"]')).toBeInTheDocument();
  expect(screen.getByText("settings.guest")).toBeInTheDocument();
  expect(container.querySelector("[data-stadium]")).toHaveAttribute("data-stadium", "local");
  expect(screen.getByText("tier:Academy")).toBeInTheDocument();
  expect(container.querySelector('[data-profile-level="1"]')).toBeInTheDocument();
  expect(container.querySelector("[data-profile-streak]")).toBeNull();
  expect(container.querySelector("[data-profile-rank]")).toBeNull();
  expect(streak.enabled.some(Boolean)).toBe(false);
  expect(container.querySelector('a[href="/store/road"]')).toBeNull();
  expect(figure.customizations.at(-1)).toEqual({ base: "skin_male_white" });
  fireEvent.click(screen.getByRole("button", { name: "welcome.signInTab" }));
  expect(auth.open).toHaveBeenLastCalledWith("signin");
  expect(redirect.remembered).toEqual(["/play"]);
  fireEvent.click(screen.getByText("welcome.loginDescription"));
  expect(auth.open).toHaveBeenLastCalledWith("signup");
  const createButtons = screen.getAllByRole("button", { name: "welcome.createAccount" });
  expect(createButtons).toHaveLength(2);
  for (const button of createButtons) {
    auth.open.mockClear();
    fireEvent.click(button);
    expect(auth.open).toHaveBeenCalledWith("signup");
  }
});

it("stops and restarts the animation, and remembers the choice on this device", () => {
  session.user = { id: "member" };
  const { container, unmount } = render(<PlayProfile />);
  expect(container.querySelector("[data-figure]")).toHaveAttribute("data-figure", "keepy-ups");
  fireEvent.click(screen.getByRole("button", { name: "friend.gridPause" }));
  expect(container.querySelector("[data-figure]")).toHaveAttribute("data-figure", "still");
  expect(localStorage.getItem("qb-profile-motion")).toBe("off");
  unmount();
  const again = render(<PlayProfile />);
  expect(again.container.querySelector("[data-figure]")).toHaveAttribute("data-figure", "still");
  fireEvent.click(screen.getByRole("button", { name: "friend.gridPlay" }));
  expect(again.container.querySelector("[data-figure]")).toHaveAttribute("data-figure", "keepy-ups");
});

it("plays the member's picked move whatever the card switch says, and keepy-ups for the free default", () => {
  session.user = { id: "member" };
  locker.value = { enabled: true, on: false, equipped: "rainbow-flick" };
  const picked = render(<PlayProfile />);
  expect(picked.container.querySelector("[data-figure]")).toHaveAttribute("data-figure", "rainbow-flick");
  expect(screen.getByRole("button", { name: "friend.gridPause" })).toBeInTheDocument();
  picked.unmount();
  locker.value = { enabled: true, on: true, equipped: CARD_ANIMATION_FREE_DEFAULT };
  const free = render(<PlayProfile />);
  expect(free.container.querySelector("[data-figure]")).toHaveAttribute("data-figure", "keepy-ups");
});

it("hides the pause button under reduced motion and keeps the saved choice", () => {
  session.user = { id: "member" };
  figure.reduce = true;
  const { container } = render(<PlayProfile />);
  expect(container.querySelector("[data-figure]")).toHaveAttribute("data-figure", "still");
  expect(screen.queryByRole("button", { name: "friend.gridPause" })).toBeNull();
  expect(screen.queryByRole("button", { name: "friend.gridPlay" })).toBeNull();
  expect(localStorage.getItem("qb-profile-motion")).toBeNull();
});

// Owner 12-21: the Season Road is hidden until finished. The hero keeps a level, the player's own, and opens no Road.
it("with the Season Road off, shows the player's own level and XP and links to no Road", () => {
  roadFlag.on = false;
  session.user = { id: "member", country: "GE" };
  player.xp = 30;
  player.xpToNextLevel = 120;
  const { container } = render(<PlayProfile />);
  const level = container.querySelector('[data-profile-level="4"]')!;
  expect(level.tagName).toBe("DIV");
  expect(container.querySelector('a[href="/store/road"]')).toBeNull();
  expect(level).toHaveTextContent('playProfile.xpLeft {"n":"90"}');
  expect(level.querySelector("span > span[style]")).toHaveStyle({ width: "25%" });
});

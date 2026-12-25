import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PlayProfile } from "../redesign/PlayProfile";
import { CARD_ANIMATION_FREE_DEFAULT } from "@/features/card-animations/catalog";

type SessionUser = { id: string; country?: string; favorite_club?: string; nickname_changes_remaining?: number; nickname_changes_total?: number; nickname_next_change_at?: string | null };
const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
const account = vi.hoisted(() => ({ rename: vi.fn(), logOut: vi.fn() }));
const auth = vi.hoisted(() => ({ open: vi.fn() }));
const picker = vi.hoisted(() => ({ save: vi.fn(), props: [] as { open: boolean; card?: unknown; initialTab?: string; onSelect: (url: string) => Promise<void> }[] }));
const rankMock = vi.hoisted(() => ({ layer: false }));
const redirect = vi.hoisted(() => ({ remembered: [] as string[] }));
const figure = vi.hoisted(() => ({ animations: [] as (string | null)[], customizations: [] as unknown[], reduce: false }));
const locker = vi.hoisted(() => ({ value: null as { enabled: boolean; on: boolean; equipped: string } | null }));
const player = vi.hoisted(() => ({ username: "striker9", avatarCustomization: null as Record<string, string> | null, xp: undefined as number | undefined, xpToNextLevel: undefined as number | undefined }));
const roadFlag = vi.hoisted(() => ({ on: true }));

vi.mock("@/stores/auth.store", () => ({ useAuthStore: (select: (s: typeof session) => unknown) => select(session) }));
vi.mock("@/stores/authPrompt.store", () => ({ useAuthPromptStore: (select: (s: typeof auth) => unknown) => select(auth) }));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: string, values?: Record<string, unknown>) => (values ? `${key} ${JSON.stringify(values)}` : key) }),
}));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { username: player.username, level: 4, avatar: "a1", avatarCustomization: player.avatarCustomization, xp: player.xp, xpToNextLevel: player.xpToNextLevel } }) }));
vi.mock("@/features/season-road/flag", () => ({ get SEASON_ROAD_ENABLED() { return roadFlag.on; }, SEASON_ROAD_ROUTE: "/store/road" }));
vi.mock("@/features/card-animations/api", () => ({ useCardAnimationLocker: () => ({ locker: locker.value }) }));
vi.mock("@/lib/queries/ranked.queries", () => ({ useRankedProfile: () => ({ data: { tier: "Champion" } }) }));
vi.mock("@/lib/queries/users.queries", () => ({ usePublicProfile: () => ({ data: { cardAnimation: "keepy-ups", flair: null } }) }));
vi.mock("@/features/zone-match/api/zoneItems", () => ({ useOwnedBall: () => null }));
vi.mock("@/features/season-road/useRoad", () => ({
  useRoad: () => (roadFlag.on ? { road: { level: 26 }, progress: { nextLevel: { fraction: 0.5, xpLeft: 120 } } } : { road: null, progress: null }),
}));
vi.mock("@/features/profile/useSaveAvatar", () => ({ useSaveAvatar: () => picker.save }));
vi.mock("@/features/profile/components/AvatarPicker", () => ({
  AvatarPicker: (props: { open: boolean; card?: unknown; onSelect: (url: string) => Promise<void> }) => {
    picker.props.push(props);
    return props.open ? <div data-avatar-picker /> : null;
  },
}));
vi.mock("@/lib/clubs", () => ({
  getClub: (id: string) => (id === "dinamo" ? { label: "Dinamo Tbilisi", logo: "https://example.test/dinamo.png" } : id === "plain" ? { label: "Plain FC", logo: "" } : undefined),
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
    : slug === "mini-football-grid" ? { rank: 8888, points: 40, tier: "Captain", layer: rankMock.layer }
    : { rank: null, points: null, tier: "Not-a-tier", layer: rankMock.layer }),
}));
vi.mock("@/features/profile/useSaveNickname", () => ({ useSaveNickname: () => account.rename }));
const unlocks = vi.hoisted(() => ({ hasNew: false, openCollection: vi.fn() }));
const routerPush = vi.hoisted(() => vi.fn());
const bestRank = vi.hoisted(() => ({ best: null as { rp: number; tier: string } | null }));
vi.mock("@/features/profile/season3/useOwnBestRank", () => ({ useOwnBestRankState: () => ({ best: bestRank.best, known: true }) }));
vi.mock("@/features/unlock/newUnlocks", () => ({ useHasNewUnlocks: () => unlocks.hasNew, openOwnCollection: unlocks.openCollection }));
vi.mock("@/lib/auth/useLogOut", () => ({ useLogOut: () => account.logOut }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: routerPush, replace: vi.fn() }) }));
// The dropdown renders its items inline, so the menu's entries are reachable without a pointer.
vi.mock("@/components/ui/dropdown-menu", () => {
  const Frag = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  return {
    DropdownMenu: Frag,
    DropdownMenuContent: ({ children }: { children?: React.ReactNode }) => <div data-account-menu>{children}</div>,
    DropdownMenuItem: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => <button type="button" onClick={onClick}>{children}</button>,
    DropdownMenuLabel: Frag,
    DropdownMenuTrigger: Frag,
  };
});
vi.mock("@/lib/auth/postAuthRedirect", () => ({ rememberPostAuthRedirect: (path: string) => redirect.remembered.push(path) }));

// A phone-width screen unless a test says otherwise.
const screenWidth = vi.hoisted(() => ({ desktop: false }));

beforeEach(() => {
  screenWidth.desktop = false;
  unlocks.hasNew = false;
  bestRank.best = null;
  unlocks.openCollection.mockReset();
  routerPush.mockReset();
  window.matchMedia = ((query: string) => ({
    matches: screenWidth.desktop && query === "(min-width: 80rem)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  localStorage.clear();
  auth.open.mockReset();
  account.rename.mockReset();
  account.logOut.mockReset();
  picker.save.mockReset();
  picker.props = [];
  rankMock.layer = false;
  redirect.remembered = [];
  figure.animations = [];
  figure.customizations = [];
  figure.reduce = false;
  locker.value = null;
  player.avatarCustomization = null;
  player.username = "striker9";
  player.xp = undefined;
  player.xpToNextLevel = undefined;
  roadFlag.on = true;
});

afterEach(cleanup);

it("shows a member their player, club crest, level, ranks, Customise and Store, without coins or a streak", () => {
  session.user = { id: "member", country: "GE", favorite_club: "dinamo" };
  const { container } = render(<PlayProfile />);
  expect(container.querySelector('[data-play-profile="member"]')).toBeInTheDocument();
  expect(screen.getAllByText("striker9")[0]).toBeInTheDocument();
  expect(container.querySelector("[data-profile-club]")).toHaveAttribute("data-profile-club", "Dinamo Tbilisi");
  expect(screen.getByRole("img", { name: "Dinamo Tbilisi" })).toHaveAttribute("src", "https://example.test/dinamo.png");
  expect(container).not.toHaveTextContent(/playSeason3\.(startS|s)treak/);
  expect(container.querySelector('[data-profile-level="26"]')).toBeInTheDocument();
  expect(container.querySelector('[data-profile-rank="auction"]')).toHaveTextContent("#5");
  expect(container.querySelector('[data-profile-rank="auction"]')).toHaveTextContent("505 leaderboard.colAP");
  expect(container.querySelector('[data-profile-rank="auction"]')).toHaveTextContent("auction2.title");
  expect(container.querySelector('[data-profile-rank="mini-football-grid"]')).toHaveTextContent("leaderboard.tabTicTacToe");
  expect(container.querySelector('[data-profile-rank="mini-football-grid"]')).toHaveTextContent("40 leaderboard.colTP");
  expect(container.querySelector('[data-profile-rank="mini-football-grid"] img[data-profile-emblem]')).toHaveAttribute("src", "/dev-emblems/patch/08-captain.webp");
  expect(screen.getByRole("img", { name: "tier:Captain" })).toBeInTheDocument();
  // No tier (Auction points) or a tier without an emblem: the first badge, marked unranked.
  for (const slug of ["auction", "match"]) {
    const badge = container.querySelector(`[data-profile-rank="${slug}"] img[data-profile-emblem]`);
    expect(badge).toHaveAttribute("data-profile-emblem", "unranked");
    expect(badge).toHaveAttribute("src", "/dev-emblems/patch/01-academy.webp");
    expect(badge).toHaveAccessibleName("profileScreen.unranked");
  }
  expect(container.querySelector('a[href="/store/road"]')).toBeInTheDocument();
  expect(container.querySelector("[data-stadium]")).toHaveAttribute("data-stadium", "tbilisi");
  expect(screen.getByText("tier:Champion · ground:tbilisi")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "playProfile.customise" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "playProfile.store" })).toHaveAttribute("href", "/store");
  expect(container.querySelector('a[href="/store#coins"]')).toBeNull();
});

it("shows no crest when the member has no club or the club has no crest", () => {
  for (const favorite_club of [undefined, "plain", "unknown"]) {
    session.user = { id: "member", favorite_club };
    const { container, unmount } = render(<PlayProfile />);
    expect(container.querySelector("[data-profile-club]")).toBeNull();
    unmount();
  }
});

it("opens the avatar picker from Customise and closes it once the look is saved", async () => {
  session.user = { id: "member" };
  const { container } = render(<PlayProfile />);
  expect(picker.props).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "playProfile.customise" }));
  await waitFor(() => expect(container.querySelector("[data-avatar-picker]")).toBeInTheDocument());
  expect(picker.props.at(-1)?.card).toEqual({ tier: "Champion", tierLabel: "tier:Champion" });
  expect(picker.props.at(-1)?.initialTab).toBe("animation");
  picker.save.mockResolvedValueOnce(false);
  await act(() => picker.props.at(-1)!.onSelect("look-1"));
  expect(picker.save).toHaveBeenLastCalledWith("look-1");
  expect(picker.props.at(-1)?.open).toBe(true);
  expect(container.querySelector("[data-avatar-picker]")).toBeInTheDocument();
  picker.save.mockResolvedValueOnce(true);
  await act(() => picker.props.at(-1)!.onSelect("look-2"));
  expect(picker.props.at(-1)?.open).toBe(false);
  expect(container.querySelector("[data-avatar-picker]")).toBeNull();
  await waitFor(() => expect(screen.getByRole("button", { name: "playProfile.customise" })).toHaveFocus());
});

it("keeps Customise shut while a save is on its way, and a save that lands after a dismissal leaves focus alone", async () => {
  session.user = { id: "member" };
  render(<PlayProfile />);
  const customise = screen.getByRole("button", { name: "playProfile.customise" });
  fireEvent.click(customise);
  await waitFor(() => expect(picker.props.at(-1)?.open).toBe(true));
  let finish!: (saved: boolean) => void;
  picker.save.mockReturnValueOnce(new Promise<boolean>((resolve) => { finish = resolve; }));
  let pending!: Promise<void>;
  act(() => { pending = picker.props.at(-1)!.onSelect("look-1"); });
  expect(customise).toBeDisabled();
  act(() => (picker.props.at(-1) as unknown as { onOpenChange: (open: boolean) => void }).onOpenChange(false));
  const store = screen.getByRole("link", { name: "playProfile.store" });
  store.focus();
  await act(async () => { finish(true); await pending; await new Promise((r) => requestAnimationFrame(r)); });
  expect(customise).not.toBeDisabled();
  expect(store).toHaveFocus();
});

it("closes the picker when another account signs in, and does not reopen it on switching back", async () => {
  session.user = { id: "member" };
  const { container, rerender } = render(<PlayProfile />);
  fireEvent.click(screen.getByRole("button", { name: "playProfile.customise" }));
  await waitFor(() => expect(container.querySelector("[data-avatar-picker]")).toBeInTheDocument());
  session.user = { id: "other" };
  rerender(<PlayProfile />);
  expect(container.querySelector("[data-avatar-picker]")).toBeNull();
  session.user = { id: "member" };
  rerender(<PlayProfile />);
  await act(async () => {});
  expect(container.querySelector("[data-avatar-picker]")).toBeNull();
});

it("shows Tic Tac Toe in RP once its rank layer table is in use", () => {
  session.user = { id: "member" };
  rankMock.layer = true;
  const { container } = render(<PlayProfile />);
  expect(container.querySelector('[data-profile-rank="mini-football-grid"]')).toHaveTextContent("40 leaderboard.colRP");
});

it("shows guests the default player, one line on why an account matters and the account buttons, with no profile of their own", () => {
  session.user = null;
  player.avatarCustomization = { base: "saved-guest-look", shirt: "red" };
  const { container } = render(<PlayProfile />);
  expect(container.querySelector('[data-play-profile="guest"]')).toBeInTheDocument();
  // No "Guest · Academy · Level 1": a visitor has no profile to read yet.
  expect(screen.queryByText("settings.guest")).toBeNull();
  expect(container.querySelector("[data-stadium]")).toHaveAttribute("data-stadium", "local");
  expect(screen.queryByText("tier:Academy")).toBeNull();
  expect(container.querySelector("[data-profile-level]")).toBeNull();
  expect(container.querySelector("[data-profile-club]")).toBeNull();
  expect(container.querySelector("[data-profile-rank]")).toBeNull();
  expect(screen.queryByRole("button", { name: "playProfile.customise" })).toBeNull();
  expect(container.querySelector('a[href="/store/road"]')).toBeNull();
  expect(figure.customizations.at(-1)).toEqual({ base: "skin_male_white" });
  fireEvent.click(screen.getByRole("button", { name: "welcome.signInTab" }));
  expect(auth.open).toHaveBeenLastCalledWith("signin");
  expect(redirect.remembered).toEqual(["/play"]);
  expect(screen.getByText("welcome.loginDescription")).toBeInTheDocument();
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

// Owner 12-21: the navbar's avatar menu moved onto the hero, and the name can be changed from here as on the profile.
it("offers Profile, Settings and a confirmed Log out from the hero's account menu on a phone", async () => {
  session.user = { id: "member" };
  const { container } = render(<PlayProfile />);
  expect(screen.getByRole("button", { name: "accountMenu.open" })).toBeInTheDocument();
  const menu = container.querySelector("[data-account-menu]")!;
  expect(menu).toHaveTextContent("navigation.profile");
  // Owner 12-21: Settings on phones; desktop leaves it to the sidebar (test below).
  expect(menu).toHaveTextContent("navigation.settings");
  // Not placed yet: the level alone, never a placeholder RP.
  expect(menu).toHaveTextContent("playProfile.level 26");
  expect(menu).not.toHaveTextContent("accountMenu.levelAndRp");
  fireEvent.click(screen.getByRole("button", { name: "accountMenu.logOut" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(account.logOut).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: "accountMenu.logOut" }));
  await waitFor(() => expect(account.logOut).toHaveBeenCalledTimes(1));
});

it("gives guests no account menu and no rename", () => {
  session.user = null;
  render(<PlayProfile />);
  expect(screen.queryByRole("button", { name: "accountMenu.open" })).toBeNull();
  expect(screen.queryByRole("button", { name: "profileScreen.editNickname" })).toBeNull();
});

it("renames from the hero: saves the trimmed name, keeps the field open when refused, and Escape cancels", async () => {
  session.user = { id: "member", nickname_changes_remaining: 2, nickname_changes_total: 3 };
  render(<PlayProfile />);
  fireEvent.click(screen.getByRole("button", { name: "profileScreen.editNickname" }));
  const input = screen.getByRole("textbox", { name: "profileScreen.editNickname" });
  expect(input).toHaveValue("striker9");
  expect(screen.getByText('profileScreen.nicknameChangesLeft {"count":2,"total":3}')).toBeInTheDocument();

  account.rename.mockRejectedValueOnce(new Error("taken"));
  fireEvent.change(input, { target: { value: "  taken9 " } });
  fireEvent.click(screen.getByRole("button", { name: "common.save" }));
  await waitFor(() => expect(account.rename).toHaveBeenLastCalledWith("taken9"));
  expect(screen.getByRole("textbox", { name: "profileScreen.editNickname" })).toHaveValue("  taken9 ");

  account.rename.mockResolvedValueOnce(undefined);
  fireEvent.change(input, { target: { value: "keeper1" } });
  fireEvent.submit(input.closest("form")!);
  await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  expect(account.rename).toHaveBeenLastCalledWith("keeper1");

  fireEvent.click(screen.getByRole("button", { name: "profileScreen.editNickname" }));
  fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(account.rename).toHaveBeenCalledTimes(2);
});

it("saves nothing when the name is unchanged, and shows a lock that tells why once no change is left", async () => {
  session.user = { id: "member", nickname_changes_remaining: 1 };
  const { unmount } = render(<PlayProfile />);
  fireEvent.click(screen.getByRole("button", { name: "profileScreen.editNickname" }));
  fireEvent.click(screen.getByRole("button", { name: "common.save" }));
  await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  expect(account.rename).not.toHaveBeenCalled();
  unmount();

  session.user = { id: "member", nickname_changes_remaining: 0 };
  render(<PlayProfile />);
  expect(screen.queryByRole("button", { name: "profileScreen.editNickname" })).toBeNull();
  const lock = screen.getByRole("button", { name: "profileScreen.nicknameNoChangesLeft" });
  expect(screen.queryByText("profileScreen.nicknameNoChangesLeft")).toBeNull();
  fireEvent.click(lock);
  expect(screen.getByText("profileScreen.nicknameNoChangesLeft")).toBeInTheDocument();
});

it("closes the editor and moves focus to the lock when the last change is spent", async () => {
  session.user = { id: "member", nickname_changes_remaining: 1 };
  const { rerender } = render(<PlayProfile />);
  fireEvent.click(screen.getByRole("button", { name: "profileScreen.editNickname" }));
  account.rename.mockImplementationOnce(async () => {
    session.user = { id: "member", nickname_changes_remaining: 0 };
  });
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "keeper1" } });
  fireEvent.click(screen.getByRole("button", { name: "common.save" }));
  await waitFor(() => expect(account.rename).toHaveBeenCalledWith("keeper1"));
  rerender(<PlayProfile />);
  await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  await waitFor(() => expect(screen.getByRole("button", { name: "profileScreen.nicknameNoChangesLeft" })).toHaveFocus());
});

it("leaves Settings out of the hero's menu on desktop, where the sidebar has it", () => {
  session.user = { id: "member" };
  screenWidth.desktop = true;
  const { container } = render(<PlayProfile />);
  const menu = container.querySelector("[data-account-menu]")!;
  expect(menu).toHaveTextContent("navigation.profile");
  expect(menu).not.toHaveTextContent("navigation.settings");
  expect(menu).toHaveTextContent("accountMenu.logOut");
});

it("saves nothing for an untouched draft after another tab renamed the player", async () => {
  session.user = { id: "member", nickname_changes_remaining: 2 };
  const { rerender } = render(<PlayProfile />);
  fireEvent.click(screen.getByRole("button", { name: "profileScreen.editNickname" }));
  player.username = "renamedElsewhere";
  rerender(<PlayProfile />);
  fireEvent.click(screen.getByRole("button", { name: "common.save" }));
  await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  expect(account.rename).not.toHaveBeenCalled();
});

it("carries the new-unlocks dot on phones, and its Profile entry opens the Collection", () => {
  session.user = { id: "member" };
  unlocks.hasNew = true;
  const { container, unmount } = render(<PlayProfile />);
  expect(container.querySelector("[data-profile-menu] [data-new-dot]")).toBeInTheDocument();
  expect(container.querySelector("[data-profile-menu]")).toHaveAccessibleName("accountMenu.open, profileCollection.collection.newItems");
  fireEvent.click(screen.getByRole("button", { name: /navigation\.profile/ }));
  expect(routerPush).toHaveBeenCalledWith("/profile?tab=collection");
  expect(unlocks.openCollection).toHaveBeenCalledTimes(1);
  unmount();
  // On desktop the sidebar's Profile link has the dot.
  screenWidth.desktop = true;
  expect(render(<PlayProfile />).container.querySelector("[data-new-dot]")).toBeNull();
});

it("shows the best Elo of any ranked game in the menu once there is one", () => {
  session.user = { id: "member" };
  bestRank.best = { rp: 1240, tier: "Captain" };
  const { container } = render(<PlayProfile />);
  expect(container.querySelector("[data-account-menu]")).toHaveTextContent('accountMenu.levelAndRp {"level":26,"rp":1240}');
});

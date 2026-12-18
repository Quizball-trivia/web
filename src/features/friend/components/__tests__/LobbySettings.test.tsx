import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePackAskStore } from "@/features/auction-packs/packAsk.store";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LobbySettings } from "../LobbySettings";
import type { LobbyGameMode, LobbyState } from "@/lib/realtime/socket.types";

// These cases are about rooms without any room game (a big lobby is then locked to the party quiz).
vi.mock("@/lib/config", async (original) => ({ ...(await original<typeof import("@/lib/config")>()), ROOM_GAMES_ENABLED: [] }));

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params ? `${key}|${JSON.stringify(params)}` : key,
  }),
}));

vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => ({ on: vi.fn(), off: vi.fn() }) }));

vi.mock("@/lib/analytics/game-events", () => ({
  trackCategorySelected: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() },
}));

function makeLobby(gameMode: LobbyGameMode, memberCount = 1): LobbyState {
  return {
    lobbyId: "lobby-1",
    mode: "friendly",
    status: "waiting",
    inviteCode: "AUCT10",
    displayName: "Test Lobby",
    isPublic: false,
    hostUserId: "user-1",
    settings: {
      gameMode,
      duelGame: null,
      friendlyRandom: false,
      friendlyCategoryAId: null,
      friendlyCategoryBId: null,
    },
    members: Array.from({ length: memberCount }, (_, index) => ({
      userId: `user-${index + 1}`,
      username: `Player ${index + 1}`,
      avatarUrl: null,
      isReady: false,
      isHost: index === 0,
    })),
  };
}

const CATEGORIES = [
  { id: "cat-1", name: "Legends", icon: "⚽", imageUrl: null },
] as unknown as Parameters<typeof LobbySettings>[0]["categories"];

function renderSettings(lobby: LobbyState) {
  return render(
    <LobbySettings
      isHost
      lobby={lobby}
      categories={CATEGORIES}
      onUpdateSettings={vi.fn()}
    />,
  );
}

describe("LobbySettings auction mode", () => {
  it("reserves the phone change action for editors while guests can still browse the Games tab", () => {
    const lobby = makeLobby("friendly_party_quiz", 2);
    const view = (isHost: boolean, open: boolean) => (
      <LobbySettings isHost={isHost} lobby={lobby} categories={CATEGORIES}
        mobilePicker={{ open, setOpen: vi.fn() }} onUpdateSettings={vi.fn()} />
    );
    const { rerender } = render(view(false, false));
    expect(screen.queryByRole("button", { name: "friend.changeGame" })).toBeNull();
    rerender(view(false, true));
    expect(screen.getByRole("searchbox")).toBeTruthy();
    expect(screen.getByRole("button", { name: "friend.auction" })).toHaveProperty("disabled", true);
    rerender(view(true, false));
    expect(screen.getByRole("button", { name: "friend.changeGame" })).toBeTruthy();
  });

  it("keeps tabs for a 3-player lobby but disables modes that seat only two", () => {
    renderSettings(makeLobby("friendly_party_quiz", 3));

    expect(screen.queryByText("friend.partyLockedHint")).toBeNull();
    const auctionTab = screen.getByRole("button", { name: "friend.auction" });
    expect((auctionTab as HTMLButtonElement).disabled).toBe(false);
    const classicTab = screen.getByRole("button", { name: "friend.classic" });
    expect((classicTab as HTMLButtonElement).disabled).toBe(true);
  });

  it("party-locks a lobby only past auction capacity (4+ members)", () => {
    renderSettings(makeLobby("friendly_party_quiz", 4));

    expect(screen.getByText("friend.partyLockedHint")).toBeTruthy();
  });
});

describe("LobbySettings in an Auction 2.0 room", () => {
  /** Invented packs. */
  const AUCTION2 = {
    enabled: true,
    packs: [
      { slug: "everyone", title: { en: "Everyone" }, cards: 260, maxPlayers: 10, paid: false, priceCents: 0, productSlug: null, cover: [] },
      { slug: "small-cup", title: { en: "Small Cup" }, cards: 70, maxPlayers: 4, paid: false, priceCents: 0, productSlug: null, cover: [] },
    ],
    budgets: [150, 300, 500],
    clocks: [7, 10, 15, 20],
    defaults: { budget: 300, clock: 10, managers: true },
    maxPlayers: 10,
    bundle: null,
  };
  const LEGACY = { ...AUCTION2, enabled: false, packs: [], budgets: [], clocks: [], maxPlayers: 0 };
  const show = (lobby: LobbyState, auctionOptions: typeof AUCTION2 | null, isHost = true) => {
    const onRoomOptions = vi.fn();
    render(<LobbySettings isHost={isHost} lobby={lobby} categories={CATEGORIES} onUpdateSettings={vi.fn()} onRoomOptions={onRoomOptions} auctionOptions={auctionOptions} />);
    return onRoomOptions;
  };
  const option = (name: string) => document.querySelector(`[data-auction-option="${name}"]`) as HTMLButtonElement | null;

  it("shows a late Auction room, closes the desktop picker on request and keeps unconfirmed options", () => {
    const onRoomOptions = vi.fn();
    const client = new QueryClient();
    const catalog = { ...AUCTION2, packs: AUCTION2.packs.map((pack) => pack.slug === "small-cup"
      ? { ...pack, paid: true, priceCents: 99, productSlug: "auction_pack_small_cup" } : pack) };
    const view = (lobby: LobbyState | null) => (
      <QueryClientProvider client={client}>
        <LobbySettings isHost lobby={lobby} categories={CATEGORIES} onUpdateSettings={vi.fn()} onRoomOptions={onRoomOptions} auctionOptions={catalog} />
      </QueryClientProvider>
    );
    const { rerender } = render(view(null));
    rerender(view(makeLobby("auction", 2)));
    expect(screen.queryByRole("searchbox")).toBeNull();
    fireEvent.click(option("budget:500")!);
    fireEvent.click(screen.getByRole("button", { name: "friend.changeGame" }));
    expect(screen.getByRole("searchbox")).toBeTruthy();
    act(() => usePackAskStore.getState().request("lobby-1", "small-cup"));
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("dialog").querySelector('[data-pack-sheet="small-cup"]')).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(usePackAskStore.getState().requested).toBeNull();
    fireEvent.click(option("clock:20")!);
    expect(onRoomOptions).toHaveBeenLastCalledWith({ budget: 500, clock: 20, managers: true });
  });

  it("lets the host set the table, and sends each choice as the room's options", () => {
    const onRoomOptions = show(makeLobby("auction", 2), AUCTION2);
    expect(screen.getByText('friend.auction2DescriptionLong|{"max":10}')).toBeTruthy();
    fireEvent.click(option("budget:500")!);
    expect(onRoomOptions).toHaveBeenLastCalledWith({ budget: 500, clock: 10, managers: true });
    fireEvent.click(option("pack:small-cup")!);
    expect(onRoomOptions).toHaveBeenLastCalledWith({ pack: "small-cup", budget: 500, clock: 10, managers: true });
  });

  it("shows the others what the host chose, read-only", () => {
    const lobby = makeLobby("auction", 2);
    lobby.settings.roomOptions = { pack: "small-cup", clock: 20 };
    const onRoomOptions = show(lobby, AUCTION2, false);
    expect(option("pack:small-cup")!.getAttribute("aria-pressed")).toBe("true");
    expect(option("clock:20")!.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(option("clock:7")!);
    expect(onRoomOptions).not.toHaveBeenCalled();
  });

  it("has nothing to set, and the three-seat copy, with the legacy auction or before the server answered", () => {
    show(makeLobby("auction", 2), LEGACY);
    expect(option("budget:300")).toBeNull();
    expect(screen.getByText("friend.auctionDescriptionLong")).toBeTruthy();
    cleanup();
    show(makeLobby("auction", 2), null);
    expect(option("budget:300")).toBeNull();
  });

  it("keeps the tabs, with the auction on offer, for a room of up to ten", () => {
    show(makeLobby("friendly_party_quiz", 7), AUCTION2);
    expect(screen.queryByText("friend.partyLockedHint")).toBeNull();
    expect((screen.getByRole("button", { name: "friend.auction" }) as HTMLButtonElement).disabled).toBe(false);
    cleanup();
    // The legacy auction seats three: a room of seven is a party quiz and nothing else.
    show(makeLobby("friendly_party_quiz", 7), LEGACY);
    expect(screen.getByText("friend.partyLockedHint")).toBeTruthy();
  });
});

describe("Compact lobby picker", () => {
  it("stays open after picking a game other than the auction", () => {
    renderSettings(makeLobby("friendly_possession"));
    fireEvent.click(screen.getByRole("button", { name: "friend.footballGrid" }));
    expect(screen.getByRole("searchbox")).toBeTruthy();
    expect(screen.getByRole("button", { name: "friend.closePicker" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("starts expanded, combines filters with search, and closes on picking the auction", () => {
    renderSettings(makeLobby("friendly_possession"));
    const toggle = screen.getByRole("button", { name: "friend.closePicker" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "AUC TION" } });
    expect(screen.queryByRole("button", { name: "friend.classic" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "friend.filterQuiz" }));
    expect(screen.getByText("friend.noGamesFound")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "friend.filterAll" }));
    fireEvent.click(screen.getByRole("button", { name: "friend.auction" }));
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("heading", { name: "friend.auction" })).toBeTruthy();
    expect(document.activeElement).toBe(toggle);
  });

  it("dismisses with Escape without changing the game and clears stale searches", () => {
    renderSettings(makeLobby("football_grid"));
    const toggle = screen.getByRole("button", { name: "friend.closePicker" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "xyz" } });
    fireEvent.keyDown(search, { key: "Escape" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("button", { name: "friend.footballGrid" }).getAttribute("aria-pressed")).toBe("true");
  });
});

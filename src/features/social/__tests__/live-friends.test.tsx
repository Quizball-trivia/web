import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import { LOCALES, messages } from "@/lib/i18n/messages";
import { primeLocaleMessages } from "@/lib/i18n/client-messages";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import type { LobbyState } from "@/lib/realtime/socket.types";
import { ChallengeInvitePrompt } from "@/components/layout/ChallengeInvitePrompt";
import { LiveFriendsLauncher } from "../LiveFriendsLauncher";
import type { FriendMessage, FriendsCommand } from "@/lib/realtime/friend-chat.types";

const mock = vi.hoisted(() => ({
  path: "/play",
  store: { beginLobbyHandoff: vi.fn(), suppressLobbyBanner: vi.fn(), clearLobbyBannerSuppression: vi.fn() },
  push: vi.fn(),
  events: new Map<string, Set<(payload?: unknown) => void>>(),
  socket: {
    connected: true,
    emit: vi.fn(),
    timeout: vi.fn(),
    emitWithAck: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mock.push }), usePathname: () => mock.path }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => mock.socket }));
function setRoom(hosting: boolean) {
  act(() =>
    useRealtimeMatchStore.setState({
      lobby: hosting
        ? ({
            hostUserId: "me",
            lobbyId: "room",
            mode: "friendly",
            status: "waiting",
            members: [],
          } as unknown as LobbyState)
        : null,
    }),
  );
}
vi.mock("@/lib/analytics/game-events", () => ({ trackChallengeInviteSent: vi.fn() }));
vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => <div data-testid="avatar" /> }));
vi.mock("@/lib/queries/social.queries", () => ({
  useSocialFriends: () => ({
    data: [
      { id: "one", nickname: "Nika" },
      { id: "two", nickname: "Giorgi" },
      { id: "three", nickname: "Mariam" },
    ],
    dataUpdatedAt: 1,
  }),
}));
function notify(name: string, event?: unknown) {
  act(() => mock.events.get(name)?.forEach((fn) => fn(event)));
}
const chat: FriendMessage[] = [];
beforeEach(() => {
  vi.clearAllMocks();
  mock.events.clear();
  mock.socket.connected = true;
  useRealtimeMatchStore.setState({ ...useRealtimeMatchStore.getInitialState(), ...mock.store });
  mock.path = "/play";
  mock.socket.on.mockImplementation((name, fn) => {
    if (!mock.events.has(name)) mock.events.set(name, new Set());
    mock.events.get(name)!.add(fn);
    return mock.socket;
  });
  mock.socket.off.mockImplementation((name, fn) => {
    mock.events.get(name)?.delete(fn);
    return mock.socket;
  });
  mock.socket.timeout.mockReturnValue(mock.socket);
  chat.splice(0, chat.length, { id: 1, from: "one", preset: "again" });
  let read = 0;
  mock.socket.emitWithAck.mockImplementation(async (_, cmd: FriendsCommand) => {
    if (cmd.op === "list")
      return {
        ok: true,
        friends: [
          {
            friendId: "one",
            status: "online",
            unread: read < chat.length ? { count: 1, last: chat.at(-1)?.preset } : undefined,
          },
          { friendId: "two", status: "offline" },
          { friendId: "three", status: "hosting", game: "auction", inviteCode: "ABC123" },
        ],
      };
    if (cmd.op === "history") return { ok: true, messages: [...chat] };
    if (cmd.op === "read") read = cmd.through;
    return { ok: true, updated: true };
  });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});
function mount(code: keyof typeof messages = "en") {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 60000, refetchOnWindowFocus: false } },
  });
  primeLocaleMessages(code, messages[code]);
  return render(
    <FixedLocaleProvider locale={code}>
      <QueryClientProvider client={client}>
        <LiveFriendsLauncher viewer="me" requests={2} />
      </QueryClientProvider>
    </FixedLocaleProvider>,
  );
}

it("only marks displayed replies read, refreshes an open chat on reconnect and sends a preset", async () => {
  mount();
  fireEvent.click(screen.getByRole("button", { expanded: false }));
  await screen.findByText("One more?");
  expect(mock.socket.emitWithAck).not.toHaveBeenCalledWith(
    "friends:command",
    expect.objectContaining({ op: "read" }),
  );
  fireEvent.click(screen.getByLabelText(/Chat with Nika/));
  await waitFor(() =>
    expect(mock.socket.emitWithAck).toHaveBeenCalledWith("friends:command", {
      op: "read",
      friendId: "one",
      through: 1,
    }),
  );
  expect(screen.queryByRole("textbox")).toBeNull();
  fireEvent.click(screen.getByText("🔥"));
  expect(await screen.findByRole("log")).toBeTruthy();
  await waitFor(() =>
    expect(mock.socket.emitWithAck).toHaveBeenCalledWith("friends:command", {
      op: "send",
      friendId: "one",
      preset: "🔥",
    }),
  );
  mock.socket.connected = false;
  notify("disconnect");
  chat.push({ from: "one", id: 2, preset: "👋" });
  mock.socket.connected = true;
  notify("connect");
  await waitFor(() => expect(screen.getByRole("log")).toHaveTextContent("👋"));
  chat.push({ from: "one", id: 3, preset: "😂" });
  notify("friends:changed", { friendId: "one" });
  await waitFor(() => expect(screen.getByRole("log")).toHaveTextContent("😂"));
  fireEvent.click(screen.getByLabelText("Close friends"));
  chat.push({ from: "one", id: 4, preset: "👏" });
  notify("friends:changed", { friendId: "one" });
  await waitFor(() => expect(screen.getByLabelText(/Friends, 2 online/)).toBeTruthy());
  expect(mock.socket.emitWithAck).not.toHaveBeenCalledWith(
    "friends:command",
    expect.objectContaining({ through: 4 }),
  );
});
const confirmed = { lobbyId: "room", toUserId: "one", invitationId: "i1", inviteCode: "ABC123" };

it.each(["state first", "invite first"])(
  "enters the newly created lobby exactly once (%s)",
  async (order) => {
    mount();
    fireEvent.click(screen.getByRole("button", { expanded: false }));
    const invite = await screen.findByText("Invite");
    fireEvent.click(invite);
    fireEvent.click(invite);
    expect(mock.socket.emit).toHaveBeenCalledTimes(1);
    expect(mock.store.suppressLobbyBanner).toHaveBeenCalled();
    if (order === "state first") {
      setRoom(true);
    }
    notify("lobby:challenge_created", { ...confirmed, toUserId: "another" });
    expect(mock.push).not.toHaveBeenCalled();
    notify("lobby:challenge_created", confirmed);
    notify("lobby:challenge_created", confirmed);
    expect(mock.store.beginLobbyHandoff).toHaveBeenCalledWith("ABC123");
    expect(mock.push).toHaveBeenCalledTimes(1);
    expect(mock.push).toHaveBeenCalledWith("/friend/room/ABC123?source=challenge");
    expect(screen.queryByRole("dialog")).toBeNull();
  },
);

it("expires sent and received invites even when a socket status was missed", () => {
  vi.useFakeTimers();
  try {
    const store = useRealtimeMatchStore.getState();
    store.recordSentChallenge({ ...confirmed, expiresAt: Date.now() + 1000 });
    store.addChallengeInvite({
      invitationId: "i2",
      lobbyId: "room2",
      inviteCode: "XYZ123",
      gameMode: "friendly_possession",
      expiresAt: new Date(Date.now() + 2000).toISOString(),
      fromUser: { id: "two", username: "Giorgi", avatarUrl: null, avatarCustomization: null },
    });
    primeLocaleMessages("en", messages.en);
    render(
      <FixedLocaleProvider locale="en">
        <ChallengeInvitePrompt />
      </FixedLocaleProvider>,
    );
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(useRealtimeMatchStore.getState().sentChallenges).toHaveLength(0);
    expect(useRealtimeMatchStore.getState().challengeInvites).toHaveLength(1);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(useRealtimeMatchStore.getState().challengeInvites).toHaveLength(0);
  } finally {
    vi.useRealTimers();
  }
});

it("keeps Sent across the room shell remount until the invite is resolved", async () => {
  const page = mount();
  fireEvent.click(screen.getByRole("button", { expanded: false }));
  fireEvent.click(await screen.findByText("Invite"));
  setRoom(true);
  notify("lobby:challenge_created", confirmed);
  page.unmount();
  mock.path = "/friend/room/ABC123";
  mount();
  fireEvent.click(screen.getByRole("button", { expanded: false }));
  expect(await screen.findByText("Sent")).toBeDisabled();
  act(() => useRealtimeMatchStore.getState().removeChallengeInvite("i1"));
  expect(screen.getByText("Invite")).toBeEnabled();
});

it("returns a host browsing elsewhere to the same room after inviting", async () => {
  setRoom(true);
  mount();
  fireEvent.click(screen.getByRole("button", { expanded: false }));
  fireEvent.click(await screen.findByText("Invite"));
  expect(mock.socket.emit).toHaveBeenCalledWith("lobby:invite_friend", {
    existingLobbyId: "room",
    toUserId: "one",
  });
  notify("lobby:challenge_created", { ...confirmed, lobbyId: "stale" });
  expect(mock.push).not.toHaveBeenCalled();
  notify("lobby:challenge_created", confirmed);
  expect(mock.push).toHaveBeenCalledWith("/friend/room/ABC123?source=challenge");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("does not pull a host back after leaving during an invite", async () => {
  setRoom(true);
  mount();
  fireEvent.click(screen.getByRole("button", { expanded: false }));
  fireEvent.click(await screen.findByText("Invite"));
  setRoom(false);
  notify("lobby:challenge_created", confirmed);
  expect(mock.push).not.toHaveBeenCalled();
  expect(mock.store.beginLobbyHandoff).not.toHaveBeenCalled();
});

it("restores controls after a failed invite without entering a room", async () => {
  mount();
  fireEvent.click(screen.getByRole("button", { expanded: false }));
  fireEvent.click(await screen.findByText("Invite"));
  notify("error", { code: "LOBBY_CHALLENGE_BUSY" });
  expect(mock.store.clearLobbyBannerSuppression).toHaveBeenCalled();
  expect(screen.getByText("Invite")).toBeEnabled();
  notify("lobby:challenge_created", confirmed);
  expect(mock.push).not.toHaveBeenCalled();
});

it("uses a host's existing lobby and never creates a replacement", async () => {
  setRoom(true);
  mock.path = "/friend/room/ABC123";
  mount();
  fireEvent.click(screen.getByRole("button", { expanded: false }));
  fireEvent.click(await screen.findByText("Invite"));
  expect(mock.socket.emit).toHaveBeenCalledWith("lobby:invite_friend", {
    existingLobbyId: "room",
    toUserId: "one",
  });
  notify("lobby:challenge_created", confirmed);
  expect(screen.getByText("Sent")).toBeTruthy();
  expect(mock.push).not.toHaveBeenCalled();
});
it("shows unread alerts and opens Lobbies without leaving a panel behind", async () => {
  mount();
  fireEvent.click(await screen.findByLabelText("Friends, 2 online, 3 notifications"));
  fireEvent.click(screen.getByText("Lobbies"));
  expect(mock.push).toHaveBeenCalledWith("/play/friend");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("dismisses with Escape and can invite from outside a room", async () => {
  mount();
  const toggle = screen.getByRole("button", { expanded: false });
  fireEvent.click(toggle);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(toggle);
  fireEvent.click(await screen.findByText("Invite"));
  expect(mock.socket.emit).toHaveBeenCalledWith("lobby:challenge", { toUserId: "one", requireIdle: true });
});

it.each(LOCALES)("filters the floating roster across both tabs in $code", async ({ code }) => {
  mount(code);
  fireEvent.click(screen.getByRole("button", { expanded: false }));
  await screen.findByText("Nika");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "gio" } });
  expect(screen.getByText("Giorgi")).toBeTruthy();
  expect(screen.queryByText("Nika")).toBeNull();
});

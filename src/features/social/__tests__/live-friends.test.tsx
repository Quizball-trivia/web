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
import { openFriendChat } from "../friendPresence";
import { useUnreadFriendMessages } from "../useLiveFriends";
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
function mount(code: keyof typeof messages = "en", chatOnly = false) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 60000, refetchOnWindowFocus: false } },
  });
  primeLocaleMessages(code, messages[code]);
  return render(
    <FixedLocaleProvider locale={code}>
      <QueryClientProvider client={client}>
        <LiveFriendsLauncher viewer="me" requests={2} chatOnly={chatOnly} />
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
it("shows unread alerts and opens Rooms without leaving a panel behind", async () => {
  mount();
  fireEvent.click(await screen.findByLabelText("Friends, 2 online, 3 notifications"));
  fireEvent.click(screen.getByText("Rooms"));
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

it("chat-only mode has no floating button and opens straight on the friend the Message button picked", async () => {
  mount("en", true);
  expect(screen.queryByRole("button", { expanded: false })).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
  act(() => openFriendChat("one"));
  expect(await screen.findByRole("log", { name: /Chat with Nika/ })).toBeTruthy();
  expect(screen.queryByText("Rooms")).toBeNull();
  expect(screen.queryByLabelText("Back to friends")).toBeNull();
  fireEvent.click(screen.getByLabelText("Close friends"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("chat-only mode shows a closable loading panel and returns focus to the Message button", async () => {
  mock.socket.connected = false;
  const { container } = mount("en", true);
  const message = document.createElement("button");
  message.dataset.friendChat = "one";
  container.appendChild(message);
  message.focus();
  act(() => openFriendChat("one"));
  expect(await screen.findByRole("dialog", { name: "Loading..." })).toBeTruthy();
  fireEvent.click(screen.getByLabelText("Close friends"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() => expect(document.activeElement).toBe(message));
});

it("chat-only Message buttons toggle the chat: same friend closes it, another friend switches to theirs", async () => {
  const { container } = mount("en", true);
  const bubble = (id: string) => {
    const button = document.createElement("button");
    button.dataset.friendChat = id;
    button.addEventListener("click", () => openFriendChat(id));
    container.appendChild(button);
    return button;
  };
  const nika = bubble("one");
  const giorgi = bubble("two");
  const press = (button: HTMLElement) => {
    fireEvent.pointerDown(button);
    fireEvent.click(button);
  };
  press(nika);
  expect(await screen.findByRole("log", { name: /Chat with Nika/ })).toBeTruthy();
  press(giorgi);
  expect(await screen.findByRole("log", { name: /Chat with Giorgi/ })).toBeTruthy();
  press(giorgi);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  press(giorgi);
  expect(await screen.findByRole("log", { name: /Chat with Giorgi/ })).toBeTruthy();
});

it("counts unread friend messages for the Friends tab and refreshes when a message arrives", async () => {
  let unread = 1;
  mock.socket.emitWithAck.mockImplementation(async (_, cmd: FriendsCommand) =>
    cmd.op === "list"
      ? {
          ok: true,
          friends: [
            { friendId: "one", status: "online", unread: { count: unread, last: "again" } },
            { friendId: "two", status: "offline", unread: { count: 2, last: "game" } },
            { friendId: "three", status: "online" },
          ],
        }
      : { ok: true, updated: true },
  );
  function Badge() {
    return <output>{useUnreadFriendMessages("me")}</output>;
  }
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <Badge />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("3"));
  unread = 4;
  notify("friends:changed", { friendId: "one" });
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("6"));
});

it("one message refreshes the shared presence once, and a message during a refresh is not lost", async () => {
  let unread = 1;
  const answers: Array<() => void> = [];
  const lists = () => mock.socket.emitWithAck.mock.calls.filter(([, cmd]) => (cmd as FriendsCommand).op === "list").length;
  mock.socket.emitWithAck.mockImplementation((_, cmd: FriendsCommand) => {
    if (cmd.op !== "list") return Promise.resolve({ ok: true, messages: [] });
    const count = unread;
    return new Promise((resolve) =>
      answers.push(() => resolve({ ok: true, friends: [{ friendId: "one", status: "online", unread: { count, last: "again" } }] })),
    );
  });
  function Badge() {
    return <output>{useUnreadFriendMessages("me")}</output>;
  }
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <FixedLocaleProvider locale="en">
        <Badge />
        <LiveFriendsLauncher viewer="me" requests={0} chatOnly />
      </FixedLocaleProvider>
    </QueryClientProvider>,
  );
  await waitFor(() => expect(answers.length).toBeGreaterThan(0));
  act(() => answers.splice(0).forEach((answer) => answer()));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("1"));
  const before = lists();
  notify("friends:changed", { friendId: "one" });
  await waitFor(() => expect(lists()).toBe(before + 1));
  await new Promise((done) => setTimeout(done, 300));
  expect(lists()).toBe(before + 1);
  // A second message lands while that refresh is still unanswered.
  unread = 2;
  notify("friends:changed", { friendId: "one" });
  await waitFor(() => expect(lists()).toBe(before + 2));
  act(() => answers.splice(0).forEach((answer) => answer()));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("2"));
});

it("a message during the very first unread load is not lost", async () => {
  let unread = 1;
  const answers: Array<() => void> = [];
  mock.socket.emitWithAck.mockImplementation(() => {
    const count = unread;
    return new Promise((resolve) =>
      answers.push(() => resolve({ ok: true, friends: [{ friendId: "one", status: "online", unread: { count, last: "again" } }] })),
    );
  });
  function Badge() {
    return <output>{useUnreadFriendMessages("me")}</output>;
  }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Badge />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(answers.length).toBe(1));
  unread = 2;
  notify("friends:changed", { friendId: "one" });
  await waitFor(() => expect(answers.length).toBe(2));
  act(() => answers.splice(0).forEach((answer) => answer()));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("2"));
});

it.each([
  ["Message button", false, 715 + 36],
  ["Challenge button under Message", true, 715 + 74],
])("chat-only lifts the friend's %s above the panel when the panel would cover it", async (_, stacked, bottom) => {
  const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
  // jsdom's animation frames stop after an earlier test's fake timers; run the frame on a plain timeout.
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => setTimeout(() => run(0), 0));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
  const rect = (top: number, left: number, height: number, width: number) =>
    ({ top, left, bottom: top + height, right: left + width, height, width, x: left, y: top, toJSON() {} }) as DOMRect;
  const { container } = mount("en", true);
  const bubble = document.createElement("button");
  bubble.dataset.friendChat = "one";
  bubble.getBoundingClientRect = () => rect(715, 325, 36, 36);
  const actions = document.createElement("div");
  if (stacked) actions.dataset.friendActions = "";
  actions.getBoundingClientRect = () => rect(715, 250, 74, 111);
  actions.appendChild(bubble);
  container.appendChild(actions);
  const panelRect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.classList.contains("friendsList") ? rect(414, 58, 432, 356) : rect(0, 0, 0, 0);
  });
  try {
    act(() => openFriendChat("one"));
    await screen.findByRole("log", { name: /Chat with Nika/ });
    await waitFor(() => expect(scrollBy).toHaveBeenCalledWith({ top: bottom + 12 - 414, behavior: "smooth" }));
  } finally {
    panelRect.mockRestore();
    scrollBy.mockRestore();
  }
});

it("chat-only lifts the row again when the friend gets free and Challenge appears", async () => {
  const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => setTimeout(() => run(0), 0));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
  const box = (top: number, height: number) =>
    ({ top, left: 250, bottom: top + height, right: 361, height, width: 111, x: 250, y: top, toJSON() {} }) as DOMRect;
  let friend: Record<string, unknown> = { friendId: "two", status: "online", canInvite: false };
  mock.socket.emitWithAck.mockImplementation(async (_, cmd: FriendsCommand) =>
    cmd.op === "list" ? { ok: true, friends: [friend] } : { ok: true, messages: [], updated: true },
  );
  const { container } = mount("en", true);
  const actions = document.createElement("div");
  actions.dataset.friendActions = "";
  actions.innerHTML = '<button data-friend-chat="two"></button>';
  container.appendChild(actions);
  let height = 36;
  const rects = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this === actions) return box(366, height);
    return this.classList.contains("friendsList") ? box(414, 356) : box(0, 0);
  });
  try {
    act(() => openFriendChat("two"));
    await screen.findByRole("log", { name: /Chat with Giorgi/ });
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(scrollBy).not.toHaveBeenCalled();
    friend = { friendId: "two", status: "online" };
    height = 74;
    notify("friends:changed", { friendId: "two" });
    await waitFor(() => expect(scrollBy).toHaveBeenCalledWith({ top: 366 + 74 + 12 - 414, behavior: "smooth" }));
  } finally {
    rects.mockRestore();
    scrollBy.mockRestore();
  }
});

it("chat-only lifts the button inside the scrolling column on wide desktops", async () => {
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => setTimeout(() => run(0), 0));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
  const windowScroll = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
  const rect = (top: number, left: number, height: number, width: number) =>
    ({ top, left, bottom: top + height, right: left + width, height, width, x: left, y: top, toJSON() {} }) as DOMRect;
  const { container } = mount("en", true);
  const column = document.createElement("div");
  column.style.overflowY = "auto";
  Object.defineProperty(column, "scrollHeight", { value: 2400 });
  Object.defineProperty(column, "clientHeight", { value: 800 });
  const columnScroll = vi.fn();
  column.scrollBy = columnScroll as unknown as typeof column.scrollBy;
  const bubble = document.createElement("button");
  bubble.dataset.friendChat = "one";
  bubble.getBoundingClientRect = () => rect(700, 1100, 36, 36);
  column.appendChild(bubble);
  container.appendChild(column);
  const panelRect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.classList.contains("friendsList") ? rect(300, 1060, 476, 356) : rect(0, 0, 0, 0);
  });
  try {
    act(() => openFriendChat("one"));
    await screen.findByRole("log", { name: /Chat with Nika/ });
    await waitFor(() => expect(columnScroll).toHaveBeenCalledWith({ top: 700 + 36 + 12 - 300, behavior: "smooth" }));
    expect(windowScroll).not.toHaveBeenCalled();
  } finally {
    panelRect.mockRestore();
    windowScroll.mockRestore();
  }
});

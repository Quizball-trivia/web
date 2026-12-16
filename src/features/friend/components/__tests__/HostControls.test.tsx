import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import type { LobbyMember } from "@/lib/realtime/socket.types";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key) }),
}));
vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => <span data-avatar="" /> }));
const toast = vi.hoisted(() => ({ success: vi.fn(), message: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const socket = vi.hoisted(() => {
  const emit = vi.fn();
  return { emit, on: vi.fn(), off: vi.fn(), connected: true, volatile: { emit } };
});
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));

const { ChangeHostSheet, HostStrip } = await import("../host/HostControls");
const { useHostTransfer } = await import("../host/useHostTransfer");

/** Invented players. */
const member = (userId: string, username: string, extra: Partial<LobbyMember> = {}): LobbyMember =>
  ({ userId, username, avatarUrl: null, isReady: false, isHost: false, ...extra });
const ANA = member("ana", "Ana", { isHost: true });
const BETO = member("beto", "Beto");
const NINE = [ANA, ...Array.from({ length: 8 }, (_, i) => member(`p${i}`, `Player ${i}`, i === 3 ? { isGuest: true } : {}))];

describe("HostStrip", () => {
  it("everyone sees who hosts; only the host gets Change host, and only with someone to hand it to", () => {
    const onChange = vi.fn();
    const { rerender } = render(<HostStrip members={[ANA, BETO]} myUserId="beto" onChangeHost={onChange} />);
    expect(screen.getByText('lobbyHost.hostIs {"name":"Ana"}')).toBeTruthy();
    expect(document.querySelector("[data-change-host]")).toBeNull();
    rerender(<HostStrip members={[ANA, BETO]} myUserId="ana" onChangeHost={onChange} />);
    expect(screen.getByText("lobbyHost.youAreHost")).toBeTruthy();
    fireEvent.click(document.querySelector("[data-change-host]")!);
    expect(onChange).toHaveBeenCalledOnce();
    rerender(<HostStrip members={[ANA]} myUserId="ana" onChangeHost={onChange} />);
    expect(document.querySelector("[data-change-host]")).toBeNull();
  });
});

describe("ChangeHostSheet", () => {
  it("one friend: the only choice is picked already", () => {
    const onConfirm = vi.fn();
    render(<ChangeHostSheet open members={[ANA, BETO]} myUserId="ana" initial={null} busy={false} onConfirm={onConfirm} onClose={vi.fn()} />);
    expect(document.querySelectorAll("[data-host-candidate]")).toHaveLength(1);
    const confirm = document.querySelector("[data-confirm-host]") as HTMLButtonElement;
    expect(confirm.textContent).toContain('lobbyHost.confirm {"name":"Beto"}');
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith("beto");
  });

  it("nine players: every other player listed (not me), nobody picked until one is tapped; guests marked", () => {
    const onConfirm = vi.fn();
    render(<ChangeHostSheet open members={NINE} myUserId="ana" initial={null} busy={false} onConfirm={onConfirm} onClose={vi.fn()} />);
    const rows = document.querySelectorAll("[data-host-candidate]");
    expect(rows).toHaveLength(8);
    expect(document.querySelector('[data-host-candidate="ana"]')).toBeNull();
    expect(screen.getAllByText("friend.guestBadge")).toHaveLength(1);
    const confirm = document.querySelector("[data-confirm-host]") as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.click(document.querySelector('[data-host-candidate="p5"]')!);
    expect(document.querySelector('[data-host-candidate="p5"]')!.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith("p5");
  });

  it("the picked player leaves: the pick is cleared, never moved to the one left; Escape closes", () => {
    const onClose = vi.fn();
    const CHEN = { ...BETO, userId: "chen", username: "Chen" };
    const { rerender } = render(<ChangeHostSheet open members={[ANA, BETO, CHEN]} myUserId="ana" initial={null} busy={false} onConfirm={vi.fn()} onClose={onClose} />);
    fireEvent.click(document.querySelector('[data-host-candidate="beto"]')!);
    rerender(<ChangeHostSheet open members={[ANA, CHEN]} myUserId="ana" initial={null} busy={false} onConfirm={vi.fn()} onClose={onClose} />);
    expect(document.querySelector('[data-host-candidate="chen"]')!.getAttribute("aria-checked")).toBe("false");
    expect((document.querySelector("[data-confirm-host]") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("opened from a tapped avatar: that player is picked; busy locks the choice", () => {
    const onConfirm = vi.fn();
    const { rerender } = render(<ChangeHostSheet open members={NINE} myUserId="ana" initial="p2" busy={false} onConfirm={onConfirm} onClose={vi.fn()} />);
    expect(document.querySelector('[data-host-candidate="p2"]')!.getAttribute("aria-checked")).toBe("true");
    rerender(<ChangeHostSheet open members={NINE} myUserId="ana" initial="p2" busy onConfirm={onConfirm} onClose={vi.fn()} />);
    expect((document.querySelector("[data-confirm-host]") as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("useHostTransfer", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sends the hand-over and resolves once the server agrees", async () => {
    socket.emit.mockImplementation((_event, _data, ack) => ack({ ok: true }));
    const { result } = renderHook(() => useHostTransfer("lobby-1", "ana", [ANA, BETO]));
    let done = false;
    await act(async () => { done = await result.current.transfer("beto"); });
    expect(socket.emit).toHaveBeenCalledWith("lobby:transfer_host", { lobbyId: "lobby-1", toUserId: "beto" }, expect.any(Function));
    expect(done).toBe(true);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("says why the server refused (player gone offline), naming the player", async () => {
    socket.emit.mockImplementation((_event, _data, ack) => ack({ ok: false, code: "MEMBER_AWAY", message: "away" }));
    const { result } = renderHook(() => useHostTransfer("lobby-1", "ana", [ANA, BETO]));
    let done = true;
    await act(async () => { done = await result.current.transfer("beto"); });
    expect(done).toBe(false);
    expect(toast.error).toHaveBeenCalledWith('lobbyHost.away {"name":"Beto"}');
  });

  it("no answer in time and no room update showing it: a failure, not a hang", async () => {
    vi.useFakeTimers();
    try {
      socket.emit.mockImplementation(() => undefined);
      const { result } = renderHook(() => useHostTransfer("lobby-1", "ana", [ANA, BETO]));
      let pending!: Promise<boolean>;
      act(() => { pending = result.current.transfer("beto"); });
      await act(async () => { vi.advanceTimersByTime(8_000); });
      await act(async () => { vi.advanceTimersByTime(3_000); });
      expect(await pending).toBe(false);
      expect(toast.error).toHaveBeenCalledWith('lobbyHost.failed {"name":"Beto"}');
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([100, 8_000])("the room confirms the host after %d ms even when the ack is lost", async (delay) => {
    vi.useFakeTimers();
    try {
      socket.emit.mockImplementation(() => undefined);
      const { result } = renderHook(() => useHostTransfer("lobby-1", "ana", [ANA, BETO]));
      let pending!: Promise<boolean>;
      act(() => { pending = result.current.transfer("beto"); });
      await act(async () => { vi.advanceTimersByTime(delay); });
      const onState = socket.on.mock.calls.filter(([event]) => event === "lobby:state").at(-1)![1];
      act(() => { onState({ lobbyId: "lobby-1", hostUserId: "beto" }); });
      expect(await pending).toBe(true);
      expect(toast.error).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("offline: nothing is sent (never replayed after a reconnect), and it is a failure", async () => {
    socket.connected = false;
    try {
      const { result } = renderHook(() => useHostTransfer("lobby-1", "ana", [ANA, BETO]));
      let done = true;
      await act(async () => { done = await result.current.transfer("beto"); });
      expect(done).toBe(false);
      expect(socket.emit).not.toHaveBeenCalled();
      expect(toast.error).toHaveBeenCalledWith('lobbyHost.failed {"name":"Beto"}');
    } finally {
      socket.connected = true;
    }
  });

  it("everyone is told who hosts now; the new host hears it's them", () => {
    renderHook(() => useHostTransfer("lobby-1", "beto", [ANA, BETO]));
    const onChanged = socket.on.mock.calls.find(([event]) => event === "lobby:host_changed")![1];
    onChanged({ lobbyId: "lobby-1", fromUserId: "ana", toUserId: "beto", username: "Beto" });
    expect(toast.success).toHaveBeenCalledWith("lobbyHost.youNowHost");
    onChanged({ lobbyId: "lobby-1", fromUserId: "beto", toUserId: "ana", username: "Ana" });
    expect(toast.message).toHaveBeenCalledWith('lobbyHost.nowHost {"name":"Ana"}');
    onChanged({ lobbyId: "other", fromUserId: "x", toUserId: "beto", username: "Beto" });
    expect(toast.success).toHaveBeenCalledTimes(1);
  });
});

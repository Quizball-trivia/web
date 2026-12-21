import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

type Handler = (data: { lobbyId: string; pack: string; userId: string; username: string }) => void;
const socket = vi.hoisted(() => {
  const handlers = new Map<string, Set<(...args: never[]) => void>>();
  return {
    handlers,
    on: vi.fn((event: string, fn: (...args: never[]) => void) => { if (!handlers.has(event)) handlers.set(event, new Set()); handlers.get(event)!.add(fn); }),
    off: vi.fn((event: string, fn: (...args: never[]) => void) => { handlers.get(event)?.delete(fn); }),
  };
});
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));
const toast = vi.hoisted(() => ({ message: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const language = vi.hoisted(() => ({ locale: "en" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => {
  const locale = language.locale;
  return { t: (key: string) => `${locale}:${key}`, locale };
} }));

const { useAuctionPackAsks } = await import("../useAuctionPackAsks");
const { usePackAskStore } = await import("../packAsk.store");

/** Invented pack. */
const PACKS = [{ slug: "moon-cup", title: "Moon Cup" }] as never;
const ask = (data: Parameters<Handler>[0]) => socket.handlers.get("lobby:auction_pack_asked")?.forEach((fn) => (fn as Handler)(data));

describe("useAuctionPackAsks", () => {
  beforeEach(() => {
    language.locale = "en";
    vi.clearAllMocks();
    socket.handlers.clear();
    usePackAskStore.getState().clear();
  });

  it("the host hears an ask for this room; See pack shows the packs and opens that pack", () => {
    const showPacks = vi.fn();
    renderHook(() => useAuctionPackAsks("room-1", true, PACKS, showPacks));
    ask({ lobbyId: "room-1", pack: "moon-cup", userId: "u2", username: "Guest" });
    expect(toast.message).toHaveBeenCalledTimes(1);
    const { action } = toast.message.mock.calls[0][1] as { action: { onClick: () => void } };
    action.onClick();
    expect(showPacks).toHaveBeenCalledTimes(1);
    expect(usePackAskStore.getState().requested).toEqual({ lobbyId: "room-1", slug: "moon-cup" });
  });

  it("keeps the same host's open ask and toast action across a language change", () => {
    const showPacks = vi.fn();
    const { rerender } = renderHook(() => useAuctionPackAsks("room-1", true, PACKS, showPacks));
    const data = { lobbyId: "room-1", pack: "moon-cup", userId: "u2", username: "Guest" };
    ask(data);
    const action = toast.message.mock.calls[0][1].action;
    usePackAskStore.getState().request("room-1", "first");
    language.locale = "fr";
    rerender();
    expect(usePackAskStore.getState().requested?.slug).toBe("first");
    action.onClick();
    expect(showPacks).toHaveBeenCalledOnce();
    expect(usePackAskStore.getState().requested?.slug).toBe("moon-cup");
    ask(data);
    expect(toast.message.mock.calls[1][1].action.label).toBe("fr:auctionPacks.seePack");
  });

  it("leaving the room or hosting drops an ask the host chose to look at", () => {
    const { rerender } = renderHook(({ lobbyId }) => useAuctionPackAsks(lobbyId, true, PACKS, vi.fn()), { initialProps: { lobbyId: "room-1" } });
    usePackAskStore.getState().request("room-1", "moon-cup");
    rerender({ lobbyId: "room-2" });
    expect(usePackAskStore.getState().requested).toBeNull();
  });

  it("ignores See pack on a toast left over from the previous host", () => {
    const showPacks = vi.fn();
    const { unmount } = renderHook(() => useAuctionPackAsks("room-1", true, PACKS, showPacks));
    ask({ lobbyId: "room-1", pack: "moon-cup", userId: "u2", username: "Guest" });
    unmount();
    toast.message.mock.calls[0][1].action.onClick();
    expect(showPacks).not.toHaveBeenCalled();
    expect(usePackAskStore.getState().requested).toBeNull();
  });

  it("asks for another room are ignored", () => {
    renderHook(() => useAuctionPackAsks("room-1", true, PACKS, vi.fn()));
    ask({ lobbyId: "room-2", pack: "moon-cup", userId: "u2", username: "Guest" });
    expect(toast.message).not.toHaveBeenCalled();
  });

  it("a member who isn't host doesn't listen, and stops when hosting ends", () => {
    const { rerender } = renderHook(({ listening }) => useAuctionPackAsks("room-1", listening, PACKS, vi.fn()), { initialProps: { listening: false } });
    expect(socket.on).not.toHaveBeenCalled();
    rerender({ listening: true });
    expect(socket.handlers.get("lobby:auction_pack_asked")?.size).toBe(1);
    rerender({ listening: false });
    expect(socket.handlers.get("lobby:auction_pack_asked")?.size).toBe(0);
  });
});

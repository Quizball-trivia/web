import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { parseAuctionFriendlyOptions, type AuctionFriendlyOptions } from "@/lib/queries/auctionFriendly.queries";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "es", t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key) }),
}));

const { AuctionRoomOptions, auctionPackInPlay, readAuctionRoomOptions, writeAuctionRoomOptions } = await import("../AuctionRoomOptions");

/** Invented packs. */
const CATALOG: AuctionFriendlyOptions = {
  enabled: true,
  packs: [
    { slug: "everyone", title: { en: "Everyone", es: "Todos" }, cards: 260, maxPlayers: 10 },
    { slug: "small-cup", title: { en: "Small Cup" }, cards: 70, maxPlayers: 4 },
    { slug: "legends", title: { en: "Legends", es: "Leyendas" }, cards: 140, maxPlayers: 8 },
  ],
  budgets: [150, 300, 500],
  clocks: [7, 10, 15, 20],
  defaults: { budget: 300, clock: 10, managers: true },
  maxPlayers: 10,
};

const option = (name: string) => document.querySelector(`[data-auction-option="${name}"]`) as HTMLButtonElement;

describe("AuctionRoomOptions", () => {
  it("reads the room's options with the server's defaults for anything missing or no longer offered", () => {
    expect(readAuctionRoomOptions(null, CATALOG)).toEqual({ pack: null, budget: 300, clock: 10, managers: true });
    expect(readAuctionRoomOptions({ pack: "legends", budget: 500, clock: 7, managers: false }, CATALOG)).toEqual({ pack: "legends", budget: 500, clock: 7, managers: false });
    expect(readAuctionRoomOptions({ budget: 999, clock: "10", managers: "yes" }, CATALOG)).toEqual({ pack: null, budget: 300, clock: 10, managers: true });
  });

  it("writes exactly the keys the server accepts, and no pack until one is chosen", () => {
    expect(writeAuctionRoomOptions({ pack: null, budget: 150, clock: 20, managers: false })).toEqual({ budget: 150, clock: 20, managers: false });
    expect(Object.keys(writeAuctionRoomOptions({ pack: "legends", budget: 300, clock: 10, managers: true }))).toEqual(["pack", "budget", "clock", "managers"]);
  });

  it("knows which pack the room will really be dealt", () => {
    expect(auctionPackInPlay(CATALOG.packs, null, 6)).toMatchObject({ chosen: null, played: { slug: "everyone" }, replaced: false });
    expect(auctionPackInPlay(CATALOG.packs, "legends", 8)).toMatchObject({ played: { slug: "legends" }, replaced: false });
    // The room grew past the chosen pack: the server deals the first that seats it.
    expect(auctionPackInPlay(CATALOG.packs, "small-cup", 5)).toMatchObject({ chosen: { slug: "small-cup" }, played: { slug: "everyone" }, replaced: true });
    expect(auctionPackInPlay(CATALOG.packs, "gone", 2)).toMatchObject({ chosen: null, played: { slug: "everyone" }, replaced: false });
    expect(auctionPackInPlay([CATALOG.packs[1]], "small-cup", 6)).toMatchObject({ played: null, replaced: true });
  });

  it("shows each pack with its localized title, its cards and its table size, and marks the one in play", () => {
    render(<AuctionRoomOptions options={null} catalog={CATALOG} memberCount={2} canEdit onChange={vi.fn()} />);
    expect(option("pack:everyone").textContent).toContain("Todos");
    expect(option("pack:everyone").textContent).toContain('friend.auctionPackMeta {"cards":260,"players":10}');
    // No Spanish title: the English one.
    expect(option("pack:small-cup").textContent).toContain("Small Cup");
    expect(option("pack:everyone").getAttribute("aria-pressed")).toBe("true");
    expect(option("budget:300").getAttribute("aria-pressed")).toBe("true");
    expect(option("clock:10").getAttribute("aria-pressed")).toBe("true");
    expect(option("managers:true").getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByText("friend.roomOptionsHostOnly")).toBeNull();
  });

  it("sends the host's choice, and a second one made before the room answers builds on the first", () => {
    const onChange = vi.fn();
    render(<AuctionRoomOptions options={null} catalog={CATALOG} memberCount={3} canEdit onChange={onChange} />);
    fireEvent.click(option("pack:legends"));
    expect(onChange).toHaveBeenLastCalledWith({ pack: "legends", budget: 300, clock: 10, managers: true });
    fireEvent.click(option("budget:500"));
    fireEvent.click(option("clock:20"));
    fireEvent.click(option("managers:false"));
    expect(onChange).toHaveBeenLastCalledWith({ pack: "legends", budget: 500, clock: 20, managers: false });
  });

  it("keeps the newest choice when the echo of an older one arrives late", () => {
    const onChange = vi.fn();
    const { rerender } = render(<AuctionRoomOptions options={null} catalog={CATALOG} memberCount={3} canEdit onChange={onChange} />);
    fireEvent.click(option("budget:500"));
    fireEvent.click(option("clock:20"));
    // The room echoes the first change only.
    rerender(<AuctionRoomOptions options={{ budget: 500, clock: 10, managers: true }} catalog={CATALOG} memberCount={3} canEdit onChange={onChange} />);
    fireEvent.click(option("managers:false"));
    expect(onChange).toHaveBeenLastCalledWith({ budget: 500, clock: 20, managers: false });
  });

  it("does not let the host choose a pack that cannot seat the room, and says why", () => {
    const onChange = vi.fn();
    render(<AuctionRoomOptions options={null} catalog={CATALOG} memberCount={6} canEdit onChange={onChange} />);
    expect(option("pack:small-cup").disabled).toBe(true);
    expect(option("pack:small-cup").textContent).toContain('friend.auctionPackTooSmall {"players":4,"count":6}');
    fireEvent.click(option("pack:small-cup"));
    expect(onChange).not.toHaveBeenCalled();
    expect(option("pack:legends").disabled).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("warns when the room has grown past the chosen pack, naming the pack that will be played", () => {
    render(<AuctionRoomOptions options={{ pack: "small-cup" }} catalog={CATALOG} memberCount={5} canEdit onChange={vi.fn()} />);
    expect(screen.getByRole("alert").textContent).toBe('friend.auctionPackWarning {"pack":"Small Cup","players":4,"count":5,"fallback":"Todos"}');
    expect(option("pack:everyone").getAttribute("aria-pressed")).toBe("true");
    expect(option("pack:small-cup").getAttribute("aria-pressed")).toBe("false");
  });

  it("warns when no pack can seat the room", () => {
    render(<AuctionRoomOptions options={null} catalog={{ ...CATALOG, packs: [CATALOG.packs[1]] }} memberCount={6} canEdit onChange={vi.fn()} />);
    expect(screen.getByRole("alert").textContent).toBe('friend.auctionNoPackWarning {"count":6}');
  });

  it("shows everyone else the choices, read-only", () => {
    const onChange = vi.fn();
    render(<AuctionRoomOptions options={{ pack: "legends", budget: 150, clock: 15, managers: false }} catalog={CATALOG} memberCount={3} canEdit={false} onChange={onChange} />);
    expect(option("pack:legends").getAttribute("aria-pressed")).toBe("true");
    expect(option("budget:150").getAttribute("aria-pressed")).toBe("true");
    expect(option("clock:15").getAttribute("aria-pressed")).toBe("true");
    expect(option("managers:false").getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(option("budget:500"));
    fireEvent.click(option("pack:everyone"));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText("friend.roomOptionsHostOnly")).toBeTruthy();
  });
});

describe("parseAuctionFriendlyOptions", () => {
  it("reads the server's answer", () => {
    expect(parseAuctionFriendlyOptions({
      enabled: true,
      packs: [{ slug: "everyone", title: { en: "Everyone" }, cards: 260, maxPlayers: 10 }],
      budgets: [150, 300, 500], clocks: [7, 10, 15, 20], defaults: { budget: 300, clock: 10, managers: true }, maxPlayers: 10,
    })).toEqual({ ...CATALOG, packs: [{ slug: "everyone", title: { en: "Everyone" }, cards: 260, maxPlayers: 10 }] });
  });

  it("reads the legacy auction's answer (no defaults at all) and anything malformed as nothing to set", () => {
    const legacy = parseAuctionFriendlyOptions({ enabled: false, packs: [], budgets: [], clocks: [], maxPlayers: 0 });
    expect(legacy.enabled).toBe(false);
    expect(legacy.packs).toEqual([]);
    expect(parseAuctionFriendlyOptions(null).enabled).toBe(false);
    expect(parseAuctionFriendlyOptions({ enabled: "yes", packs: [{ title: {} }, { slug: "ok", title: { en: 5 } }] })).toMatchObject({ enabled: false, packs: [{ slug: "ok", title: {}, cards: 0, maxPlayers: 0 }] });
  });
});

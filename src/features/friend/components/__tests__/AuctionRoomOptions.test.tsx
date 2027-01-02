import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { parseAuctionFriendlyOptions, type AuctionFriendlyOptions } from "@/lib/queries/auctionFriendly.queries";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "es", t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key) }),
}));

const socket = vi.hoisted(() => {
  const emitWithAck = vi.fn();
  return { emit: vi.fn(), on: vi.fn(), off: vi.fn(), emitWithAck, timeout: () => ({ emitWithAck }) };
});
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));

const { AuctionRoomOptions, defaultAuctionFormat, playsRankedRules, readAuctionRoomOptions, writeAuctionRoomOptions } = await import("../AuctionRoomOptions");
const { packDraftPossible, packInPlay } = await import("@/features/auction-packs/packs");

/** Invented packs. */
const CATALOG: AuctionFriendlyOptions = {
  enabled: true,
  packs: [
    { slug: "everyone", title: { en: "Everyone", es: "Todos" }, cards: 260, maxPlayers: 10, paid: false, priceCents: 0, productSlug: null, cover: [] },
    { slug: "small-cup", title: { en: "Small Cup" }, cards: 70, maxPlayers: 4, paid: false, priceCents: 0, productSlug: null, cover: [] },
    { slug: "legends", title: { en: "Legends", es: "Leyendas" }, cards: 140, maxPlayers: 8, paid: false, priceCents: 0, productSlug: null, cover: [] },
  ],
  budgets: [150, 300, 500],
  clocks: [7, 10, 15, 20],
  defaults: { budget: 300, clock: 10, managers: true },
  maxPlayers: 10,
  bundle: null,
};

/** The same packs with paid packs on: "everyone" free, the others $0.99, all of them $1.49. */
const PAID: AuctionFriendlyOptions = {
  ...CATALOG,
  packs: CATALOG.packs.map((pack) => pack.slug === "everyone" ? pack : { ...pack, paid: true, priceCents: 99, productSlug: `auction_pack_${pack.slug}` }),
  bundle: { productSlug: "auction_pack_all", priceCents: 149, packs: ["small-cup", "legends"] },
};

/** A server whose rooms play the ranked rules until the host changes them. */
const RANKED: AuctionFriendlyOptions = { ...CATALOG, defaults: { ...CATALOG.defaults, silent: true, transfers: false, draft: true } };

const withQuery = (ui: React.ReactElement) => <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>;

const option = (name: string) => document.querySelector(`[data-auction-option="${name}"]`) as HTMLButtonElement;

describe("AuctionRoomOptions", () => {
  it("reads the room's options with the server's defaults for anything missing or no longer offered", () => {
    const none = { silent: false, transfers: false, rounds: null, knockout: null };
    expect(readAuctionRoomOptions(null, CATALOG)).toEqual({ pack: null, budget: 300, clock: 10, managers: true, ...none });
    expect(readAuctionRoomOptions({ pack: "legends", budget: 500, clock: 7, managers: false, silent: true, transfers: true, rounds: 1, knockout: "semis" }, CATALOG))
      .toEqual({ pack: "legends", budget: 500, clock: 7, managers: false, silent: true, transfers: true, rounds: 1, knockout: "semis" });
    expect(readAuctionRoomOptions({ budget: 999, clock: "10", managers: "yes", silent: "on", rounds: 3, knockout: "quarters" }, CATALOG)).toEqual({ pack: null, budget: 300, clock: 10, managers: true, ...none });
    // A server that plays the ranked rules: silent auctions until the host turns them off.
    expect(readAuctionRoomOptions(null, RANKED).silent).toBe(true);
    expect(readAuctionRoomOptions({ silent: false }, RANKED).silent).toBe(false);
  });

  it("writes exactly the keys the server accepts, and no pack until one is chosen", () => {
    const value = { pack: null, budget: 150, clock: 20, managers: false, silent: false, transfers: false, rounds: null, knockout: null };
    // Each server is sent only the keys it names.
    expect(writeAuctionRoomOptions(value, CATALOG)).toEqual({ budget: 150, clock: 20, managers: false });
    expect(writeAuctionRoomOptions(value, { defaults: { ...CATALOG.defaults, silent: false } })).toEqual({ budget: 150, clock: 20, managers: false, silent: false });
    expect(writeAuctionRoomOptions(value, RANKED)).toEqual({ budget: 150, clock: 20, managers: false, silent: false, transfers: false });
    expect(Object.keys(writeAuctionRoomOptions({ pack: "legends", budget: 300, clock: 10, managers: true, silent: false, transfers: true, rounds: 2, knockout: "final" }, RANKED))).toEqual(["pack", "budget", "clock", "managers", "silent", "transfers", "rounds", "knockout"]);
  });

  it("shows the table's default format until the host chooses, and no semi-finals below four players", () => {
    expect(defaultAuctionFormat(4)).toEqual({ rounds: 2, knockout: "final" });
    expect(defaultAuctionFormat(6)).toEqual({ rounds: 2, knockout: "semis" });
    expect(defaultAuctionFormat(8)).toEqual({ rounds: 1, knockout: "final" });
  });

  it("knows which pack the room will really be dealt, as the server does", () => {
    const none = new Set<string>();
    expect(packInPlay(CATALOG.packs, null, none, 6)?.slug).toBe("everyone");
    expect(packInPlay(CATALOG.packs, "legends", none, 8)?.slug).toBe("legends");
    // The room grew past the chosen pack: the server deals the first that seats it.
    expect(packInPlay(CATALOG.packs, "small-cup", none, 5)?.slug).toBe("everyone");
    expect(packInPlay(CATALOG.packs, "gone", none, 2)?.slug).toBe("everyone");
    expect(packInPlay([CATALOG.packs[1]], "small-cup", none, 6)).toBeNull();
    // Paid packs: only the host's (or free ones) can be dealt.
    expect(packInPlay(PAID.packs, "legends", none, 3)?.slug).toBe("everyone");
    expect(packInPlay(PAID.packs, "legends", new Set(["legends"]), 3)?.slug).toBe("legends");
  });

  it("shows each pack with its localized title, its cards and its table size, and marks the one in play", () => {
    render(<AuctionRoomOptions options={null} catalog={CATALOG} memberCount={2} canEdit onChange={vi.fn()} />);
    expect(option("pack:everyone").textContent).toContain("Todos");
    expect(option("pack:everyone").textContent).toContain('auctionPacks.cards {"count":"260"}');
    expect(option("pack:legends").textContent).toContain('auctionPacks.fits {"players":8}');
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
    expect(option("pack:small-cup").getAttribute("data-pack-tag")).toBe("full");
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

  it("offers a retry when the auction catalog is empty", () => {
    const client = new QueryClient();
    render(<QueryClientProvider client={client}>
      <AuctionRoomOptions options={null} catalog={{ ...CATALOG, packs: [] }} memberCount={2} canEdit onChange={vi.fn()} />
    </QueryClientProvider>);
    expect(screen.getByRole("alert")).toHaveTextContent("friend.auctionNoPackWarning");
    expect(screen.getByRole("button", { name: "friend.retry" })).toBeEnabled();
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

describe("AuctionRoomOptions where a room starts on the ranked rules", () => {
  const show = (options: Record<string, unknown> | null, memberCount = 2, more: Partial<React.ComponentProps<typeof AuctionRoomOptions>> = {}) => {
    const onChange = vi.fn();
    render(<AuctionRoomOptions options={options} catalog={RANKED} memberCount={memberCount} canEdit onChange={onChange} {...more} />);
    return onChange;
  };
  const rules = () => document.querySelector("[data-auction-rules]")?.getAttribute("data-auction-rules");
  const pressed = (name: string) => option(name).getAttribute("aria-pressed") === "true";

  it("untouched: says so, the table blocks packs, and no pack is marked as played", () => {
    show(null);
    expect(rules()).toBe("ranked");
    expect(option("reset")).toBeNull();
    expect(pressed("pack:draft")).toBe(true);
    expect(document.querySelector('[data-pack-tag="playing"]')).toBeNull();
    expect([pressed("silent:true"), pressed("transfers:false"), pressed("managers:true")]).toEqual([true, true, true]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("the host picks a pack, goes back to blocking, and back to the ranked rules in one press", () => {
    const onChange = show({ pack: "legends", budget: 500, clock: 10, managers: true, silent: false, transfers: true, rounds: 2 });
    expect(rules()).toBe("own");
    expect(pressed("pack:legends")).toBe(true);
    expect(pressed("pack:draft")).toBe(false);
    fireEvent.click(option("pack:draft"));
    expect(onChange).toHaveBeenLastCalledWith({ budget: 500, clock: 10, managers: true, silent: false, transfers: true, rounds: 2 });
    fireEvent.click(option("reset"));
    expect(onChange).toHaveBeenLastCalledWith({ budget: 300, clock: 10, managers: true, silent: true, transfers: false });
  });

  it("offers the January window only for a league of two rounds", () => {
    const onChange = show({ rounds: 1, transfers: true }, 4);
    expect(option("transfers:true").disabled).toBe(true);
    expect(pressed("transfers:false")).toBe(true);
    expect(screen.getByText("friend.auctionTransfersNeedsTwo")).toBeTruthy();
    fireEvent.click(option("rounds:2"));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ rounds: 2, transfers: true }));
  });

  it("with too few packs for the room to block, shows the pack that will be played", () => {
    // Six managers: only two packs seat them, and blocking needs five.
    show(null, 6);
    expect(option("pack:draft")).toBeNull();
    expect(pressed("pack:everyone")).toBe(true);
  });

  it("a guest at the table sees the same, read-only", () => {
    const onChange = show({ budget: 150 }, 3, { canEdit: false });
    expect(rules()).toBe("own");
    expect(option("reset")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("knows when blocking is possible and when a room still plays as ranked", () => {
    const none = new Set<string>();
    expect(packDraftPossible(CATALOG.packs, none, 1)).toBe(true);
    expect(packDraftPossible(CATALOG.packs, none, 2)).toBe(true);
    expect(packDraftPossible(CATALOG.packs, none, 3)).toBe(false);
    expect(packDraftPossible(PAID.packs, none, 2)).toBe(false);
    // A pack that may not come up in the blocking does not count.
    expect(packDraftPossible(CATALOG.packs.map((pack) => (pack.slug === "legends" ? { ...pack, inDraft: false } : pack)), none, 2)).toBe(false);
    const read = (raw: Record<string, unknown>) => readAuctionRoomOptions(raw, RANKED);
    // Choosing what ranked plays anyway changes nothing.
    expect(playsRankedRules(read({ budget: 300, clock: 10, silent: true, rounds: 2, knockout: "final" }), RANKED, 4)).toBe(true);
    for (const own of [{ budget: 150 }, { clock: 20 }, { managers: false }, { silent: false }, { transfers: true }, { rounds: 1 }, { knockout: "semis" }, { pack: "legends" }]) {
      expect(playsRankedRules(read(own), RANKED, 4)).toBe(false);
    }
  });
});

describe("parseAuctionFriendlyOptions", () => {
  it("reads the server's answer", () => {
    expect(parseAuctionFriendlyOptions({
      enabled: true,
      packs: [{ slug: "everyone", title: { en: "Everyone" }, cards: 260, maxPlayers: 10 }],
      budgets: [150, 300, 500], clocks: [7, 10, 15, 20], defaults: { budget: 300, clock: 10, managers: true }, maxPlayers: 10,
    })).toEqual({ ...CATALOG, packs: [CATALOG.packs[0]].map((pack) => ({ ...pack, title: { en: "Everyone" } })) });
  });

  it("reads the ranked defaults, and leaves out what an older server does not say", () => {
    const defaults = { budget: 300, clock: 10, managers: true, silent: true, transfers: false, draft: true };
    expect(parseAuctionFriendlyOptions({ enabled: true, defaults }).defaults).toEqual(defaults);
    expect(parseAuctionFriendlyOptions({ enabled: true, defaults: { budget: 300, clock: 10, managers: true, silent: false } }).defaults).toEqual({ budget: 300, clock: 10, managers: true, silent: false });
  });

  it("reads the legacy auction's answer (no defaults at all) and anything malformed as nothing to set", () => {
    const legacy = parseAuctionFriendlyOptions({ enabled: false, packs: [], budgets: [], clocks: [], maxPlayers: 0 });
    expect(legacy.enabled).toBe(false);
    expect(legacy.packs).toEqual([]);
    expect(parseAuctionFriendlyOptions(null).enabled).toBe(false);
    expect(parseAuctionFriendlyOptions({ enabled: "yes", packs: [{ title: {} }, { slug: "ok", title: { en: 5 } }] })).toMatchObject({ enabled: false, packs: [{ slug: "ok", title: {}, cards: 0, maxPlayers: 0 }] });
  });
});

describe("AuctionRoomOptions with paid packs", () => {
  it("the host sees prices on packs not held, the bundle, and can pick only free or held packs", () => {
    const onChange = vi.fn();
    render(withQuery(<AuctionRoomOptions lobbyId="lobby-1" options={null} catalog={PAID} unlocked={["small-cup"]} memberCount={3} canEdit onChange={onChange} />));
    expect(option("pack:everyone").getAttribute("data-pack-tag")).toBe("playing");
    expect(option("pack:small-cup").getAttribute("data-pack-tag")).toBe("yours");
    expect(option("pack:legends").getAttribute("data-pack-tag")).toBe("price");
    // Only legends is missing: the bundle ($1.49) costs more than it ($0.99), so it is not pushed.
    expect(document.querySelector("[data-auction-bundle]")).toBeNull();
    fireEvent.click(option("pack:small-cup"));
    expect(onChange).toHaveBeenLastCalledWith({ pack: "small-cup", budget: 300, clock: 10, managers: true });
    onChange.mockClear();
    fireEvent.click(option("pack:legends"));
    expect(onChange).not.toHaveBeenCalled();
    expect(document.querySelector('[data-pack-sheet="legends"]')).not.toBeNull();
  });

  it("closes the former host's pack sheet on handover and keeps it closed when they return", () => {
    const show = (host: boolean) => withQuery(<AuctionRoomOptions lobbyId="room" options={null} catalog={PAID} memberCount={2} canEdit={host} isHost={host} onChange={vi.fn()} />);
    const { rerender } = render(show(true));
    fireEvent.click(option("pack:legends"));
    expect(document.querySelector("[data-pack-sheet]")).not.toBeNull();
    rerender(show(false));
    expect(document.querySelector("[data-pack-sheet]")).toBeNull();
    rerender(show(true));
    expect(document.querySelector("[data-pack-sheet]")).toBeNull();
  });

  it("does not offer Ask host for an unavailable pack", () => {
    const catalog = { ...PAID, packs: PAID.packs.map((pack) => ({ ...pack, productSlug: null })) };
    render(withQuery(<AuctionRoomOptions lobbyId="room" options={null} catalog={catalog} memberCount={2} canEdit={false} onChange={vi.fn()} />));
    expect(option("pack:legends").disabled).toBe(true);
    expect(option("pack:legends").getAttribute("data-pack-tag")).toBe("locked");
  });

  it("offers the bundle while it beats the missing packs one by one", () => {
    render(withQuery(<AuctionRoomOptions lobbyId="lobby-1" options={null} catalog={PAID} unlocked={[]} memberCount={3} canEdit onChange={vi.fn()} />));
    expect(document.querySelector("[data-auction-bundle]")?.textContent).toContain('auctionPacks.save {"percent":24}');
  });

  it("a member who is not the host asks the host for a pack; it shows as asked once the server confirms, until the host changes", async () => {
    socket.emitWithAck.mockReset().mockResolvedValue({ result: "sent" });
    const props = { lobbyId: "lobby-1", options: null, catalog: PAID, unlocked: ["small-cup"], memberCount: 3, canEdit: false, onChange: vi.fn() };
    const { rerender } = render(withQuery(<AuctionRoomOptions {...props} hostUserId="host-a" />));
    expect(option("pack:small-cup").getAttribute("data-pack-tag")).toBe("hostOwns");
    expect(option("pack:legends").getAttribute("data-pack-tag")).toBe("ask");
    fireEvent.click(option("pack:legends"));
    expect(socket.emitWithAck).toHaveBeenCalledWith("lobby:auction_pack_ask", { lobbyId: "lobby-1", pack: "legends" });
    await waitFor(() => expect(option("pack:legends").getAttribute("data-pack-tag")).toBe("asked"));
    rerender(withQuery(<AuctionRoomOptions {...props} hostUserId="host-b" />));
    expect(option("pack:legends").getAttribute("data-pack-tag")).toBe("ask");
  });

  it("an ask the server holds back (asked a moment ago) is not shown as sent", async () => {
    socket.emitWithAck.mockReset().mockResolvedValue({ result: "wait" });
    render(withQuery(<AuctionRoomOptions lobbyId="lobby-1" options={null} catalog={PAID} unlocked={[]} memberCount={3} canEdit={false} onChange={vi.fn()} />));
    fireEvent.click(option("pack:legends"));
    await waitFor(() => expect(socket.emitWithAck).toHaveBeenCalled());
    await Promise.resolve();
    expect(option("pack:legends").getAttribute("data-pack-tag")).toBe("ask");
  });

  it("handed a room whose pick they may not play: the new host can pick the pack in play, and a budget change drops the pick", () => {
    const onChange = vi.fn();
    render(withQuery(<AuctionRoomOptions lobbyId="lobby-1" options={{ pack: "legends", budget: 300 }} catalog={PAID} unlocked={[]} memberCount={3} canEdit isHost onChange={onChange} />));
    expect(option("pack:everyone").getAttribute("data-pack-tag")).toBe("playing");
    expect(option("pack:everyone").disabled).toBe(false);
    fireEvent.click(option("budget:500"));
    expect(onChange).toHaveBeenLastCalledWith({ budget: 500, clock: 10, managers: true });
    fireEvent.click(option("pack:everyone"));
    expect(onChange).toHaveBeenLastCalledWith({ pack: "everyone", budget: 500, clock: 10, managers: true });
  });

  it("everyone ready (the host can't edit): free and held packs can't be picked, buying stays open", () => {
    const onChange = vi.fn();
    render(withQuery(<AuctionRoomOptions lobbyId="lobby-1" options={null} catalog={PAID} unlocked={["small-cup"]} memberCount={3} canEdit={false} isHost onChange={onChange} />));
    expect(option("pack:small-cup").disabled).toBe(true);
    expect(option("pack:legends").disabled).toBe(false);
    fireEvent.click(option("pack:legends"));
    expect(document.querySelector('[data-pack-sheet="legends"]')).not.toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("warns when the host's pick is no longer theirs, naming what the room plays", () => {
    render(withQuery(<AuctionRoomOptions lobbyId="lobby-1" options={{ pack: "legends" }} catalog={PAID} unlocked={[]} memberCount={3} canEdit onChange={vi.fn()} />));
    expect(screen.getByRole("alert").textContent).toBe('auctionPacks.lockedStart {"fallback":"Todos"}');
  });
});

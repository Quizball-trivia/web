import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/auth.store";
import { ROAD_QUERY_KEY } from "../useRoad";
import { setPassMoments } from "../usePass";
import { ZONE_EQUIP, serverRoad } from "./serverRoad.fixture";

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
/** What the player wears now, as the lockers report it (the Road response itself carries no "equipped"). */
const worn = vi.hoisted(() => ({
  zone: { ball: "classic", tifo: "matchday-mix", celebration: "classic" } as Record<string, string>,
  frame: null as string | null,
  title: null as { id: string; ref: string } | null,
}));
/** Holds the Quiz Match locker reads sent while it is set; each answers with what was worn when it was sent. */
const gate = vi.hoisted(() => ({ zone: null as Promise<void> | null }));
const LOCKER_READS: Record<string, () => unknown> = {
  "/api/v1/zone-match/locker": () => ({ enabled: true, helplines: {}, owned: { ball: [], tifo: [], celebration: [] }, equipped: { ...worn.zone } }),
  "/api/v1/profile-items/loadout": () => ({
    enabled: true, badgesEnabled: true, pins: [], stadium: { equipped: null, owned: [] },
    frame: { equipped: worn.frame ? { item: worn.frame, kind: "store", stampRef: null } : null, owned: [] },
    title: { equipped: worn.title ? { ...worn.title, seal: "bronze", params: {}, validUntil: null } : null, owned: [] },
  }),
};
vi.mock("@/lib/api/client", () => ({
  apiFetch: async (method: string, path: string, ...rest: unknown[]) => {
    if (method === "get" && LOCKER_READS[path]) {
      const answer = LOCKER_READS[path]!();
      if (path === "/api/v1/zone-match/locker" && gate.zone) await gate.zone;
      return answer;
    }
    const answer = await api.apiFetch(method, path, ...rest);
    // The server now wears what was written.
    if (method === "put" && path === "/api/v1/zone-match/loadout") Object.assign(worn.zone, (rest[0] as { body: Record<string, string> }).body);
    return answer;
  },
}));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
let params = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(params), usePathname: () => "/store/road", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
// The art itself is drawn elsewhere (3D, canvases): here each picture only says what it is.
vi.mock("../RoadRewardArt", async (orig) => {
  const art = ({ reward }: { reward: { kind: string; key?: string; item?: { id: string } } }) => <span data-art={reward.item?.id ?? reward.key ?? reward.kind} />;
  return { ...(await orig<object>()), RoadRewardArt: art, RewardFit: art };
});
vi.mock("../PassPanel", () => ({ PassPanel: () => null, PassCheckout: () => <span data-pass-checkout />, openPassSheet: () => undefined }));
vi.mock("../PassUnlock", () => ({ PassUnlock: () => null }));
vi.mock("@/features/store/coins/realMoney", async (orig) => ({ ...(await orig<object>()), useRealMoneyOffers: () => ({ data: { offers: [] }, isLoading: false }) }));

import { SeasonRoad } from "../SeasonRoad";

const tile = (level: number) => document.querySelector<HTMLButtonElement>(`[data-road-tile="${level}"]`);
let client: QueryClient;

function show() {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return render(<SeasonRoad />, { wrapper });
}

beforeEach(() => {
  vi.clearAllMocks();
  params = "";
  worn.zone = { ball: "classic", tifo: "matchday-mix", celebration: "classic" };
  worn.frame = null;
  worn.title = null;
  gate.zone = null;
  setPassMoments({ forced: null, unlock: null, cascade: null, levelUp: null, sheet: null });
  Element.prototype.scrollTo = vi.fn() as unknown as typeof Element.prototype.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
  useAuthStore.setState({ status: "authenticated", user: { id: `member-${Math.random()}` } as never });
});

describe("Season Road page from the server's Road (invented data)", () => {
  it("draws exactly the server's levels, its level and next item", async () => {
    api.apiFetch.mockResolvedValue(serverRoad());
    show();
    await waitFor(() => expect(document.querySelector("[data-season-road]")).not.toBeNull());
    expect(document.querySelectorAll("[data-road-tile]")).toHaveLength(10);
    expect(tile(11)).toBeNull();
    expect(document.querySelector("[data-season-road]")!.getAttribute("data-road-level")).toBe("5");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Level 5");
    // L7 is held through the pass, so the next item is L8's badge.
    expect(document.querySelector("[data-road-next-item]")!.getAttribute("data-road-next-item")).toBe("8");
    expect(tile(2)!.dataset.roadState).toBe("owned");
    expect(tile(10)!.dataset.roadState).toBe("locked");
    // Nothing the server didn't send: no Road stadium, no L40 ball.
    expect(document.querySelector('[data-art="road-stadium"], [data-art="season3-road"]')).toBeNull();
  });

  it("a reward this build has no art for renders as a plain tile under its slot's name, and equips", async () => {
    params = "road=4";
    api.apiFetch.mockResolvedValue(serverRoad());
    show();
    await waitFor(() => expect(tile(4)).not.toBeNull());
    expect(tile(4)!.querySelector("[data-road-tile-type]")!.textContent).toBe("Tifo");
    expect(tile(4)!.querySelector('[data-art="nebula-scarf"]')).not.toBeNull();
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Tifo");

    api.apiFetch.mockResolvedValueOnce({ equipped: { ball: "classic", tifo: "nebula-scarf", celebration: "classic" } });
    const equip = document.querySelector<HTMLButtonElement>("[data-road-equip]")!;
    expect(equip.textContent).toBe("Equip");
    await act(async () => { fireEvent.click(equip); });
    expect(api.apiFetch).toHaveBeenCalledWith("put", "/api/v1/zone-match/loadout", { body: ZONE_EQUIP("tifo", "nebula-scarf").body, headers: { "X-Expected-User": useAuthStore.getState().user!.id } });
    await waitFor(() => expect(document.querySelector("[data-road-equip]")!.getAttribute("data-road-equip")).toBe("done"));
    expect(document.querySelector("[data-road-equip]")!.textContent).toBe("Equipped");
  });

  it("Equip while the first locker read is still out: the write's locker stands, the late read never offers Equip again", async () => {
    params = "road=4";
    let release!: () => void;
    gate.zone = new Promise<void>((r) => { release = r; });
    api.apiFetch.mockResolvedValue(serverRoad());
    show();
    await waitFor(() => expect(document.querySelector("[data-road-equip]")?.getAttribute("data-road-equip")).toBe("ready"));
    const after = { enabled: true, helplines: {}, owned: { ball: [], tifo: ["nebula-scarf"], celebration: [] }, equipped: { ball: "classic", tifo: "nebula-scarf", celebration: "classic" } };
    api.apiFetch.mockResolvedValueOnce(after);
    await act(async () => { fireEvent.click(document.querySelector("[data-road-equip]")!); });
    await waitFor(() => expect(document.querySelector("[data-road-equip]")!.getAttribute("data-road-equip")).toBe("done"));
    gate.zone = null;
    // The read sent before the write lands now, with the old tifo.
    await act(async () => { release(); await new Promise((r) => setTimeout(r, 50)); });
    expect(document.querySelector("[data-road-equip]")!.getAttribute("data-road-equip")).toBe("done");
    expect(client.getQueryData<{ equipped: { tifo: string } }>(["zone-match", "locker", useAuthStore.getState().user!.id])?.equipped.tifo).toBe("nebula-scarf");
    await act(async () => { fireEvent.click(document.querySelector("[data-road-equip]")!); });
    expect(api.apiFetch.mock.calls.filter((c) => c[0] === "put")).toHaveLength(1);
  });

  it("after a reload, an item the Kick Off locker already wears shows Equipped, not Equip", async () => {
    params = "road=4";
    worn.zone = { ball: "classic", tifo: "nebula-scarf", celebration: "classic" };
    api.apiFetch.mockResolvedValue(serverRoad());
    show();
    await waitFor(() => expect(document.querySelector("[data-road-equip]")?.getAttribute("data-road-equip")).toBe("done"));
    expect(document.querySelector("[data-road-equip]")!.textContent).toBe("Equipped");
    expect(api.apiFetch).not.toHaveBeenCalledWith("put", expect.anything(), expect.anything());
  });

  it("equipped elsewhere: once the locker says another tifo is worn, the tile offers Equip again", async () => {
    params = "road=4";
    worn.zone = { ball: "classic", tifo: "nebula-scarf", celebration: "classic" };
    api.apiFetch.mockResolvedValue(serverRoad());
    show();
    await waitFor(() => expect(document.querySelector("[data-road-equip]")?.getAttribute("data-road-equip")).toBe("done"));
    worn.zone = { ball: "classic", tifo: "flag-wave", celebration: "classic" };
    await act(async () => { await client.invalidateQueries({ queryKey: ["zone-match", "locker"] }); });
    await waitFor(() => expect(document.querySelector("[data-road-equip]")!.getAttribute("data-road-equip")).toBe("ready"));
    expect(document.querySelector("[data-road-equip]")!.textContent).toBe("Equip");
  });

  it("the write's answer shows Equipped at once; a newer selection seen on the refetch wins (nothing sticks)", async () => {
    params = "road=4";
    api.apiFetch.mockResolvedValue(serverRoad());
    show();
    await waitFor(() => expect(document.querySelector("[data-road-equip]")?.getAttribute("data-road-equip")).toBe("ready"));
    await waitFor(() => expect(client.getQueryData(["zone-match", "locker", useAuthStore.getState().user!.id])).toBeTruthy());
    let answer: (v: unknown) => void = () => undefined;
    api.apiFetch.mockImplementationOnce(() => new Promise((r) => { answer = r; }));
    act(() => { fireEvent.click(document.querySelector("[data-road-equip]")!); });
    // Equipped elsewhere meanwhile: the refetch after this write will say another tifo.
    worn.zone.tifo = "flag-wave";
    await act(async () => answer({ equipped: { ball: "classic", tifo: "nebula-scarf", celebration: "classic" } }));
    worn.zone.tifo = "flag-wave";
    await waitFor(() => expect(document.querySelector("[data-road-equip]")!.getAttribute("data-road-equip")).toBe("ready"));
    expect(document.querySelector("[data-road-equip]")!.textContent).toBe("Equip");
  });

  it("an owed reward says it is arriving instead of Equip", async () => {
    params = "road=5";
    api.apiFetch.mockResolvedValue(serverRoad());
    show();
    await waitFor(() => expect(document.querySelector("[data-road-held]")).not.toBeNull());
    expect(document.querySelector("[data-road-note]")!.textContent).toBe("Arriving soon");
    expect(document.querySelector("[data-road-equip]")).toBeNull();
  });

  it("a skin held through the pass shows as unlocked by it", async () => {
    params = "road=7";
    api.apiFetch.mockResolvedValue(serverRoad());
    show();
    await waitFor(() => expect(tile(7)).not.toBeNull());
    expect(tile(7)!.dataset.roadBy).toBe("pass");
    expect(tile(7)!.dataset.roadState).toBe("owned");
    expect(document.querySelector('[data-road-note="pass"]')!.textContent).toBe("Unlocked with Season Pass");
    expect(document.querySelector("[data-road-equip]")).not.toBeNull();
  });

  it("rewards without a write (coins, the badge) offer no Equip", async () => {
    params = "road=3";
    api.apiFetch.mockResolvedValue(serverRoad());
    show();
    await waitFor(() => expect(document.querySelector("[data-road-held]")).not.toBeNull());
    expect(document.querySelector("[data-road-equip]")).toBeNull();
  });

  it("plays the level-up beat when a later read of the same account's Road is a level higher", async () => {
    api.apiFetch.mockResolvedValue(serverRoad({ level: 7, xp: 950 }));
    show();
    await waitFor(() => expect(document.querySelector("[data-road-level='7']")).not.toBeNull());
    expect(document.querySelector("[data-level-unlock]")).toBeNull();

    api.apiFetch.mockResolvedValue(serverRoad({ level: 8, xp: 1130 }));
    await act(async () => { await client.invalidateQueries({ queryKey: ROAD_QUERY_KEY }); });
    await waitFor(() => expect(document.querySelector("[data-level-unlock]")).not.toBeNull());
    expect(document.querySelector("[data-level-unlock]")!.getAttribute("data-level-unlock")).toBe("8");
    expect(tile(8)!.getAttribute("aria-current")).toBe("true");
  });

  it("switched off on the server: a short note, and the pass's Stripe return still lands", async () => {
    api.apiFetch.mockResolvedValue({ enabled: false });
    show();
    await waitFor(() => expect(document.querySelector('[data-season-road="off"]')).not.toBeNull());
    expect(document.querySelector("[data-road-tile]")).toBeNull();
    expect(document.querySelector("[data-pass-checkout]")).not.toBeNull();
  });

  it("guests get the sign-up pitch and no Road is read", () => {
    useAuthStore.setState({ status: "anonymous", user: null });
    show();
    expect(document.querySelector('[data-season-road="guest"]')).not.toBeNull();
    expect(api.apiFetch).not.toHaveBeenCalled();
  });
});

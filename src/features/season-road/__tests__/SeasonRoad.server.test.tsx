import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/auth.store";
import { ROAD_QUERY_KEY } from "../useRoad";
import { setPassMoments } from "../usePass";
import { ZONE_EQUIP, serverRoad } from "./serverRoad.fixture";

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock("@/lib/api/client", () => api);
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
    expect(document.querySelector('[data-road-note="pass"]')!.textContent).toBe("Unlocked with Premium");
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

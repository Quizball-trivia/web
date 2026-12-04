import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/api";
import { useAuthStore } from "@/stores/auth.store";
import { loadoutKey } from "@/features/flair/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import { setBallStyle, useBallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import type { RoadEquip } from "../model";
import { useRoadEquip } from "../useRoadEquip";

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock("@/lib/api/client", () => api);

const ZONE = "/api/v1/zone-match/loadout" as const;
const CARD = "/api/v1/profile-items/card-animations" as const;
const LOADOUT = "/api/v1/profile-items/loadout" as const;

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidated: unknown[][] = [];
  const spy = vi.spyOn(client, "invalidateQueries").mockImplementation(async (filters) => {
    invalidated.push([...((filters as { queryKey?: unknown[] })?.queryKey ?? [])]);
  });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = renderHook(() => ({ ...useRoadEquip(), ball: useBallStyle() }), { wrapper });
  return { client, invalidated, spy, ...hook };
}

const AS_A = { "X-Expected-User": "member-a" };
const signIn = (id: string) => useAuthStore.setState({ status: "authenticated", user: { id } as never });
const mismatch = () => new ApiError("account mismatch", 409, { code: "account_mismatch" });

const send = async (equip: (w: RoadEquip) => Promise<unknown>, write: RoadEquip) => {
  let out: unknown;
  await act(async () => { out = await equip(write); });
  return out;
};

beforeEach(() => {
  vi.clearAllMocks();
  signIn("member-a");
});

describe("Road equip: the server's write, then the caches it changes", () => {
  it.each([
    ["ball", "road-ball-live"],
    ["tifo", "road-tifo"],
    ["celebration", "road-celebration"],
  ])("Quiz Match %s → zone-match loadout, then the locker", async (slot, id) => {
    api.apiFetch.mockResolvedValue({ equipped: { ball: slot === "ball" ? id : "classic", tifo: "matchday-mix", celebration: "classic" } });
    const { result, invalidated } = mount();
    expect(await send(result.current.equip, { method: "PUT", path: ZONE, body: { [slot]: id } })).toEqual({ ok: true });
    expect(api.apiFetch).toHaveBeenCalledWith("put", ZONE, { body: { [slot]: id }, headers: AS_A });
    expect(invalidated).toContainEqual(["zone-match", "locker"]);
    expect(invalidated).toContainEqual([...queryKeys.users.publicProfile("member-a")]);
    if (slot === "ball") expect(result.current.ball).toBe(id);
  });

  it("card animation → its own write, then the member's card-animation locker", async () => {
    api.apiFetch.mockResolvedValue({ enabled: true, owned: ["road-card-move"], equipped: "road-card-move", on: true });
    const { result, invalidated } = mount();
    expect(await send(result.current.equip, { method: "PUT", path: CARD, body: { animation: "road-card-move", on: true } })).toEqual({ ok: true });
    expect(api.apiFetch).toHaveBeenCalledWith("put", CARD, { body: { animation: "road-card-move", on: true }, headers: AS_A });
    expect(invalidated).toContainEqual(["profile-items", "card-animations", "member-a"]);
    expect(invalidated).not.toContainEqual(["zone-match", "locker"]);
  });

  it.each([
    ["frame", { frame: "frame_road" }],
    ["stadium", { stadium: "road" }],
    ["title", { title: { id: "season_regular", ref: "grant:abc" } }],
  ])("%s → identity loadout, kept from the answer and refreshed", async (_slot, body) => {
    const loadout = { enabled: true, marker: "server-loadout" };
    api.apiFetch.mockResolvedValue(loadout);
    const { result, invalidated, client } = mount();
    expect(await send(result.current.equip, { method: "PUT", path: LOADOUT, body })).toEqual({ ok: true });
    expect(api.apiFetch).toHaveBeenCalledWith("put", LOADOUT, { body, headers: AS_A });
    expect(client.getQueryData(loadoutKey("member-a"))).toEqual(loadout);
    expect(invalidated).toContainEqual([...loadoutKey("member-a")]);
  });

  it("a refusal comes back as a reason, never thrown", async () => {
    api.apiFetch.mockRejectedValueOnce(new ApiError("nope", 409, { error: { code: "not_owned" } }));
    const { result } = mount();
    expect(await send(result.current.equip, { method: "PUT", path: LOADOUT, body: { frame: "frame_road" } })).toEqual({ ok: false, reason: "not_owned" });
    api.apiFetch.mockRejectedValueOnce(new ApiError("off", 403, null));
    expect(await send(result.current.equip, { method: "PUT", path: ZONE, body: { ball: "road-ball" } })).toEqual({ ok: false, reason: "disabled" });
    api.apiFetch.mockRejectedValueOnce(new Error("network"));
    expect(await send(result.current.equip, { method: "PUT", path: CARD, body: { animation: "road-card-move", on: true } })).toEqual({ ok: false, reason: "failed" });
  });

  it("started as A, B signs in before the token is read: the server refuses it, nothing lands for B", async () => {
    signIn("member-b");
    act(() => setBallStyle("classic"));
    signIn("member-a");
    const { result, invalidated, client } = mount();
    // The session is read only now, and it is B's: the server sees A expected and refuses.
    api.apiFetch.mockImplementationOnce(async (_m: string, _p: string, options: { headers: Record<string, string> }) => {
      signIn("member-b");
      if (options.headers["X-Expected-User"] !== useAuthStore.getState().user?.id) throw mismatch();
      return { equipped: { ball: "road-ball" } };
    });
    const out = await send(result.current.equip, { method: "PUT", path: ZONE, body: { ball: "road-ball" } });
    expect(out).toEqual({ ok: false, reason: "account_changed" });
    expect(api.apiFetch).toHaveBeenCalledTimes(1);
    expect(result.current.ball).toBe("classic");
    expect(invalidated).toEqual([]);
    expect(client.getQueryData(loadoutKey("member-b"))).toBeUndefined();
  });

  it("A's write answered after B signed in: no success, and neither B's ball nor B's caches change", async () => {
    signIn("member-b");
    act(() => setBallStyle("classic"));
    signIn("member-a");
    const { result, invalidated, client } = mount();
    api.apiFetch.mockImplementationOnce(async () => {
      signIn("member-b");
      return { equipped: { ball: "road-ball-live" } };
    });
    expect(await send(result.current.equip, { method: "PUT", path: ZONE, body: { ball: "road-ball-live" } })).toEqual({ ok: false, reason: "account_changed" });
    expect(result.current.ball).toBe("classic");
    expect(invalidated).toEqual([]);

    signIn("member-a");
    api.apiFetch.mockImplementationOnce(async () => {
      signIn("member-b");
      return { marker: "a-loadout" };
    });
    await send(result.current.equip, { method: "PUT", path: LOADOUT, body: { frame: "frame_road" } });
    expect(client.getQueryData(loadoutKey("member-b"))).toBeUndefined();
    expect(client.getQueryData(loadoutKey("member-a"))).toBeUndefined();
  });

  it("signed out: nothing is sent", async () => {
    useAuthStore.setState({ status: "anonymous", user: null });
    const { result } = mount();
    expect(await send(result.current.equip, { method: "PUT", path: ZONE, body: { ball: "road-ball" } })).toEqual({ ok: false, reason: "account_changed" });
    expect(api.apiFetch).not.toHaveBeenCalled();
  });
});

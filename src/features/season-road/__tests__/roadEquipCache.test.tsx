import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/auth.store";
import { cardAnimationLockerKey } from "@/features/card-animations/api";
import { loadoutKey } from "@/features/flair/api";
import { lockerKey } from "@/features/zone-match/api/zoneItems";
import type { RoadEquip } from "../model";

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock("@/lib/api/client", () => api);
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));

const { useRoadEquip } = await import("../useRoadEquip");

const ME = "member-cache";
let client: QueryClient;
const hook = () => renderHook(() => useRoadEquip(), {
  wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
});

/** A read of `key` sent before the write, answering `before` only once released. */
function lateRead(key: readonly unknown[], before: unknown) {
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  void client.fetchQuery({ queryKey: key, queryFn: async () => { await gate; return before; } }).catch(() => undefined);
  return async () => {
    release();
    await new Promise((r) => setTimeout(r, 20));
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  act(() => useAuthStore.setState({ status: "authenticated", user: { id: ME } as never }));
});

const cases: Array<{ name: string; write: RoadEquip; key: readonly unknown[]; before: unknown; after: unknown; worn: (d: unknown) => unknown; expected: unknown }> = [
  {
    name: "Quiz Match locker",
    write: { method: "PUT", path: "/api/v1/zone-match/loadout", body: { tifo: "nebula-scarf" } } as RoadEquip,
    key: lockerKey(ME),
    before: { enabled: true, helplines: {}, owned: { ball: [], tifo: [], celebration: [] }, equipped: { ball: "classic", tifo: "matchday-mix", celebration: "classic" } },
    after: { enabled: true, helplines: {}, owned: { ball: [], tifo: ["nebula-scarf"], celebration: [] }, equipped: { ball: "classic", tifo: "nebula-scarf", celebration: "classic" } },
    worn: (d) => (d as { equipped: { tifo: string } }).equipped.tifo,
    expected: "nebula-scarf",
  },
  {
    name: "card-animation locker",
    write: { method: "PUT", path: "/api/v1/profile-items/card-animations", body: { animation: "road-card-move", on: true } } as RoadEquip,
    key: cardAnimationLockerKey(ME),
    before: { enabled: true, owned: [], equipped: "classic", on: false },
    after: { enabled: true, owned: ["road-card-move"], equipped: "road-card-move", on: true },
    worn: (d) => (d as { equipped: string }).equipped,
    expected: "road-card-move",
  },
  {
    name: "identity loadout",
    write: { method: "PUT", path: "/api/v1/profile-items/loadout", body: { frame: "zz-frame" } } as RoadEquip,
    key: loadoutKey(ME),
    before: { frame: { equipped: null, owned: [] } },
    after: { frame: { equipped: { item: "zz-frame", kind: "road", stampRef: null }, owned: [] } },
    worn: (d) => (d as { frame: { equipped: { item: string } | null } }).frame.equipped?.item ?? null,
    expected: "zz-frame",
  },
];

describe("a Road Equip seeds the account's cache from the write's whole answer", () => {
  for (const c of cases) {
    it(`${c.name}: a read sent before the write and answering after it never puts the old selection back`, async () => {
      const land = lateRead(c.key, c.before);
      api.apiFetch.mockResolvedValueOnce(c.after);
      const { result } = hook();
      let outcome: unknown;
      await act(async () => { outcome = await result.current.equip(c.write); });
      expect(outcome).toEqual({ ok: true });
      expect(c.worn(client.getQueryData(c.key))).toBe(c.expected);
      await act(land);
      expect(c.worn(client.getQueryData(c.key))).toBe(c.expected);
    });
  }
});

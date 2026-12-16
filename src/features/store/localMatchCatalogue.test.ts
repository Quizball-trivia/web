import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BALL_STYLES } from "../zone-match/zoneMatch.ballSkin";
import { useQuizMatchItems } from "../play-redesign/helplines/quizMatchItems";
import { BALL_ITEMS, TIFO_ITEMS, CELEBRATION_ITEMS } from "../play-redesign/helplines/locker";
import { withLocalRewards } from "./localMatchCatalogue";

const equip = vi.hoisted(() => vi.fn());
vi.mock("@/lib/config", () => ({ SEASON_3_ENABLED: true }));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (select: (s: unknown) => unknown) => select({ status: "authenticated", user: { id: "test" } }),
}));
vi.mock("../zone-match/api/zoneItems", () => ({
  FREE_DEFAULTS: { ball: "classic", celebration: "classic", tifo: "matchday-mix" },
  useZoneLocker: () => ({ signedIn: true, locker: { enabled: false } }),
  useBuyZoneItem: () => ({}),
  useEquipZoneItem: () => ({ equip }),
  useZoneCoins: () => 0,
  useZoneCatalogue: () => ({ ready: true }),
}));
afterEach(() => { vi.unstubAllEnvs(); localStorage.clear(); });

it("offers all match designs with the item service disabled locally and equips without server writes", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const shop = renderHook(useQuizMatchItems);
  expect(shop.result.current.my.balls.toSorted()).toEqual(BALL_STYLES.map(b => b.id).sort());
  for (const [kind, items] of [["ball", BALL_ITEMS], ["tifo", TIFO_ITEMS], ["celebration", CELEBRATION_ITEMS]] as const) {
    const designs = withLocalRewards(kind, items);
    for (const item of designs) expect(shop.result.current.offers(kind, item)).toBe(true);
    const id = designs.at(-1)!.id;
    await act(async () => { expect(await shop.result.current.equip(kind, id)).toBe(true); });
    expect(shop.result.current.my[kind]).toBe(id);
  }
  expect(equip).not.toHaveBeenCalled();
});

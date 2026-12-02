import { describe, expect, it } from "vitest";

import { translateDictionary } from "@/lib/i18n/client-messages";
import type { MessageKey } from "@/lib/i18n/messages";
import { JERSEY_DESIGN_PARTS } from "@/lib/avatars/parts";
import { KIT_STORE_PARTS } from "@/lib/avatars/kit";
import es from "@/messages/es.json";
import { earnSlotOf, type EarnItem } from "../../earn/api";
import type { ItemRarity } from "../../rarity";
import { avatarPartEntries, earnEntries, earnSearchKey, quizMatchEntries, sectionTerms, type StoreTranslators } from "../storeSearch";
import { buildStoreSearchIndex, searchStoreIndex } from "../storeIndex";

const en = (key: MessageKey) => translateDictionary(undefined, key);
const EN: StoreTranslators = { t: en, en };
const ES: StoreTranslators = { t: (key) => translateDictionary(es, key), en };

const jerseys = JERSEY_DESIGN_PARTS.filter((p) => !p.localOnly);
const boots = KIT_STORE_PARTS.filter((p) => p.id.startsWith("boots_"));
const LEGENDARY_JERSEY = jerseys[0]!.id;
const EPIC_BOOTS = boots[0]!.id;
const rarities = new Map<string, ItemRarity>([
  [LEGENDARY_JERSEY, "legendary"],
  [jerseys[1]!.id, "common"],
  [EPIC_BOOTS, "epic"],
  ...boots.slice(1).map((p) => [p.id, "rare"] as [string, ItemRarity]),
]);

const earnItem = (over: Partial<EarnItem> & Pick<EarnItem, "slug" | "slot" | "itemId" | "name">): EarnItem => ({
  type: "cosmetic",
  rarity: "rare",
  acquire: "earn",
  buyVia: null,
  season: null,
  path: { source: "badge", badge: "all_rounder", target: 5 },
  owned: false,
  progress: null,
  ownedShare: null,
  ...over,
});
const EARN: EarnItem[] = [
  earnItem({ slug: "zm_ball_explorer", slot: "ball", itemId: "explorer", name: { en: "Explorer Ball", es: "Balón Explorador" } }),
  earnItem({ slug: "avatar_socks_matchday", type: "avatar", slot: "socks", itemId: "socks_matchday", rarity: "epic", name: { en: "Matchday Socks" } }),
  earnItem({ slug: "avatar_socks_ever_present_s3", type: "avatar", slot: "socks", itemId: "socks_ever_present_s3", rarity: "iconic", name: { en: "Ever Present Socks · S3" } }),
];

function build(tr: StoreTranslators, locale: string) {
  const rarityOf = (part: { id: string }) => rarities.get(part.id);
  return buildStoreSearchIndex(
    [
      ...quizMatchEntries(tr),
      ...avatarPartEntries("jerseys", jerseys, tr, rarityOf),
      ...avatarPartEntries("kit", KIT_STORE_PARTS, tr, rarityOf),
      ...earnEntries(EARN, earnSlotOf, tr, locale),
    ],
    sectionTerms(tr),
  );
}
const enIndex = build(EN, "en");
const esIndex = build(ES, "es");
const keys = (query: string, section: "jerseys" | "kit" | "balls", index = enIndex) =>
  [...(searchStoreIndex(index, query)?.get(section)?.keys() ?? [])];

describe("store search: a jersey's or kit's tier (the card's own rarity)", () => {
  it("legendary jersey / epic boots find exactly those cards", () => {
    expect(keys("legendary jersey", "jerseys")).toEqual([LEGENDARY_JERSEY]);
    expect(keys("epic boots", "kit")).toContain(EPIC_BOOTS);
    expect(keys("epic boots", "kit").filter((k) => k.startsWith("boots_"))).toEqual([EPIC_BOOTS]);
  });

  it("in the viewer's language too", () => {
    const legendario = translateDictionary(es, "store.rarity.legendary");
    expect(keys(`${legendario} ${translateDictionary(es, "store.jerseysTitle")}`, "jerseys", esIndex)).toEqual([LEGENDARY_JERSEY]);
  });
});

describe("store search: Earn cards have their own keys", () => {
  it("an earn-only ball is found under its Earn card's key", () => {
    expect(keys("explorer ball", "balls")).toContain(earnSearchKey(EARN[0]!));
    expect(keys("balón explorador", "balls", esIndex)).toContain(earnSearchKey(EARN[0]!));
  });

  it("an unrelated search doesn't match any Earn card", () => {
    expect(keys("mosaic 86", "balls")).toEqual(["ball:aztec86"]);
  });

  it("an earned ball has its ball's tags (world cup 1986)", () => {
    const index = buildStoreSearchIndex(earnEntries([earnItem({ slug: "zm_ball_aztec86", slot: "ball", itemId: "aztec86", name: { en: "Mosaic '86" } })], earnSlotOf, EN, "en"), sectionTerms(EN));
    expect([...(searchStoreIndex(index, "world cup 1986")?.get("balls")?.keys() ?? [])]).toEqual(["earn:ball:aztec86"]);
  });

  it("an Earn card has its item's tags: gold socks", () => {
    expect(keys("gold socks", "kit")).toContain(earnSearchKey(EARN[2]!));
  });

  it("earned kit is kit by its id: epic socks", () => {
    expect(keys("epic socks", "kit")).toContain(earnSearchKey(EARN[1]!));
  });
});

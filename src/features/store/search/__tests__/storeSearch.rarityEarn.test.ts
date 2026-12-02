import { describe, expect, it } from "vitest";

import { translateDictionary } from "@/lib/i18n/client-messages";
import type { MessageKey } from "@/lib/i18n/messages";
import { JERSEY_DESIGN_PARTS } from "@/lib/avatars/parts";
import { KIT_STORE_PARTS } from "@/lib/avatars/kit";
import es from "@/messages/es.json";
import type { ItemRarity } from "../../rarity";
import { avatarPartEntries, quizMatchEntries, sectionTerms, type StoreTranslators } from "../storeSearch";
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

function build(tr: StoreTranslators) {
  const rarityOf = (part: { id: string }) => rarities.get(part.id);
  return buildStoreSearchIndex(
    [
      ...quizMatchEntries(tr),
      ...avatarPartEntries("jerseys", jerseys, tr, rarityOf),
      ...avatarPartEntries("kit", KIT_STORE_PARTS, tr, rarityOf),
    ],
    sectionTerms(tr),
  );
}
const enIndex = build(EN);
const esIndex = build(ES);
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

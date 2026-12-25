import { describe, expect, it } from "vitest";

import es from "@/messages/es.json";
import ka from "@/messages/ka.json";
import ru from "@/messages/ru.json";
import { translateDictionary, type MessageDictionary } from "@/lib/i18n/client-messages";
import type { MessageKey } from "@/lib/i18n/messages";
import { BOOTS_PARTS, KIT_PARTS, SHORTS_PARTS, SOCKS_PARTS } from "@/lib/avatars/kit";
import { STORE_CONCEPTS } from "../concepts";
import { ITEM_CONCEPTS, TEAM_KIT_COLOURS } from "../itemConcepts";
import { avatarPartEntries, frameEntries, normalizeSearch, sectionTerms, type StoreSectionId, type StoreTranslators } from "../storeSearch";
import { buildStoreSearchIndex, searchStore, searchStoreIndex } from "../storeIndex";
import { storeEntries } from "./fixtures";

const en = (key: MessageKey) => translateDictionary(undefined, key);
const EN: StoreTranslators = { t: en, en };

const DICTS: Record<string, MessageDictionary | undefined> = { en: undefined, es, ru, ka };
const indexes = new Map<string, ReturnType<typeof buildStoreSearchIndex>>();
/** The live store's catalogue for a viewer in `locale`. */
function index(locale: string) {
  let built = indexes.get(locale);
  if (!built) {
    const { entries, sections } = storeEntries(DICTS[locale], locale);
    indexes.set(locale, (built = buildStoreSearchIndex(entries, sections)));
  }
  return built;
}
const search = (query: string, locale = "en") => searchStoreIndex(index(locale), query);
/** A section's hits in rank order. */
const ranked = (query: string, section: StoreSectionId, locale = "en") => [...(search(query, locale)?.get(section)?.keys() ?? [])];
const sorted = (query: string, section: StoreSectionId, locale = "en") => ranked(query, section, locale).sort();

describe("normalizeSearch", () => {
  it("drops case, accents, apostrophes and punctuation", () => {
    expect(normalizeSearch("  Keepy-Ups ")).toBe("keepy ups");
    expect(normalizeSearch("Pixels '18")).toBe("pixels 18");
    expect(normalizeSearch("Čech Headguard")).toBe("cech headguard");
    expect(normalizeSearch("Ελληνικά")).toBe("ελληνικα");
    expect(normalizeSearch("KART ANİMASYONLARI")).toBe(normalizeSearch("Kart animasyonları"));
  });
});

describe("store search: names, groups and rarity", () => {
  it("is off for an empty query", () => {
    expect(search("")).toBeNull();
    expect(search("  - ")).toBeNull();
  });

  it("matches item names, ignoring case and punctuation, the name first", () => {
    expect(ranked("keepy", "card-animations")[0]).toBe("keepy-ups");
    expect(ranked("KEEPY-ups", "card-animations")).toEqual(["keepy-ups"]);
  });

  it("finds an item by its name in the viewer's language and in English", () => {
    const georgianName = translateDictionary(ka, "cardAnimations.names.keepyUps");
    expect(ranked(georgianName, "card-animations", "ka")[0]).toBe("keepy-ups");
    expect(ranked("keepy", "card-animations", "ka")[0]).toBe("keepy-ups");
    expect(ranked(translateDictionary(ka, "store.collection_jersey_chelsea"), "jerseys", "ka")).toEqual(["jersey_chelsea", "jersey_chelsea_retro"]);
  });

  it("matches rarity words in both languages", () => {
    for (const [query, locale] of [["legendary", "en"], ["ლეგენდარ", "ka"], ["legendary", "ka"]]) {
      expect(sorted(query, "card-animations", locale)).toEqual(["rainbow-flick", "scorpion-kick", "somersault"]);
      expect(sorted(query, "celebrations", locale)).toContain("celebration:siu");
      expect(sorted(query, "balls", locale)).toContain("ball:goldfinal06");
      expect(sorted(query, "balls", locale)).not.toContain("ball:classic");
    }
  });

  it("matches a category name or kind: every item in it", () => {
    // Helplines are not in the store (owner 12-01): only Quiz Match's own shop sells them.
    expect(search("helpline")?.size ?? 0).toBe(0);
    expect(sorted("card animations", "card-animations")).toHaveLength(21);
    expect(sorted("frames", "frames").length).toBeGreaterThanOrEqual(12);
    expect(sorted("boots", "kit")).toEqual(BOOTS_PARTS.filter((p) => !p.free).map((p) => p.id).sort());
    expect(search("boots")?.has("jerseys")).toBe(false);
    expect(sorted("banner", "tifos").length).toBeGreaterThan(10);
  });

  it("finds bundles and frames by name", () => {
    expect(ranked("ball skills", "card-animations")).toEqual(["bundle"]);
    expect(ranked("vintage", "balls")[0]).toBe("bundle:vintageClassics");
    expect(ranked("sol de mayo", "frames")).toEqual(["frame_argentina"]);
  });

  it("finds a frame by its country's name, in the viewer's language and in English", () => {
    const byCountry = (query: string, locale: string) => [...(searchStore(frameEntries(EN, locale), sectionTerms(EN), query)?.get("frames")?.keys() ?? [])];
    expect(byCountry("brazil", "en")).toEqual(["frame_brazil", "frame_kit_brazil"]);
    expect(byCountry("brasil", "es")).toEqual(["frame_brazil", "frame_kit_brazil"]);
    expect(byCountry("england", "ka")).toEqual(["frame_england"]);
  });
});

describe("store search: what the player means", () => {
  it("real madrid: the Madrid shirt, the Madrid boots first and the players' boots and looks, in every language", () => {
    for (const [query, locale] of [
      ["real madrid", "en"],
      ["reaL MADRID", "en"],
      ["real madrid", "es"],
      ["los blancos", "es"],
      ["реал мадрид", "ru"],
      ["реал", "ru"],
      ["რეალ მადრიდი", "ka"],
      ["რეალი", "ka"],
      ["real ma", "en"],
    ]) {
      expect(ranked(query, "jerseys", locale), `${query} (${locale})`).toEqual(["jersey_real", "jersey_real_retro"]);
      const kit = ranked(query, "kit", locale);
      expect(kit[0], `${query} (${locale})`).toBe("boots_madrid_debut_09");
      expect(kit.slice(1).sort(), `${query} (${locale})`).toEqual(["boots_golden_farewell_06", "boots_golden_year_24", "boots_kite_flyer_25", "boots_teal_pride_18"]);
      expect(sorted(query, "hair", locale)).toEqual(expect.arrayContaining(["hair_ramos", "hair_zidane", "hair_ronaldo_goat"]));
      expect(search(query, locale)?.has("frames")).toBe(false);
    }
  });

  it("madrid: both Madrid clubs' shirts and the Madrid boots (by their shown names)", () => {
    expect(sorted("madrid", "jerseys")).toEqual(["jersey_atletico_madrid", "jersey_atletico_madrid_retro", "jersey_real", "jersey_real_retro"]);
    expect(ranked("madrid", "kit")).toEqual(["boots_madrid_debut_09"]);
    expect(sorted("мадрид", "jerseys", "ru")).toEqual(["jersey_atletico_madrid", "jersey_atletico_madrid_retro", "jersey_real", "jersey_real_retro"]);
  });

  it("barca / barcelona", () => {
    for (const query of ["barca", "barça", "barcelona", "blaugrana", "барса"]) {
      expect(ranked(query, "jerseys"), query).toEqual(["jersey_barcelona", "jersey_barcelona_retro"]);
      expect(ranked(query, "tifos"), query).toEqual(["tifo:twelfth-man"]);
    }
  });

  it("brazil: shirt, frame, boots, ball, celebration and haircuts, the item itself before what is linked", () => {
    for (const [query, locale] of [["brazil", "en"], ["brasil", "es"], ["бразилия", "ru"], ["ბრაზილია", "ka"]]) {
      expect(ranked(query, "jerseys", locale), query).toEqual(["jersey_brazil_retro", "jersey_brazil"]);
      expect(ranked(query, "frames", locale), query).toEqual(["frame_brazil", "frame_kit_brazil"]);
      expect(ranked(query, "kit", locale).slice(0, 3), query).toEqual(["boots_third_star_70", "boots_phenomenon_98", "boots_golden_samba"]);
      expect(ranked(query, "hair", locale)[0], query).toBe("hair_ronaldo_brazil");
      expect(sorted(query, "balls", locale), query).toEqual(["ball:goldribbons14", "ball:ribbons14"]);
      expect(ranked(query, "celebrations", locale), query).toEqual(["celebration:samba"]);
    }
  });

  it("georgia / საქართველო: the Georgia frame and shirt", () => {
    for (const [query, locale] of [["georgia", "en"], ["საქართველო", "ka"], ["საქართველოს", "ka"], ["грузия", "ru"], ["sakartvelo", "en"]]) {
      expect(ranked(query, "frames", locale), query).toEqual(["frame_georgia", "frame_kit_georgia"]);
      expect(ranked(query, "jerseys", locale).slice(0, 3).sort(), query).toEqual(["jersey_georgia", "jersey_georgia_90s", "jersey_georgia_retro"]);
    }
  });

  it("forgives one typo in a word of 5+ letters", () => {
    expect(sorted("madird", "jerseys")).toEqual(["jersey_atletico_madrid", "jersey_atletico_madrid_retro", "jersey_real", "jersey_real_retro"]);
    expect(ranked("real madird", "jerseys")).toEqual(["jersey_real", "jersey_real_retro"]);
    expect(ranked("brazl", "jerseys")).toEqual(["jersey_brazil_retro", "jersey_brazil"]);
    expect(ranked("brazl", "frames")).toEqual(["frame_brazil", "frame_kit_brazil"]);
    expect(ranked("barcelno", "jerseys")).toEqual(["jersey_barcelona", "jersey_barcelona_retro"]);
    // Not for a word something starts with: "boots" doesn't also find "boost".
    expect(search("boots")?.has("kit")).toBe(true);
  });

  it("combines words: each one narrows", () => {
    expect(ranked("madrid boots", "kit")).toEqual(["boots_madrid_debut_09"]);
    expect(search("madrid boots")?.has("jerseys")).toBe(false);
    const brazilRetro = search("brazil retro");
    expect([...(brazilRetro?.get("jerseys")?.keys() ?? [])]).toEqual(["jersey_brazil_retro"]);
    expect([...(brazilRetro?.get("kit")?.keys() ?? [])]).toEqual(["boots_third_star_70"]);
    expect(brazilRetro?.has("frames")).toBe(false);
    const goldBall = search("gold ball");
    expect([...goldBall!.keys()]).toEqual(["balls"]);
    expect([...goldBall!.get("balls")!.keys()].slice(0, 5).sort()).toEqual(["ball:goldfinal06", "ball:goldfinal10", "ball:goldflow26", "ball:goldribbons14", "ball:goldwaves22"]);
    expect(ranked("georgia frame", "frames")).toEqual(["frame_georgia", "frame_kit_georgia"]);
    expect(search("georgia frame")?.has("jerseys")).toBe(false);
    expect(ranked("london blue", "jerseys")).toEqual(["jersey_chelsea", "jersey_chelsea_retro"]);
    expect(ranked("золотой мяч", "balls", "ru").length).toBeGreaterThanOrEqual(5);
  });

  it("reads years and decades", () => {
    expect(ranked("1986", "kit")).toEqual(["boots_century_goal_86"]);
    expect(sorted("86", "balls")).toEqual(["ball:aztec86"]);
    expect(sorted("80s", "frames")).toEqual(["frame_argentina", "frame_georgia", "frame_kit_argentina", "frame_mexico"]);
    expect(sorted("world cup 1998", "kit")).toEqual(["boots_phenomenon_98"]);
  });

  it("edge cases from review: apostrophes, round years, filler words, short prefixes, repeats", () => {
    expect(ranked("championnat d'europe", "frames")[0]).toBe("frame_greece");
    expect(ranked("you'll never walk alone", "tifos")).toEqual(["tifo:scarf-wall"]);
    expect(sorted("2010", "balls")).toEqual(["ball:goldfinal10", "ball:triangles10"]);
    expect(search("the")?.has("jerseys")).toBe(false);
    expect(ranked("blues", "jerseys")[0]).toBe("jersey_chelsea");
    expect(ranked("мю", "jerseys", "ru")[0]).toBe("jersey_man_united");
    expect(ranked("barclon", "jerseys")).toEqual(["jersey_barcelona", "jersey_barcelona_retro"]);
    expect(ranked("real real", "jerseys")).toEqual(["jersey_real", "jersey_real_retro"]);
    expect(search("real real")?.get("jerseys")?.get("jersey_real")).toBe(search("real")?.get("jerseys")?.get("jersey_real"));
    expect(search("top")?.has("jerseys")).toBe(false);
  });

  it("finds a moment's boots by the player, though their name never says it", () => {
    expect(ranked("messi", "kit")).toEqual(["boots_golden_night_22"]);
    for (const query of ["vinicius", "vini", "vini jr", "винисиус"]) expect(ranked(query, "kit"), query).toEqual(["boots_kite_flyer_25"]);
    expect(ranked("bellingham", "kit")).toEqual(["boots_golden_year_24"]);
    expect(ranked("salah", "kit")).toEqual(["boots_mint_record_18"]);
    expect(ranked("henry", "kit")).toEqual(["boots_unbeaten_red_04"]);
    expect(ranked("mbappe", "kit")).toEqual(["boots_copper_hat_trick_22"]);
    expect(ranked("cr7", "kit").sort()).toEqual(["boots_madrid_debut_09", "boots_teal_pride_18"]);
    expect(ranked("ronaldo", "hair").slice(0, 2).sort()).toEqual(["hair_ronaldo_brazil", "hair_ronaldo_goat"]);
  });

  it("finds the creator's shirt: Sandrex / Mimino, YouTuber", () => {
    for (const [query, locale] of [["sandrex", "en"], ["Sandrex", "ka"], ["სანდრექსი", "ka"], ["mimino", "en"], ["youtuber", "en"], ["сандрекс", "ru"]]) {
      expect(ranked(query, "jerseys", locale), `${query} (${locale})`).toEqual(["jersey_mimino"]);
    }
  });
});

describe("store search: weak colour matches", () => {
  // Free kit too, so the team's white shorts and socks exist to be found.
  const KIT = [...SHORTS_PARTS, ...SOCKS_PARTS, ...BOOTS_PARTS];
  const kitIndex = buildStoreSearchIndex(avatarPartEntries("kit", KIT, EN), sectionTerms(EN));
  const kit = (query: string) => [...(searchStoreIndex(kitIndex, query)?.get("kit")?.keys() ?? [])];

  it("white shorts: the white shorts only, in any language", () => {
    expect(kit("white shorts")).toEqual(["shorts_white"]);
    expect(kit("белые шорты")).toEqual(["shorts_white"]);
    expect(kit("თეთრი შორტები")).toEqual(["shorts_white"]);
    expect(kit("pantalón blanco")).toEqual(["shorts_white"]);
  });

  it("a team's shorts and socks colours count, last, and only where nothing better matched", () => {
    const real = kit("real madrid");
    expect(real[0]).toBe("boots_madrid_debut_09");
    // Linked boots next, the team's white shorts and socks last.
    expect(real.slice(-2).sort()).toEqual(["shorts_white", "socks_white"]);
    // Boots aren't team-coloured: the white boots stay out.
    expect(real).not.toContain("boots_white");
    const liverpool = kit("liverpool");
    expect(liverpool[0]).toBe("boots_mint_record_18");
    expect(liverpool.slice(1).sort()).toEqual(["shorts_red", "socks_hoops_red", "socks_red"]);
  });

  it("don't flood the store: its two shirts for real madrid, not every white item", () => {
    const hits = search("real madrid")!;
    expect([...hits.get("jerseys")!.keys()]).toEqual(["jersey_real", "jersey_real_retro"]);
    const total = [...hits.values()].reduce((n, keys) => n + keys.size, 0);
    expect(total).toBeLessThan(17);
    expect(search("white")!.get("jerseys")!.size).toBeGreaterThan(5);
  });
});

describe("store search data", () => {
  it("tags only items the store sells, with concepts the dictionary has", () => {
    const keys = new Set([...storeEntries(undefined, "en").entries.map((e) => e.key), ...KIT_PARTS.map((p) => p.id)]);
    const concepts = new Set(STORE_CONCEPTS.map((c) => c.id));
    for (const [key, tags] of Object.entries(ITEM_CONCEPTS)) {
      expect(keys.has(key), key).toBe(true);
      for (const tag of tags.split(" ")) {
        const id = tag.replace(/^~/, "");
        expect(concepts.has(id) || /^year:\d{4}$/.test(id), `${key}: ${id}`).toBe(true);
      }
    }
    for (const team of Object.keys(TEAM_KIT_COLOURS)) expect(concepts.has(team), team).toBe(true);
  });

  it("never needs a club name on screen: shown names stay neutral", () => {
    const { entries } = storeEntries(undefined, "en");
    const names = entries.filter((e) => e.section === "jerseys").flatMap((e) => e.terms).join(" ").toLowerCase();
    for (const club of ["real madrid", "chelsea", "juventus", "fenerbah", "galatasaray"]) expect(names, club).not.toContain(club);
  });
});

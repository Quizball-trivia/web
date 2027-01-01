import { withLocalRewards } from "@/features/store/localMatchCatalogue";
import type { MessageKey } from "@/lib/i18n/messages";
import type { AvatarPart } from "@/lib/avatars/parts";
import { translatePartName } from "@/lib/avatars/partNames";
import {
  CARD_ANIMATIONS,
  CARD_ANIMATION_NAME_KEY,
  CARD_ANIMATION_RARITY_KEY,
} from "@/features/card-animations/catalog";
import { STORE_FRAMES } from "@/features/flair/catalog";
import { en as flairEn, type FlairCopy } from "@/features/flair/copy/en";
import { storeFrameName } from "@/features/flair/copy/frameName";
import { cosmeticName } from "@/features/play-redesign/cosmetics/cosmeticNames";
import {
  BALL_ITEMS,
  BUNDLES,
  CELEBRATION_ITEMS,
  TIFO_ITEMS,
  type CosmeticItem,
  type CosmeticKind,
} from "@/features/play-redesign/cosmetics/locker";
import { STADIUMS } from "@/features/stadiums/catalog";
import { shirtName, STAR_PACKS, starName } from "@/features/star-packs/catalog";
import { EMOTE_SETS, EMOTE_TEXT } from "@/features/emotes/emotes";
import { darkArtName } from "@/features/zone-match/dark-arts/names";
import { TOXIC_SHELF, TOXIC_SHELF_IDS } from "../toxic/catalog";
import type { ItemRarity } from "../rarity";

/**
 * The Season 3 store's sections, keyed by the DOM id each one renders with. The chip bar lists the ones present in
 * the page, in page order; the search index groups its hits by them.
 */
export const STORE_SECTION_TITLE = {
  coins: "store.coinsTitle",
  "star-outfits": "starPacks.title",
  "toxic-celebrations": "cosmetics.celebrationsTitle",
  "toxic-emotes": "emotes.title",
  frames: "wlRewards.framesTab",
  celebrations: "cosmetics.celebrationsTitle",
  tifos: "cosmetics.tifosTitle",
  balls: "cosmetics.ballsTitle",
  stadiums: "store.stadiumsTitle",
  "card-animations": "cardAnimations.title",
  jerseys: "store.jerseysTitle",
  kit: "store.kitTitle",
  hair: "store.hairTitle",
  headwear: "store.headwearTitle",
  accessories: "store.accessoriesTitle",
  glasses: "store.glassesTitle",
  facialHair: "store.facialHairTitle",
} as const satisfies Record<string, MessageKey>;

export type StoreSectionId = keyof typeof STORE_SECTION_TITLE;

export const STORE_SECTION_IDS = Object.keys(STORE_SECTION_TITLE) as StoreSectionId[];

export const isStoreSectionId = (value: unknown): value is StoreSectionId =>
  typeof value === "string" && Object.hasOwn(STORE_SECTION_TITLE, value);

export interface StoreSearchEntry {
  section: StoreSectionId;
  /** Unique within its section; what the section filters its cards by. */
  key: string;
  /** What the item is called on screen, in the viewer's language and in English. */
  terms: readonly string[];
  /** Its group's name and its rarity, both languages: a match here ranks below the name. */
  attrs?: readonly string[];
}

/** Per section, the matching items' keys and scores, strongest first (iteration order). */
export type StoreHits = ReadonlyMap<StoreSectionId, ReadonlyMap<string, number>>;

/** A section's search order: matching keys by score (higher first); 0 for a key the search didn't return. */
export const hitRank = (hits: StoreHits | null, section: StoreSectionId) => {
  const scores = hits?.get(section);
  return scores ? (key: string) => scores.get(key) ?? 0 : undefined;
};

type Translate = (key: MessageKey) => string;

/** Both languages a term is matched in: the viewer's and English. */
export interface StoreTranslators {
  t: Translate;
  en: Translate;
}

export function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    // Turkish: "İ" folds to "i" above, so dotless "ı" must too ("ANİMASYONLARI" = "animasyonları").
    .replace(/ı/g, "i")
    .replace(/ß/g, "ss")
    // An apostrophe splits words: French "d'Europe", Turkish "Madrid'de".
    .replace(/[’'`´]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const both = ({ t, en }: StoreTranslators, key: MessageKey) => [t(key), en(key)];

export function sectionTerms(tr: StoreTranslators): Record<StoreSectionId, string[]> {
  const out = {} as Record<StoreSectionId, string[]>;
  for (const id of STORE_SECTION_IDS) out[id] = both(tr, STORE_SECTION_TITLE[id]);
  for (const id of ["celebrations", "tifos", "balls"] as const) out[id].push("Kick Off");
  return out;
}

/** A tier's word in both languages ("legendary jersey"); the store's ladder, Starter included. */
const rarityWords = (tr: StoreTranslators, rarity: ItemRarity | null | undefined): string[] =>
  !rarity ? [] : both(tr, rarity === "starter" ? "cosmetics.rarity.starter" : (`store.rarity.${rarity}` as MessageKey));

/** `rarityOf`: the tier the part's card shows (its catalogue rarity), searchable as an attribute. */
export function avatarPartEntries(
  section: StoreSectionId,
  parts: readonly AvatarPart[],
  tr: StoreTranslators,
  rarityOf?: (part: AvatarPart) => ItemRarity | null | undefined,
): StoreSearchEntry[] {
  return parts.map((part) => {
    const attrs = rarityWords(tr, rarityOf?.(part));
    return {
      section,
      key: part.id,
      // The shown names only: some parts' internal names are real club names the store deliberately doesn't show.
      terms: [translatePartName(part.name, tr.t), translatePartName(part.name, tr.en)],
      ...(attrs.length ? { attrs } : {}),
    };
  });
}

export const CARD_ANIMATION_BUNDLE_KEY = "bundle";

export function cardAnimationEntries(tr: StoreTranslators): StoreSearchEntry[] {
  const entries: StoreSearchEntry[] = CARD_ANIMATIONS.map((def) => ({
    section: "card-animations",
    key: def.id,
    terms: both(tr, CARD_ANIMATION_NAME_KEY[def.id]),
    attrs: both(tr, CARD_ANIMATION_RARITY_KEY[def.rarity]),
  }));
  entries.push({ section: "card-animations", key: CARD_ANIMATION_BUNDLE_KEY, terms: both(tr, "cardAnimations.bundleName") });
  return entries;
}

/** A frame's country by name in the viewer's language and in English ("Brazil", "Brasil"); England isn't an ISO region. */
function countryNames(code: string, locale: string): string[] {
  if (code === "GB-ENG") return ["England"];
  return [locale, "en"].flatMap((lang) => {
    try {
      const name = new Intl.DisplayNames([lang], { type: "region" }).of(code);
      return name && name !== code ? [name] : [];
    } catch {
      return [];
    }
  });
}

/** Store frames: name and country; rarity and the word "frame" in both languages. */
export function frameEntries(tr: StoreTranslators, locale = "en", flair: FlairCopy = flairEn): StoreSearchEntry[] {
  return STORE_FRAMES.filter((f) => f.group !== "club").map((f) => ({
    section: "frames" as const,
    key: f.id,
    terms: [...new Set([storeFrameName(f.id, flair), f.name]), ...(f.country ? countryNames(f.country, locale) : [])],
    attrs: [...both(tr, "wlRewards.framesTab"), ...both(tr, `cosmetics.rarity.${f.rarity}` as MessageKey)],
  }));
}

/** Home stadiums on sale (earn-only ones are never sold, so never searched): the shown English name; city, country and the ground's
 * everyday names come from their concept tags. Keyed `stadium:<id>` like their tags. */
export function stadiumEntries(tr: StoreTranslators): StoreSearchEntry[] {
  return STADIUMS.filter((s) => s.price !== null).map((s) => ({
    section: "stadiums" as const,
    key: `stadium:${s.id}`,
    terms: [s.name],
    attrs: [...both(tr, "store.stadiumsTitle"), ...rarityWords(tr, s.rarity)],
  }));
}

/** The star outfits by the name on their card; their shirts ("Barcelona 10") and what they are find them too. */
export function starOutfitEntries(tr: StoreTranslators, locale = "en"): StoreSearchEntry[] {
  return STAR_PACKS.map((pack) => ({
    section: "star-outfits" as const,
    key: pack.id,
    terms: [...new Set([starName(pack, locale), starName(pack, "en")])],
    attrs: [...new Set([...both(tr, "starPacks.title"), ...pack.shirts.flatMap((_, i) => [shirtName(pack, i, locale), shirtName(pack, i, "en")])])],
  }));
}

/** Quiz Match shop item keys: `<kind>:<id>` (celebration, tifo, ball, bundle; helplines are sold in the game only, owner 12-01). */
export const quizMatchKey = (kind: CosmeticKind | "bundle", id: string) => `${kind}:${id}`;

const COSMETIC_GROUP: Record<CosmeticKind, MessageKey> = {
  celebration: "cosmetics.celebrationsTitle",
  tifo: "cosmetics.tifosTitle",
  ball: "cosmetics.ballsTitle",
};

/** The store-by-slot section of each Quiz Match cosmetic kind (games sell consumables only). */
const COSMETIC_SECTION: Record<CosmeticKind, StoreSectionId> = { celebration: "celebrations", tifo: "tifos", ball: "balls" };

/** Names are matched in the viewer's language and in English. */
const bothNames = (local: string | null, english: string) => (local && local !== english ? [local, english] : [english]);

/** The Toxic Cards one by one, keyed by product slug: named as on their cards; the pack's own name and the kind find them all. */
export function toxicEntries(tr: StoreTranslators, locale = "en"): StoreSearchEntry[] {
  const { t, en } = tr;
  return TOXIC_SHELF_IDS.flatMap((section) => TOXIC_SHELF[section].map((item): StoreSearchEntry => ({
    section,
    key: item.slug,
    terms: item.kind === "emotes"
      ? [...both(tr, `store.toxic.set.${item.id}` as MessageKey), ...EMOTE_SETS[item.id].flatMap((kind) => [t(EMOTE_TEXT[kind]), en(EMOTE_TEXT[kind])])]
      : [...new Set([darkArtName(item.id, locale) ?? item.id, darkArtName(item.id, "en") ?? item.id])],
    attrs: [...both(tr, "store.rm.toxicCards"), ...both(tr, item.kind === "emotes" ? "emotes.title" : "cosmetics.celebrationsTitle")],
  })));
}

export function quizMatchEntries(tr: StoreTranslators, locale = "en"): StoreSearchEntry[] {
  const cosmetic = (kind: CosmeticKind, item: CosmeticItem): StoreSearchEntry => ({
    section: COSMETIC_SECTION[kind],
    key: quizMatchKey(kind, item.id),
    terms: bothNames(cosmeticName(kind, item.id, locale), item.name),
    attrs: [...both(tr, COSMETIC_GROUP[kind]), ...both(tr, `cosmetics.rarity.${item.rarity}` as MessageKey)],
  });
  return [
    ...withLocalRewards("celebration", CELEBRATION_ITEMS).map((item) => cosmetic("celebration", item)),
    ...withLocalRewards("tifo", TIFO_ITEMS).map((item) => cosmetic("tifo", item)),
    ...withLocalRewards("ball", BALL_ITEMS).map((item) => cosmetic("ball", item)),
    ...BUNDLES.map((b) => ({
      section: COSMETIC_SECTION[b.kind],
      key: quizMatchKey("bundle", b.id),
      terms: bothNames(cosmeticName("bundle", b.id, locale), b.name),
      attrs: [...both(tr, "cosmetics.bundlesTitle"), ...both(tr, COSMETIC_GROUP[b.kind])],
    })),
  ];
}

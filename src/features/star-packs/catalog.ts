import type { Locale } from "@/lib/i18n/locale-config";
import { STAR_NAMES } from "./names.generated";
import { STAR_PACKS } from "./packs.generated";
import type { StarItemId, StarPack, StarShirt } from "./types";

export { STAR_PACKS };
export type { StarItemId, StarPack, StarShirt };

export const starItemId = (pack: Pick<StarPack, "id">): StarItemId => `star_${pack.id}`;
export const starSlug = (pack: Pick<StarPack, "id">): string => `s3_${starItemId(pack)}`;
const BY_ITEM = new Map(STAR_PACKS.map((pack) => [starItemId(pack) as string, pack]));
const BY_SLUG = new Map(STAR_PACKS.map((pack) => [starSlug(pack), pack]));
export const starPackOfItem = (itemId: string | null | undefined): StarPack | null => (itemId && BY_ITEM.get(itemId)) || null;
export const starPackOfSlug = (slug: string | null | undefined): StarPack | null => (slug && BY_SLUG.get(slug)) || null;

export const starName = (pack: StarPack, locale: string): string => STAR_NAMES[pack.id]?.pack[locale as Locale] ?? pack.name;
/** "Barcelona 10". */
export const shirtName = (pack: StarPack, shirt: number, locale: string): string => {
  const names = STAR_NAMES[pack.id]?.shirts[shirt];
  return `${names?.[locale as Locale] ?? names?.en ?? ""} ${pack.shirts[shirt]?.number ?? ""}`.trim();
};

/** The UK is one country to us: any of its four teams is home. */
const homeTeams = (country: string | null) => (country === "GB" ? ["GB-ENG", "GB-SCT", "GB-WLS", "GB-NIR"] : country ? [country] : []);

export type StarWhy = "club" | "country" | "popular";
export interface StarPick { pack: StarPack; /** The shirt it is shown in. */ shirt: number; why: StarWhy }

/**
 * The packs for one fan: their club's, their country's, then the best known (the catalogue's order), each in the shirt
 * they care about. A pack of both their club and country is shown once, in the club's.
 */
export function starPicksFor(club: string | null, country: string | null, packs: readonly StarPack[] = STAR_PACKS): StarPick[] {
  const home = homeTeams(country);
  const rank = { club: 0, country: 1, popular: 2 } as const;
  return packs
    .map((pack): StarPick => {
      const ofClub = club ? pack.shirts.findIndex((shirt) => shirt.club === club) : -1;
      if (ofClub >= 0) return { pack, shirt: ofClub, why: "club" };
      const ofHome = pack.shirts.findIndex((shirt) => shirt.country !== undefined && home.includes(shirt.country));
      return ofHome >= 0 ? { pack, shirt: ofHome, why: "country" } : { pack, shirt: 0, why: "popular" };
    })
    .sort((a, b) => rank[a.why] - rank[b.why]);
}

import { fanOrder, isHome, whoseIs, type Whose } from "@/lib/fanOrder";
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

/** `homeClub`: in the shirt of another club of their country. */
export type StarWhy = NonNullable<Whose> | "popular";
export interface StarPick { pack: StarPack; /** The shirt it is shown in. */ shirt: number; why: StarWhy }

/** Every pack in a fan's order (fanOrder), the best known last, each in the shirt they care about. */
export function starPicksFor(club: string | null, country: string | null, packs: readonly StarPack[] = STAR_PACKS): StarPick[] {
  const fan = { club, country };
  const both = (pack: StarPack) => club !== null && pack.shirts.some((shirt) => shirt.club === club) && pack.shirts.some((shirt) => isHome(country, shirt.country));
  // Of their club's, one of a star of their own country leads.
  const picks = [...packs.filter(both), ...packs.filter((pack) => !both(pack))].map((pack): StarPick => {
    const whose = pack.shirts.map((shirt) => whoseIs(fan, shirt));
    const why = (["club", "country", "homeClub"] as const).find((one) => whose.includes(one));
    return why ? { pack, shirt: whose.indexOf(why), why } : { pack, shirt: 0, why: "popular" };
  });
  return fanOrder(picks, fan, ({ why }) => (why === "popular" ? null : why));
}

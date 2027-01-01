import { fanClubId } from "@/lib/fanOrder";
import { ALL_AVATAR_PARTS, getAvatarPart, type AvatarPart } from "@/lib/avatars/parts";

/** A shirt, or another look bought the same way. */
export interface Shirt {
  part: AvatarPart;
  slug: string;
  price: number;
  /** The player's own club's or country's, or one many players buy. */
  of: "club" | "country" | "popular";
}

/** By club id (lib/clubs), the shirt of today first. As the Fan Kit's (backend store/fan-kit.ts); the catalogue says which are on sale. */
const CLUBS: Record<string, readonly string[]> = {
  "fc-barcelona": ["barcelona", "barcelona_retro"], "real-madrid-cf": ["real", "real_retro"], "manchester-united": ["man_united", "man_united_retro"],
  arsenal: ["arsenal_current", "arsenal"], liverpool: ["liverpool", "liverpool_retro"], chelsea: ["chelsea", "chelsea_retro"],
  "boca-juniors": ["boca_juniors", "boca_juniors_retro"], "manchester-city": ["man_city", "man_city_retro"], "river-plate": ["river_plate", "river_plate_retro"],
  galatasaray: ["galatasaray", "galatasaray_retro"], "fc-bayern-munich": ["bayern", "bayern_retro"], "ac-milan": ["milan", "milan_retro"],
  fenerbahce: ["fenerbahce", "fenerbahce_retro"], "paris-saint-germain": ["psg", "psg_retro"], "tottenham-hotspur": ["tottenham", "tottenham_retro"],
  flamengo: ["flamengo", "flamengo_retro"], besiktas: ["besiktas", "besiktas_retro"], "aston-villa": ["aston_villa", "aston_villa_retro"],
  corinthians: ["corinthians", "corinthians_retro"], "atletico-de-madrid": ["atletico_madrid", "atletico_madrid_retro"], juventus: ["juve", "juventus_retro"],
  "inter-milan": ["inter", "inter_retro"], "real-betis": ["betis"], "as-roma": ["roma", "roma_retro"], "athletic-club": ["athletic", "athletic_retro"],
  "ssc-napoli": ["napoli", "napoli_retro"], "borussia-dortmund": ["dortmund"], "sl-benfica": ["benfica"], "fc-porto": ["porto"], "newcastle-united": ["newcastle"],
  "sporting-cp": ["sporting"], "fc-dinamo-tbilisi": ["dinamo_tbilisi"], "afc-ajax": ["ajax"], celtic: ["celtic"], "olympique-de-marseille": ["marseille"],
};

const COUNTRIES: Record<string, readonly string[]> = {
  GE: ["georgia_retro", "georgia", "georgia_90s"], AR: ["argentina", "argentina_retro"], BR: ["brazil", "brazil_retro"], ES: ["spain", "spain_retro"],
  TR: ["turkey", "turkey_retro"], US: ["usa", "usa_retro"], GB: ["england_home", "scotland", "wales", "northern_ireland"], IN: ["india"],
  CO: ["colombia", "colombia_retro"], MX: ["mexico", "mexico_retro"], CL: ["chile"], GR: ["greece", "greece_retro"], PE: ["peru", "peru_retro"],
  DE: ["germany", "germany_retro"], PT: ["portugal", "portugal_retro"], IT: ["italy_home", "italy_away"], FR: ["france_retro"], NL: ["netherlands_retro"],
  UY: ["uruguay"], MA: ["morocco"], HR: ["croatia"], JP: ["japan"], NG: ["nigeria"],
};

/** "besiktas_retro" and "besiktas" are one team's. */
const team = (id: string) => id.replace(/_(?:retro|current|home|away|third|90s)$/, "");
const OWNERS = new Map<string, { club?: string; country?: string }>([
  ...Object.entries(CLUBS).flatMap(([club, ids]) => ids.map((id) => [team(id), { club }] as [string, { club: string }])),
  ...Object.entries(COUNTRIES).flatMap(([country, ids]) => ids.map((id) => [team(id), { country }] as [string, { country: string }])),
]);
/** Whose a jersey of the Store is; undefined for one made for fun. */
export const ownerOfJersey = (partId: string) => OWNERS.get(team(partId.replace(/^jersey_/, "")));

const POPULAR = ["barcelona", "real", "argentina_retro", "brazil_retro", "milan", "liverpool", "man_united", "mimino"] as const;

export const SHOWN = 6;

const own = <T,>(record: Record<string, T>, key: string | null | undefined): T | undefined => (key && Object.hasOwn(record, key) ? record[key] : undefined);

/** The looks other than shirts that players buy most (22-28 Dec 2026); all cheaper than a shirt. */
const OTHERS = ["hair_neymar_mohawk", "facial_beard", "glasses_wayfarer", "earwear_hoop", "hair_ronaldinho", "facial_stache", "glasses_aviator", "earwear_studs", "hair_hamsik", "facial_long"] as const;
const OTHERS_SHOWN = 4;

/** What else to show beside the shirts: looks for coins this player doesn't have yet. */
export function othersFor(products: readonly { slug: string; currency: string; priceCents: number }[], owned: ReadonlySet<string>): Shirt[] {
  const price = new Map(products.filter((p) => p.currency === "coins" && p.priceCents > 0).map((p) => [p.slug, p.priceCents]));
  return OTHERS.flatMap((id): Shirt[] => {
    const part = ALL_AVATAR_PARTS.find((p) => p.productSlug === `avatar_${id}`);
    const cost = part?.productSlug ? price.get(part.productSlug) : undefined;
    return part?.productSlug && cost && !owned.has(part.productSlug) ? [{ part, slug: part.productSlug, price: cost, of: "popular" }] : [];
  }).slice(0, OTHERS_SHOWN);
}

/** Shirts for coins this player doesn't have yet: their club's, their country's, then the popular ones. */
export function shirtsFor({ club, country, products, owned }: {
  club: string | null | undefined;
  country: string | null | undefined;
  products: readonly { slug: string; currency: string; priceCents: number }[];
  owned: ReadonlySet<string>;
}): Shirt[] {
  const price = new Map(products.filter((p) => p.currency === "coins" && p.priceCents > 0).map((p) => [p.slug, p.priceCents]));
  const wanted = [
    ...(own(CLUBS, fanClubId(club)) ?? []).map((id) => [id, "club"] as const),
    ...(own(COUNTRIES, country?.toUpperCase()) ?? []).map((id) => [id, "country"] as const),
    ...POPULAR.map((id) => [id, "popular"] as const),
  ];
  const taken = new Set<string>();
  return wanted.flatMap(([id, of]): Shirt[] => {
    const part = getAvatarPart(`jersey_${id}`);
    const slug = part?.productSlug;
    const cost = slug ? price.get(slug) : undefined;
    if (!part || !slug || !cost || part.rewardOnly || owned.has(slug) || taken.has(slug)) return [];
    taken.add(slug);
    return [{ part, slug, price: cost, of }];
  }).slice(0, SHOWN);
}

/**
 * Season 3 flair catalogue: store frames, example earned titles (prototype) and the season tier list.
 * Ids and slugs follow docs/season3/BADGES-TITLES-FRAMES-BUILD-PLAN.md §4; English copy only until W1 adds the
 * 9-locale copy modules.
 */

export type FrameRarity = "starter" | "common" | "rare" | "epic" | "legendary";

export const STORE_FRAME_IDS = [
  "frame_chalk",
  "frame_kickabout",
  "frame_georgia",
  "frame_turkey",
  "frame_greece",
  "frame_brazil",
  "frame_argentina",
  "frame_mexico",
  "frame_spain",
  "frame_england",
  "frame_france",
  "frame_world",
  "frame_kit_georgia",
  "frame_kit_argentina",
  "frame_kit_brazil",
  "frame_kit_spain",
  "frame_kit_peru",
  "frame_kit_uruguay",
  "frame_kit_italy",
  "frame_kit_portugal",
  "frame_kit_mexico",
  "frame_kit_turkey",
  "frame_kit_colombia",
  "frame_kit_chile",
  "frame_club_stripes",
  "frame_club_hoops",
  "frame_club_halves",
] as const;

export type StoreFrameId = (typeof STORE_FRAME_IDS)[number];

/** Starter generics, one frame per country (+ World; Russia and Germany removed 12-01), and the club-colour direction (later, not for sale yet). */
export type FrameGroup = "starter" | "country" | "club";

export interface StoreFrameDef {
  id: StoreFrameId;
  slug: string;
  name: string;
  rarity: FrameRarity;
  price: number;
  group: FrameGroup;
  /** ISO country code for the flag beside the name (GB-ENG for England); none for World and generic frames. */
  country?: string;
  /** The frame's story, one line for the store card (our own words, facts checked). */
  idea: string;
  /** Light motion at card size (never in rows); still under reduced motion. Epic and Legendary only. */
  animated: boolean;
  /** A series of frames drawn to one recipe (the Home Kit frames, 12-01). */
  series?: "kit";
}

export const FRAME_PRICE: Record<FrameRarity, number> = { starter: 600, common: 1500, rare: 3000, epic: 5000, legendary: 8000 };

const def = (id: StoreFrameId, group: FrameGroup, name: string, rarity: FrameRarity, idea: string, country?: string, series?: "kit"): StoreFrameDef => ({
  id,
  slug: `profile_${id}`,
  name,
  rarity,
  price: FRAME_PRICE[rarity],
  group,
  country,
  idea,
  animated: rarity === "epic" || rarity === "legendary",
  ...(series ? { series } : {}),
});
const kit = (id: StoreFrameId, name: string, rarity: FrameRarity, idea: string, country: string) => def(id, "country", name, rarity, idea, country, "kit");

export const STORE_FRAMES: StoreFrameDef[] = [
  def("frame_chalk", "starter", "Chalk Lines", "starter", "Fresh white lines on cut grass: every match starts here."),
  def("frame_kickabout", "starter", "Kickabout", "starter", "Two jumpers for goalposts and a ball: the park game."),
  def("frame_georgia", "country", "Düsseldorf '81", "epic", "13 May 1981, Düsseldorf: Dinamo Tbilisi beat Carl Zeiss Jena 2–1 to win the Cup Winners' Cup.", "GE"),
  def("frame_turkey", "country", "Daegu 2002", "rare", "Daegu, 29 June 2002: a goal inside 11 seconds, 3–2 against the co-hosts, and a World Cup bronze.", "TR"),
  def("frame_greece", "country", "Pirate Ship", "rare", "Lisbon, 4 July 2004: the 'pirate ship' sinks the hosts 1–0 and sails home with the Euro.", "GR"),
  def("frame_brazil", "country", "Copacabana", "epic", "Five stars, five World Cups: 1958, 1962, 1970, 1994 and 2002, and the wave promenade where it all starts.", "BR"),
  def("frame_argentina", "country", "Sol de Mayo", "epic", "Three world titles under the May sun: 1978, Mexico City 1986 and the Lusail penalty night of 2022.", "AR"),
  def("frame_mexico", "country", "Azteca Fiesta", "epic", "The Azteca: the first stadium to host two World Cup finals, 1970 and 1986, under papel picado.", "MX"),
  def("frame_spain", "country", "Azulejo", "rare", "Johannesburg, 11 July 2010: a winner in the 116th minute and Spain's first World Cup.", "ES"),
  def("frame_england", "country", "Floodlit Terraces", "rare", "Terraced streets, floodlights, and Wembley on 30 July 1966: world champions, 4–2 after extra time.", "GB-ENG"),
  def("frame_france", "country", "Saint-Denis '98", "rare", "Saint-Denis, 12 July 1998: 3–0 against Brazil, then fireworks and the whole of Paris out until dawn.", "FR"),
  def("frame_world", "country", "Montevideo 1930", "rare", "Montevideo, 30 July 1930: Uruguay beat Argentina 4–2 in the first World Cup final, with a laced leather ball."),
  // Home Kit series (12-01): each country's shirt as a thin band, its trim, collar and a match pennant. Copy ×9 in copy/*.
  kit("frame_kit_colombia", "Yellow Tide", "common", "A sea of yellow shirts in the stands, with blue and red at the collar.", "CO"),
  kit("frame_kit_chile", "Andes Star", "common", "Red shirt, blue shorts and the flag's lone star: Copa América champions in 2015 and 2016.", "CL"),
  kit("frame_kit_mexico", "Tricolour Green", "common", "Green shirt, white and red trim: the three colours behind the name El Tri.", "MX"),
  kit("frame_kit_turkey", "Crescent Red", "common", "Red and white, crescent and star: the colours of the 2002 World Cup bronze.", "TR"),
  kit("frame_kit_peru", "The Sash", "rare", "A white shirt with one red sash from shoulder to hip: Peru's stripe, worn for generations.", "PE"),
  kit("frame_kit_uruguay", "Celeste", "rare", "Sky blue with four stars: two World Cups and two Olympic golds.", "UY"),
  kit("frame_kit_italy", "Savoy Blue", "common", "The azure of the old royal house, with tricolour piping: four World Cups.", "IT"),
  kit("frame_kit_portugal", "Red & Green", "common", "Deep red with a green trim and a gold line: European champions in 2016.", "PT"),
  kit("frame_kit_spain", "Red & Gold", "common", "Red with gold trim: four European titles and one World Cup star.", "ES"),
  kit("frame_kit_brazil", "Canary Yellow", "rare", "The yellow shirt with the green collar, worn since 1954 and five times world champion.", "BR"),
  kit("frame_kit_georgia", "Tbilisi White", "epic", "White shirts and red trim: the colours Georgia took to its first Euro, in 2024.", "GE"),
  kit("frame_kit_argentina", "Sky & White", "epic", "Sky blue and white stripes and three stars: 1978, 1986 and 2022.", "AR"),
  def("frame_club_stripes", "club", "Club Stripes", "common", "Your club's two colours in stripes, no crest."),
  def("frame_club_hoops", "club", "Club Hoops", "common", "Your club's two colours in hoops, no crest."),
  def("frame_club_halves", "club", "Club Halves", "common", "Your club's two colours in halves, no crest."),
];

export const STORE_FRAME_BY_ID = Object.fromEntries(STORE_FRAMES.map((f) => [f.id, f])) as Record<StoreFrameId, StoreFrameDef>;

export const RARITY_LABEL: Record<FrameRarity, string> = { starter: "Starter", common: "Common", rare: "Rare", epic: "Epic", legendary: "Legendary" };
export const RARITY_TEXT: Record<FrameRarity, string> = {
  starter: "text-white/60",
  common: "text-brand-slate-light",
  rare: "text-brand-blue-light",
  epic: "text-brand-purple",
  legendary: "text-brand-yellow",
};
export const RARITY_BG: Record<FrameRarity, string> = {
  starter: "bg-white/60",
  common: "bg-brand-slate-light",
  rare: "bg-brand-blue-light",
  epic: "bg-brand-purple",
  legendary: "bg-brand-yellow",
};

/** The ranked ladder, low to high (the season-end frame art is the tier's own card). */
export const TIERS = [
  "Academy",
  "Youth Prospect",
  "Reserve",
  "Bench",
  "Rotation",
  "Starting11",
  "Key Player",
  "Captain",
  "World-Class",
  "Legend",
  "GOAT",
] as const;

export type Tier = (typeof TIERS)[number];

export const tierLabel = (tier: Tier) => (tier === "Starting11" ? "Starting 11" : tier);

/** The metal edge of a season frame: bronze for the lower ladder, silver for the middle, gold at the top. */
export type Metal = "bronze" | "silver" | "gold";
export function seasonMetal(tier: Tier): Metal {
  const i = TIERS.indexOf(tier);
  return i >= 8 ? "gold" : i >= 4 ? "silver" : "bronze";
}

export type TitleKind = "prestige" | "fun";
export interface PlayerTitleValue {
  kind: TitleKind;
  text: string;
}

/** Titles are earned only (owner 2026-11-30): a few examples for the prototype; the catalogue is the backend's 55. */
export const PRESTIGE_TITLES = [
  { text: "Hat-Trick Hero", from: "Classic · Hat-Trick Hero" },
  { text: "Party Starter", from: "Classic · Multiplayer Master" },
  { text: "Weekend Champion", from: "Weekend League 1st" },
  { text: "Weekend Podium", from: "Weekend League 2nd / 3rd" },
  { text: "Season 1 Champion", from: "World Cup 1st" },
  { text: "No.1 · Georgia · S2", from: "Season board 1st" },
  { text: "Perfectionist", from: "Perfect Match silver" },
  { text: "Never Over", from: "Comeback silver" },
  { text: "History Specialist", from: "Specialist silver" },
  { text: "On Fire", from: "On Fire silver" },
  { text: "Unstoppable", from: "On Fire gold" },
] as const;

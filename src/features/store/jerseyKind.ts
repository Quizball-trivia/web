/** Whose shirt a jersey of the Store is: a country's, one made for fun, or (every other one) a club's. */
export type JerseyKind = "clubs" | "countries" | "other";

const COUNTRIES = "argentina brazil chile colombia croatia england france georgia germany greece india italy japan mexico morocco netherlands nigeria northern_ireland peru portugal scotland spain turkey uruguay usa wales".split(" ");
const OTHER = new Set(["mimino", "retro_keeper", "neon_training", "street_football", "gold_champion"].map((id) => `jersey_${id}`));

export function jerseyKind(partId: string): JerseyKind {
  if (OTHER.has(partId)) return "other";
  return COUNTRIES.some((country) => partId === `jersey_${country}` || partId.startsWith(`jersey_${country}_`)) ? "countries" : "clubs";
}

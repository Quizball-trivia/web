/** The 18 clubs of the 2026-27 Süper Lig: names and two colours, no crests. Changes once a year, in August. */
export interface ToyClub { id: string; name: string; short: string; a: string; b: string }
const club = (id: string, name: string, short: string, a: string, b: string): ToyClub => ({ id, name, short, a, b });
export const CLUBS: readonly ToyClub[] = [
  club("alanyaspor", "Alanyaspor", "ALN", "#f47b20", "#0e7a3c"),
  club("amed", "Amed", "AMD", "#0f8f45", "#d8232a"),
  club("basaksehir", "Başakşehir", "BŞK", "#1b2d5b", "#f26a21"),
  club("besiktas", "Beşiktaş", "BJK", "#16181c", "#f4f5f7"),
  club("corum", "Çorum", "ÇOR", "#c8202f", "#16181c"),
  club("erzurumspor", "Erzurumspor", "ERZ", "#1c6fc4", "#f4f5f7"),
  club("eyupspor", "Eyüpspor", "EYP", "#5c2d91", "#ffd21f"),
  club("fenerbahce", "Fenerbahçe", "FB", "#0b2a6b", "#ffd800"),
  club("galatasaray", "Galatasaray", "GS", "#a90432", "#fdb912"),
  club("gaziantep", "Gaziantep", "GFK", "#d8232a", "#16181c"),
  club("genclerbirligi", "Gençlerbirliği", "GB", "#d8232a", "#16181c"),
  club("goztepe", "Göztepe", "GÖZ", "#f9c80e", "#c8202f"),
  club("kasimpasa", "Kasımpaşa", "KSM", "#17325f", "#f4f5f7"),
  club("kocaelispor", "Kocaelispor", "KOC", "#0c7a3d", "#16181c"),
  club("konyaspor", "Konyaspor", "KON", "#0f8f45", "#f4f5f7"),
  club("rizespor", "Rizespor", "RİZ", "#0f8f45", "#2367c9"),
  club("samsunspor", "Samsunspor", "SAM", "#d8232a", "#f4f5f7"),
  club("trabzonspor", "Trabzonspor", "TS", "#7a1f3d", "#4aa3d8"),
];
export const clubOf = (id: string): ToyClub => CLUBS.find((one) => one.id === id) ?? CLUBS[0]!;
const BIG = ["galatasaray", "fenerbahce", "besiktas", "trabzonspor"] as const;

const pick = <T,>(from: readonly T[], random: () => number): T => from[Math.floor(random() * from.length)]!;
/** Two different clubs for somebody's first visit: a derby. */
export function firstPair(random: () => number = Math.random): [string, string] {
  const one = pick(BIG, random);
  return [one, pick(BIG.filter((id) => id !== one), random)];
}
/** The cup's rivals: three from the whole league, and a big one in the final. */
export function dealCup(mine: string, rounds: number, random: () => number = Math.random): string[] {
  const last = pick(BIG.filter((id) => id !== mine), random), rivals: string[] = [];
  while (rivals.length < rounds - 1) {
    const one = pick(CLUBS, random).id;
    if (one !== mine && one !== last && !rivals.includes(one)) rivals.push(one);
  }
  return [...rivals, last];
}

/** Six heads for eighteen clubs; the two on the pitch never have the same. */
export const FACES = ["kid", "uncle", "granny", "girl", "beard", "curly"] as const;
export type Face = (typeof FACES)[number];
export function facesOf(left: string, right: string): { left: Face; right: Face } {
  const at = (id: string) => CLUBS.findIndex((one) => one.id === id) % FACES.length;
  const a = at(left), b = at(right);
  return { left: FACES[a]!, right: FACES[a === b ? (b + 1) % FACES.length : b]! };
}

/**
 * Invented stickers for the pack-opening prototype. Placeholder names and flat pictures only: no real player, club or
 * moment may appear here (the repository is public; real stickers live in the database).
 */

export type ArtKind = "moment" | "stadium" | "legend" | "crowd" | "trophy" | "goal";
export type Finish = "base" | "shiny" | "extra";

export interface PackSticker {
  code: string;
  name: string;
  page: string;
  art: ArtKind;
  accent: string;
  finish: Finish;
  isNew: boolean;
  /** The real picture, when the sticker has one (else the flat drawing for `art`). */
  img?: string | null;
}

type PoolSticker = Omit<PackSticker, "isNew">;

const POOL: readonly PoolSticker[] = [
  { code: "GEO 05", name: "Famous moment", page: "Georgia", art: "moment", accent: "#D93A3A", finish: "shiny" },
  { code: "GEO 02", name: "Stadium", page: "Georgia", art: "stadium", accent: "#D93A3A", finish: "base" },
  { code: "BRA 11", name: "Legend", page: "Brazil", art: "legend", accent: "#E8B923", finish: "base" },
  { code: "BRA 05", name: "The crowd", page: "Brazil", art: "crowd", accent: "#2E9E5B", finish: "shiny" },
  { code: "WLD 02", name: "Late winner", page: "World", art: "goal", accent: "#1CB0F6", finish: "base" },
  { code: "WLD 05", name: "Cup lift", page: "World", art: "trophy", accent: "#1CB0F6", finish: "shiny" },
  { code: "TUR 07", name: "Derby night", page: "Turkey", art: "crowd", accent: "#C8312E", finish: "base" },
  { code: "ESP 03", name: "Legend", page: "Spain", art: "legend", accent: "#E0A81E", finish: "base" },
  { code: "MEX 08", name: "Stadium", page: "Mexico", art: "stadium", accent: "#2E8B57", finish: "base" },
  { code: "ARG 04", name: "Famous moment", page: "Argentina", art: "moment", accent: "#6CB4E8", finish: "base" },
  { code: "GRE 06", name: "Late winner", page: "Greece", art: "goal", accent: "#3C7DD9", finish: "base" },
  { code: "FRA 09", name: "Cup lift", page: "France", art: "trophy", accent: "#3D5BD9", finish: "base" },
];

const EXTRA: PoolSticker = { code: "WLD 05", name: "Cup lift", page: "Extra · Gold", art: "trophy", accent: "#C99A1E", finish: "extra" };

function rng(seed: number) {
  let a = seed * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Five different stickers, a different mix each run. Every prototype pack carries one shiny so the sheen can be judged
 * (in the real draw a shiny is as likely as any base sticker).
 */
export function makePack(run: number, { extra, allSpares }: { extra: boolean; allSpares: boolean }): PackSticker[] {
  const rand = rng(run + 7);
  const shuffled = [...POOL].sort(() => rand() - 0.5);
  const shiny = shuffled.find((s) => s.finish === "shiny")!;
  const picked = [shiny, ...shuffled.filter((s) => s !== shiny).slice(0, 4)].sort(() => rand() - 0.5);
  const fresh = 2 + Math.floor(rand() * 3);
  const freshIdx = new Set([...picked.keys()].sort(() => rand() - 0.5).slice(0, fresh));
  const pack: PackSticker[] = picked.map((s, i) => ({ ...s, isNew: !allSpares && freshIdx.has(i) }));
  // An Extra is always one the player doesn't have yet (PANINI-SYSTEM §5.3).
  if (extra) pack.push({ ...EXTRA, isNew: true });
  return pack;
}

export function summarize(pack: readonly PackSticker[]) {
  const extra = pack.filter((s) => s.finish === "extra").length;
  const fresh = pack.filter((s) => s.isNew && s.finish !== "extra").length;
  const spares = pack.filter((s) => !s.isNew).length;
  return { fresh, spares, extra };
}

/** Fake local album state for the prototype: owned stickers, Extras, points and the scripted demo packs. */

import type { Finish, PaniniData, PaniniPage, PaniniSticker } from "./data";

export interface Entry {
  sticker: PaniniSticker;
  page: PaniniPage;
}

export interface AlbumState {
  owned: string[];
  extras: string[];
  points: number;
  spares: string[];
  featured: string;
  /** The finish the player chose to show (an owned Extra can be shown gold, or not). */
  featuredFinish: Finish;
  packsOpened: number;
}

export type PackKind = "new" | "double" | "swap" | "extra";

export interface PackCard {
  entry: Entry;
  kind: PackKind;
  finish: Finish;
}

export const PICK_COST = 5;
export const PACK_SIZE = 5;
export const BANKED_PACKS = 3;

export const initialAlbum = (d: PaniniData): AlbumState => ({ owned: d.demo.owned, extras: [], points: d.demo.points, spares: [], featured: d.demo.featured, featuredFinish: "shiny", packsOpened: 0 });

export function entriesOf(d: PaniniData): Entry[] {
  return d.pages.flatMap((page) => page.stickers.map((sticker) => ({ sticker, page })));
}

/** Small seeded generator so every demo run (and every screenshot) draws the same packs. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(list: T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const hasArt = (e: Entry) => !!e.sticker.art && Object.keys(e.sticker.art).length > 0;
/** Stickers with art first, so the demo shows pictures where there are any. */
const artFirst = (list: Entry[], rand: () => number) => shuffle(list, rand).sort((a, b) => Number(hasArt(b)) - Number(hasArt(a)));

const card = (entry: Entry, kind: PackKind): PackCard => ({ entry, kind, finish: entry.sticker.rarity });

/** Never more than one swap: "if none of the 5 is new, one of them is swapped for one you're missing". */
function swapIfNoneNew(cards: PackCard[], missing: Entry[]): PackCard[] {
  if (cards.some((c) => c.kind === "new") || !missing.length) return cards;
  const taken = new Set(cards.map((c) => c.entry.sticker.num));
  const pick = missing.find((m) => !taken.has(m.sticker.num));
  return pick ? [...cards.slice(0, -1), card(pick, "swap")] : cards;
}

/**
 * Pack 1: three new and two doubles. Pack 2: five doubles, so the swap rule shows. Pack 3: a bonus 6th Extra · Gold.
 * Later packs: five different stickers, all equally likely, with the same swap rule.
 */
export function drawPack(all: Entry[], state: AlbumState, home: string): PackCard[] {
  const rand = rng(17 + state.packsOpened * 101);
  const owned = new Set(state.owned);
  const missing = artFirst(all.filter((e) => !owned.has(e.sticker.num)), rand);
  const have = artFirst(all.filter((e) => owned.has(e.sticker.num)), rand);
  // The best reveal goes last: a new shiny with art.
  const score = (c: PackCard) => Number(c.finish !== "base") + Number(c.kind === "new") + Number(hasArt(c.entry));
  const shinyLast = (cards: PackCard[]) => [...cards].sort((a, b) => score(a) - score(b));

  if (state.packsOpened === 0) {
    const fresh = missing.slice(0, 3).map((e) => card(e, "new"));
    const doubles = have.slice(0, 2).map((e) => card(e, "double"));
    return shinyLast([fresh[0], doubles[0], fresh[1], doubles[1], fresh[2]].filter(Boolean));
  }
  if (state.packsOpened === 1) {
    return swapIfNoneNew(have.slice(0, PACK_SIZE).map((e) => card(e, "double")), missing);
  }
  const five = shuffle(all, rand).slice(0, PACK_SIZE).map((e) => card(e, owned.has(e.sticker.num) ? "double" : "new"));
  const cards = swapIfNoneNew(five, missing);
  if (state.packsOpened === 2) {
    const gotExtra = new Set(state.extras);
    const shinies = artFirst(all.filter((e) => e.sticker.rarity === "shiny" && !gotExtra.has(e.sticker.num)), rand);
    const bonus = shinies.find((e) => e.page.code === home) ?? shinies[0];
    if (bonus) return [...cards, { entry: bonus, kind: "extra", finish: "extra" }];
  }
  return cards;
}

/** What revealing one card does to the album. */
export function applyCard(state: AlbumState, c: PackCard): AlbumState {
  const num = c.entry.sticker.num;
  switch (c.kind) {
    case "new":
    case "swap":
      return state.owned.includes(num) ? state : { ...state, owned: [...state.owned, num] };
    case "double":
      return { ...state, points: state.points + 1, spares: [...state.spares, num] };
    case "extra":
      return state.extras.includes(num) ? state : { ...state, extras: [...state.extras, num] };
  }
}

export function pickMissing(state: AlbumState, num: string): AlbumState {
  if (state.points < PICK_COST || state.owned.includes(num)) return state;
  return { ...state, owned: [...state.owned, num], points: state.points - PICK_COST };
}

"use client";

import { useSyncExternalStore } from "react";

import { SEASON_3_ENABLED } from "@/lib/config";
import { setBallStyle, useBallStyle, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { MATCHDAY_MIX, TIFOS } from "@/features/zone-match/zoneMatch.tifos";
import { bag } from "./helplineBag";
import { useZoneLocker } from "@/features/zone-match/api/zoneItems";
import { celebrationFor, tifoFor } from "@/features/locker-games/shuffle";

/* Season 3: the account's locker lives on the server (zone-match/api/zoneItems, play-redesign quizMatchItems); this
   browser locker is the dev pages' prototype. Prototype locker: the Quiz Match cosmetics you own (goal celebrations, ball skins) and the one celebration you
   equipped, kept in this browser and paid for with the helpline bag's test coins. The equipped ball is the 3D
   ball store (zoneMatch.ballSkin), so the match, the 2D balls and the dev pickers all read one place. Replace with the
   backend's products together with helplines. Prices: docs/season3/research/BALL-SKINS.md. */

export type Rarity = "free" | "starter" | "common" | "rare" | "epic" | "legendary";

export const RARITY_PRICE: Record<Rarity, number> = { free: 0, starter: 600, common: 1500, rare: 3000, epic: 5000, legendary: 8000 };
/** Starter is plain chalk white: a step up from Free's grey, clearly below Common's blue. */
export const RARITY_COLOR: Record<Rarity, string> = { free: "#9aa4b2", starter: "#E6EAF0", common: "#5cc8ff", rare: "#2fd27a", epic: "#c084fc", legendary: "#FFC93C" };

export interface CosmeticItem<Id extends string = string> {
  id: Id;
  /** English product name; the other languages' are in cosmeticNames.ts. */
  name: string;
  rarity: Rarity;
  /** Earned (or inside a cash product), never sold for coins: shown in the slot's Earn row until owned. */
  earned?: boolean;
}

/** Goal celebrations (zoneMatch.celebrations ids). Left out on purpose: the taunts (arms folded, shush). */
export const CELEBRATION_ITEMS: CosmeticItem[] = [
  { id: "classic", name: "Classic Jump", rarity: "free" },
  { id: "heart", name: "Heart Hands", rarity: "common" },
  { id: "aeroplane", name: "Aeroplane", rarity: "common" },
  { id: "shaka", name: "Hang Loose", rarity: "common" },
  { id: "phone", name: "Phone Call", rarity: "common" },
  { id: "robot", name: "The Robot", rarity: "common" },
  { id: "samba", name: "Samba Steps", rarity: "rare" },
  { id: "dab", name: "Double Dab", rarity: "rare" },
  { id: "zen", name: "Zen Kneel", rarity: "rare" },
  { id: "cradle", name: "Cradle Rock", rarity: "rare" },
  { id: "ear", name: "Cupped Ear", rarity: "rare" },
  { id: "sky", name: "To the Sky", rarity: "epic" },
  { id: "archer", name: "The Archer", rarity: "epic" },
  { id: "siu", name: "Leap and Spin", rarity: "legendary" },
  // Owner 12-02: earn-only, never sold (100 ranked wins in Season 3): the Celebrations Earn row until owned.
  { id: "cornerflag", name: "Corner Flag", rarity: "legendary", earned: true },
];

/** Ball skins (zoneMatch.ballSkin designs). Neutral names: no makers, trade names or tournament marks. */
export const BALL_ITEMS: CosmeticItem<BallStyle>[] = [
  { id: "classic", name: "Classic", rarity: "free" },
  { id: "classicred", name: "Classic Red", rarity: "starter" },
  { id: "classicblue", name: "Classic Blue", rarity: "starter" },
  { id: "classicgreen", name: "Classic Green", rarity: "starter" },
  { id: "classicblack", name: "Classic Black", rarity: "starter" },
  { id: "quizball", name: "Quizball", rarity: "common" },
  { id: "winter", name: "Hi-Vis Winter", rarity: "common" },
  { id: "pixels18", name: "Pixels '18", rarity: "common" },
  { id: "white74", name: "All White '74", rarity: "common" },
  { id: "streaks16", name: "Streaks '16", rarity: "common" },
  { id: "silverstream00", name: "Silver Triads '00", rarity: "common" },
  { id: "triads78", name: "Triangles '78", rarity: "rare" },
  { id: "aztec86", name: "Mosaic '86", rarity: "rare" },
  { id: "lions90", name: "Medallions '90", rarity: "rare" },
  { id: "tricolour98", name: "Three Colours '98", rarity: "rare" },
  { id: "propeller06", name: "Propeller '06", rarity: "rare" },
  { id: "triangles10", name: "Eleven Stripes '10", rarity: "rare" },
  { id: "ribbons14", name: "Pinwheel '14", rarity: "rare" },
  { id: "waves22", name: "Waves '22", rarity: "rare" },
  { id: "flow26", name: "Flow '26", rarity: "rare" },
  { id: "snoworange", name: "Snow Orange", rarity: "rare" },
  { id: "orbits94", name: "Orbits '94", rarity: "rare" },
  { id: "silversweep04", name: "Silver Sweep '04", rarity: "rare" },
  { id: "dots08", name: "Dots '08", rarity: "rare" },
  { id: "brushstrokes12", name: "Brushstrokes '12", rarity: "rare" },
  { id: "lines20", name: "Lines '20", rarity: "rare" },
  { id: "wings24", name: "Wings '24", rarity: "rare" },
  { id: "leather", name: "Laced Leather", rarity: "epic" },
  { id: "zigzag54", name: "Zigzag '54", rarity: "epic" },
  { id: "amber66", name: "Amber Panels '66", rarity: "epic" },
  { id: "flame02", name: "Flame '02", rarity: "epic" },
  { id: "goldribbons14", name: "Gold Pinwheel '14", rarity: "epic" },
  { id: "redpixels18", name: "Red Pixels '18", rarity: "epic" },
  { id: "starfinal", name: "Star Night", rarity: "epic" },
  { id: "redstars08", name: "Red Stars '08", rarity: "epic" },
  { id: "laceup30", name: "Lace-Up '30", rarity: "epic" },
  { id: "goldfinal06", name: "Gold Final '06", rarity: "legendary" },
  { id: "goldfinal10", name: "Gold Stripes '10", rarity: "legendary" },
  { id: "goldwaves22", name: "Gold Waves '22", rarity: "legendary" },
  { id: "goldflow26", name: "Gold Flow '26", rarity: "legendary" },
  { id: "silverstars11", name: "Silver Stars '11", rarity: "legendary" },
  { id: "explorer", name: "Explorer Ball", rarity: "rare", earned: true },
  { id: "perfect", name: "Perfect Ball", rarity: "legendary", earned: true },
  { id: "season3", name: "Season 3 Ball", rarity: "legendary", earned: true },
];

/** Tifos (zoneMatch.tifos): today's crowd scenes under neutral names; Matchday Mix (random, as before) is free. */
export const TIFO_ITEMS: CosmeticItem[] = TIFOS.map(({ id, name, rarity }) => ({ id, name, rarity }));

export type CosmeticKind = "ball" | "celebration" | "tifo";

export interface CosmeticBundle {
  id: string;
  name: string;
  kind: CosmeticKind;
  items: string[];
}

/** Fixed contents. You pay for the ones you don't own yet, at the bundle's discount. */
export const BUNDLE_DISCOUNT = 0.25;
export const BUNDLES: CosmeticBundle[] = [
  { id: "worldClassics", name: "World Classics", kind: "ball", items: ["triads78", "aztec86", "tricolour98", "ribbons14"] },
  { id: "vintageClassics", name: "Vintage Classics", kind: "ball", items: ["leather", "zigzag54", "amber66", "white74"] },
  { id: "partyMoves", name: "Party Moves", kind: "celebration", items: ["heart", "aeroplane", "shaka"] },
];

const itemsOf = (kind: CosmeticKind): CosmeticItem[] => (kind === "ball" ? BALL_ITEMS : kind === "tifo" ? TIFO_ITEMS : CELEBRATION_ITEMS);
export const findItem = (kind: CosmeticKind, id: string) => itemsOf(kind).find((i) => i.id === id);
export const itemPrice = (item: CosmeticItem) => RARITY_PRICE[item.rarity];

interface LockerState {
  balls: string[];
  celebrations: string[];
  /** The equipped celebration (the ball's lives in zoneMatch.ballSkin). */
  celebration: string;
  tifos: string[];
  tifo: string;
}

const KEY = "qb.proto.locker.v1";
const START: LockerState = { balls: [], celebrations: [], celebration: "classic", tifos: [], tifo: MATCHDAY_MIX };

let state: LockerState = START;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<LockerState>;
    state = {
      balls: Array.isArray(parsed.balls) ? parsed.balls : [],
      celebrations: Array.isArray(parsed.celebrations) ? parsed.celebrations : [],
      celebration: typeof parsed.celebration === "string" ? parsed.celebration : "classic",
      tifos: Array.isArray(parsed.tifos) ? parsed.tifos : [],
      tifo: typeof parsed.tifo === "string" ? parsed.tifo : MATCHDAY_MIX,
    };
  } catch {
    // Private mode or blocked storage: the locker lives in memory only.
  }
}

function commit(next: LockerState) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Memory only.
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    loaded = false;
    load();
    fn();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

function snapshot() {
  load();
  return state;
}

/** Before a change: re-read storage, so a purchase made in another tab (missed while unsubscribed) isn't overwritten. */
function fresh() {
  loaded = false;
  load();
}

const listOf = (s: LockerState, kind: CosmeticKind) => (kind === "ball" ? s.balls : kind === "tifo" ? s.tifos : s.celebrations);
const listKey = (kind: CosmeticKind) => (kind === "ball" ? "balls" : kind === "tifo" ? "tifos" : "celebrations") as "balls" | "tifos" | "celebrations";
export const ownsIn = (s: LockerState, kind: CosmeticKind, id: string) => findItem(kind, id)?.rarity === "free" || listOf(s, kind).includes(id);

/** What a bundle costs you now: the items you don't own yet, less the bundle discount (0 = you own them all). */
export function bundlePrice(s: LockerState, bundle: CosmeticBundle): { price: number; worth: number; missing: number } {
  const missing = bundle.items.map((id) => findItem(bundle.kind, id)!).filter((item) => !ownsIn(s, bundle.kind, item.id));
  const worth = missing.reduce((sum, item) => sum + itemPrice(item), 0);
  return { price: Math.round((worth * (1 - BUNDLE_DISCOUNT)) / 100) * 100, worth, missing: missing.length };
}

export interface Locker extends LockerState {
  owns: (kind: CosmeticKind, id: string) => boolean;
  /** The ball you play with (the equipped design; a dev picker can set one that isn't sold or owned). */
  ball: BallStyle;
}

export function useLocker(): Locker {
  const s = useSyncExternalStore(subscribe, snapshot, () => START);
  const style = useBallStyle();
  return {
    ...s,
    owns: (kind, id) => ownsIn(s, kind, id),
    ball: style,
    celebration: ownsIn(s, "celebration", s.celebration) ? s.celebration : "classic",
    tifo: ownsIn(s, "tifo", s.tifo) ? s.tifo : MATCHDAY_MIX,
  };
}

export const locker = {
  buy(kind: CosmeticKind, id: string): boolean {
    fresh();
    const item = findItem(kind, id);
    if (!item || ownsIn(state, kind, id) || !bag.spend(itemPrice(item))) return false;
    commit({ ...state, [listKey(kind)]: [...listOf(state, kind), id] });
    return true;
  },
  buyBundle(bundle: CosmeticBundle): boolean {
    fresh();
    const { price, missing } = bundlePrice(state, bundle);
    if (!missing || !bag.spend(price)) return false;
    const add = bundle.items.filter((id) => !ownsIn(state, bundle.kind, id));
    commit({ ...state, [listKey(bundle.kind)]: [...listOf(state, bundle.kind), ...add] });
    return true;
  },
  equip(kind: CosmeticKind, id: string): boolean {
    fresh();
    if (!ownsIn(state, kind, id)) return false;
    if (kind === "ball") setBallStyle(id as BallStyle);
    else if (kind === "tifo") commit({ ...state, tifo: id });
    else commit({ ...state, celebration: id });
    return true;
  },
  reset() {
    commit({ ...START });
    setBallStyle("classic");
  },
};

/**
 * Your celebration for a match (Season 3, owner 12-08): one you bought, picked at random for the match (`seed`); none
 * bought, or a guest: the free default set (goals take turns through it). Off Season 3, null. In a v5 match the server
 * picks and sends both seats'; this is the fallback outside one.
 */
export function useEquippedCelebration(seed = 0): string | null {
  const { celebrations } = useLocker();
  const { signedIn, locker: server } = useZoneLocker();
  if (!SEASON_3_ENABLED) return null;
  if (!signedIn) return "classic";
  return celebrationFor(server ? server.owned.celebration : celebrations, seed);
}

/**
 * Your tifo for a match (Season 3, owner 12-08): one you bought, picked at random (`seed`); Matchday Mix (today's
 * random kick-off tifo) when you have none. Off Season 3, null. In a v5 match the server picks and sends both seats'.
 */
export function useEquippedTifo(seed = 0): string | null {
  const { tifos } = useLocker();
  const { signedIn, locker: server } = useZoneLocker();
  if (!SEASON_3_ENABLED) return null;
  if (!signedIn) return MATCHDAY_MIX;
  return tifoFor(server ? server.owned.tifo : tifos, seed) ?? MATCHDAY_MIX;
}

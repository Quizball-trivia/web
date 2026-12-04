import type { MessageKey } from "@/lib/i18n/messages";

/**
 * Profile card animations: ball tricks your full-body figure plays on your profile card (Season 3), keyframed on the
 * Quiz Match rig in moves.ts. Ids are the store slugs' and stay as they were when the moves were reworked (the names
 * changed: "nod" is the Drag-Back, "somersault" the Bicycle Kick…). The free default is owned by everyone and is not a
 * product; the rest are store products `card_anim_<id in snake case>` (backend migration
 * 20261128150000_card_animations.sql), metadata { game: "profile", slot: "card_animation", itemId: <id> }.
 */

export type CardAnimationRarity = "free" | "common" | "rare" | "epic" | "legendary";

export const CARD_ANIMATION_IDS = [
  "idle-bounce",
  "nod",
  "keepy-ups",
  "big-wave",
  "groove",
  "header-juggle",
  "flex",
  "headphones",
  "finger-spin",
  "rainbow-flick",
  "somersault",
  "trophy-polish",
  "rainbow-header",
  "golden-juggle",
  "knee-juggle",
  "laces-stall",
  "chest-trap",
  "rabona-lift",
  "shoulder-roll",
  "scorpion-kick",
] as const;

export type CardAnimationId = (typeof CARD_ANIMATION_IDS)[number];

export const CARD_ANIMATION_FREE_DEFAULT: CardAnimationId = "idle-bounce";

export interface CardAnimationDef {
  id: CardAnimationId;
  rarity: CardAnimationRarity;
  /** Fallback list price (the store's product price wins); 0 for the free default and earned moves. */
  price: number;
  /** Earned only (ITEM-RARITY): never sold, listed in the store's Earn row. */
  earned?: boolean;
}

export const CARD_ANIMATIONS: readonly CardAnimationDef[] = [
  { id: "idle-bounce", rarity: "free", price: 0 },
  { id: "nod", rarity: "common", price: 1500 },
  { id: "keepy-ups", rarity: "common", price: 1500 },
  { id: "big-wave", rarity: "common", price: 1500 },
  { id: "groove", rarity: "rare", price: 3000 },
  { id: "header-juggle", rarity: "rare", price: 3000 },
  { id: "flex", rarity: "rare", price: 3000 },
  { id: "headphones", rarity: "epic", price: 5000 },
  { id: "finger-spin", rarity: "epic", price: 5000 },
  { id: "rainbow-flick", rarity: "legendary", price: 8000 },
  { id: "somersault", rarity: "legendary", price: 8000 },
  { id: "trophy-polish", rarity: "epic", price: 0, earned: true },
  { id: "rainbow-header", rarity: "rare", price: 0, earned: true },
  { id: "golden-juggle", rarity: "epic", price: 0, earned: true },
  { id: "knee-juggle", rarity: "common", price: 1500 },
  { id: "laces-stall", rarity: "common", price: 1500 },
  { id: "chest-trap", rarity: "rare", price: 3000 },
  { id: "rabona-lift", rarity: "rare", price: 3000 },
  { id: "shoulder-roll", rarity: "epic", price: 5000 },
  { id: "scorpion-kick", rarity: "legendary", price: 8000 },
];

const BY_ID = new Map(CARD_ANIMATIONS.map((def) => [def.id, def]));

export function cardAnimation(id: string | null | undefined): CardAnimationDef | null {
  return (id && BY_ID.get(id as CardAnimationId)) || null;
}

export const isCardAnimationId = (id: unknown): id is CardAnimationId => typeof id === "string" && BY_ID.has(id as CardAnimationId);

/**
 * Season Road card moves: earned, never sold, and their own items (owned, equipped and picked under these ids). Only
 * playback borrows an existing trick (`playedCardAnimation`); names come from the Road's copy.
 */
export const EARNED_CARD_MOVES = {
  "road-card-move": { plays: "rainbow-header", rarity: "rare" },
  "road-card-move-gold": { plays: "golden-juggle", rarity: "epic" },
} as const satisfies Record<string, { plays: CardAnimationId; rarity: CardAnimationRarity }>;
export type EarnedCardMoveId = keyof typeof EARNED_CARD_MOVES;
export const EARNED_CARD_MOVE_IDS = Object.keys(EARNED_CARD_MOVES) as EarnedCardMoveId[];
export const isEarnedCardMove = (id: unknown): id is EarnedCardMoveId => typeof id === "string" && Object.hasOwn(EARNED_CARD_MOVES, id);

/** Any card move a locker can hold: a catalogue animation or an earned Road move. */
export type CardMoveId = CardAnimationId | EarnedCardMoveId;
export const isCardMoveId = (id: unknown): id is CardMoveId => isCardAnimationId(id) || isEarnedCardMove(id);
export const cardMoveRarity = (id: CardMoveId): CardAnimationRarity => (isEarnedCardMove(id) ? EARNED_CARD_MOVES[id].rarity : BY_ID.get(id)!.rarity);

/** The trick a move plays on screen, or null when this build doesn't know it. */
export const playedCardAnimation = (id: unknown): CardAnimationId | null =>
  isCardAnimationId(id) ? id : isEarnedCardMove(id) ? EARNED_CARD_MOVES[id].plays : null;

/** Store product slug of an animation. */
export const cardAnimationSlug = (id: CardAnimationId) => `card_anim_${id.replaceAll("-", "_")}`;

export const CARD_ANIMATION_BUNDLE_SLUG = "card_anim_bundle_ball_skills";
export const CARD_ANIMATION_BUNDLE_ITEMS: readonly CardAnimationId[] = ["keepy-ups", "header-juggle", "finger-spin", "rainbow-flick"];

export const CARD_ANIMATION_NAME_KEY: Record<CardAnimationId, MessageKey> = {
  "idle-bounce": "cardAnimations.names.idleBounce",
  nod: "cardAnimations.names.nod",
  "keepy-ups": "cardAnimations.names.keepyUps",
  "big-wave": "cardAnimations.names.bigWave",
  groove: "cardAnimations.names.groove",
  "header-juggle": "cardAnimations.names.headerJuggle",
  flex: "cardAnimations.names.flex",
  headphones: "cardAnimations.names.headphones",
  "finger-spin": "cardAnimations.names.fingerSpin",
  "rainbow-flick": "cardAnimations.names.rainbowFlick",
  somersault: "cardAnimations.names.somersault",
  "trophy-polish": "cardAnimations.names.trophyPolish",
  "rainbow-header": "cardAnimations.names.rainbowHeader",
  "golden-juggle": "cardAnimations.names.goldenJuggle",
  "knee-juggle": "cardAnimations.names.kneeJuggle",
  "laces-stall": "cardAnimations.names.lacesStall",
  "chest-trap": "cardAnimations.names.chestTrap",
  "rabona-lift": "cardAnimations.names.rabonaLift",
  "shoulder-roll": "cardAnimations.names.shoulderRoll",
  "scorpion-kick": "cardAnimations.names.scorpionKick",
};

export const CARD_ANIMATION_RARITY_KEY: Record<CardAnimationRarity, MessageKey> = {
  free: "cardAnimations.rarity.free",
  common: "cardAnimations.rarity.common",
  rare: "cardAnimations.rarity.rare",
  epic: "cardAnimations.rarity.epic",
  legendary: "cardAnimations.rarity.legendary",
};

/** Seconds from one play's start to the next on the profile card (one trick every ~6–10 s, never constant motion). */
export const PROFILE_PLAY_GAP_S: [number, number] = [6, 10];
/** Store previews loop back to back: CardFigure keeps a second of idle between plays whatever this asks. */
export const PREVIEW_PLAY_GAP_S: [number, number] = [0, 0.6];

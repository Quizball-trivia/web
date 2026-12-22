import { ar } from "./ar";
import { de } from "./de";
import { el } from "./el";
import { es } from "./es";
import { fr } from "./fr";
import { id } from "./id";
import { it } from "./it";
import { ka } from "./ka";
import { pt } from "./pt";
import { ru } from "./ru";
import { tr } from "./tr";
import type { GameTexts } from "./types";

/**
 * Every language at once: for the search (a game is found by the name the player knows it under) and the partner and
 * demo pages. Everything else reads the language on screen through useGameTexts, so this must stay out of the app's start.
 */
export const ALL_GAME_TEXTS = { ka, es, tr, ru, pt, de, fr, el, it, id, ar } as const satisfies Record<string, GameTexts>;

export function allTextsOf(slug: string): string[] {
  return Object.values<GameTexts>(ALL_GAME_TEXTS).flatMap((texts) => [texts[slug]?.title ?? "", texts[slug]?.description ?? ""]).filter(Boolean);
}

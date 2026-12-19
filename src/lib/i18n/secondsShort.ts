import type { Locale } from "./locale";

const UNIT: Partial<Record<Locale, string>> = { ar: "ث", ka: "წმ", tr: "sn", ru: "с", pt: "s", de: "s", fr: "s", el: "δ" };

/** A clock's seconds in the player's language ("12 s", "12 с"). */
export const secondsShort = (seconds: number, locale: Locale): string => `${seconds} ${UNIT[locale] ?? "s"}`;

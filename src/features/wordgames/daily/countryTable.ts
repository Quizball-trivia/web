import { countryLabel } from "@/features/leaderboard/boards";
import type { Locale } from "@/lib/i18n/messages";

/** What the server says of a daily's table once countries have days of their own; older servers, and days without them, say nothing. */
export interface CountryTable {
  /** Whose day it is the table of: a country, or "world". */
  country?: string;
  /** A country's table with few people: one line instead of an almost empty list. */
  small?: boolean;
}

const LINES: Record<Locale, { more: string; first: string }> = {
  en: { more: "{country}: you and {n} more", first: "{country}: only you so far" },
  ka: { more: "{country}: შენ და კიდევ {n}", first: "{country}: ჯერჯერობით მხოლოდ შენ" },
  es: { more: "{country}: tú y {n} más", first: "{country}: por ahora solo tú" },
  tr: { more: "{country}: sen ve {n} kişi daha", first: "{country}: şimdilik sadece sen" },
  ru: { more: "{country}: ты и ещё {n}", first: "{country}: пока только ты" },
  pt: { more: "{country}: você e mais {n}", first: "{country}: por enquanto só você" },
  de: { more: "{country}: du und noch {n}", first: "{country}: bisher nur du" },
  id: { more: "{country}: kamu dan {n} lainnya", first: "{country}: sejauh ini baru kamu" },
  ar: { more: "{country}: أنت و{n} غيرك", first: "{country}: أنت فقط حتى الآن" },
  it: { more: "{country}: tu e altri {n}", first: "{country}: per ora solo tu" },
  fr: { more: "{country} : toi et {n} de plus", first: "{country} : toi seulement, pour l’instant" },
  el: { more: "{country}: εσύ και ακόμα {n}", first: "{country}: προς το παρόν μόνο εσύ" },
};

/** Players of many countries who share their days: no country's code, so the browser has no name for them. */
const GROUPS: Record<string, Record<Locale, string>> = {
  arab: {
    en: "Arab countries", ka: "არაბული ქვეყნები", es: "Países árabes", tr: "Arap ülkeleri", ru: "Арабские страны", pt: "Países árabes",
    de: "Arabische Länder", id: "Negara-negara Arab", ar: "الدول العربية", it: "Paesi arabi", fr: "Pays arabes", el: "Αραβικές χώρες",
  },
  latam: {
    en: "Latin America", ka: "ლათინური ამერიკა", es: "Latinoamérica", tr: "Latin Amerika", ru: "Латинская Америка", pt: "América Latina",
    de: "Lateinamerika", id: "Amerika Latin", ar: "أمريكا اللاتينية", it: "America Latina", fr: "Amérique latine", el: "Λατινική Αμερική",
  },
  nord: {
    en: "Nordic countries", ka: "ჩრდილოეთის ქვეყნები", es: "Países nórdicos", tr: "Kuzey ülkeleri", ru: "Страны Северной Европы", pt: "Países nórdicos",
    de: "Nordische Länder", id: "Negara-negara Nordik", ar: "دول الشمال الأوروبي", it: "Paesi nordici", fr: "Pays nordiques", el: "Σκανδιναβικές χώρες",
  },
};

/** The country a table is of, in the player's language; empty for the world's, and for one this page does not know. */
export function tableCountry({ country }: CountryTable, locale: Locale): string {
  if (!country || country === "world") return "";
  if (Object.hasOwn(GROUPS, country)) return GROUPS[country]![locale];
  return /^[a-z]{2}$/.test(country) ? countryLabel(country === "uk" ? "GB" : country, locale) : "";
}

/** The one line of a small table; null when the table is shown as ever. `count`: "12 players" in the game's own words. */
export function smallTableLine(board: CountryTable & { players: number; me: unknown }, locale: Locale, words: { count: (n: number) => string; empty: string }): string | null {
  const country = tableCountry(board, locale);
  if (!board.small || !country) return null;
  if (!board.me) return board.players === 0 ? words.empty : `${country} · ${words.count(board.players)}`;
  const { more, first } = LINES[locale];
  return (board.players > 1 ? more : first).replace("{country}", country).replace("{n}", String(board.players - 1));
}

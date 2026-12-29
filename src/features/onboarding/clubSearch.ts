import { KA_COUNTRIES } from "@/lib/i18n/kaCountries";
import type { Locale } from "@/lib/i18n/locale-config";
import type { Club } from "@/lib/clubs";

/** The order of the names in data/club-names/all; a last text holds the short names people use, split by "|". */
export const NAME_ORDER: readonly Locale[] = ["en", "ka", "es", "tr", "ru", "pt", "de", "fr", "el", "it", "id", "ar"];
/** Club id → its names. An empty name is the same as the English one. The clubs come best known first. */
export type ClubNames = Readonly<Record<string, readonly string[]>>;

/** Intl.DisplayNames has no names for the home nations. */
const HOME_NATIONS: Record<string, Record<Locale, string>> = {
  "GB-ENG": { en: "England", ka: "ინგლისი", es: "Inglaterra", tr: "İngiltere", ru: "Англия", pt: "Inglaterra", de: "England", fr: "Angleterre", el: "Αγγλία", it: "Inghilterra", id: "Inggris", ar: "إنجلترا" },
  "GB-SCT": { en: "Scotland", ka: "შოტლანდია", es: "Escocia", tr: "İskoçya", ru: "Шотландия", pt: "Escócia", de: "Schottland", fr: "Écosse", el: "Σκωτία", it: "Scozia", id: "Skotlandia", ar: "اسكتلندا" },
  "GB-WLS": { en: "Wales", ka: "უელსი", es: "Gales", tr: "Galler", ru: "Уэльс", pt: "País de Gales", de: "Wales", fr: "Pays de Galles", el: "Ουαλία", it: "Galles", id: "Wales", ar: "ويلز" },
};

const regionNames = new Map<string, Intl.DisplayNames | null>();

export function clubCountryName(code: string, locale: Locale): string {
  if (HOME_NATIONS[code]) return HOME_NATIONS[code][locale];
  if (locale === "ka" && KA_COUNTRIES[code]) return KA_COUNTRIES[code];
  if (!regionNames.has(locale)) {
    try {
      regionNames.set(locale, new Intl.DisplayNames([locale, "en"], { type: "region" }));
    } catch {
      regionNames.set(locale, null);
    }
  }
  return regionNames.get(locale)?.of(code) ?? code;
}

const LETTERS: Record<string, string> = { ı: "i", ø: "o", ł: "l", đ: "d", ð: "d", þ: "th", æ: "ae", œ: "oe", ß: "ss", ə: "e", ς: "σ", ة: "ه", ى: "ي" };

/** One spelling for what people type: no accents, capitals, dots or hyphens, in every alphabet. */
export function foldName(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\p{M}.'’ʼ`]/gu, "")
    .replace(/[ıøłđðþæœßəςةى]/g, (letter) => LETTERS[letter])
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function clubName(club: Club, names: ClubNames | null, locale: Locale): string {
  const row = names?.[club.id];
  return row?.[NAME_ORDER.indexOf(locale)] || row?.[0] || club.label;
}

export interface ClubGroup {
  key: string;
  /** Null: the big European clubs. */
  country: string | null;
  clubs: Club[];
}

const BIG_EUROPE = [
  "real-madrid-cf", "fc-barcelona", "manchester-united", "liverpool", "arsenal", "manchester-city", "chelsea", "tottenham-hotspur",
  "fc-bayern-munich", "borussia-dortmund", "juventus", "ac-milan", "inter-milan", "ssc-napoli", "as-roma", "atletico-de-madrid",
  "paris-saint-germain", "olympique-de-marseille", "sl-benfica", "fc-porto", "sporting-cp", "afc-ajax", "galatasaray", "celtic",
];

/** A player's country as the picker writes it: the United Kingdom is three football countries. */
export function homeCodes(country: string | null): string[] {
  if (!country) return [];
  return country === "GB" ? ["GB-ENG", "GB-SCT", "GB-WLS"] : [country];
}

const byFame = (names: ClubNames) => {
  const place = new Map(Object.keys(names).map((id, i) => [id, i]));
  return (a: Club, b: Club) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity) || 0;
};

/** The player's own country, the big European clubs, then every other country by name. */
export function groupClubs(clubs: readonly Club[], names: ClubNames, home: string | null, locale: Locale): ClubGroup[] {
  const countries = new Map<string, Club[]>();
  for (const club of [...clubs].sort(byFame(names))) {
    const code = club.countryCode ?? "";
    countries.set(code, [...(countries.get(code) ?? []), club]);
  }
  const own = ["", ...homeCodes(home)].filter((code) => countries.has(code));
  const big = BIG_EUROPE.map((id) => clubs.find((club) => club.id === id)).filter((club) => club && !own.includes(club.countryCode ?? "")) as Club[];
  const others = [...countries.keys()]
    .filter((code) => !own.includes(code))
    .sort((a, b) => clubCountryName(a, locale).localeCompare(clubCountryName(b, locale), locale));
  const group = (code: string): ClubGroup => ({ key: code || "own", country: code, clubs: countries.get(code)! });
  return [...own.map(group), { key: "big", country: null, clubs: big }, ...others.map(group)].filter((entry) => entry.clubs.length > 0);
}

interface IndexedClub {
  club: Club;
  names: string[];
  words: string;
  country: string;
}

/** The player's own country comes first: "Al-Ahli" is another club in Cairo than in Jeddah. */
export function indexClubs(clubs: readonly Club[], names: ClubNames, home: string | null, locale: Locale): IndexedClub[] {
  const own = homeCodes(home);
  const countries = new Map<string, string>();
  const countryWords = (code: string) => {
    if (!countries.has(code)) countries.set(code, ` ${foldName(clubCountryName(code, locale))} ${foldName(clubCountryName(code, "en"))}`);
    return countries.get(code)!;
  };
  const abroad = (club: Club) => (own.includes(club.countryCode ?? "") ? 0 : 1);
  return [...clubs].sort(byFame(names)).sort((a, b) => abroad(a) - abroad(b)).map((club) => {
    const spelled = [...new Set([club.value, ...(names[club.id] ?? [])].flatMap((name) => name.split("|")).filter(Boolean).map(foldName))];
    return { club, names: spelled, words: ` ${spelled.join(" ")}`, country: club.countryCode ? countryWords(club.countryCode) : "" };
  });
}

/** Best match first: a whole name, a name that starts so, every word in its names, its country, any part of a name. */
export function searchClubs(index: readonly IndexedClub[], query: string): Club[] {
  const needle = foldName(query);
  if (!needle) return [];
  const words = needle.split(" ");
  const glued = needle.replaceAll(" ", "");
  const score = (entry: IndexedClub): number => {
    if (entry.names.includes(needle)) return 0;
    if (entry.names.some((name) => name.startsWith(needle))) return 1;
    if (words.every((word) => entry.words.includes(` ${word}`))) return 2;
    if (entry.country.includes(` ${needle}`)) return 3;
    if (glued.length > 2 && entry.names.some((name) => name.replaceAll(" ", "").includes(glued))) return 4;
    return 5;
  };
  const found: Club[][] = [[], [], [], [], []];
  for (const entry of index) found[score(entry)]?.push(entry.club);
  return found.flat();
}

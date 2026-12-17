import type { Locale } from "@/lib/i18n/locale-config";

/** Routing-only constants: safe for client chrome without downloading the SEO copy catalog. */
export const PUBLIC_GAMES_FOLDER: Record<Locale, string> = {
  en: "football-games",
  ka: "football-games",
  es: "juegos-de-futbol",
  tr: "futbol-oyunlari",
  ru: "futbolnye-igry",
  pt: "jogos-de-futebol",
  de: "fussballspiele",
  it: "giochi-di-calcio",
  id: "game-sepak-bola",
  ar: "ألعاب-كرة-القدم",
  fr: "jeux-de-foot",
  el: "podosfairika-paixnidia",
};

export const DAILY_COLLECTION_SLUG: Record<Locale, string> = {
  en: "daily-challenges",
  ka: "daily-challenges",
  es: "retos-diarios",
  tr: "gunluk-futbol-gorevleri",
  ru: "ezhednevnye-golovolomki",
  pt: "jogos-diarios",
  de: "taegliche-raetsel",
  it: "sfide-giornaliere",
  id: "tantangan-harian",
  ar: "التحديات-اليومية",
  fr: "jeux-quotidiens",
  el: "kathimerina-paixnidia",
};

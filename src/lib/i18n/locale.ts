// Locale codes used by URL routing and SEO. messages.ts has a richer LOCALES
// array (with flag/nativeName) for UI rendering — we deliberately keep this
// list as plain strings so callers can iterate them as URL segments.
import { isSupportedLocale, type Locale } from "./locale-config";

export { isSupportedLocale as isLocale, type Locale } from "./locale-config";

export const LOCALES = ["en", "ka", "es", "tr", "ru", "pt", "de", "fr", "el", "it", "id", "ar"] as const satisfies readonly Locale[];

export const DEFAULT_LOCALE: Locale = "en";

// Strip leading slash and split, take the first segment. Used by the root
// layout (via x-pathname header) to set <html lang> for any URL — including
// non-localized routes (which fall back to DEFAULT_LOCALE).
export function localeFromPathname(pathname: string): Locale {
  const first = pathname.replace(/^\/+/, "").split("/")[0];
  return isSupportedLocale(first) ? first : DEFAULT_LOCALE;
}

export function explicitLocaleFromPathname(pathname: string): Locale | undefined {
  const first = pathname.replace(/^\/+/, "").split("/")[0];
  return isSupportedLocale(first) ? first : undefined;
}

export const OG_LOCALE: Record<Locale, string> = {
  en: "en_US",
  ka: "ka_GE",
  es: "es_ES",
  tr: "tr_TR",
  ru: "ru_RU",
  pt: "pt_BR",
  de: "de_DE",
  ar: "ar_SA",
  id: "id_ID",
  it: "it_IT",
  fr: "fr_FR",
  el: "el_GR",
};

export const HTML_LANG: Record<Locale, string> = {
  en: "en",
  ka: "ka",
  es: "es",
  tr: "tr",
  ru: "ru",
  pt: "pt-BR",
  de: "de",
  ar: "ar",
  id: "id",
  it: "it",
  fr: "fr",
  el: "el",
};

export type Locale = "en" | "ka" | "es" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";

// Routing and language menus need this small list, not every translated string.
export const LOCALES = [
  { code: "en", name: "English", nativeName: "English", flag: "🇬🇧", countryCode: "gb", shortName: "ENG" },
  { code: "ka", name: "Georgian", nativeName: "ქართული", flag: "🇬🇪", countryCode: "ge", shortName: "GEO" },
  { code: "es", name: "Spanish", nativeName: "Español", flag: "🇪🇸", countryCode: "es", shortName: "ESP" },
  { code: "tr", name: "Turkish", nativeName: "Türkçe", flag: "🇹🇷", countryCode: "tr", shortName: "TUR" },
  { code: "ru", name: "Russian", nativeName: "Русский", flag: "🇷🇺", countryCode: "ru", shortName: "RUS" },
  { code: "pt", name: "Portuguese", nativeName: "Português", flag: "🇧🇷", countryCode: "br", shortName: "POR" },
  { code: "de", name: "German", nativeName: "Deutsch", flag: "🇩🇪", countryCode: "de", shortName: "GER" },
  { code: "fr", name: "French", nativeName: "Français", flag: "🇫🇷", countryCode: "fr", shortName: "FRA" },
  { code: "it", name: "Italian", nativeName: "Italiano", flag: "🇮🇹", countryCode: "it", shortName: "ITA" },
  { code: "id", name: "Indonesian", nativeName: "Bahasa Indonesia", flag: "🇮🇩", countryCode: "id", shortName: "IDN" },
  { code: "ar", name: "Arabic", nativeName: "العربية", flag: "🌍", countryCode: "sa", shortName: "ARA" },
  { code: "el", name: "Greek", nativeName: "Ελληνικά", flag: "🇬🇷", countryCode: "gr", shortName: "GRE" },
] as const;

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  return value === "en" || value === "ka" || value === "es" || value === "tr" || value === "ru" || value === "pt" || value === "de" || value === "fr" || value === "el" || value === "it" || value === "id" || value === "ar";
}

export function normalizeLocale(value: string | null | undefined): Locale {
  if (isSupportedLocale(value)) return value;
  if (value?.toLowerCase().startsWith("ka")) return "ka";
  if (value?.toLowerCase().startsWith("es")) return "es";
  if (value?.toLowerCase().startsWith("tr")) return "tr";
  if (value?.toLowerCase().startsWith("ru")) return "ru";
  if (value?.toLowerCase().startsWith("pt")) return "pt";
  if (value?.toLowerCase().startsWith("de")) return "de";
  if (value?.toLowerCase().startsWith("id")) return "id";
  if (/^ar(?:[-_]|$)/i.test(value ?? "")) return "ar";
  if (value?.toLowerCase().startsWith("it")) return "it";
  if (value?.toLowerCase().startsWith("fr")) return "fr";
  if (value?.toLowerCase().startsWith("el")) return "el";
  return "en";
}

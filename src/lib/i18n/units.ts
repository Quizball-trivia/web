import type { Locale } from "./locale-config";

// Arabic keeps Latin digits like the rest of the app's numbers.
const UNIT_LOCALE: Record<Locale, string> = {
  en: "en-GB", ka: "ka-GE", es: "es-ES", tr: "tr-TR", ru: "ru-RU", pt: "pt-BR",
  de: "de-DE", fr: "fr-FR", el: "el-GR", it: "it-IT", id: "id-ID", ar: "ar-u-nu-latn",
};

type Unit = "hour" | "minute" | "meter" | "kilometer";

/** A value with its unit in the reader's language ("11 ч", "90 مترًا", "2,5 km"). */
export function formatUnit(value: number, unit: Unit, locale: Locale, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat(UNIT_LOCALE[locale], { style: "unit", unit, unitDisplay: "short", maximumFractionDigits }).format(value);
}

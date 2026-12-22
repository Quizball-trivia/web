import type { Locale } from "./locale";

/**
 * A short number ("7.6K") with at most one decimal, the same on the server and in every browser. Chrome has no Georgian
 * short numbers and writes "7.6K" where the server and Safari write "7,6 ათ.", so Georgian is written here.
 */
export function compactNumber(value: number, locale: Locale): string {
  if (locale !== "ka") return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(value);
  const rounded = (unit: number) => String(Math.round(value / (unit / 10)) / 10).replace(".", ",");
  if (value >= 999_950) return `${rounded(1_000_000)}\u00a0მლნ.`;
  if (value >= 1_000) return `${rounded(1_000)}\u00a0ათ.`;
  return rounded(1);
}

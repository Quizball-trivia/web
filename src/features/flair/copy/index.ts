"use client";

import { useLocale } from "@/contexts/LocaleContext";
import type { Locale } from "@/lib/i18n/locale-config";
import { en, type FlairCopy } from "./en";

export type { FlairCopy };
export { storeFrameName } from "./frameName";
export { fill } from "./fill";

/** The copy in the language on screen: it comes with that language's messages (lib/i18n/dictionaries); English until then. */
export function useFlairCopy(): { copy: FlairCopy; locale: Locale } {
  const { locale, dictionary } = useLocale();
  return { copy: dictionary?.flairCopy ?? en, locale };
}

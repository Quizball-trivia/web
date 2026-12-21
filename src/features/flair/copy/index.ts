"use client";

import { useLocale } from "@/contexts/LocaleContext";
import type { Locale } from "@/lib/i18n/locale-config";
import { de } from "./de";
import { el } from "./el";
import { en, type FlairCopy } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";
import { id } from "./id";
import { ar } from "./ar";
import { ka } from "./ka";
import { pt } from "./pt";
import { ru } from "./ru";
import { tr } from "./tr";

export type { FlairCopy };
export { storeFrameName } from "./frameName";

export const FLAIR_COPY: Record<Locale, FlairCopy> = { en, ka, es, tr, ru, pt, de, fr, el, it, id, ar };

/** Fills {placeholders}; an unknown one stays as written. */
export function fill(template: string, params: Record<string, string | number | null | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = params[key];
    return value === undefined || value === null || value === "" ? whole : String(value);
  });
}

export function useFlairCopy(): { copy: FlairCopy; locale: Locale } {
  const { locale } = useLocale();
  return { copy: FLAIR_COPY[locale] ?? en, locale };
}

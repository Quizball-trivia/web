import type { Locale } from "@/lib/i18n/locale-config";
import type { Club } from "@/lib/clubs";

/** Club id → name. A club missing from a language is written as in English. The English file comes best known first. */
export type NamesById = Readonly<Record<string, string>>;

const FILES: Record<Locale, () => Promise<{ default: NamesById }>> = {
  en: () => import("@/data/club-names/en.json"),
  ka: () => import("@/data/club-names/ka.json"),
  es: () => import("@/data/club-names/es.json"),
  tr: () => import("@/data/club-names/tr.json"),
  ru: () => import("@/data/club-names/ru.json"),
  pt: () => import("@/data/club-names/pt.json"),
  de: () => import("@/data/club-names/de.json"),
  fr: () => import("@/data/club-names/fr.json"),
  el: () => import("@/data/club-names/el.json"),
  it: () => import("@/data/club-names/it.json"),
  id: () => import("@/data/club-names/id.json"),
  ar: () => import("@/data/club-names/ar.json"),
};

const loaded = new Map<Locale, NamesById>();
const listeners = new Set<() => void>();

export function onClubNames(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** One language's names, fetched once; null until they are here. */
export const clubNamesNow = (locale: Locale): NamesById | null => loaded.get(locale) ?? null;

const fetching = new Map<Locale, Promise<void>>();
export function loadClubNames(locale: Locale): Promise<void> {
  let run = fetching.get(locale);
  if (!run) {
    run = Promise.all([FILES[locale](), locale === "en" ? null : FILES.en().catch(() => null)]).then(
      ([own, english]) => {
        loaded.set(locale, { ...english?.default, ...own.default });
        for (const listener of [...listeners]) listener();
      },
      // Offline: the stored name stays, and the next page asks again.
      () => { fetching.delete(locale); },
    );
    fetching.set(locale, run);
  }
  return run;
}

export const nameOfClub = (club: Club, names: NamesById | null): string => names?.[club.id] ?? club.label;

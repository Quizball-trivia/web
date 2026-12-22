import en from "@/messages/en.json";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { GameTexts } from "@/features/demos/texts/types";
import type { FlairCopy } from "@/features/flair/copy/en";
import type { Locale } from "./locale-config";
import type { MessageKey } from "./messages";

/** One language: its messages, plus the copy that lives with its feature (English for both is part of the app). */
export type MessageDictionary = Readonly<Record<string, unknown>> & { readonly flairCopy?: FlairCopy; readonly gameTexts?: GameTexts };

// Immutable, locale-keyed assets only; never store account/request state here.
const dictionaries: Partial<Record<Locale, MessageDictionary>> = { en };
const pending: Partial<Record<Locale, Promise<MessageDictionary>>> = {};
const loaders = {
  es: () => import("./dictionaries/es").then((module) => module.default),
  ka: () => import("./dictionaries/ka").then((module) => module.default),
  tr: () => import("./dictionaries/tr").then((module) => module.default),
  ru: () => import("./dictionaries/ru").then((module) => module.default),
  pt: () => import("./dictionaries/pt").then((module) => module.default),
  de: () => import("./dictionaries/de").then((module) => module.default),
  fr: () => import("./dictionaries/fr").then((module) => module.default),
  it: () => import("./dictionaries/it").then((module) => module.default),
  id: () => import("./dictionaries/id").then((module) => module.default),
  ar: () => import("./dictionaries/ar").then((module) => module.default),
  el: () => import("./dictionaries/el").then((module) => module.default),
};

export function cachedLocaleMessages(locale: Locale): MessageDictionary | undefined {
  return dictionaries[locale];
}

export function primeLocaleMessages(locale: Locale, dictionary: MessageDictionary): void {
  // Server-selected messages belong to the render's props until hydration.
  if (typeof window !== "undefined") dictionaries[locale] = dictionary;
}

export function loadLocaleMessages(locale: Locale): Promise<MessageDictionary> {
  const cached = dictionaries[locale];
  if (cached) return Promise.resolve(cached);
  if (pending[locale]) return pending[locale];
  if (locale === "en") return Promise.resolve(en);
  const request = loaders[locale]().then((dictionary) => {
    dictionaries[locale] = dictionary;
    return dictionary;
  }).finally(() => { delete pending[locale]; });
  pending[locale] = request;
  return request;
}

function messageValue(dictionary: MessageDictionary | undefined, key: MessageKey): string | undefined {
  let value: unknown = dictionary;
  for (const part of key.split(".")) {
    if (!value || typeof value !== "object" || !(part in value)) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return typeof value === "string" ? value : undefined;
}

/** Season 3 ranks are Elo ratings: the copy written for ranked points names the new unit. */
function inSeasonUnit(dictionary: MessageDictionary | undefined, text: string): string {
  if (!SEASON_3_ENABLED || !text.includes("RP")) return text;
  return text.replace(/\bRP\b/g, messageValue(dictionary, "leaderboard.colElo") ?? "Elo");
}

export function translateDictionary(dictionary: MessageDictionary | undefined, key: MessageKey, params?: Record<string, string | number>): string {
  const template = inSeasonUnit(dictionary, messageValue(dictionary, key) ?? messageValue(en, key) ?? key);
  return params ? template.replace(/\{(\w+)\}/g, (match, name: string) => params[name] === undefined ? match : String(params[name])) : template;
}

/** For non-React consumers, e.g. realtime toasts after the locale provider loads. */
export function translate(locale: Locale, key: MessageKey, params?: Record<string, string | number>): string {
  return translateDictionary(dictionaries[locale], key, params);
}

/** The message in a language that may not be on screen yet (e.g. confirming a language change in the new language).
 * Callers must not hold UI state on it: the dictionary chunk can be slow. */
export async function translateIn(locale: Locale, key: MessageKey): Promise<string> {
  const dictionary = await loadLocaleMessages(locale).catch(() => undefined);
  return translateDictionary(dictionary, key);
}

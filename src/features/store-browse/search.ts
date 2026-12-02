"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { translate } from "@/lib/i18n/client-messages";
import type { MessageKey } from "@/lib/i18n/messages";
import { frameEntries, normalizeSearch } from "@/features/store/search/storeSearch";
import { useFlairCopy } from "@/features/flair/copy";
import { en as flairEn } from "@/features/flair/copy/en";
import { STORE_FRAMES } from "@/features/flair/catalog";
import { SLOTS, type BrowseItem, type SlotId } from "./catalog";
import { BROWSE_COPY, useBrowseCopy } from "./copy";
import { useSlotName, type Browse } from "./useBrowse";
import { gameName, worksLines } from "./worksIn";

const enT = (key: MessageKey) => translate("en", key);
const RECENT_KEY = "qb.proto.storeRecent.v1";

/** Words players use for a slot (any language they type in English too): tifo ↔ banner ↔ flag, celebration ↔ dance… */
const SLOT_WORDS: Partial<Record<SlotId, string>> = {
  entrances: "tifo tifos banner flag flags entrance walkout crowd",
  celebrations: "celebration dance emote goal move",
  frames: "frame border card",
  balls: "ball balls football",
  cardAnimations: "animation trick skill card moves",
  kit: "kit avatar",
  helplines: "helpline helplines lifeline boost",
  coins: "coins chest pack money",
};

/** Kit words go to their part only ("boot" finds boots, not all 128 kit items). */
const PART_WORDS: Record<string, string> = {
  jersey: "jersey jerseys shirt shirts top",
  boots: "boots boot cleats",
  shorts: "shorts",
  socks: "socks",
  earwear: "earring earrings",
  hair: "hair haircut",
  headwear: "hat cap headwear headband",
  armwear: "armband accessory",
  wristwear: "wristband accessory",
  facePaint: "face paint",
  glasses: "glasses sunglasses shades",
  facialHair: "beard moustache mustache",
};

/** Edit distance (small strings only). */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length];
}

const exact = (word: string, tokens: readonly string[]) => tokens.some((t) => t.startsWith(word));
/** One typo forgiven from 4 letters, same first letter ("brazl", "legandary"); used only for a word nothing matches exactly. */
const fuzzy = (word: string, tokens: readonly string[]) =>
  word.length >= 4 && tokens.some((t) => t[0] === word[0] && t.length >= word.length - 1 && distance(word, t.slice(0, word.length)) <= 1);

/** Games a search can name ("darts" finds everything that shows in Darts 501), from the Works-in lines. */
export const SEARCH_GAMES = ["zone_match", "darts501", "tenable", "football_race", "auction", "football_grid", "draft"];

function readRecent(key: string): string[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

/**
 * Instant search over every item, in the viewer's language and English: names, set, slot, rarity, frame countries
 * (the live store's own country terms) and the games an item shows in. Every word must match ("gold ball").
 */
export function useItemSearch(b: Browse) {
  const recentKey = `${RECENT_KEY}:${b.userId ?? "guest"}`;
  const { t, locale } = useLocale();
  const { c } = useBrowseCopy();
  const { copy: flair } = useFlairCopy();
  const slotName = useSlotName();
  const [query, setQuery] = useState("");
  const [refineSlotRaw, setRefineSlot] = useState<SlotId | null>(null);
  const [refineOwn, setRefineOwn] = useState<"all" | "owned" | "notOwned">("all");
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    const id = requestAnimationFrame(() => setRecent(readRecent(recentKey)));
    return () => cancelAnimationFrame(id);
  }, [recentKey]);

  const index = useMemo(() => {
    const countries = new Map(frameEntries({ t, en: enT }, locale).map((e) => [e.key, e.terms.join(" ")]));
    const slotTerms = new Map(SLOTS.map((s) => [s, `${slotName(s)} ${s}`]));
    const gameTerms = new Map(SLOTS.map((s) => [s, worksLines(s).map((l) => `${gameName(flair, l.game)} ${gameName(flairEn, l.game)}`).join(" ")]));
    const en = BROWSE_COPY.en;
    return new Map(
      b.items.map((i) => {
        const rarity = i.rarity ? `${c.rarity[i.rarity]} ${en.rarity[i.rarity]}` : "";
        // State words: "owned", "free", "new", "bundle", in the viewer's language and English.
        const state = [
          i.owned ? `${c.owned} ${en.owned}` : "",
          i.acquire === "free" || i.price === 0 ? `${c.rarity.free} ${en.rarity.free}` : "",
          i.isNew ? `${c.isNew} ${en.isNew}` : "",
          i.bundle ? `${c.bundles} ${en.bundles}` : "",
          i.acquire === "earn" ? `${c.earnOnly} ${en.earnOnly}` : "",
        ].join(" ");
        const terms = [i.name, i.set ?? "", slotTerms.get(i.slot), SLOT_WORDS[i.slot] ?? "", i.art.kind === "kit" ? PART_WORDS[i.art.part.slot] ?? "" : "", gameTerms.get(i.slot), rarity, state, countries.get(i.id) ?? "", i.how && i.slot === "helplines" ? i.how : ""].join(" ");
        return [i.key, normalizeSearch(terms).split(" ").filter(Boolean)];
      }),
    );
  }, [b.items, t, locale, c, flair, slotName]);

  const words = useMemo(() => normalizeSearch(query).split(" ").filter(Boolean), [query]);
  const results = useMemo(() => {
    if (!words.length) return null;
    // Word starts, not anywhere inside a word ("art" shouldn't find "Smart"). A typo is forgiven only for a word that
    // matches nothing exactly ("boot" must not also find "foot…" and "boost").
    const all = [...index.values()];
    const typo = new Set(words.filter((w) => !all.some((tokens) => exact(w, tokens))));
    const groups = new Map<SlotId, BrowseItem[]>();
    for (const item of b.items) {
      const tokens = index.get(item.key) ?? [];
      if (!words.every((w) => (typo.has(w) ? fuzzy(w, tokens) : exact(w, tokens)))) continue;
      groups.set(item.slot, [...(groups.get(item.slot) ?? []), item]);
    }
    return SLOTS.filter((s) => groups.has(s)).map((s) => ({ slot: s, items: groups.get(s)! }));
  }, [words, b.items, index]);

  // Refinement chips after a search (Pinterest): a slot, and owned / not owned. A slot no longer in the results drops.
  const refineSlot = refineSlotRaw && results?.some((g) => g.slot === refineSlotRaw) ? refineSlotRaw : null;
  const refined = useMemo(() => {
    if (!results) return null;
    return results
      .filter((g) => !refineSlot || g.slot === refineSlot)
      .map((g) => ({ ...g, items: g.items.filter((i) => refineOwn === "all" || (refineOwn === "owned" ? i.owned : !i.owned)) }))
      .filter((g) => g.items.length);
  }, [results, refineSlot, refineOwn]);

  // Nothing found: the closest item name ("Did you mean…").
  const didYouMean = useMemo(() => {
    if (!results || results.length) return null;
    const q = words.join(" ");
    if (q.length < 3) return null;
    let best: { name: string; d: number } | null = null;
    for (const item of b.items) {
      const name = normalizeSearch(item.name);
      const d = Math.min(distance(q, name.slice(0, q.length)), distance(q, name));
      if (d <= Math.max(1, Math.floor(q.length / 3)) && (!best || d < best.d)) best = { name: item.name, d };
    }
    return best?.name ?? null;
  }, [results, words, b.items]);

  /** Kept when a search led somewhere (Enter with results, or opening a result): never half-typed or failed ones. */
  const remember = useCallback((q: string) => {
    const v = q.trim();
    if (v.length < 2) return;
    const next = [v, ...readRecent(recentKey).filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 5);
    setRecent(next);
    try {
      window.localStorage.setItem(recentKey, JSON.stringify(next));
    } catch {
      // Memory only.
    }
  }, [recentKey]);
  const clearRecent = useCallback(() => {
    setRecent([]);
    try {
      window.localStorage.removeItem(recentKey);
    } catch {
      // Nothing stored.
    }
  }, [recentKey]);

  const suggestions = useMemo(() => {
    const countryList = [...new Set(STORE_FRAMES.filter((f) => f.country && b.byKey.has(`frames:${f.id}`)).map((f) => {
      if (f.country === "GB-ENG") return "England";
      try {
        return new Intl.DisplayNames([locale], { type: "region" }).of(f.country!) ?? f.country!;
      } catch {
        return f.country!;
      }
    }))].slice(0, 8);
    return {
      // Prototype: a short fixed list until searches are counted.
      // "Gold" stays English: item names are English in every language, so it is the word that finds them.
      popular: [c.isNew, c.bundles, "Gold", c.rarity.legendary],
      games: SEARCH_GAMES.map((g) => gameName(flair, g)),
      countries: countryList,
    };
  }, [b.byKey, locale, c, flair]);

  const total = refined?.reduce((n, g) => n + g.items.length, 0) ?? 0;
  return { query, setQuery, results, refined, total, recent, remember, clearRecent, suggestions, didYouMean, refineSlot, setRefineSlot, refineOwn, setRefineOwn };
}

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useSearchParams } from "next/navigation";

import { useLocale } from "@/contexts/LocaleContext";
import { translate } from "@/lib/i18n/client-messages";
import type { MessageKey } from "@/lib/i18n/messages";
import type { AvatarPart } from "@/lib/avatars/parts";
import { KIT_STORE_PARTS } from "@/lib/avatars/kit";
import { earnSlotOf, useEarnItems } from "../earn/api";
import type { ItemRarity } from "../rarity";
import {
  avatarPartEntries,
  cardAnimationEntries,
  earnEntries,
  frameEntries,
  stadiumEntries,
  quizMatchEntries,
  sectionTerms,
  type StoreHits,
  type StoreSectionId,
} from "./storeSearch";

type SearchEngine = typeof import("./storeIndex");

export type AvatarPartLists = Readonly<Partial<Record<StoreSectionId, readonly AvatarPart[]>>>;

const en = (key: MessageKey) => translate("en", key);
const URL_DELAY_MS = 1000;

interface SearchSnapshot {
  applied: string;
  setApplied: (query: string) => void;
  /** The last query set from outside the bar (`?q=` changed on the mounted store): the bar puts it in its field. */
  external: { query: string; seq: number };
  hits: StoreHits | null;
  /** Each hit's place in its section (strongest first), as its CSS `order`. */
  order: ReadonlyMap<StoreSectionId, ReadonlyMap<string, number>>;
  /** "Can afford" on: the coins an item may cost at most (null: off, or a guest). */
  afford: number | null;
  /** The filter's switch; null for a guest (no balance, no filter). */
  affordToggle: { on: boolean; set: (on: boolean) => void } | null;
}

const AFFORD_KEY = "qb.store.affordOnly";
const readAffordOnly = () => {
  try {
    return window.localStorage.getItem(AFFORD_KEY) === "1";
  } catch {
    return false;
  }
};

/** Shown under "Can afford": a buyable item (a price, not owned) within the coins. */
const fits = (price: number | null | undefined, afford: number) => price != null && price > 0 && price <= afford;

/**
 * The search state as a tiny external store, not a context value: a context change walks the whole store's tree to
 * find its readers, while a store subscription wakes only the wrappers whose own answer changed. It also knows which
 * cards are on the page (`SearchItem`s register), so a section shows only for hits it actually draws: the index has
 * the whole catalogue, the page only what is on sale, owned or loaded.
 */
function createSearchStore(initial: SearchSnapshot) {
  let snapshot = initial;
  const listeners = new Set<() => void>();
  const rendered = new Map<string, number>();
  /** The price each card on the page is bought for (null: owned, earned or free). */
  const prices = new Map<string, number | null>();
  const priced = new Map<string, number>();
  let notifying = false;
  const notify = () => listeners.forEach((listener) => listener());
  return {
    get: () => snapshot,
    set(next: SearchSnapshot) {
      snapshot = next;
      notify();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isRendered: (section: StoreSectionId, key: string) => (rendered.get(`${section}/${key}`) ?? 0) > 0,
    /** A card of `section` within `afford` (and among `hit` when searching). */
    anyFits(section: StoreSectionId, afford: number, hit?: ReadonlyMap<string, number>, keys?: readonly string[]) {
      const prefix = `${section}/`;
      const among = keys ? new Set(keys) : null;
      for (const [id, price] of prices) {
        if (!id.startsWith(prefix) || !fits(price, afford) || !(rendered.get(id) ?? 0)) continue;
        const key = id.slice(prefix.length);
        if ((!hit || hit.has(key)) && (!among || among.has(key))) return true;
      }
      return false;
    },
    /** A card on the page; returns its removal. Changes are announced once per batch (a section mounts dozens). */
    register(section: StoreSectionId, key: string, price?: number | null) {
      const id = `${section}/${key}`;
      if (price !== undefined) {
        prices.set(id, price);
        priced.set(id, (priced.get(id) ?? 0) + 1);
      }
      const changed = () => {
        if ((!snapshot.hits?.get(section)?.has(key) && snapshot.afford === null) || notifying) return;
        notifying = true;
        queueMicrotask(() => {
          notifying = false;
          notify();
        });
      };
      rendered.set(id, (rendered.get(id) ?? 0) + 1);
      changed();
      return () => {
        const left = (rendered.get(id) ?? 1) - 1;
        if (left) rendered.set(id, left);
        else rendered.delete(id);
        if (price !== undefined) {
          const n = (priced.get(id) ?? 1) - 1;
          if (n) priced.set(id, n);
          else {
            priced.delete(id);
            prices.delete(id);
          }
        }
        changed();
      };
    },
  };
}
type SearchStore = ReturnType<typeof createSearchStore>;

const SearchStoreContext = createContext<SearchStore | null>(null);
/** Loaded once per page load: coming back to the store filters at once instead of drawing everything first. */
let loadedEngine: SearchEngine | null = null;
const noSubscribe = () => () => {};

/**
 * The store's search, applied without re-rendering the store: the query lives here, below the store's own render,
 * and a new query wakes only the wrappers below (`SearchSlot`, `SearchGroup`, `SearchItem`) whose answer changed;
 * they show, hide or reorder cards that stay mounted and are never re-rendered by a search. The bar owns what is
 * typed and debounces it; the applied query is kept in `?q=` (read here, not by the store, whose re-render it would
 * cost). `parts`: the avatar parts each section sells (memoized by the caller); `kitIds`: the kit on sale,
 * comma-separated. Off: renders its children and nothing else.
 */
export function StoreSearchProvider({ enabled, parts, kitIds, rarities, coins = null, children }: {
  enabled: boolean;
  parts: AvatarPartLists;
  kitIds: string;
  /** Avatar parts' tiers as their cards show them (part id → rarity; memoized by the caller): "legendary jersey". */
  rarities?: ReadonlyMap<string, ItemRarity>;
  /** The signed-in player's balance (null: a guest or not known yet): drives "Can afford". */
  coins?: number | null;
  children: ReactNode;
}) {
  const { t, locale } = useLocale();
  const searchParams = useSearchParams();
  const urlQuery = enabled ? (searchParams.get("q") ?? "").trim() : "";
  const [applied, setApplied] = useState(urlQuery);
  // The `?q=` this store last wrote (or opened with): a change to anything else came from outside (a link, back/forward).
  const written = useRef(urlQuery);
  const pendingWrite = useRef(0);
  const [external, setExternal] = useState(() => ({ query: urlQuery, seq: 0 }));
  // The search's vocabulary (9 languages) loads only where the search is on, after the store has drawn.
  const [engine, setEngine] = useState<SearchEngine | null>(() => loadedEngine);
  useEffect(() => {
    if (!enabled || engine) return;
    let live = true;
    void import("./storeIndex").then((loaded) => {
      loadedEngine = loaded;
      if (live) setEngine(loaded);
    });
    return () => {
      live = false;
    };
  }, [enabled, engine]);

  // The Earn rows' items (the rows read the same query): each one's card is searched under its own key.
  const earnItems = useEarnItems(enabled);
  const index = useMemo(() => {
    if (!enabled || !engine) return null;
    const tr = { t, en };
    const rarityOf = (part: AvatarPart) => rarities?.get(part.id);
    return engine.buildStoreSearchIndex(
      [
        ...quizMatchEntries(tr),
        ...frameEntries(tr, locale),
        ...stadiumEntries(tr),
        ...cardAnimationEntries(tr),
        ...(Object.entries(parts) as [StoreSectionId, readonly AvatarPart[]][]).flatMap(([section, list]) => avatarPartEntries(section, list, tr, rarityOf)),
        ...avatarPartEntries("kit", KIT_STORE_PARTS.filter((part) => kitIds.split(",").includes(part.id)), tr, rarityOf),
        ...earnEntries(earnItems, earnSlotOf, tr, locale),
      ],
      sectionTerms(tr),
    );
  }, [enabled, engine, t, locale, parts, kitIds, rarities, earnItems]);

  // Typing stays responsive: the field is the bar's own state, and the store follows in a deferred render.
  const deferred = useDeferredValue(applied);
  const hits: StoreHits | null = useMemo(
    () => (engine && index && deferred ? engine.searchStoreIndex(index, deferred) : null),
    [engine, index, deferred],
  );

  // `?q=` changed from outside on the mounted store: it becomes the search (the bar follows), and a write still waiting
  // for the old query is dropped so it can't put that query back.
  useEffect(() => {
    if (!enabled || urlQuery === written.current) return;
    written.current = urlQuery;
    window.clearTimeout(pendingWrite.current);
    setApplied(urlQuery);
    setExternal((prev) => ({ query: urlQuery, seq: prev.seq + 1 }));
  }, [enabled, urlQuery]);

  // Written once typing pauses: Next re-renders the whole app shell on a URL change, which shouldn't land on every query.
  useEffect(() => {
    if (!enabled) return;
    window.clearTimeout(pendingWrite.current);
    pendingWrite.current = window.setTimeout(() => {
      const url = new URL(window.location.href);
      const inUrl = (url.searchParams.get("q") ?? "").trim();
      // The address changed since this store last wrote it (a navigation React hasn't delivered yet): it wins.
      if (inUrl === applied || inUrl !== written.current) return;
      written.current = applied;
      if (applied) url.searchParams.set("q", applied);
      else url.searchParams.delete("q");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }, URL_DELAY_MS);
    return () => window.clearTimeout(pendingWrite.current);
  }, [enabled, applied]);

  // Per device; read after mount (the server render has no storage).
  const [affordOnly, setAffordOnlyState] = useState(false);
  useEffect(() => setAffordOnlyState(readAffordOnly()), []);
  const setAffordOnly = useCallback((on: boolean) => {
    setAffordOnlyState(on);
    try {
      window.localStorage.setItem(AFFORD_KEY, on ? "1" : "0");
    } catch {
      // Private mode: kept for this visit only.
    }
  }, []);

  // The deferred query with its hits: the bar, the cards and "nothing found" change together.
  const snapshot = useMemo<SearchSnapshot>(() => {
    const order = new Map<StoreSectionId, Map<string, number>>();
    for (const [section, keys] of hits ?? []) order.set(section, new Map([...keys.keys()].map((key, i) => [key, i])));
    return {
      applied: deferred,
      setApplied,
      external,
      hits,
      order,
      afford: affordOnly && coins !== null ? coins : null,
      affordToggle: coins === null ? null : { on: affordOnly, set: setAffordOnly },
    };
  }, [deferred, external, hits, affordOnly, coins, setAffordOnly]);
  const [store] = useState(() => createSearchStore(snapshot));
  useLayoutEffect(() => {
    if (store.get() !== snapshot) store.set(snapshot);
  }, [store, snapshot]);

  if (!enabled) return <>{children}</>;
  return <SearchStoreContext.Provider value={store}>{children}</SearchStoreContext.Provider>;
}

/** Reads one answer from the search, re-rendering only when that answer changes (null outside an enabled provider). */
function useSearchSelect<T>(select: (snapshot: SearchSnapshot, store: SearchStore) => T): T | null {
  const store = useContext(SearchStoreContext);
  const read = () => (store ? select(store.get(), store) : null);
  // The same on the server and while hydrating: no hits until the client has searched.
  return useSyncExternalStore(store ? store.subscribe : noSubscribe, read, read);
}

/** The applied query, its setter and the hits (null outside an enabled provider). */
export const useStoreSearchQuery = () => useSearchSelect((s) => s);

/** "Can afford" is on (rows that sell nothing, like the Earn rows, step aside). */
export const useAffordFilterOn = () => useSearchSelect((s) => s.afford !== null) === true;

/** "hidden" while a search hits none of the keys (the section's cards on the page, without `keys`); else "shown". */
const groupState = (s: SearchSnapshot, store: SearchStore, section: StoreSectionId, keys?: readonly string[], drawn = true) => {
  // "Can afford": a section or group stays while one of its cards fits (and matches the search); bundles have no price.
  if (s.afford !== null) {
    const hit = s.hits?.get(section);
    if (s.hits && !hit) return "hidden";
    return store.anyFits(section, s.afford, hit, keys) ? "shown" : "hidden";
  }
  if (!s.hits) return "shown";
  const hit = s.hits.get(section);
  if (!hit) return "hidden";
  if (keys) return keys.some((key) => hit.has(key) && store.isRendered(section, key)) ? "shown" : "hidden";
  if (!drawn) return "shown";
  for (const key of hit.keys()) if (store.isRendered(section, key)) return "shown";
  return "hidden";
};

/**
 * A store section: hidden while a search has no hits among its cards on the page. `cards={false}`: a section that
 * draws its own matches (game items), shown for any hit.
 */
export function SearchSlot({ section, cards = true, children }: { section: StoreSectionId; cards?: boolean; children: ReactNode }) {
  const state = useSearchSelect((s, store) => groupState(s, store, section, undefined, cards));
  if (state === null) return <>{children}</>;
  return <div hidden={state === "hidden"}>{children}</div>;
}

/**
 * A part of a section (its own header and grid): hidden while a search hits none of `keys` on the page.
 * `cardsRegister`: its cards register themselves (and leave when they draw nothing); else its keys count as drawn.
 */
export function SearchGroup({ section, keys, cardsRegister = false, children }: { section: StoreSectionId; keys: readonly string[]; cardsRegister?: boolean; children: ReactNode }) {
  const store = useContext(SearchStoreContext);
  // Its keys count as drawn: a group (a bundle card) stands for its section like a card does.
  const keyList = keys.join("\n");
  useLayoutEffect(() => {
    if (!store || cardsRegister) return;
    const removals = keyList.split("\n").filter(Boolean).map((key) => store.register(section, key));
    return () => removals.forEach((remove) => remove());
  }, [store, section, keyList, cardsRegister]);
  const state = useSearchSelect((s, st) => groupState(s, st, section, keys));
  if (state === null) return <>{children}</>;
  return <div hidden={state === "hidden"}>{children}</div>;
}

/**
 * One card in a section's grid: hidden when a search doesn't match it, placed by its rank (CSS `order`) when it does.
 * The card itself stays mounted and isn't re-rendered. A one-cell grid, so the card still fills its row's height.
 */
export function SearchItem({ section, itemKey, price, children }: {
  section: StoreSectionId;
  itemKey: string;
  /** What it costs to buy now (null: owned, earned or free): "Can afford" keeps it only within the coins. */
  price?: number | null;
  children: ReactNode;
}) {
  const store = useContext(SearchStoreContext);
  useLayoutEffect(() => store?.register(section, itemKey, price ?? null), [store, section, itemKey, price]);
  // -1: not searching; -2: hidden; otherwise its place.
  const place = useSearchSelect((s) => {
    if (s.afford !== null && !fits(price, s.afford)) return -2;
    return !s.hits ? -1 : s.order.get(section)?.get(itemKey) ?? -2;
  });
  if (place === null) return <>{children}</>;
  return (
    <div className="grid" style={place === -2 ? { display: "none" } : place === -1 ? undefined : { order: place }}>
      {children}
    </div>
  );
}

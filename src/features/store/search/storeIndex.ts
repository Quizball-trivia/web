import { DECADES, SEARCH_LOCALES, STORE_CONCEPTS, decadeAliases } from "./concepts";
import { ITEM_CONCEPTS, TEAM_KIT_COLOURS } from "./itemConcepts";
import { STORE_SECTION_IDS, normalizeSearch, type StoreHits, type StoreSearchEntry, type StoreSectionId } from "./storeSearch";

/**
 * The store search: what the player means, not only what an item is called. The query is read as concepts (a club, a
 * country, a colour, a year, a kind of item…, in any of our 9 languages, see concepts.ts) and plain words; an item
 * matches when every part of the query does, by its name (best), its tags (itemConcepts.ts), its group or rarity, a
 * link (a player's clubs on his haircut) or, weakest, a team's shorts and socks colours ("real madrid": white shorts). Built once per
 * language; a search is a few thousand string compares, well under a millisecond.
 */

const SCORE = { name: 100, namePrefix: 90, tag: 70, attr: 60, link: 50, weak: 15 } as const;
/** A word read with a typo counts a little less than the same word spelled right. */
const TYPO = 0.85;

// With "l d s ll": what an apostrophe leaves behind ("championnat d europe", "lion s").
const STOPWORDS = new Set(
  "the a an and of for with in de del la las el los le les du des da do das dos der die den und y e et con com avec mit ve ile l d s ll и в с και το τα η ο და".split(" "),
);

interface Alias {
  words: readonly string[];
  concept: string;
}

interface IndexedItem {
  section: StoreSectionId;
  key: string;
  /** Items compete for the strong/weak cut within a group: a section, or one kit slot (boots, shorts, socks). */
  group: string;
  order: number;
  names: readonly string[];
  attrs: readonly string[];
  tags: ReadonlySet<string>;
  links: ReadonlySet<string>;
  /** Shorts and socks: "shorts:white", for the weak team-kit match. */
  kitColours: readonly string[];
}

export interface StoreSearchIndex {
  items: readonly IndexedItem[];
  /** Aliases by their first letter (exact, prefix and typo matches all keep the first letter). */
  aliases: ReadonlyMap<string, readonly Alias[]>;
  /** Every word an item or alias has, sorted: "does anything start with this word?". */
  vocab: readonly string[];
  /** Club or country → its "shorts:white socks:white". */
  teamKits: ReadonlyMap<string, readonly string[]>;
}

const words = (text: string) => normalizeSearch(text).split(" ").filter(Boolean);

let staticAliases: Alias[] | null = null;
/** The dictionary's aliases, each country's name in the 9 languages, and the decades: the same for every viewer. */
function conceptAliases(): Alias[] {
  if (staticAliases) return staticAliases;
  const out: Alias[] = [];
  const add = (concept: string, text: string) => {
    const w = words(text);
    if (w.length) out.push({ words: w, concept });
  };
  const regionNames = SEARCH_LOCALES.flatMap((lang) => {
    try {
      return [new Intl.DisplayNames([lang], { type: "region" })];
    } catch {
      return [];
    }
  });
  for (const c of STORE_CONCEPTS) {
    for (const alias of c.aliases.split("|")) add(c.id, alias);
    const region = c.id.startsWith("country:") ? c.id.slice(8) : null;
    if (region && !region.includes("-")) {
      for (const names of regionNames) {
        const name = names.of(region);
        if (name && name !== region) add(c.id, name);
      }
    }
  }
  for (const decade of DECADES) for (const alias of decadeAliases(decade)) add(`decade:${decade}`, alias);
  return (staticAliases = dedupe(out));
}

function dedupe(aliases: Alias[]): Alias[] {
  const seen = new Set<string>();
  return aliases.filter((a) => {
    const id = `${a.concept}\u0000${a.words.join(" ")}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/** What kind of item a key is, for "boots", "frame", "dance"…: its section, its slot, and "kit" for the outfit. */
function kindsOf(section: StoreSectionId, entryKey: string): string[] {
  const out = [`section:${section}`];
  // An Earn card's key is its item's id under "earn:".
  const key = entryKey.startsWith("earn:") ? entryKey.slice(5) : entryKey;
  const kit = /^(boots|shorts|socks)_/.exec(key)?.[1];
  if (section === "jerseys") out.push("type:jersey", "type:kit");
  else if (kit) out.push(`type:${kit}`, "type:kit");
  else if (section === "hair") out.push("type:hair");
  else if (section === "headwear") out.push("type:headwear");
  else if (section === "accessories") out.push("type:accessory", ...(key.startsWith("earwear_") ? ["type:earwear"] : []));
  else if (section === "glasses") out.push("type:glasses");
  else if (section === "facialHair") out.push("type:facial-hair");
  else if (section === "frames") out.push("type:frame");
  else if (section === "celebrations") out.push("type:celebration");
  else if (section === "tifos") out.push("type:tifo");
  else if (section === "balls") out.push("type:ball");
  else if (section === "card-animations") out.push("type:card-animation");
  if (key.startsWith("bundle") || key.startsWith("pack:")) out.push("type:pack");
  return out;
}

export function buildStoreSearchIndex(
  entries: readonly StoreSearchEntry[],
  sections: Readonly<Record<StoreSectionId, readonly string[]>>,
): StoreSearchIndex {
  const aliases = [...conceptAliases()];
  for (const id of STORE_SECTION_IDS) {
    for (const title of sections[id]) {
      const w = words(title);
      if (w.length) aliases.push({ words: w, concept: `section:${id}` });
    }
  }
  const byInitial = new Map<string, Alias[]>();
  for (const alias of dedupe(aliases)) {
    const initial = alias.words[0][0];
    const list = byInitial.get(initial);
    if (list) list.push(alias);
    else byInitial.set(initial, [alias]);
  }

  const vocab = new Set<string>();
  for (const alias of aliases) for (const w of alias.words) vocab.add(w);
  const items = entries.map((entry, order): IndexedItem => {
    // An Earn card is its item (its key is the item's id under "earn:"): the same tags and kit slot.
    const itemKey = entry.key.startsWith("earn:") ? entry.key.slice(5) : entry.key;
    const own = (ITEM_CONCEPTS[itemKey] ?? "").split(" ").filter(Boolean);
    const tags = new Set([...own.filter((t) => !t.startsWith("~")), ...kindsOf(entry.section, entry.key)]);
    for (const tag of [...tags]) {
      const year = /^year:(\d{4})$/.exec(tag)?.[1];
      if (year) tags.add(`decade:${Math.floor(Number(year) / 10) * 10}`);
    }
    const names = [...new Set(entry.terms.flatMap(words))];
    const attrs = [...new Set((entry.attrs ?? []).flatMap(words))];
    for (const w of names) vocab.add(w);
    for (const w of attrs) vocab.add(w);
    const kit = /^(boots|shorts|socks)_/.exec(itemKey)?.[1];
    const garment = entry.section === "kit" && (kit === "shorts" || kit === "socks") ? kit : null;
    return {
      section: entry.section,
      key: entry.key,
      group: kit && entry.section === "kit" ? `kit:${kit}` : entry.section,
      order,
      names,
      attrs,
      tags,
      links: new Set(own.filter((t) => t.startsWith("~")).map((t) => t.slice(1))),
      kitColours: garment ? own.filter((t) => t.startsWith("colour:")).map((t) => `${garment}:${t.slice(7)}`) : [],
    };
  });
  const teamKits = new Map(Object.entries(TEAM_KIT_COLOURS).map(([team, kit]) => [team, kit.split(" ")]));
  return { items, aliases: byInitial, vocab: [...vocab].sort(), teamKits };
}

/** At most one edit apart: a letter wrong, missing, extra, or two swapped ("madird"). */
function oneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

function hasPrefix(sorted: readonly string[], word: string): boolean {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < word) lo = mid + 1;
    else hi = mid;
  }
  return lo < sorted.length && sorted[lo].startsWith(word);
}

/** 4 exact, 3 prefix (still typing), 2 a typo, 1 a typo in a word still being typed, 0 no match. */
type Quality = 0 | 1 | 2 | 3 | 4;
const EXACT = 4;

function wordQuality(query: string, target: string, prefixOk: boolean, typo: boolean): Quality {
  if (query === target) return 4;
  if (prefixOk && target.startsWith(query)) return 3;
  if (typo && target.length >= 4 && query[0] === target[0]) {
    if (oneEdit(query, target)) return 2;
    // Still typing, with a letter wrong, missing or extra so far ("barclon").
    if (prefixOk) for (let n = query.length - 1; n <= query.length + 1; n++) if (target.length > n && oneEdit(query, target.slice(0, n))) return 1;
  }
  return 0;
}

interface Term {
  words: readonly string[];
  concepts: ReadonlySet<string>;
  typo: boolean;
}

function yearOf(word: string): number | null {
  if (/^(19|20)\d\d$/.test(word)) return Number(word);
  if (/^\d\d$/.test(word)) return Number(word) >= 30 ? 1900 + Number(word) : 2000 + Number(word);
  return null;
}

/** Splits the query into concepts (longest alias first) and plain words. */
function readQuery(index: StoreSearchIndex, query: readonly string[], typos: ReadonlySet<string>): Term[] {
  const terms: Term[] = [];
  let i = 0;
  while (i < query.length) {
    let bestSpan = 0;
    let bestQuality = 0;
    let bestComplete = false;
    let concepts = new Set<string>();
    for (const alias of index.aliases.get(query[i][0]) ?? []) {
      let quality: number = EXACT;
      let span = 0;
      for (; span < alias.words.length && i + span < query.length; span++) {
        const last = i + span === query.length - 1;
        const word = query[i + span];
        // A short word is a prefix only as the word being typed at the end, or inside a longer name ("real ma").
        // Never a number: "2010" is that year, not the 2010s.
        const prefixOk = !/^\d+$/.test(word) && (word.length >= 3 || (last && span > 0));
        const q = wordQuality(word, alias.words[span], prefixOk, typos.has(word));
        if (!q) {
          quality = 0;
          break;
        }
        quality = Math.min(quality, q);
      }
      if (!quality || !span) continue;
      const complete = span === alias.words.length;
      // A name cut short only counts where the query ends: "manchester" while typing "manchester united"; and not
      // for filler words alone ("the" isn't "the blues").
      if (!complete && (i + span < query.length || query.slice(i, i + span).every((w) => STOPWORDS.has(w)))) continue;
      const better =
        span > bestSpan || (span === bestSpan && (Number(complete) > Number(bestComplete) || (complete === bestComplete && quality > bestQuality)));
      if (better) {
        bestSpan = span;
        bestQuality = quality;
        bestComplete = complete;
        concepts = new Set([alias.concept]);
      } else if (span === bestSpan && complete === bestComplete && quality === bestQuality) {
        concepts.add(alias.concept);
      }
    }
    const year = yearOf(query[i]);
    if (year !== null && bestSpan <= 1) {
      bestSpan = 1;
      concepts.add(`year:${year}`);
    }
    if (bestSpan) {
      const span = query.slice(i, i + bestSpan);
      terms.push({ words: span, concepts, typo: bestQuality <= 2 && bestQuality > 0 });
      i += bestSpan;
    } else {
      terms.push({ words: [query[i]], concepts: new Set(), typo: typos.has(query[i]) });
      i += 1;
    }
  }
  const seen = new Set<string>();
  const unique = terms.filter((t) => {
    const id = t.words.join(" ");
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  if (unique.length > 1) {
    const kept = unique.filter((t) => t.concepts.size > 0 || t.words.length > 1 || !STOPWORDS.has(t.words[0]));
    if (kept.length) return kept;
  }
  return unique;
}

/** How well the term's words are all in these words (4 exact … 0 missing). */
function wordsQuality(term: Term, tokens: readonly string[], typos: ReadonlySet<string>): Quality {
  let worst: Quality = EXACT;
  for (const word of term.words) {
    let best: Quality = 0;
    for (const token of tokens) {
      const q = wordQuality(word, token, true, typos.has(word));
      if (q > best) best = q;
      if (best === EXACT) break;
    }
    if (!best) return 0;
    if (best < worst) worst = best;
  }
  return worst;
}

const named = (q: Quality, exact: number, prefix: number) => (q === 4 ? exact : q === 3 ? prefix : q > 0 ? prefix * TYPO : 0);

/** The term's score for an item, and whether it is only the weak colour match. */
function termScore(index: StoreSearchIndex, term: Term, item: IndexedItem, typos: ReadonlySet<string>): [number, boolean] {
  // Two letters that only start a name rank below a word that is a whole alias ("мю": Man United, then "Мюнхен").
  const short = term.words.join("").length < 3;
  let score = named(wordsQuality(term, item.names, typos), SCORE.name, short ? SCORE.link : SCORE.namePrefix);
  const scale = term.typo ? TYPO : 1;
  let weak = false;
  if (score < SCORE.tag && term.concepts.size) {
    for (const c of term.concepts) {
      if (item.tags.has(c)) {
        score = Math.max(score, SCORE.tag * scale);
        break;
      }
    }
  }
  if (score < SCORE.attr && item.attrs.length) score = Math.max(score, named(wordsQuality(term, item.attrs, typos), SCORE.attr, SCORE.attr - 5));
  if (score < SCORE.link) for (const c of term.concepts) if (item.links.has(c)) score = Math.max(score, SCORE.link * scale);
  if (!score && item.kitColours.length) {
    for (const c of term.concepts) {
      const kit = index.teamKits.get(c);
      if (kit?.some((colour) => item.kitColours.includes(colour))) {
        score = SCORE.weak;
        weak = true;
        break;
      }
    }
  }
  return [score, weak];
}

/**
 * The items matching every part of the query, grouped by section, strongest first. Weak team-kit matches are dropped
 * where the same section (kit: the same slot) has a real match, so they never crowd out what the player asked for.
 * Null for an empty query: nothing is filtered.
 */
export function searchStoreIndex(index: StoreSearchIndex, rawQuery: string): StoreHits | null {
  const query = words(rawQuery);
  if (query.length === 0) return null;
  // A typo is forgiven only for a word (5+ letters) that nothing starts with: "boots" must not also find "boost".
  const typos = new Set(query.filter((w) => w.length >= 5 && !/\d/.test(w) && !hasPrefix(index.vocab, w)));
  const terms = readQuery(index, query, typos);

  const found: { item: IndexedItem; score: number; weak: boolean }[] = [];
  const strongGroups = new Set<string>();
  for (const item of index.items) {
    let total = 0;
    let weak = false;
    for (const term of terms) {
      const [score, isWeak] = termScore(index, term, item, typos);
      if (!score) {
        total = 0;
        break;
      }
      total += score;
      weak ||= isWeak;
    }
    if (!total) continue;
    found.push({ item, score: Math.round(total), weak });
    if (!weak) strongGroups.add(item.group);
  }

  const bySection = new Map<StoreSectionId, typeof found>();
  for (const hit of found) {
    if (hit.weak && strongGroups.has(hit.item.group)) continue;
    const list = bySection.get(hit.item.section);
    if (list) list.push(hit);
    else bySection.set(hit.item.section, [hit]);
  }
  const hits = new Map<StoreSectionId, Map<string, number>>();
  for (const id of STORE_SECTION_IDS) {
    const list = bySection.get(id);
    if (!list) continue;
    list.sort((a, b) => b.score - a.score || a.item.order - b.item.order);
    hits.set(id, new Map(list.map((h) => [h.item.key, h.score])));
  }
  return hits;
}

const cache = new WeakMap<readonly StoreSearchEntry[], StoreSearchIndex>();
/** One-off search (tests, prototypes): the index is built once per entries array. */
export function searchStore(
  entries: readonly StoreSearchEntry[],
  sections: Readonly<Record<StoreSectionId, readonly string[]>>,
  query: string,
): StoreHits | null {
  let index = cache.get(entries);
  if (!index) cache.set(entries, (index = buildStoreSearchIndex(entries, sections)));
  return searchStoreIndex(index, query);
}

/**
 * One list for every store browsing prototype: every account-wide item (frames, celebrations, entrances, balls,
 * card animations, avatar kit), the per-game helplines and the cash offers, each with its state for this account
 * (owned / buyable / earn-only, equipped, new). Built from the web's own catalogues (they carry the art) and priced and
 * filtered by the live store listing, as /store does: an item off sale and not owned is left out.
 */

import type { StoreProductDTO } from "@/lib/queries/store.queries";
import type { MessageKey } from "@/lib/i18n/messages";
import { getAvatarPart, type AvatarPart } from "@/lib/avatars/parts";
import { KIT_STORE_PARTS } from "@/lib/avatars/kit";
import { WL_FRAME_PARTS } from "@/lib/avatars/frames";
import { BALL_ITEMS, BUNDLES, CELEBRATION_ITEMS, TIFO_ITEMS, type Rarity } from "@/features/play-redesign/helplines/locker";
import { HELPLINES, helplineArt, packArt, type HelplineId } from "@/features/play-redesign/helplines/helplineDefs";
import { PACKS } from "@/features/play-redesign/helplines/helplineBag";
import { CARD_ANIMATIONS, CARD_ANIMATION_BUNDLE_ITEMS, CARD_ANIMATION_NAME_KEY, cardAnimationSlug, type CardAnimationId } from "@/features/card-animations/catalog";
import { STORE_FRAMES, TIERS, tierLabel, type Tier } from "@/features/flair/catalog";
import type { FrameRef } from "@/features/flair/FlairFrame";
import type { FlairCopy } from "@/features/flair/copy/en";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { MATCHDAY_MIX } from "@/features/zone-match/zoneMatch.tifos";
import { chestsFrom, coinPacksFrom } from "@/features/store/coins/realMoney";
import type { AvatarCustomization } from "@/types/game";
import { fill, type BrowseCopy } from "./copy";

export type SlotId = "frames" | "titles" | "celebrations" | "entrances" | "balls" | "cardAnimations" | "kit" | "helplines" | "coins";

/** Store order (SHARED-LOCKER §4): identity first, then match flair, kit, then the per-game and cash shelves. */
export const SLOTS: SlotId[] = ["frames", "celebrations", "entrances", "balls", "cardAnimations", "kit", "helplines", "coins"];
/** Slots a player wears (the dressing room's slot bar). */
export const LOOK_SLOTS: SlotId[] = ["kit", "frames", "cardAnimations", "celebrations", "entrances", "balls"];

export type ItemRarity = Rarity;
export const RARITY_RANK: Record<ItemRarity, number> = { free: 0, starter: 1, common: 2, rare: 3, epic: 4, legendary: 5 };
/** Locker colours (play-redesign/helplines/locker RARITY_COLOR), one set for every slot. */
export const RARITY_HEX: Record<ItemRarity, string> = { free: "#9aa4b2", starter: "#E6EAF0", common: "#5cc8ff", rare: "#2fd27a", epic: "#c084fc", legendary: "#FFC93C" };

export type Acquire = "buy" | "earn" | "free" | "cash";

export type ItemArt =
  | { kind: "ball"; id: string; src: string }
  | { kind: "tifo"; id: string }
  | { kind: "celebration"; id: string }
  | { kind: "cardAnimation"; id: CardAnimationId }
  | { kind: "frame"; frame: FrameRef }
  | { kind: "title"; text: string; seal: "bronze" | "silver" | "gold" | "animated" }
  | { kind: "kit"; part: AvatarPart }
  | { kind: "image"; src: string; tint?: [string, string] };

export interface BrowseItem {
  /** `${slot}:${id}`, unique. */
  key: string;
  slot: SlotId;
  id: string;
  /** Kit: the avatar slot (jersey, hair, boots…). Helplines: the game. */
  sub?: string;
  name: string;
  rarity: ItemRarity | null;
  acquire: Acquire;
  /** Coins (buy). */
  price: number | null;
  /** US cents (cash offers). */
  cashCents?: number;
  /** Earn-only: how to get it. */
  how?: string;
  owned: boolean;
  equipped: boolean;
  /** Helplines in your bag. */
  quantity?: number;
  /** Added this season (prototype: by product family; the real thing needs a server `addedAt`). */
  isNew: boolean;
  /** A set (bundle or a frame family) it belongs to. */
  set?: string;
  /** A bundle: the item keys it holds. */
  bundle?: { items: string[]; discountPercent: number };
  /** Cash offers: what is inside (a chest's lines). */
  contents?: string[];
  art: ItemArt;
  /** Catalogue order inside the slot (the "Featured" sort). */
  order: number;
}

export interface OwnedState {
  /** Inventory slugs (null: not known: signed out or loading). */
  slugs: Set<string> | null;
  helplines: Partial<Record<HelplineId, number>>;
  equipped: {
    customization: AvatarCustomization;
    celebration: string;
    ball: string;
    tifo: string;
    cardAnimation: string | null;
    frame: string | null;
    title: string | null;
  };
  /** Earned frames (WL / season item ids) and earned title ids. */
  earnedFrames: Set<string>;
  titles: Set<string>;
  /** Extra owned cosmetic ids from the lockers (`celebration:samba`…), in case the inventory hasn't loaded. */
  lockerOwned: Set<string>;
}

export const EMPTY_OWNED: OwnedState = {
  slugs: null,
  helplines: {},
  equipped: { customization: {}, celebration: "classic", ball: "classic", tifo: MATCHDAY_MIX, cardAnimation: null, frame: null, title: null },
  earnedFrames: new Set(),
  titles: new Set(),
  lockerOwned: new Set(),
};

type Meta = { game?: string; slot?: string; itemId?: string; rarity?: string; bundleId?: string; items?: string[]; discountPercent?: number; avatarPartId?: string };
const meta = (p: StoreProductDTO) => (p.metadata ?? {}) as Meta;

const NEW_SLUG = /^(profile_frame_|card_anim_|avatar_boots_|avatar_shorts_|avatar_socks_|avatar_earwear_)/;

/** Kit rarity from the price ladder (ECONOMY-V2 §5: Starter 600 · Common 1,500 · Rare 3,000 · Epic 5,000 · Legendary 8,000+). */
export function rarityFromPrice(price: number | null | undefined): ItemRarity {
  if (!price) return "free";
  if (price <= 600) return "starter";
  if (price <= 2000) return "common";
  if (price <= 3500) return "rare";
  if (price <= 6000) return "epic";
  return "legendary";
}

const asRarity = (r: unknown, fallback: ItemRarity): ItemRarity => (typeof r === "string" && r in RARITY_RANK ? (r as ItemRarity) : fallback);


/** Kit sub-slots in the store's order, with their existing section titles. */
export const KIT_SUBS: { id: string; slots: string[]; title: MessageKey }[] = [
  { id: "jersey", slots: ["jersey"], title: "store.jerseysTitle" },
  { id: "boots", slots: ["boots", "shorts", "socks"], title: "store.kitTitle" },
  { id: "hair", slots: ["hair"], title: "store.hairTitle" },
  { id: "headwear", slots: ["headwear"], title: "store.headwearTitle" },
  { id: "accessories", slots: ["earwear", "armwear", "wristwear", "facePaint"], title: "store.accessoriesTitle" },
  { id: "glasses", slots: ["glasses"], title: "store.glassesTitle" },
  { id: "facialHair", slots: ["facialHair"], title: "store.facialHairTitle" },
];
export const kitSubOf = (avatarSlot: string) => KIT_SUBS.find((s) => s.slots.includes(avatarSlot))?.id ?? "accessories";

export interface BuildInput {
  products: StoreProductDTO[] | null;
  owned: OwnedState;
  t: (key: MessageKey) => string;
  flair: FlairCopy;
  c: BrowseCopy;
  partName: (name: string) => string;
}

export function buildCatalog({ products, owned, t, flair, c, partName }: BuildInput): BrowseItem[] {
  const list = products ?? [];
  const ready = products !== null;
  const bySlug = new Map(list.map((p) => [p.slug, p]));
  const cosmetic = new Map<string, StoreProductDTO>();
  const bundles = new Map<string, StoreProductDTO>();
  for (const p of list) {
    const m = meta(p);
    if (p.type === "cosmetic" && m.slot && m.itemId) cosmetic.set(`${m.slot}:${m.itemId}`, p);
    if (p.type === "cosmetic_bundle" && m.bundleId) bundles.set(m.bundleId, p);
  }
  const hasSlug = (slug: string | undefined) => !!slug && !!owned.slugs?.has(slug);
  const out: BrowseItem[] = [];
  const push = (item: Omit<BrowseItem, "key">) => out.push({ ...item, key: `${item.slot}:${item.id}` });

  // Match flair from the Quiz Match shop's catalogues (names stay English in every language, as in the store).
  const flairSlots = [
    { slot: "celebrations" as const, kind: "celebration", items: CELEBRATION_ITEMS, equipped: owned.equipped.celebration },
    { slot: "entrances" as const, kind: "tifo", items: TIFO_ITEMS, equipped: owned.equipped.tifo },
    { slot: "balls" as const, kind: "ball", items: BALL_ITEMS, equipped: owned.equipped.ball },
  ];
  for (const { slot, kind, items, equipped } of flairSlots) {
    items.forEach((item, order) => {
      const product = cosmetic.get(`${kind}:${item.id}`);
      const free = item.rarity === "free";
      const own = free || hasSlug(product?.slug) || owned.lockerOwned.has(`${kind}:${item.id}`);
      if (ready && !free && !product && !own) return;
      const set = BUNDLES.find((b) => b.kind === kind && b.items.includes(item.id))?.name ?? (slot === "balls" && item.id.startsWith("classic") ? c.setClassics : undefined);
      push({
        slot,
        id: item.id,
        name: item.name,
        rarity: asRarity(product ? meta(product).rarity : item.rarity, item.rarity),
        acquire: free ? "free" : "buy",
        price: free ? 0 : product?.priceCents ?? null,
        owned: own,
        equipped: equipped === item.id,
        isNew: slot === "entrances" && !free,
        set,
        art: kind === "ball" ? { kind: "ball", id: item.id, src: ballImage(item.id as BallStyle) } : kind === "tifo" ? { kind: "tifo", id: item.id } : { kind: "celebration", id: item.id },
        order,
      });
    });
  }
  for (const bundle of BUNDLES) {
    const product = bundles.get(bundle.id);
    if (ready && !product) continue;
    const slot = bundle.kind === "ball" ? "balls" : bundle.kind === "tifo" ? "entrances" : "celebrations";
    const keys = bundle.items.map((id) => `${slot}:${id}`);
    const first = bundle.items[0];
    push({
      slot,
      id: `bundle-${bundle.id}`,
      name: bundle.name,
      rarity: "epic",
      acquire: "buy",
      price: product?.priceCents ?? null,
      owned: false,
      equipped: false,
      isNew: false,
      set: bundle.name,
      bundle: { items: keys, discountPercent: meta(product ?? ({} as StoreProductDTO)).discountPercent ?? 25 },
      art: bundle.kind === "ball" ? { kind: "ball", id: first, src: ballImage(first as BallStyle) } : bundle.kind === "tifo" ? { kind: "tifo", id: first } : { kind: "celebration", id: first },
      order: -1,
    });
  }

  // Card animations.
  CARD_ANIMATIONS.forEach((def, order) => {
    const slug = cardAnimationSlug(def.id);
    const product = bySlug.get(slug);
    const free = def.rarity === "free";
    const own = free || hasSlug(slug) || owned.lockerOwned.has(`cardAnimation:${def.id}`);
    if (ready && !free && !product && !own) return;
    push({
      slot: "cardAnimations",
      id: def.id,
      name: t(CARD_ANIMATION_NAME_KEY[def.id]),
      rarity: def.rarity,
      acquire: free ? "free" : "buy",
      price: free ? 0 : product?.priceCents ?? def.price,
      owned: own,
      equipped: (owned.equipped.cardAnimation ?? "idle-bounce") === def.id,
      isNew: !free,
      set: CARD_ANIMATION_BUNDLE_ITEMS.includes(def.id) ? t("cardAnimations.bundleName") : undefined,
      art: { kind: "cardAnimation", id: def.id },
      order,
    });
  });
  const skills = bySlug.get("card_anim_bundle_ball_skills");
  if (!ready || skills) {
    push({
      slot: "cardAnimations",
      id: "bundle-ball-skills",
      name: t("cardAnimations.bundleName"),
      rarity: "epic",
      acquire: "buy",
      price: skills?.priceCents ?? null,
      owned: false,
      equipped: false,
      isNew: true,
      set: t("cardAnimations.bundleName"),
      bundle: { items: CARD_ANIMATION_BUNDLE_ITEMS.map((id) => `cardAnimations:${id}`), discountPercent: 25 },
      art: { kind: "cardAnimation", id: CARD_ANIMATION_BUNDLE_ITEMS[3] },
      order: -1,
    });
  }

  // Frames: store frames (style) and earned frames (stamped, never sold: "How to get it").
  STORE_FRAMES.forEach((def, order) => {
    const product = bySlug.get(def.slug);
    const own = hasSlug(def.slug) || owned.lockerOwned.has(`frame:${def.id}`);
    if ((ready && !product && !own) || (!ready && def.group === "club")) return;
    push({
      slot: "frames",
      id: def.id,
      name: def.name,
      rarity: def.rarity,
      acquire: "buy",
      price: product?.priceCents ?? def.price,
      owned: own,
      equipped: owned.equipped.frame === def.id,
      isNew: true,
      set: def.group === "country" ? c.setCountry : def.group === "starter" ? c.setStarter : c.setClub,
      art: { kind: "frame", frame: { kind: "store", id: def.id } },
      order,
    });
  });
  WL_FRAME_PARTS.forEach((part, i) => {
    push({
      slot: "frames",
      id: part.id,
      name: t(part.nameKey as MessageKey),
      rarity: part.place === 1 ? "legendary" : part.place === 2 ? "epic" : "rare",
      acquire: "earn",
      price: null,
      how: t(part.howKey as MessageKey),
      owned: owned.earnedFrames.has(part.id),
      equipped: owned.equipped.frame === part.id,
      isNew: false,
      set: c.setWl,
      art: { kind: "frame", frame: { kind: "wl", place: part.place, stamp: { top: flair.badges.wl, bottom: flair.places[part.place] } } },
      order: 100 + i,
    });
  });
  TIERS.forEach((tier: Tier, i) => {
    const id = `frame_season_${tier.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}`;
    push({
      slot: "frames",
      id,
      name: `${flair.tiers[tier] ?? tierLabel(tier)} · S3`,
      rarity: i >= 8 ? "legendary" : i >= 4 ? "rare" : "common",
      acquire: "earn",
      price: null,
      how: fill(c.seasonFrameHow, { tier: flair.tiers[tier] ?? tierLabel(tier) }),
      owned: owned.earnedFrames.has(id),
      equipped: owned.equipped.frame === id,
      isNew: false,
      set: c.setSeason,
      art: { kind: "frame", frame: { kind: "season", tier, season: 3, stamp: { top: fill(flair.stamps.season, { season: 3, game: flair.games.zone_match }), bottom: flair.tiers[tier] ?? tier } } },
      order: 200 + i,
    });
  });

  // No titles here (owner 12-01): they are earned in games, never in the store; they live in the profile editor.

  // Avatar kit: every avatar part the listing sells (and the S3 kit parts), with the web's own art.
  const kitSeen = new Set<string>();
  const kitParts: { part: AvatarPart; product: StoreProductDTO | undefined }[] = [];
  for (const p of list) {
    const m = meta(p);
    if (p.type !== "avatar" || !m.avatarPartId || !m.slot) continue;
    const part = getAvatarPart(m.avatarPartId);
    if (!part || part.rewardOnly || part.free || kitSeen.has(part.id)) continue;
    kitSeen.add(part.id);
    kitParts.push({ part, product: p });
  }
  if (!ready) for (const part of KIT_STORE_PARTS) kitParts.push({ part, product: undefined });
  kitParts.forEach(({ part, product }, order) => {
    const price = product?.priceCents ?? part.priceCoins ?? null;
    push({
      slot: "kit",
      id: part.id,
      sub: kitSubOf(part.slot),
      name: partName(part.name),
      rarity: rarityFromPrice(price),
      acquire: "buy",
      price,
      owned: hasSlug(part.productSlug ?? product?.slug),
      equipped: (owned.equipped.customization as Record<string, unknown>)[part.slot] === part.id,
      isNew: NEW_SLUG.test(product?.slug ?? part.productSlug ?? ""),
      set: part.art ? c.setBoots : undefined,
      art: { kind: "kit", part },
      order,
    });
  });

  // Helplines: per-game consumables (Quiz Match only today), singles then packs.
  HELPLINES.forEach((h, order) => {
    const product = bySlug.get(`zm_helpline_${h.id}`);
    if (ready && !product) return;
    push({
      slot: "helplines",
      id: h.id,
      sub: "zone_match",
      name: h.name,
      rarity: null,
      acquire: "buy",
      price: product?.priceCents ?? h.coins,
      owned: false,
      equipped: false,
      quantity: owned.helplines[h.id] ?? 0,
      isNew: false,
      how: h.what,
      art: { kind: "image", src: helplineArt(h.id), tint: [h.color, h.deep] },
      order,
    });
  });
  PACKS.forEach((pack, order) => {
    const product = bySlug.get(`zm_pack_${pack.id.replace(/-/g, "_")}`) ?? list.find((p) => p.type === "helpline_pack" && (meta(p) as { packId?: string }).packId === pack.id);
    if (ready && !product) return;
    push({
      slot: "helplines",
      id: `pack-${pack.id}`,
      sub: "zone_match",
      name: pack.name,
      rarity: null,
      acquire: "buy",
      price: product?.priceCents ?? pack.price,
      owned: false,
      equipped: false,
      isNew: false,
      how: pack.tagline,
      art: { kind: "image", src: packArt(pack.id), tint: pack.colors as [string, string] },
      order: 20 + order,
    });
  });

  // Cash offers: real-money packs and fixed-content chests (the cash switch is off: shown, not sold).
  coinPacksFrom(list).forEach((pack, order) => {
    push({
      slot: "coins",
      id: pack.slug,
      name: `${pack.coins.toLocaleString("en-US")}`,
      rarity: null,
      acquire: "cash",
      price: null,
      cashCents: pack.priceCents,
      owned: false,
      equipped: false,
      isNew: false,
      art: { kind: "image", src: pack.art },
      order,
    });
  });
  chestsFrom(list).forEach((chest, order) => {
    push({
      slot: "coins",
      id: chest.slug,
      name: t(chest.tier === "starter_kit" ? "store.rm.starterKit" : "store.rm.seasonSet"),
      rarity: null,
      acquire: "cash",
      price: null,
      cashCents: chest.priceCents,
      owned: false,
      equipped: false,
      isNew: false,
      contents: chest.lines.map((line) =>
        line.kind === "coins" ? fill(t("store.rm.coins"), { count: line.coins.toLocaleString() })
          : line.kind === "cardAnimation" ? t(CARD_ANIMATION_NAME_KEY[line.itemId as CardAnimationId] ?? "cardAnimations.title")
            : line.kind === "frame" ? STORE_FRAMES.find((f) => f.id === line.itemId)?.name ?? line.itemId
              : [...BALL_ITEMS, ...CELEBRATION_ITEMS, ...TIFO_ITEMS].find((x) => x.id === line.itemId)?.name ?? line.itemId),
      art: { kind: "image", src: chest.tier === "season_set" ? "/assets/store/coin_vault.webp" : "/assets/store/coin_pouch.webp" },
      order: 10 + order,
    });
  });

  // Bundles: owned once every item is; the price is 25 % off what you don't own yet (as the server quotes it).
  const byKey = new Map(out.map((i) => [i.key, i]));
  for (const item of out) {
    if (!item.bundle) continue;
    const kids = item.bundle.items.map((k) => byKey.get(k)).filter((k): k is BrowseItem => !!k);
    const missing = kids.filter((k) => !k.owned);
    item.owned = kids.length > 0 && missing.length === 0;
    const worth = missing.reduce((sum, k) => sum + (k.price ?? 0), 0);
    if (worth > 0) item.price = Math.round((worth * (1 - item.bundle.discountPercent / 100)) / 100) * 100;
  }
  return out;
}

/* ── filters and sorts ─────────────────────────────────────────────────────────────────────────── */

export type OwnFilter = "all" | "owned" | "notOwned" | "earn";
export type SortId = "featured" | "priceLow" | "priceHigh" | "rarity" | "name";

export interface Filters {
  own: OwnFilter;
  rarities: ItemRarity[];
  newOnly: boolean;
  query: string;
  /** Kit sub-slot or helpline game. */
  sub: string | null;
}

export const NO_FILTERS: Filters = { own: "all", rarities: [], newOnly: false, query: "", sub: null };

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase();

/** Which filters mean anything for these items (Titles have no rarity or price; Coins nothing to own). */
export function facets(items: BrowseItem[]) {
  return {
    rarity: items.some((i) => i.rarity && i.rarity !== "free"),
    earn: items.some((i) => i.acquire === "earn"),
    buy: items.some((i) => i.acquire === "buy"),
    own: items.some((i) => i.acquire !== "cash" && i.slot !== "helplines"),
    isNew: items.some((i) => i.isNew),
    price: items.some((i) => i.price || i.cashCents),
  };
}

export function applyFilters(items: BrowseItem[], f: Filters, isUnseen: (key: string) => boolean, rarityLabel?: (r: ItemRarity) => string): BrowseItem[] {
  const q = norm(f.query.trim());
  return items.filter((i) => {
    if (f.own === "owned" && !i.owned) return false;
    if (f.own === "notOwned" && (i.owned || i.acquire === "earn" || i.acquire === "free")) return false;
    if (f.own === "earn" && i.acquire !== "earn") return false;
    if (f.rarities.length && (!i.rarity || !f.rarities.includes(i.rarity))) return false;
    if (f.newOnly && !(i.isNew && isUnseen(i.key))) return false;
    if (f.sub && i.sub !== f.sub) return false;
    if (q && !norm(`${i.name} ${i.set ?? ""} ${i.rarity ?? ""} ${i.rarity && rarityLabel ? rarityLabel(i.rarity) : ""}`).includes(q)) return false;
    return true;
  });
}

/**
 * `ownedFirst`: the locker view (what you have, equipped first); otherwise the store view (what you can still get
 * first, owned last). Bundles lead the store view.
 */
export function sortItems(items: BrowseItem[], sort: SortId, ownedFirst = false): BrowseItem[] {
  const cost = (i: BrowseItem) => i.price ?? (i.cashCents ? i.cashCents / 100 : Number.POSITIVE_INFINITY);
  const by: Record<SortId, (a: BrowseItem, b: BrowseItem) => number> = {
    featured: (a, b) => a.order - b.order,
    priceLow: (a, b) => cost(a) - cost(b) || a.order - b.order,
    priceHigh: (a, b) => (b.price ?? (b.cashCents ? b.cashCents / 100 : -1)) - (a.price ?? (a.cashCents ? a.cashCents / 100 : -1)) || a.order - b.order,
    rarity: (a, b) => RARITY_RANK[b.rarity ?? "free"] - RARITY_RANK[a.rarity ?? "free"] || a.order - b.order,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  const state = (i: BrowseItem) => (ownedFirst ? (i.equipped ? 0 : i.owned ? 1 : i.acquire === "buy" ? 2 : 3) : i.owned || i.acquire === "free" ? 2 : i.acquire === "earn" ? 1 : 0);
  return [...items].sort((a, b) => state(a) - state(b) || by[sort](a, b));
}

/** Owned / total for progress, bundles and cash offers left out (they are not collectibles). */
export function progress(items: BrowseItem[]) {
  const real = items.filter((i) => !i.bundle && i.acquire !== "cash" && i.slot !== "helplines");
  return { owned: real.filter((i) => i.owned).length, total: real.length };
}

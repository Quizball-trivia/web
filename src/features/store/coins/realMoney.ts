"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import type { StoreProductDTO } from "@/lib/queries/store.queries";
import { getAvatarPart } from "@/lib/avatars/parts";
import { useAuthStore } from "@/stores/auth.store";
import type { paths } from "@/types/api.generated";
import { cardAnimation } from "@/features/card-animations/catalog";
import { STORE_FRAME_BY_ID, type StoreFrameId } from "@/features/flair/catalog";
import { findItem, type CosmeticKind, type Rarity } from "@/features/play-redesign/cosmetics/locker";
import { isEmoteSetId, type EmoteSetId } from "@/features/emotes/emotes";
import { isToxicArt, isToxicGoal, type ToxicArt } from "@/features/store/toxic/catalog";

/*
 * Season 3 real-money products (Stripe Checkout): three coin packs and two bundles, the Fan Kit, made for each player from
 * their favourite club and country, and the Toxic Cards (the Starter Kit and the Season Set are off sale since
 * 2026-12-25; their receipts still open). The server quotes what each gives this account now (price tier of the request's country, owned
 * items paid as coins); checkout sends that quote's hash back so nothing other than what was shown can be charged.
 */

export type RealMoneyOffers = paths["/api/v1/store/real-money/offers"]["get"]["responses"]["200"]["content"]["application/json"];
export type RealMoneyOffer = RealMoneyOffers["offers"][number];
export type RealMoneyQuote = RealMoneyOffer["quote"];
export type RealMoneyPurchase = paths["/api/v1/store/real-money/purchases/{sessionId}"]["get"]["responses"]["200"]["content"]["application/json"];
export type RealMoneyResult = NonNullable<RealMoneyPurchase["result"]>;

export const REAL_MONEY_OFFERS_KEY = ["store", "real-money", "offers"] as const;

/** `standard`: show the standard prices whatever the country (after a card from a standard-price country was refused). */
export function useRealMoneyOffers(enabled: boolean, standard = false) {
  if (process.env.NEXT_PUBLIC_NATIVE_APP === "1") standard = true;
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const club = useAuthStore((s) => s.user?.favorite_club ?? null);
  const country = useAuthStore((s) => s.user?.country ?? null);
  return useQuery({
    // Per account: a quote (owned items) belongs to one buyer, and the Fan Kit in it to their club and country.
    queryKey: [...REAL_MONEY_OFFERS_KEY, userId, club, country, standard ? "standard" : "local"],
    queryFn: () => apiFetch("get", "/api/v1/store/real-money/offers", standard ? { query: { tier: "standard" } } : {}),
    enabled: enabled && signedIn,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

type CheckoutLocale = NonNullable<paths["/api/v1/store/checkout"]["post"]["requestBody"]["content"]["application/json"]["locale"]>;
const CHECKOUT_LOCALES: readonly CheckoutLocale[] = ["en", "de", "el", "es", "fr", "it", "id", "ar", "ka", "pt", "ru", "tr"];

/** `locale` localises Stripe's page and the withdrawal-waiver line above its pay button (paying there is the consent). */
/** `expectedUser`: the account the checkout is for; the server refuses it (409 account_mismatch) if another one signs it. */
export async function startRealMoneyCheckout(input: { productSlug: string; quoteHash: string; choice?: string; standard: boolean; locale: string; expectedUser?: string; signal?: AbortSignal; replaces?: readonly string[] }) {
  const locale = CHECKOUT_LOCALES.find((l) => l === input.locale);
  if (process.env.NEXT_PUBLIC_NATIVE_APP === "1") throw Error("Use device billing");
  return apiFetch("post", "/api/v1/store/checkout", {
    ...(input.signal ? { signal: input.signal } : {}),
    body: {
      productSlug: input.productSlug,
      quoteHash: input.quoteHash,
      ...(locale ? { locale } : {}),
      ...(input.choice ? { choice: input.choice } : {}),
      ...(input.standard ? { tier: "standard" as const } : {}),
      ...(input.replaces ? { replaces: [...input.replaces] } : {}),
    },
    headers: expectedUserHeaders(input.expectedUser),
  });
}

export async function fetchRealMoneyPurchase(sessionId: string) {
  return apiFetch("get", "/api/v1/store/real-money/purchases/{sessionId}", { params: { sessionId } });
}

/** A Checkout session id from the success URL, or null when it is missing or malformed. */
export function checkoutSessionFromParams(params: Pick<URLSearchParams, "get">): string | null {
  if (params.get("purchase") !== "success") return null;
  const session = params.get("session");
  return session && /^cs_[A-Za-z0-9_]{1,250}$/.test(session) ? session : null;
}

export function formatUsd(cents: number, locale = "en-US"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(cents / 100);
}

/** The quote of an offer for a picked option (the offer's own quote when it has no pick). */
export function quoteFor(offer: RealMoneyOffer, choice: string | null): { quote: RealMoneyQuote; quoteHash: string } | null {
  if (!offer.choices) return { quote: offer.quote, quoteHash: offer.quoteHash };
  const picked = offer.choices.find((c) => c.slug === choice);
  return picked ? { quote: picked.quote, quoteHash: picked.quoteHash } : null;
}

/* ── packs ──────────────────────────────────────────────────────────── */

export interface CoinPackView {
  slug: string;
  coins: number;
  /** Standard price; the offer's quote carries the price in the buyer's tier. */
  priceCents: number;
  art: string;
  tag: "popular" | "bestValue" | null;
}

const PACK_ART = ["/assets/store/coin_pouch.webp", "/assets/store/coin_chest.webp", "/assets/store/coin_vault.webp"];
const PACK_TAG: Record<string, CoinPackView["tag"]> = { s3_coins_18000: "popular", s3_coins_38000: "bestValue" };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export function coinPacksFrom(products: Pick<StoreProductDTO, "slug" | "type" | "metadata" | "priceCents">[]): CoinPackView[] {
  return products
    .filter((p) => p.type === "coin_pack" && isRecord(p.metadata) && p.metadata.season === 3 && typeof p.metadata.coins === "number")
    .sort((a, b) => a.priceCents - b.priceCents)
    .map((p, i) => ({
      slug: p.slug,
      coins: (p.metadata as { coins: number }).coins,
      priceCents: p.priceCents,
      art: PACK_ART[Math.min(i, PACK_ART.length - 1)],
      tag: PACK_TAG[p.slug] ?? null,
    }));
}

/* ── bundles ────────────────────────────────────────────────────────── */

export type ChestTier = "starter_kit" | "season_set" | "fan_kit" | "toxic_cards";

/** An item line: `name` is the server's (localized) when the line came from the offer, for items the web doesn't know. */
interface ItemLineBase { slug: string; itemId: string; rarity: Rarity; name?: Record<string, string>; /** `rarity` is a stand-in: say nothing about it. */ unrated?: true; /** Its price in coins in the store, when it is sold there. */ price?: number }

export type ChestLine =
  | { kind: "coins"; coins: number }
  | ({ kind: "cosmetic"; slot: CosmeticKind } & ItemLineBase)
  | ({ kind: "frame" } & ItemLineBase)
  | ({ kind: "cardAnimation" } & ItemLineBase)
  /** An avatar jersey (`itemId`: its avatar part id); `asset`: its flat picture. */
  | ({ kind: "jersey"; asset: string } & ItemLineBase)
  /** A celebration for one moment of the ranked games (Toxic Cards). */
  | ({ kind: "moment" } & ItemLineBase & { itemId: ToxicArt })
  /** A set of emotes. */
  | ({ kind: "emoteSet" } & ItemLineBase & { itemId: EmoteSetId });

export type ItemLine = Exclude<ChestLine, { kind: "coins" }>;

/** One shirt of a Fan Kit; with several versions the buyer picks which. */
export interface FanKitShirt {
  key: string;
  kind: "club" | "nation" | "classic";
  /** A national shirt's country (ISO code, or GB-ENG and the like). */
  code: string | null;
  options: { era: "current" | "alt" | "retro"; line: ItemLine; owned: boolean }[];
}

/** Whose Fan Kit it is: the canonical club id and the country code, null where the player has none we draw. */
export interface FanKitOwner { club: string | null; country: string | null }

export interface FanKitContents extends FanKitOwner {
  shirts: FanKitShirt[];
  extras: ItemLine[];
}

export interface ChestView {
  slug: string;
  tier: ChestTier;
  /** Standard price; the offer's quote carries the price in the buyer's tier. */
  priceCents: number;
  coins: number;
  /** Fixed contents: coins first (when it has any), then the items. */
  lines: ChestLine[];
  /** The buyer picks one of these (the Starter Kit's balls); empty when there is no such pick. */
  options: ItemLine[];
  /** The Fan Kit of a signed-in player (a guest's is an example: plain lines). `lines` are its default pick's. */
  fanKit?: FanKitContents;
}

const TIERS: readonly ChestTier[] = ["starter_kit", "season_set", "fan_kit", "toxic_cards"];
const coinsHead = (coins: number): ChestLine[] => (coins > 0 ? [{ kind: "coins", coins }] : []);

/** A line of the Toxic Cards: one of its celebrations or a set of its emotes. */
export const isToxicLine = (line: ChestLine): boolean => line.kind === "moment" || line.kind === "emoteSet" || (line.kind === "cosmetic" && line.slot === "celebration" && isToxicGoal(line.itemId));

/** A jersey's flat picture: the one the avatar wears (a redrawn jersey's product still names its old file), else its product's. */
const jerseyArt = (partId: string, product?: string | null) => getAvatarPart(partId)?.asset || product || `/assets/store/collection/${partId}.webp`;

/** `unrated`: the tier to show when the line has none (the offer's lines may be unrated); none: not drawable. */
export function lineOf(slug: string, type: unknown, meta: Record<string, unknown>, name?: Record<string, string>, unrated?: Rarity): ItemLine | null {
  const rarity = typeof meta.rarity === "string" ? (meta.rarity as Rarity) : unrated;
  if (type === "avatar") {
    // The one avatar part a bundle holds: a jersey, known by its part id (the offer sends it as `itemId`).
    const partId = typeof meta.itemId === "string" ? meta.itemId : typeof meta.avatarPartId === "string" ? meta.avatarPartId : null;
    if (meta.slot !== "jersey" || !partId || !rarity) return null;
    const asset = jerseyArt(partId, typeof meta.assetUrl === "string" ? meta.assetUrl : null);
    return { kind: "jersey", asset, slug, itemId: partId, rarity, ...(name ? { name } : {}) };
  }
  if (type !== "cosmetic" || typeof meta.itemId !== "string" || !rarity) return null;
  const base: ItemLineBase = { slug, itemId: meta.itemId, rarity, ...(name ? { name } : {}) };
  if (meta.slot === "card_animation") return { kind: "cardAnimation", ...base };
  if (meta.slot === "frame") return { kind: "frame", ...base };
  if (meta.slot === "moment") return isToxicArt(meta.itemId) ? { kind: "moment", ...base, itemId: meta.itemId } : null;
  if (meta.slot === "emote_set") return isEmoteSetId(meta.itemId) ? { kind: "emoteSet", ...base, itemId: meta.itemId } : null;
  if (meta.slot === "ball" || meta.slot === "celebration" || meta.slot === "tifo") return { kind: "cosmetic", slot: meta.slot, ...base };
  return null;
}

function itemLine(child: StoreProductDTO | undefined): ItemLine | null {
  if (!child || !isRecord(child.metadata)) return null;
  // A jersey has no name list in the web: it carries the catalogue's own name.
  const line = lineOf(child.slug, child.type, child.metadata, child.type === "avatar" && isRecord(child.name) ? (child.name as Record<string, string>) : undefined);
  return line && priced(line, child);
}
const priced = (line: ItemLine, product: StoreProductDTO | undefined): ItemLine =>
  (product && product.currency === "coins" && product.priceCents > 0 ? { ...line, price: product.priceCents } : line);

/** A bundle line as the offer describes it (the server lists every line, sold on its own or not). */
export interface OfferContentLine {
  slug: string;
  line: "fixed" | "option";
  type: string;
  name: Record<string, string>;
  slot: string | null;
  itemId: string | null;
  rarity: string | null;
}

/** The offer's own description of its bundle's lines; null when the offer has none (an older server). */
export function offerContents(offer: unknown): OfferContentLine[] | null {
  const raw = isRecord(offer) ? offer.contents : undefined;
  if (!Array.isArray(raw)) return null;
  const out: OfferContentLine[] = [];
  for (const c of raw) {
    if (!isRecord(c) || typeof c.slug !== "string" || (c.line !== "fixed" && c.line !== "option")) return null;
    const name = isRecord(c.name) ? Object.fromEntries(Object.entries(c.name).filter((e): e is [string, string] => typeof e[1] === "string")) : {};
    const text = (v: unknown) => (typeof v === "string" ? v : null);
    out.push({ slug: c.slug, line: c.line, type: String(c.type), name, slot: text(c.slot), itemId: text(c.itemId), rarity: text(c.rarity) });
  }
  return out;
}

/**
 * The bundles on sale. Drawn from each bundle's offer when it describes its lines (an item sold only inside a bundle,
 * like the Season Set's Season 3 Ball, is never listed on its own), else from the catalogue (every item listed, or one of the Toxic Cards).
 * `offers`: the real-money offers by slug (a guest has none: the catalogue then).
 */
export function chestsFrom(products: StoreProductDTO[], offers?: ReadonlyMap<string, RealMoneyOffer>): ChestView[] {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  return products
    .filter((p) => p.type === "chest" && isRecord(p.metadata))
    .sort((a, b) => a.priceCents - b.priceCents)
    .flatMap((p) => {
      const metadata = p.metadata as { chestId?: unknown; coins?: unknown; contents?: unknown; choice?: { options?: unknown } };
      const tier = TIERS.find((id) => id === metadata.chestId);
      if (!tier || typeof metadata.coins !== "number" || !Array.isArray(metadata.contents)) return [];
      const offer = offers?.get(p.slug);
      // The offer is what gets charged and granted: its coins, not a catalogue loaded earlier.
      const coins = typeof offer?.quote?.coins === "number" ? offer.quote.coins : metadata.coins;
      const view = (lines: ItemLine[], options: ItemLine[]): ChestView[] =>
        [{ slug: p.slug, tier, priceCents: p.priceCents, coins, lines: [...coinsHead(coins), ...lines], options }];

      // Only the options the offer quotes can be picked (an older offer without lines included).
      const quoted = offer ? new Set((offer.choices ?? []).map((choice) => choice.slug)) : null;
      const described = offer ? offerContents(offer) : null;
      // An offer that lists no lines for a bundle with contents says nothing: the catalogue then.
      if (described && (described.length > 0 || metadata.contents.length === 0)) {
        // A jersey's picture is its catalogue product's (the offer names the part, not the file).
        const assetOf = (child: StoreProductDTO | undefined) => (child && isRecord(child.metadata) && typeof child.metadata.assetUrl === "string" ? child.metadata.assetUrl : undefined);
        // A line the offer can't describe falls back to its catalogue product; an unrated one shows as Common.
        const fromOffer = (c: OfferContentLine) =>
          itemLine(bySlug.get(c.slug)) && !c.rarity ? itemLine(bySlug.get(c.slug))
            : lineOf(c.slug, c.type, { slot: c.slot, itemId: c.itemId, rarity: c.rarity, assetUrl: assetOf(bySlug.get(c.slug)) }, c.name, "common") ?? itemLine(bySlug.get(c.slug));
        if (offer?.fanKit) {
          const kit = fanKitContents(offer.fanKit, described.flatMap((c) => {
            const line = fromOffer(c);
            return line ? [priced(line, bySlug.get(c.slug))] : [];
          }), offer.choices);
          const drawn: ChestView = { slug: p.slug, tier, priceCents: p.priceCents, coins, lines: coinsHead(coins), options: [], ...(kit ? { fanKit: kit } : {}) };
          return kit ? [{ ...drawn, lines: linesWithPick(drawn, offer.quote.choice) }] : [];
        }
        const lines: ItemLine[] = [];
        for (const c of described.filter((c) => c.line === "fixed")) {
          const line = fromOffer(c);
          if (!line) return [];
          lines.push(line);
        }
        const optionLines = described.filter((c) => c.line === "option");
        const options = optionLines.flatMap((c) => (quoted && !quoted.has(c.slug) ? [] : fromOffer(c) ?? []));
        if (optionLines.length > 0 && options.length === 0) return [];
        return view(lines, options);
      }

      const lines: ItemLine[] = [];
      for (const raw of metadata.contents) {
        // The Toxic Cards are never listed one by one: without an offer (signed out) their slugs say what they are.
        const line = isRecord(raw) && typeof raw.slug === "string" ? itemLine(bySlug.get(raw.slug)) ?? (tier === "toxic_cards" ? lineFromSlug(raw.slug) : null) : null;
        if (!line) return [];
        lines.push(line);
      }
      const rawOptions = Array.isArray(metadata.choice?.options) ? metadata.choice.options : [];
      // An option off sale is simply not offered; a pick with nothing left to pick is not sold.
      const options = rawOptions.flatMap((slug) => (typeof slug === "string" && (!quoted || quoted.has(slug)) ? itemLine(bySlug.get(slug)) ?? [] : []));
      if (rawOptions.length > 0 && options.length === 0) return [];
      return view(lines, options);
    });
}

/** An offer's Fan Kit with its lines; null when a shirt of it can't be drawn. A version no quote sells is left out. */
function fanKitContents(kit: NonNullable<RealMoneyOffer["fanKit"]>, lines: readonly ItemLine[], choices: RealMoneyOffer["choices"]): FanKitContents | null {
  const bySlug = new Map(lines.map((line) => [line.slug, line]));
  const sold = choices && new Set(choices.flatMap((choice) => choice.slug.split(PICK_JOIN)));
  const shirts = kit.slots.map((slot): FanKitShirt => ({
    key: slot.key, kind: slot.kind, code: slot.code,
    options: slot.options.flatMap(({ era, slug, owned }) => {
      const line = bySlug.get(slug);
      return line && (!sold || slot.options.length === 1 || sold.has(slug)) ? [{ era, line, owned }] : [];
    }),
  }));
  if (shirts.some((shirt) => shirt.options.length === 0)) return null;
  const versions = new Set(kit.slots.flatMap((slot) => slot.options.map((option) => option.slug)));
  return { club: kit.club, country: kit.country, shirts, extras: lines.filter((line) => !versions.has(line.slug)) };
}

/** A Fan Kit's pick: the chosen version of each shirt that has several, in the kit's order. */
const PICK_JOIN = "+";

/** The versions a pick gives, one per shirt. */
export function shirtsWithPick(kit: FanKitContents, choice: string | null | undefined): FanKitShirt["options"] {
  const picked = new Set(choice?.split(PICK_JOIN));
  return kit.shirts.map((shirt) => shirt.options.find((option) => picked.has(option.line.slug)) ?? shirt.options[0]!);
}

/** The pick with this version instead of the shirt's other one. */
export function repick(shirt: FanKitShirt, choice: string, slug: string): string {
  return choice.split(PICK_JOIN).map((picked) => (shirt.options.some((option) => option.line.slug === picked) ? slug : picked)).join(PICK_JOIN);
}

const PAID_TIER: Record<string, ChestTier> = { s3_starter_kit: "starter_kit", s3_season_set: "season_set", s3_fan_kit: "fan_kit", s3_toxic_cards: "toxic_cards" };
const COSMETIC_SLUG = { ball: "ball", cel: "celebration", tifo: "tifo" } as const satisfies Record<string, CosmeticKind>;

const rated = (rarity: Rarity | undefined): Pick<ItemLineBase, "rarity" | "unrated"> => (rarity ? { rarity } : { rarity: "common", unrated: true });

/** A bundle item known by its slug alone, for a receipt the catalogue and the offers can't describe. */
export function lineFromSlug(slug: string): ItemLine | null {
  const cosmetic = /^zm_(ball|cel|tifo)_(.+)$/.exec(slug);
  if (cosmetic) {
    const slot = COSMETIC_SLUG[cosmetic[1] as keyof typeof COSMETIC_SLUG];
    return { kind: "cosmetic", slot, slug, itemId: cosmetic[2]!, ...rated(slot === "celebration" && isToxicGoal(cosmetic[2]!) ? "legendary" : findItem(slot, cosmetic[2]!)?.rarity) };
  }
  const moment = /^toxic_moment_(.+)$/.exec(slug)?.[1];
  if (moment) return isToxicArt(moment) ? { kind: "moment", slug, itemId: moment, rarity: "epic" } : null;
  const emotes = /^toxic_emotes_(.+)$/.exec(slug)?.[1];
  if (emotes) return isEmoteSetId(emotes) ? { kind: "emoteSet", slug, itemId: emotes, rarity: "epic" } : null;
  const move = /^card_anim_(.+)$/.exec(slug);
  if (move) {
    const itemId = move[1]!.replaceAll("_", "-");
    return { kind: "cardAnimation", slug, itemId, ...rated(cardAnimation(itemId)?.rarity) };
  }
  const frame = /^profile_(frame_.+)$/.exec(slug);
  if (frame) return { kind: "frame", slug, itemId: frame[1]!, ...rated(STORE_FRAME_BY_ID[frame[1] as StoreFrameId]?.rarity) };
  const jersey = /^avatar_(jersey_(.+))$/.exec(slug);
  if (jersey) {
    const name = jersey[2]!.split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
    return { kind: "jersey", asset: jerseyArt(jersey[1]!), slug, itemId: jersey[1]!, name: { en: name }, ...rated(undefined) };
  }
  return null;
}

/**
 * What a paid bundle gave, from the purchase itself: today's catalogue and offers only draw it, so a bundle that
 * changed or didn't load still shows every item. Null when the purchase is no bundle.
 */
export function bundleReceipt(purchase: Pick<RealMoneyPurchase, "productSlug" | "productType" | "quote">, result: Pick<RealMoneyResult, "coins" | "items" | "converted">, chests: readonly ChestView[], products: StoreProductDTO[]): { tier: ChestTier; kit: FanKitOwner | null; entries: { line: ChestLine; convertedTo?: number }[] } | null {
  if (purchase.productType !== "chest") return null;
  const chest = chests.find((c) => c.slug === purchase.productSlug);
  const tier = chest?.tier ?? PAID_TIER[purchase.productSlug];
  if (!tier) return null;
  const converted = new Map(result.converted.map((entry) => [entry.slug, entry.coins]));
  const granted = new Set([...result.items.map((item) => item.slug), ...converted.keys()]);
  const drawn = chest ? linesWithPick(chest, purchase.quote.choice).filter((line): line is ItemLine => line.kind !== "coins" && granted.has(line.slug)) : [];
  const missing = [...granted].filter((slug) => !drawn.some((line) => line.slug === slug));
  const found = missing.flatMap((slug) => itemLine(products.find((p) => p.slug === slug)) ?? lineFromSlug(slug) ?? []);
  // A Fan Kit in the order it was sold, whatever the offer is now: the club's shirt first, the one the player is dressed in.
  const order = purchase.quote.kit ? purchase.quote.items.map((item) => item.slug) : [];
  const place = (line: ItemLine) => (order.includes(line.slug) ? order.indexOf(line.slug) : order.length);
  const lines = [...drawn, ...found].sort((a, b) => place(a) - place(b));
  return { tier, kit: purchase.quote.kit ?? null, entries: [...coinsHead(result.coins).map((line) => ({ line })), ...lines.map((line) => ({ line, convertedTo: converted.get(line.slug) }))] };
}

/** Bundle items the quote pays as coins because the buyer owns them (slug → coins). */
export function ownedConversions(quote: RealMoneyQuote | undefined): Map<string, number> {
  return new Map((quote?.converted ?? []).map((entry) => [entry.slug, entry.coins]));
}

/** What a bundle gives with a pick: its fixed lines with the picked option after the coins. */
export function linesWithPick(chest: ChestView, choice: string | null | undefined): ChestLine[] {
  const coins = chest.lines.filter((line) => line.kind === "coins");
  if (chest.fanKit) return [...coins, ...shirtsWithPick(chest.fanKit, choice).map((option) => option.line), ...chest.fanKit.extras];
  const picked = chest.options.find((o) => o.slug === choice);
  return picked ? [...coins, picked, ...chest.lines.slice(coins.length)] : chest.lines;
}

/** Lines the buyer has already and doesn't get again: a Fan Kit's owned shirt, whatever a quote of the Toxic Cards leaves out. */
export function notGiven(chest: ChestView, quote: RealMoneyQuote | undefined, choice: string | null): ReadonlySet<string> {
  if (chest.fanKit) return new Set(shirtsWithPick(chest.fanKit, choice).flatMap((option) => (option.owned ? [option.line.slug] : [])));
  if (chest.tier !== "toxic_cards" || !quote) return new Set();
  const given = new Set(quote.items.map((item) => item.slug));
  return new Set(chest.lines.flatMap((line) => (line.kind === "coins" || given.has(line.slug) ? [] : [line.slug])));
}

/** The region name of a card's country in the reader's language (the code itself when unknown). */
export function countryName(code: string | null | undefined, locale: string): string {
  if (!code) return "";
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

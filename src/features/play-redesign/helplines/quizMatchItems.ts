"use client";

import { withLocalRewards } from "@/features/store/localMatchCatalogue";
import { createContext, useCallback, useContext, useMemo } from "react";

import { SEASON_3_ENABLED } from "@/lib/config";
import { useLocalCosmetic } from "@/features/store/useLocalCosmetic";
import { setBallStyle, useBallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import {
  FREE_DEFAULTS,
  cosmeticPrice,
  useBuyZoneItem,
  useEquipZoneItem,
  useZoneCatalogue,
  useZoneCoins,
  useZoneLocker,
  type PurchaseFailure,
  type ZoneCatalogue,
} from "@/features/zone-match/api/zoneItems";
import { SINGLE_PRICE, bag, useHelplineBag, type HelplinePack } from "./helplineBag";
import type { HelplineId } from "./helplineDefs";
import { useAuthStore } from "@/stores/auth.store";
import { BALL_ITEMS, CELEBRATION_ITEMS, TIFO_ITEMS, findItem, itemPrice as listPrice, locker, useLocker, type CosmeticBundle, type CosmeticItem, type CosmeticKind, type Locker } from "./locker";

/*
 * The Quiz Match shop's items, one shape for the screens. Season 3 on: the server (real coins, the account's locker,
 * purchases with request ids, equipping). Off: the browser prototype (helplineBag / locker) the dev pages still use.
 */

export type BuyResult = { ok: true; granted?: Record<string, number> } | { ok: false; reason: PurchaseFailure };

export interface QuizMatchItems {
  /** Server-backed (Season 3). */
  server: boolean;
  signedIn: boolean;
  /** The locker has loaded (always true for the prototype; a guest has nothing to load). */
  ready: boolean;
  /** The locker could not be read (after retries): what you own is unknown, so nothing is offered as if unowned. */
  failed: boolean;
  /** Coins to spend (null: not known yet). */
  coins: number | null;
  owned: Record<HelplineId, number>;
  my: Locker;
  helplinePrice: (id: HelplineId) => number | null;
  packPrice: (pack: HelplinePack) => number | null;
  itemPrice: (kind: CosmeticKind, item: CosmeticItem) => number | null;
  /** The bundle's product slug (server: the card asks the server for its exact quote). */
  bundleSlug: (bundle: CosmeticBundle) => string | null;
  /** The bundle's price with nothing owned (shown signed out, where there is no quote). */
  bundleListPrice: (bundle: CosmeticBundle) => number | null;
  /** Whether the shop shows the item: on sale (priced), owned, or the catalogue still loading. Off sale and not owned: hidden. */
  offers: (kind: CosmeticKind, item: CosmeticItem) => boolean;
  /** Whether the shop shows the bundle: it and every item in it on sale, or the catalogue still loading. */
  offersBundle: (bundle: CosmeticBundle) => boolean;
  /** `price`: what the confirm showed (the server refuses a higher one: price_changed, nothing charged). */
  buyHelpline: (id: HelplineId, price?: number) => Promise<BuyResult>;
  buyPack: (pack: HelplinePack, price?: number) => Promise<BuyResult>;
  buyItem: (kind: CosmeticKind, id: string, price?: number) => Promise<BuyResult>;
  /** `price`: what the confirm showed (the server refuses a higher one). */
  buyBundle: (bundle: CosmeticBundle, price: number) => Promise<BuyResult>;
  equip: (kind: CosmeticKind, id: string) => Promise<boolean>;
  busy: boolean;
}

const ownsLocal = (list: readonly string[], kind: CosmeticKind, id: string) => findItem(kind, id)?.rarity === "free" || id === FREE_DEFAULTS[kind] || list.includes(id);

/** Shown in the shop: on sale, owned, or not known yet (the catalogue still loading). */
export const catalogueOffers = (catalogue: ZoneCatalogue, kind: CosmeticKind, id: string, owned: boolean) =>
  !catalogue.ready || owned || !!cosmeticPrice(catalogue, kind, id);

export const catalogueOffersBundle = (catalogue: ZoneCatalogue, bundle: CosmeticBundle) =>
  !catalogue.ready || (!!catalogue.bundle[bundle.id] && bundle.items.every((id) => !!cosmeticPrice(catalogue, bundle.kind, id)));

/** Dev pages (the storyboard): the shop and picker run on the browser prototype, never the account's real coins. */
export const QuizMatchItemsSandbox = createContext(false);

export function useQuizMatchItems(): QuizMatchItems {
  const sandbox = useContext(QuizMatchItemsSandbox);
  const proto = useHelplineBag();
  const protoLocker = useLocker();
  const { signedIn, locker: server, failed } = useZoneLocker();
  // Until sign-in has resolved, "not signed in" is not known yet: nothing is shown as the guest defaults.
  const authLoading = useAuthStore((st) => st.status === "loading");
  const catalogue = useZoneCatalogue();
  const coins = useZoneCoins();
  const { buy, busy } = useBuyZoneItem();
  const { equip: equipServer, busy: equipping } = useEquipZoneItem();
  const ballStyle = useBallStyle();

  const local = useLocalCosmetic("celebration", server?.enabled === false);
  const tifo = useLocalCosmetic("tifo", server?.enabled === false);
  const serverMy = useMemo((): Locker => {
    const owned = local ? {
      ball: withLocalRewards("ball", BALL_ITEMS).map(item => item.id),
      celebration: withLocalRewards("celebration", CELEBRATION_ITEMS).map(item => item.id),
      tifo: withLocalRewards("tifo", TIFO_ITEMS).map(item => item.id),
    } : server?.owned ?? { celebration: [], ball: [], tifo: [] };
    const equipped = local ? {
      ball: ballStyle,
      celebration: owned.celebration.find(id => id === local.selected) ?? FREE_DEFAULTS.celebration,
      tifo: owned.tifo.find(id => id === tifo?.selected) ?? FREE_DEFAULTS.tifo,
    } : server?.equipped ?? FREE_DEFAULTS;
    return {
      balls: owned.ball,
      celebrations: owned.celebration,
      tifos: owned.tifo,
      celebration: equipped.celebration,
      tifo: equipped.tifo,
      ball: (server ? equipped.ball : ballStyle) as Locker["ball"],
      owns: (kind, id) => ownsLocal(kind === "ball" ? owned.ball : kind === "tifo" ? owned.tifo : owned.celebration, kind, id),
    };
  }, [server, ballStyle, local, tifo]);

  const bySlug = useCallback(async (slug: string | undefined, maxPrice?: number): Promise<BuyResult> => {
    if (!signedIn) return { ok: false, reason: "sign_in" };
    if (!slug) return { ok: false, reason: "unavailable" };
    return buy(slug, maxPrice);
  }, [buy, signedIn]);

  return useMemo((): QuizMatchItems => {
    if (!SEASON_3_ENABLED || sandbox) {
      const ok = (done: boolean): BuyResult => (done ? { ok: true } : { ok: false, reason: "insufficient_coins" });
      return {
        server: false, signedIn, ready: true, failed: false, coins: proto.coins, owned: proto.owned, my: protoLocker,
        helplinePrice: (id) => SINGLE_PRICE[id], packPrice: (pack) => pack.price, itemPrice: (_kind, item) => listPrice(item), bundleSlug: () => null,
        bundleListPrice: () => null, offers: (_kind, item) => !item.earned, offersBundle: () => true,
        buyHelpline: async (id) => ok(bag.buySingle(id)), buyPack: async (pack) => ok(bag.buyPack(pack)),
        buyItem: async (kind, id) => ok(locker.buy(kind, id)), buyBundle: async (bundle) => ok(locker.buyBundle(bundle)),
        equip: async (kind, id) => locker.equip(kind, id), busy: false,
      };
    }
    return {
      server: true,
      signedIn,
      // Ready once the locker is here (a paused first read has neither data nor an error: not ready either).
      ready: !authLoading && (!signedIn || server !== null),
      failed,
      coins,
      owned: server?.helplines ?? { fifty: 0, fans: 0, freeze: 0, second: 0, swap: 0, noise: 0, shuffle: 0, fog: 0 },
      my: serverMy,
      helplinePrice: (id) => catalogue.helpline[id]?.price ?? null,
      packPrice: (pack) => catalogue.pack[pack.id]?.price ?? null,
      itemPrice: (kind, item) => cosmeticPrice(catalogue, kind, item.id)?.price ?? null,
      bundleSlug: (bundle) => catalogue.bundle[bundle.id]?.slug ?? null,
      bundleListPrice: (bundle) => catalogue.bundle[bundle.id]?.price ?? null,
      // Earned items show here once owned; until then the slot's Earn row lists them.
      offers: (kind, item) => (item.earned ? serverMy.owns(kind, item.id) : catalogueOffers(catalogue, kind, item.id, serverMy.owns(kind, item.id))),
      offersBundle: (bundle) => catalogueOffersBundle(catalogue, bundle),
      buyHelpline: (id, price) => bySlug(catalogue.helpline[id]?.slug, price),
      buyPack: (pack, price) => bySlug(catalogue.pack[pack.id]?.slug, price),
      buyItem: (kind, id, price) => bySlug(cosmeticPrice(catalogue, kind, id)?.slug, price),
      buyBundle: (bundle, price) => bySlug(catalogue.bundle[bundle.id]?.slug, price),
      equip: async (kind, id) => {
        if (!signedIn) return false;
        if (!local) return equipServer(kind, id);
        if (!serverMy.owns(kind, id)) return false;
        if (kind === "ball") {
          setBallStyle(id as Locker["ball"]);
          return true;
        }
        return kind === "celebration" ? local.choose(id) : !!tifo?.choose(id);
      },
      busy: busy || equipping,
    };
  }, [local, tifo, sandbox, proto, protoLocker, signedIn, authLoading, failed, coins, server, serverMy, catalogue, bySlug, equipServer, busy, equipping]);
}

/** What a refused purchase says (English like the rest of the shop). */
export const BUY_ERROR: Record<PurchaseFailure, string> = {
  insufficient_coins: "Not enough coins",
  already_owned: "You already own this",
  unavailable: "Not available right now — try again later",
  price_changed: "The price changed — check it and try again",
  sign_in: "Sign in to buy items",
  failed: "Something went wrong — try again",
};

/** The locker could not be read. */
export const LOCKER_ERROR = "Couldn't load your items — try again in a moment";

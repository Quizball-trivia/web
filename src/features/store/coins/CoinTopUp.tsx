"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { useLocale } from "@/contexts/LocaleContext";
import { trackCoinOffer, type StorePlace } from "@/lib/analytics/game-events";
import { markStoreSource } from "@/lib/analytics/storeSource";
import { SEASON_3_ENABLED } from "@/lib/config";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { nativeStore } from "@/features/store/nativeBilling";
import { maybeOwned } from "../maybeOwned";
import { useFreshFacts } from "./freshFacts";
import { readStandard } from "./standardPrices";
import type { MessageKey } from "@/lib/i18n/messages";
import { useStoreProducts, useStoreWallet } from "@/lib/queries/store.queries";
import { formatUsd, useRealMoneyOffers } from "./realMoney";
import { coinsOf, topUpFor } from "./topUp";

const BUNDLE_NAME: Record<string, MessageKey> = { s3_starter_kit: "store.rm.starterKit", s3_season_set: "store.rm.seasonSet", s3_fan_kit: "store.rm.fanKit" };

/** Under an item the player can't afford yet: how far off they are, and the real-money offer that covers it. */
export function CoinTopUp({ short: gap, coins, itemSlug, place, onLeave, offerOnly = false, priced = false }: {
  /** Price minus balance. */
  short: number;
  coins: number;
  itemSlug?: string;
  place: StorePlace;
  /** The offer was tapped: close the window it stands in. */
  onLeave?: () => void;
  /** The screen already says how far off they are. */
  offerOnly?: boolean;
  /** The price is read from the server where this stands (a star outfit: it is not in the products list). */
  priced?: boolean;
}) {
  const { t, locale } = useLocale();
  // First: the queries below then join its requests instead of sending their own.
  const fresh = useFreshFacts(itemSlug);
  const { data: wallet, isFetchedAfterMount: walletAsked, isRefetchError: walletFailed } = useStoreWallet();
  // Coins owed after a refund come off whatever is bought first.
  const short = gap + Math.ceil(wallet?.coinDebt ?? 0);
  const { data, isStale, isFetchedAfterMount, isRefetchError } = useRealMoneyOffers(SEASON_3_ENABLED && !nativeStore, readStandard());
  // An older copy may still sell a bundle bought on another device, and the saved balance knows no debt: wait for the server's answer.
  const known = (!isStale || (isFetchedAfterMount && !isRefetchError)) && (wallet?.coinDebt !== undefined || (walletAsked && !walletFailed));
  const [trusted, setTrusted] = useState(known);
  if (known && !trusted) setTrusted(true);
  // The price the player was shown must still be the store's; a bundle's is its own quote.
  const { data: products } = useStoreProducts();
  const product = products?.items.find((item) => item.slug === itemSlug);
  const priceHolds = priced || product !== undefined && (product.type === "cosmetic_bundle" || product.priceCents === gap + coins);
  // The screen around may still be a step behind the new balance.
  const balanceHolds = wallet?.coins === undefined || wallet.coins === coins;
  const offer = nativeStore || !fresh || !priceHolds || !balanceHolds || isRefetchError || maybeOwned(itemSlug) || !(known || trusted) ? null : topUpFor(short, data?.offers ?? []);
  const n = (value: number) => value.toLocaleString(locale);
  const slug = offer?.slug;
  const priceCents = offer?.quote.priceCents ?? 0;
  const shown = useRef<string | null>(null);
  useEffect(() => {
    // Once per item and offer: the balance may refresh while the window is open.
    const key = `${slug}:${itemSlug}`;
    if (!slug || shown.current === key) return;
    shown.current = key;
    trackCoinOffer("shown", { offerSlug: slug, priceCents, shortBy: short, itemSlug, place });
  }, [slug, priceCents, short, itemSlug, place]);
  const bundle = slug ? BUNDLE_NAME[slug] : undefined;
  const items = offer ? offer.quote.items.length + (offer.choices && !offer.quote.choice ? 1 : 0) : 0;

  return (
    <div className="w-full font-poppins" data-coin-top-up={slug ?? ""}>
      {!offerOnly && <div className="text-center text-base font-semibold leading-tight text-white">{t("store.topUp.need", { n: n(short) })}</div>}
      {!offerOnly && <div className="mt-1 text-center text-sm font-medium text-white/70">{t("store.topUp.have", { n: n(coins) })}</div>}
      {offer && slug && (
        <Link href={`/store?offer=${encodeURIComponent(slug)}`} data-coin-top-up-offer={slug}
          onClick={() => {
            trackCoinOffer("clicked", { offerSlug: slug, priceCents, shortBy: short, itemSlug, place });
            if (place !== "store") markStoreSource(place === "play" ? "dress_up" : place === "result" ? "shirt_goal" : place);
            onLeave?.();
          }}
          className={`${offerOnly ? "" : "mt-4 "}flex min-h-[64px] w-full items-center gap-3 rounded-xl bg-brand-yellow px-4 py-2.5 text-start text-black transition-transform active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}>
          <CoinIcon size={36} />
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold leading-tight">{t("store.rm.coins", { count: n(coinsOf(offer)) })}</span>
            <span className="mt-0.5 block text-xs font-semibold leading-tight text-black/75">
              {t(bundle ?? "store.topUp.get")}{items > 0 ? ` ${t("store.topUp.items", { n: n(items) })}` : ""}
            </span>
          </span>
          <bdi dir="ltr" className="shrink-0 text-xl font-bold tabular-nums">{formatUsd(priceCents)}</bdi>
        </Link>
      )}
    </div>
  );
}

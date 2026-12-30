"use client";

import { useState } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import type { StoreProductDTO } from "@/lib/queries/store.queries";
import { TIER_NAME_KEY } from "./ChestContents";
import { ConfirmSheet, type Pending } from "./CoinsSection";
import { chestsFrom, coinPacksFrom, linesWithPick, type ChestView, type RealMoneyOffer } from "./realMoney";
import { ChestOpening } from "./ChestOpening";
import { useFanKitLook } from "./fanKitLook";
import samples from "./fanKitSamples.json";
import { PackLookContext } from "./packLook";
import { CoinRollUp } from "./Reveal";
import { OfferRows } from "./OfferCards";
import { TOXIC_ITEMS } from "@/features/store/toxic/catalog";

/** Offers as the server sends them: club and country, a UK player, a country alone, neither. A guest has none. */
const KITS = Object.entries(samples as unknown as Record<string, RealMoneyOffer>).map(([key, offer]) => ({ ...offer, slug: `s3_fan_kit:${key}` }));

const product = (slug: string, type: string, metadata: object, priceCents = 10000) =>
  ({ slug, type, metadata, priceCents, currency: type === "chest" ? "usd" : "coins", name: {} }) as unknown as StoreProductDTO;
const EXAMPLE = [
  product("avatar_jersey_brazil_retro", "avatar", { slot: "jersey", avatarPartId: "jersey_brazil_retro", rarity: "legendary" }),
  product("avatar_jersey_argentina_retro", "avatar", { slot: "jersey", avatarPartId: "jersey_argentina_retro", rarity: "legendary" }),
  product("zm_cel_heart", "cosmetic", { slot: "celebration", itemId: "heart", rarity: "rare" }, 3000),
  product("card_anim_flex", "cosmetic", { slot: "card_animation", itemId: "flex", rarity: "rare" }, 3000),
];
const kitProduct = (slug: string) =>
  product(slug, "chest", { season: 3, chestId: "fan_kit", fanKit: true, limit: "club", coins: 10000, contents: EXAMPLE.map((item) => ({ slug: item.slug, quantity: 1 })) }, 499);
const TOXIC_PRODUCTS = TOXIC_ITEMS.map(({ slug, kind, id }) =>
  product(slug, "cosmetic", kind === "goal" ? { game: "zone_match", slot: "celebration", itemId: id, rarity: "legendary" } : { game: "profile", slot: kind === "moment" ? "moment" : "emote_set", itemId: id, rarity: "epic" }, 5000));
const TOXIC_CHEST = product("s3_toxic_cards", "chest", { season: 3, chestId: "toxic_cards", limit: "account", coins: 0, contents: TOXIC_ITEMS.map(({ slug }) => ({ slug, quantity: 1 })) }, 599);
const TOXIC_OFFER = { slug: "s3_toxic_cards", quoteHash: "toxic", limit: "account", claimed: false, choices: null, quote: { productSlug: "s3_toxic_cards", priceCents: 599, coins: 0, totalCoins: 0, converted: [], items: TOXIC_ITEMS.map(({ slug }) => ({ slug, productId: slug, type: "cosmetic", quantity: 1, from: slug, value: 0 })), kind: "chest", choice: null } } as unknown as RealMoneyOffer;
const CATALOGUE = [
  ...TOXIC_PRODUCTS, TOXIC_CHEST,
  ...EXAMPLE,
  ...KITS.flatMap((offer) => (offer.contents ?? []).map((line) => product(line.slug, line.type, { slot: line.slot, itemId: line.itemId, rarity: line.rarity }))),
  ...KITS.map((offer) => kitProduct(offer.slug)),
  kitProduct("s3_fan_kit"),
];

const PACKS = coinPacksFrom([
  { slug: "s3_coins_8500", priceCents: 299, type: "coin_pack", metadata: { season: 3, coins: 10000 } },
  { slug: "s3_coins_18000", priceCents: 599, type: "coin_pack", metadata: { season: 3, coins: 22000 } },
  { slug: "s3_coins_38000", priceCents: 1199, type: "coin_pack", metadata: { season: 3, coins: 50000 } },
]);

const OFFERS = new Map<string, RealMoneyOffer>([
  ...KITS.map((offer) => [offer.slug, { ...offer, quote: { ...offer.quote, priceCents: 299 }, choices: offer.choices?.map((c) => ({ ...c, quote: { ...c.quote, priceCents: 299 } })) ?? null, launch: { until: "2027-01-07T20:00:00.000Z", thenPriceCents: 499 } }] as const),
  [TOXIC_OFFER.slug, TOXIC_OFFER],
  ...PACKS.map(({ slug, coins, priceCents }) => [slug, { slug, quoteHash: slug, claimed: false, choices: null, quote: { productSlug: slug, priceCents, coins, totalCoins: coins, converted: [], kind: "coins", choice: null } } as unknown as RealMoneyOffer] as const),
]);
const CHESTS = chestsFrom(CATALOGUE, OFFERS);
const TOXIC_CARD = CHESTS.filter((chest) => chest.tier === "toxic_cards");
const FAN_KITS = CHESTS.filter((chest) => chest.tier === "fan_kit");
const price = (slug: string, cents: number) => `$${((OFFERS.get(slug)?.quote.priceCents ?? cents) / 100).toFixed(2)}`;

/** /dev/store-bundles: "buying" goes straight to the opening. */
export function BundleLab() {
  const { t } = useLocale();
  const [pending, setPending] = useState<Exclude<Pending, { kind: "star" }> | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [opening, setOpening] = useState<{ chest: ChestView; choice: string | null } | null>(null);
  const [coins, setCoins] = useState(0);
  const look = useFanKitLook(opening !== null, opening?.chest.fanKit);
  const onChest = (chest: ChestView, offer: RealMoneyOffer | undefined) => {
    if (!offer) return;
    setChoice(offer.quote.choice);
    setPending({ kind: "chest", chest, offer });
  };
  return (
    <main className="min-h-dvh bg-surface-page px-4 py-8">
      <div className="mx-auto max-w-6xl" data-lab-store>
        <OfferRows chests={[...FAN_KITS.slice(0, 1), ...TOXIC_CARD]} packs={PACKS} offerBySlug={OFFERS} price={price} disabled={() => false} onChest={onChest}
          onPack={(pack, offer) => setPending({ kind: "pack", pack, offer: offer! })} />
        <div className="mt-10">
          <OfferRows chests={FAN_KITS.slice(1)} packs={[]} offerBySlug={OFFERS} price={price} disabled={() => false} onChest={onChest} onPack={() => {}} />
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-3xl flex-wrap gap-3 font-poppins">
        {CHESTS.map((chest) => (
          <button key={chest.slug} type="button" onClick={() => setOpening({ chest, choice: OFFERS.get(chest.slug)?.quote.choice ?? null })} data-lab-play={chest.slug}
            className="h-11 flex-1 rounded-xl bg-line/50 px-3 text-sm font-semibold text-white">Opening: {chest.slug.split(":")[1] ?? "guest"}</button>
        ))}
      </div>
      {coins > 0 && <CoinRollUp coins={coins} onClose={() => setCoins(0)} />}
      <ConfirmSheet pending={pending} busy={false} choice={choice} setChoice={setChoice} onClose={() => setPending(null)}
        onConfirm={(picked) => { if (pending?.kind === "chest") setOpening({ chest: pending.chest, choice: picked }); else if (pending) setCoins(pending.pack.coins); setPending(null); }} />
      {opening && (
        <PackLookContext.Provider value={look}>
          <ChestOpening tier={opening.chest.tier} name={t(TIER_NAME_KEY[opening.chest.tier])} onClose={() => setOpening(null)}
            entries={linesWithPick(opening.chest, opening.choice).map((line) => ({ line }))} />
        </PackLookContext.Provider>
      )}
    </main>
  );
}

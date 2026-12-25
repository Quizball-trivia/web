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
const CATALOGUE = [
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
  ...KITS.map((offer) => [offer.slug, offer] as const),
  ...PACKS.map(({ slug, coins, priceCents }) => [slug, { slug, quoteHash: slug, claimed: false, choices: null, quote: { productSlug: slug, priceCents, coins, totalCoins: coins, converted: [], kind: "coins", choice: null } } as unknown as RealMoneyOffer] as const),
]);
const CHESTS = chestsFrom(CATALOGUE, OFFERS);
const price = (_: string, cents: number) => `$${(cents / 100).toFixed(2)}`;

/** /dev/store-bundles: "buying" goes straight to the opening. */
export function BundleLab() {
  const { t } = useLocale();
  const [pending, setPending] = useState<Pending | null>(null);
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
        <OfferRows chests={CHESTS.slice(0, 1)} packs={PACKS} offerBySlug={OFFERS} price={price} disabled={() => false} onChest={onChest}
          onPack={(pack, offer) => setPending({ kind: "pack", pack, offer: offer! })} />
        <div className="mt-10">
          <OfferRows chests={CHESTS.slice(1)} packs={[]} offerBySlug={OFFERS} price={price} disabled={() => false} onChest={onChest} onPack={() => {}} />
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-3xl flex-wrap gap-3 font-poppins">
        {CHESTS.map((chest) => (
          <button key={chest.slug} type="button" onClick={() => setOpening({ chest, choice: OFFERS.get(chest.slug)?.quote.choice ?? null })} data-lab-play={chest.slug}
            className="h-11 flex-1 rounded-[12px] bg-white/10 px-3 text-[14px] font-semibold text-white">Opening: {chest.slug.split(":")[1] ?? "guest"}</button>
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

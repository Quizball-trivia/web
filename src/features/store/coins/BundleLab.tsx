"use client";

import { useState } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { TIER_NAME_KEY } from "./ChestContents";
import { ConfirmSheet, type Pending } from "./CoinsSection";
import type { ChestView, ItemLine, RealMoneyOffer } from "./realMoney";
import { coinPacksFrom, linesWithPick } from "./realMoney";
import { ChestOpening } from "./ChestOpening";
import { CoinRollUp } from "./Reveal";
import { OfferRows } from "./OfferCards";

const ball = (itemId: string, rarity: ItemLine["rarity"]): ItemLine => ({ kind: "cosmetic", slot: "ball", slug: `zm_ball_${itemId}`, itemId, rarity });
const celebration = (itemId: string, rarity: ItemLine["rarity"]): ItemLine => ({ kind: "cosmetic", slot: "celebration", slug: `zm_cel_${itemId}`, itemId, rarity });
const move = (itemId: string, rarity: ItemLine["rarity"]): ItemLine => ({ kind: "cardAnimation", slug: `card_anim_${itemId}`, itemId, rarity });
const jersey = (part: string, name: string, rarity: ItemLine["rarity"]): ItemLine =>
  ({ kind: "jersey", slug: `avatar_jersey_${part}`, itemId: `jersey_${part}`, asset: `/assets/store/collection/jersey_${part}.webp`, name: { en: name }, rarity });

const CHESTS: ChestView[] = [
  { slug: "s3_starter_kit", tier: "starter_kit", priceCents: 149, coins: 10000, options: [ball("aztec86", "rare"), ball("tricolour98", "rare"), ball("waves22", "rare")],
    lines: [{ kind: "coins", coins: 10000 }, { kind: "frame", slug: "profile_frame_kickabout", itemId: "frame_kickabout", rarity: "starter" }, move("keepy-ups", "common"), celebration("aeroplane", "common"), jersey("street_football", "Street Football", "legendary")] },
  { slug: "s3_season_set", tier: "season_set", priceCents: 599, coins: 15000, options: [],
    lines: [{ kind: "coins", coins: 15000 }, ball("season3", "legendary"), celebration("sky", "epic"), move("finger-spin", "epic"), jersey("gold_champion", "Gold Champion", "legendary")] },
];

const offerOf = (chest: ChestView): RealMoneyOffer => {
  const quote = { productSlug: chest.slug, priceCents: chest.priceCents, coins: chest.coins, totalCoins: chest.coins, converted: [], kind: "chest", choice: null };
  return {
    slug: chest.slug, quote, quoteHash: chest.slug, claimed: false, limit: chest.tier === "season_set" ? "season" : "account",
    choices: chest.options.length ? chest.options.map((o) => ({ slug: o.slug, quote, quoteHash: o.slug })) : null,
  } as unknown as RealMoneyOffer;
};

const PACKS = coinPacksFrom([
  { slug: "s3_coins_8500", priceCents: 299, type: "coin_pack", metadata: { season: 3, coins: 10000 } },
  { slug: "s3_coins_18000", priceCents: 599, type: "coin_pack", metadata: { season: 3, coins: 22000 } },
  { slug: "s3_coins_38000", priceCents: 1199, type: "coin_pack", metadata: { season: 3, coins: 50000 } },
]);

const OFFERS = new Map<string, RealMoneyOffer>([
  ...CHESTS.map((chest) => [chest.slug, offerOf(chest)] as const),
  ...PACKS.map(({ slug, coins, priceCents }) => [slug, { slug, quoteHash: slug, claimed: false, choices: null, quote: { productSlug: slug, priceCents, coins, totalCoins: coins, converted: [], kind: "coins", choice: null } } as unknown as RealMoneyOffer] as const),
]);

/** /dev/store-bundles: "buying" goes straight to the opening. */
export function BundleLab() {
  const { t } = useLocale();
  const [pending, setPending] = useState<Pending | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [opening, setOpening] = useState<{ chest: ChestView; choice: string | null } | null>(null);
  const [coins, setCoins] = useState(0);
  const play = (chest: ChestView) => setOpening({ chest, choice: chest.options[2]?.slug ?? null });
  return (
    <main className="min-h-dvh bg-surface-page px-4 py-8">
      <div className="mx-auto max-w-6xl" data-lab-store>
        <OfferRows chests={CHESTS} packs={PACKS} offerBySlug={OFFERS} price={(_, cents) => `$${(cents / 100).toFixed(2)}`} disabled={() => false}
          onChest={(chest, offer) => { setChoice(null); setPending({ kind: "chest", chest, offer: offer! }); }}
          onPack={(pack, offer) => setPending({ kind: "pack", pack, offer: offer! })} />
      </div>
      <div className="mx-auto mt-10 flex max-w-xl gap-3 font-poppins">
        {CHESTS.map((chest) => (
          <button key={chest.slug} type="button" onClick={() => play(chest)} data-lab-play={`pack:${chest.tier}`} className="h-11 flex-1 rounded-[12px] bg-white/10 text-[14px] font-semibold text-white">Opening: {t(TIER_NAME_KEY[chest.tier])}</button>
        ))}
      </div>
      {coins > 0 && <CoinRollUp coins={coins} onClose={() => setCoins(0)} />}
      <ConfirmSheet pending={pending} busy={false} choice={choice} setChoice={setChoice} onClose={() => setPending(null)}
        onConfirm={(picked) => { if (pending?.kind === "chest") setOpening({ chest: pending.chest, choice: picked }); else if (pending) setCoins(pending.pack.coins); setPending(null); }} />
      {opening && (
        <ChestOpening tier={opening.chest.tier} name={t(TIER_NAME_KEY[opening.chest.tier])} onClose={() => setOpening(null)}
          entries={linesWithPick(opening.chest, opening.choice).map((line) => ({ line }))} />
      )}
    </main>
  );
}

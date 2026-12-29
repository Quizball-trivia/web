"use client";

import { useLocale } from "@/contexts/LocaleContext";
import { useRealMoneyShop } from "@/features/store/coins/CoinsSection";
import { cn } from "@/lib/utils";

/** The way to any of the Toxic Cards: opens the buy window of the whole pack, at its price in money. */
export function ToxicPackButton({ className, onOpen }: { className?: string; onOpen?: () => void }) {
  const { t } = useLocale();
  const shop = useRealMoneyShop();
  const pack = shop?.chests.find((chest) => chest.tier === "toxic_cards");
  if (!shop || !pack) return null;
  const offer = shop.offerBySlug.get(pack.slug);
  // Signed out, a tap says to sign in; signed in, there has to be an offer to open.
  const shut = shop.signedIn && (!offer || offer.claimed);
  return (
    <button type="button" disabled={shut} data-toxic-pack onClick={() => { onOpen?.(); shop.open(offer ? { kind: "chest", chest: pack, offer } : null); }}
      className={cn("flex w-full flex-wrap items-center justify-center gap-x-2 rounded-xl px-2 py-1.5 text-center font-bold leading-tight transition-opacity disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", className)}>
      {shop.signedIn ? <><span>{t("store.toxic.wholePack")}</span><bdi dir="ltr" className="tabular-nums">{shop.buyLabel(pack.slug, pack.priceCents)}</bdi></> : t("store.rm.signInToBuy")}
    </button>
  );
}

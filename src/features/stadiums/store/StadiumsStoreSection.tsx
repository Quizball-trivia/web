"use client";

/**
 * Season 3 store: home stadiums (a profile cosmetic, one equipped at a time, shown behind the profile header). Each card
 * is a picture of the ground as you play in it; its window lets you look round it in 3D before buying. Owned → Equip (the identity
 * loadout) → Equipped. Earn-only stadiums are never on sale and show no card until owned (the profile's Collection
 * lists them; an owned one is equipped from this grid). Hidden while there is nothing to sell or own (the rows are
 * seeded inactive until a release).
 */

import { trackCoinItemOpened, trackItemPurchased } from "@/lib/analytics/game-events";
import { useStadiumPreview } from "../useStadiumPreview";
import { useState, type CSSProperties } from "react";
import { Rotate3d } from "lucide-react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { useBuyProfileItem, useIdentityLoadout, useSetIdentityLoadout, type IdentityLoadout, type ProfileItemBuyFailure } from "@/features/flair/api";
import afford from "@/features/store/afford.module.css";
import { BuyButton, TickIcon } from "@/features/store/components/BuyButton";
import { TileName } from "@/features/store/components/TileName";
import { PurchaseConfirmModal } from "@/features/store/components/PurchaseConfirmModal";
import { RarityDot } from "@/features/store/rarity";
import { ShelfFallback } from "@/features/store/ShelfFallback";
import { SearchItem } from "@/features/store/search/StoreSearchProvider";
import type { MessageKey } from "@/lib/i18n/messages";
import { fanOrder, useFan, whoseIs } from "@/lib/fanOrder";
import { cn } from "@/lib/utils";
import { useStoreProducts, useStoreWallet } from "@/lib/queries/store.queries";
import { useAuthStore } from "@/stores/auth.store";
import { STADIUMS, STAR_STADIUMS, type HomeStadiumId } from "../catalog";
import { isStadiumId, stadiumName, useStadiumCatalogue } from "../stadiumNames";

export { stadiumName, useStadiumCatalogue, type StadiumProduct } from "../stadiumNames";
import { StadiumPicture } from "../StadiumPicture";
import { StadiumTour } from "../StadiumTour";

const HEADER = { fontFamily: "'Poppins', sans-serif", letterSpacing: "0", lineHeight: 1 } as const;
const BUY = { backgroundColor: "var(--color-raised)", color: "var(--color-white)" } as const;

const FAILURE_KEY = {
  insufficient_coins: "store.notEnoughCoins",
  already_owned: "cardAnimations.alreadyOwned",
  unavailable: "cardAnimations.unavailable",
  price_changed: "cardAnimations.priceChanged",
  sign_in: "cardAnimations.signIn",
  failed: "store.purchaseFailed",
} as const satisfies Record<ProfileItemBuyFailure, MessageKey>;


/** The loadout's stadium part (absent on a server that predates it). */
export function stadiumLoadout(loadout: IdentityLoadout | null): { equipped: HomeStadiumId | null; owned: HomeStadiumId[] } {
  const part = (loadout as { stadium?: { equipped?: string | null; owned?: string[] } } | null)?.stadium;
  return {
    equipped: isStadiumId(part?.equipped) ? part.equipped : null,
    owned: (part?.owned ?? []).filter(isStadiumId),
  };
}

export function StadiumsStoreSection() {
  const { t, locale } = useLocale();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const catalogue = useStadiumCatalogue();
  const { loadout } = useIdentityLoadout();
  const { buy, busy } = useBuyProfileItem();
  const { set, busy: saving } = useSetIdentityLoadout();
  const { data: wallet } = useStoreWallet({ enabled: signedIn });
  const userId = useAuthStore((s) => s.user?.id);
  /** The stadium whose window is open, at the price it was opened with; `boughtAt`: bought in it just now (performance.now()). */
  const [open, setOpen] = useState<{ id: HomeStadiumId; sale: { slug: string; price: number } | null; boughtAt?: number } | null>(null);
  /** Bought here by this account: yours at once, before the loadout has been read again. */
  const [bought, setBought] = useState<{ by?: string; ids: HomeStadiumId[] }>({ ids: [] });

  const local = useStadiumPreview(loadout?.enabled === false);
  const mine = local ?? stadiumLoadout(loadout);
  const owned = new Set([...mine.owned, ...(bought.by === userId ? bought.ids : [])]);
  const fan = useFan();
  // Sold ones (and any owned ones): those of the player's country first, then the catalogue's order, cheapest tier first.
  const stadiums = fanOrder([...STAR_STADIUMS, ...STADIUMS].filter((s) => owned.has(s.id) || catalogue[s.id]), fan, (s) => whoseIs(fan, { country: s.country }));
  const { isLoading } = useStoreProducts();
  if ((!local && loadout?.enabled === false) || stadiums.length === 0) {
    return (
      <ShelfFallback title={t("store.stadiumsTitle")} loading={isLoading}>
        {process.env.NODE_ENV === "development" && stadiums.length === 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {STADIUMS.filter(def => def.price !== null).map(def => (
              <div key={def.id} className="overflow-hidden rounded-2xl bg-store-card">
                <div className="relative aspect-[400/240] overflow-hidden"><StadiumPicture id={def.id} /></div>
                <TileName name={stadiumName(def.id, locale)} country={def.country} className="p-3 text-sm" />
              </div>
            ))}
          </div>
        )}
      </ShelfFallback>
    );
  }

  const equip = async (id: HomeStadiumId) => {
    const result = local ? { ok: local.choose(id) } : await set({ stadium: id });
    if (!result.ok) {
      toast.error(t("store.purchaseFailed"));
      return;
    }
    toast.success(t("store.equipped", { name: stadiumName(id, locale, catalogue[id]) }));
  };

  const look = (id: HomeStadiumId) => {
    const product = catalogue[id];
    if (product && !owned.has(id)) trackCoinItemOpened(product.slug, product.price, wallet?.coins);
    setOpen({ id, sale: product ? { slug: product.slug, price: product.price } : null });
  };
  const onSale = open?.sale;
  const yours = !!open && owned.has(open.id);
  const affordable = yours || !onSale || wallet == null || wallet.coins >= onSale.price;

  const confirm = async () => {
    if (!open || busy || saving) return;
    if (yours) {
      if (mine.equipped !== open.id) await equip(open.id);
      setOpen(null);
      return;
    }
    if (!onSale) return;
    const result = await buy(onSale.slug, onSale.price);
    if (!result.ok) {
      toast.error(t(FAILURE_KEY[result.reason]));
      if (result.reason !== "insufficient_coins") setOpen(null);
      return;
    }
    trackItemPurchased(onSale.slug, onSale.slug, result.spent ?? onSale.price);
    toast.success(t("store.purchaseCompleted"));
    setBought((now) => ({ by: userId, ids: [...(now.by === userId ? now.ids : []), open.id] }));
    // The window stays: the crowd celebrates in your new ground, and it is one tap to play in it.
    setOpen((now) => (now?.id === open.id ? { ...now, boughtAt: performance.now() } : now));
  };

  return (
    <section id="stadiums" data-store-slot="stadiums" data-store-stadiums>
      <div className="mb-4">
        <h3 className="text-3xl text-white sm:text-3xl" style={HEADER}>{t("store.stadiumsTitle")}</h3>
        <p className="mt-1.5 text-sm text-white/70 sm:text-base" style={HEADER}>{t("store.stadiumsSubtitle")}</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {stadiums.map((def) => {
          const has = owned.has(def.id);
          const inUse = mine.equipped === def.id;
          const product = catalogue[def.id];
          const name = stadiumName(def.id, locale, product);
          const rarity = product?.rarity ?? def.rarity;
          return (
            <SearchItem key={def.id} section="stadiums" itemKey={`stadium:${def.id}`}>
              <div
                className={cn("relative flex flex-col overflow-hidden rounded-xl bg-store-card pb-2.5 [contain-intrinsic-size:auto_300px] [content-visibility:auto]", !has && product && afford.card)}
                style={!has && product ? ({ ["--price" as string]: product.price } as CSSProperties) : undefined}
                data-store-stadium={def.id}
              >
                <RarityDot rarity={rarity} label={t(`store.rarity.${rarity}` as MessageKey)} className="ring-1 ring-black/30" />
                <button type="button" onClick={() => look(def.id)} aria-label={name} data-store-stadium-look={def.id}
                  className={cn("group relative block aspect-[400/240] w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white", afford.art)}>
                  <StadiumPicture id={def.id} />
                  <span aria-hidden className="absolute bottom-2 end-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 font-poppins text-xs font-bold text-white"><Rotate3d className="size-3.5" />3D</span>
                </button>
                <TileName name={name} country={def.country} className="mt-2 px-2.5 text-xs sm:text-sm" />
                <div className={cn("mt-auto w-full px-2.5 pt-2", afford.price)}>
                  {inUse ? (
                    <div className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-raised text-xs font-bold text-brand-green-light">
                      <TickIcon />{t("cosmetics.equipped")}
                    </div>
                  ) : has ? (
                    <button type="button" disabled={saving} onClick={() => void equip(def.id)} data-store-stadium-equip={def.id}
                      className="h-10 w-full rounded-xl border-2 border-line text-xs font-bold text-white transition-colors hover:bg-brand-green/15 disabled:opacity-50">
                      {t("cosmetics.equip")}
                    </button>
                  ) : product ? (
                    <BuyButton price={product.price} coins={wallet?.coins} disabled={busy || !signedIn} onClick={() => look(def.id)}
                      style={{ ...HEADER, ...BUY }} data-store-stadium-buy={def.id} label={name} />
                  ) : null}
                </div>
              </div>
            </SearchItem>
          );
        })}
      </div>
      <PurchaseConfirmModal
        open={!!open}
        wide
        onClose={() => {
          if (!busy) setOpen(null);
        }}
        onConfirm={() => void confirm()}
        isPending={busy || saving}
        name={open ? stadiumName(open.id, locale, catalogue[open.id]) : ""}
        price={onSale && !yours ? onSale.price.toLocaleString(locale) : ""}
        confirmLabel={yours ? t(mine.equipped === open?.id ? "cosmetics.equipped" : "cosmetics.equip") : undefined}
        priceInCoins
        preview={open ? <StadiumTour key={open.id} id={open.id} name={stadiumName(open.id, locale, catalogue[open.id])} partyAt={open.boughtAt} /> : undefined}
        affordable={affordable}
        shortfall={onSale && !yours && wallet ? { coins: wallet.coins, price: onSale.price, slug: onSale.slug } : undefined}
      />
    </section>
  );
}

"use client";

/**
 * Season 3 store: home stadiums (a profile cosmetic, one equipped at a time, shown behind the profile header). Each card
 * is the stadium's flat drawing; the confirm window previews it by day and by night. Owned → Equip (the identity
 * loadout) → Equipped. Earn-only stadiums are never on sale and show no card until owned (the profile's Collection
 * lists them; an owned one is equipped from this grid). Hidden while there is nothing to sell or own (the rows are
 * seeded inactive until a release).
 */

import { useStadiumPreview } from "../useStadiumPreview";
import { useMemo, useState, type CSSProperties } from "react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { useBuyProfileItem, useIdentityLoadout, useSetIdentityLoadout, type IdentityLoadout, type ProfileItemBuyFailure } from "@/features/flair/api";
import afford from "@/features/store/afford.module.css";
import { BuyButton, TickIcon } from "@/features/store/components/BuyButton";
import { TileName } from "@/features/store/components/TileName";
import { PurchaseConfirmModal } from "@/features/store/components/PurchaseConfirmModal";
import { RarityDot, isItemRarity, type ItemRarity } from "@/features/store/rarity";
import { ShelfFallback } from "@/features/store/ShelfFallback";
import { SearchItem } from "@/features/store/search/StoreSearchProvider";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { useStoreProducts, useStoreWallet } from "@/lib/queries/store.queries";
import { useAuthStore } from "@/stores/auth.store";
import { STADIUMS, STADIUM_BY_ID, type HomeStadiumId } from "../catalog";
import { StadiumPicture } from "../StadiumPicture";

const HEADER = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;
const BUY = { backgroundColor: "#BA02E8" } as const;

const FAILURE_KEY = {
  insufficient_coins: "store.notEnoughCoins",
  already_owned: "cardAnimations.alreadyOwned",
  unavailable: "cardAnimations.unavailable",
  price_changed: "cardAnimations.priceChanged",
  sign_in: "cardAnimations.signIn",
  failed: "store.purchaseFailed",
} as const satisfies Record<ProfileItemBuyFailure, MessageKey>;

const isStadiumId = (id: unknown): id is HomeStadiumId => typeof id === "string" && id in STADIUM_BY_ID;

/** The loadout's stadium part (absent on a server that predates it). */
export function stadiumLoadout(loadout: IdentityLoadout | null): { equipped: HomeStadiumId | null; owned: HomeStadiumId[] } {
  const part = (loadout as { stadium?: { equipped?: string | null; owned?: string[] } } | null)?.stadium;
  return {
    equipped: isStadiumId(part?.equipped) ? part.equipped : null,
    owned: (part?.owned ?? []).filter(isStadiumId),
  };
}

export interface StadiumProduct {
  slug: string;
  price: number;
  rarity: ItemRarity | null;
  name: Record<string, string>;
}

/** Stadiums on sale: stadium id → product (the store catalogue's active profile stadiums). */
export function useStadiumCatalogue(): Partial<Record<HomeStadiumId, StadiumProduct>> {
  const products = useStoreProducts();
  return useMemo(() => {
    const out: Partial<Record<HomeStadiumId, StadiumProduct>> = {};
    for (const p of products.data?.items ?? []) {
      const m = (p.metadata ?? {}) as { game?: string; slot?: string; itemId?: string; rarity?: unknown; acquire?: string };
      if (p.type !== "cosmetic" || m.game !== "profile" || m.slot !== "stadium" || !isStadiumId(m.itemId) || m.acquire === "earn") continue;
      out[m.itemId] = { slug: p.slug, price: p.priceCents, rarity: isItemRarity(m.rarity) ? m.rarity : null, name: p.name };
    }
    return out;
  }, [products.data]);
}

/** The stadium's name in the viewer's language (the server's product name; an earn-only one's own), else in English. */
export const stadiumName = (id: HomeStadiumId, locale: string, product?: { name: Record<string, string> } | null) =>
  product?.name[locale] ?? STADIUM_BY_ID[id].names?.[locale] ?? product?.name.en ?? STADIUM_BY_ID[id].name;

export function StadiumsStoreSection() {
  const { t, locale } = useLocale();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const catalogue = useStadiumCatalogue();
  const { loadout } = useIdentityLoadout();
  const { buy, busy } = useBuyProfileItem();
  const { set, busy: saving } = useSetIdentityLoadout();
  const { data: wallet } = useStoreWallet({ enabled: signedIn });
  const [pending, setPending] = useState<{ id: HomeStadiumId; slug: string; price: number } | null>(null);
  const [night, setNight] = useState(false);

  const local = useStadiumPreview(loadout?.enabled === false);
  const mine = local ?? stadiumLoadout(loadout);
  const owned = new Set(mine.owned);
  // Sold ones (and any owned ones), in the catalogue's order: cheapest tier first.
  const stadiums = STADIUMS.filter((s) => owned.has(s.id) || catalogue[s.id]);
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

  const confirm = async () => {
    if (!pending || busy) return;
    const result = await buy(pending.slug, pending.price);
    if (!result.ok) {
      toast.error(t(FAILURE_KEY[result.reason]));
      if (result.reason !== "insufficient_coins") setPending(null);
      return;
    }
    toast.success(t("store.purchaseCompleted"));
    setPending(null);
  };
  const affordable = !pending || wallet == null || wallet.coins >= pending.price;

  return (
    <section id="stadiums" data-store-slot="stadiums" data-store-stadiums>
      <div className="mb-6">
        <h3 className="text-[28px] uppercase text-white sm:text-[32px]" style={HEADER}>{t("store.stadiumsTitle")}</h3>
        <p className="mt-1.5 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={HEADER}>{t("store.stadiumsSubtitle")}</p>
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
                className={cn("relative flex flex-col overflow-hidden rounded-[20px] bg-store-card pb-3 [contain-intrinsic-size:auto_300px] [content-visibility:auto]", !has && product && afford.card)}
                style={!has && product ? ({ ["--price" as string]: product.price } as CSSProperties) : undefined}
                data-store-stadium={def.id}
              >
                <RarityDot rarity={rarity} label={t(`store.rarity.${rarity}` as MessageKey)} className="ring-1 ring-black/30" />
                <div className={cn("relative aspect-[400/240] w-full overflow-hidden", afford.art)}>
                  <StadiumPicture id={def.id} title={name} />
                </div>
                <TileName name={name} country={def.country} className="mt-3 px-3 text-[13px] sm:text-[14px]" />
                <div className={cn("mt-auto w-full px-3 pt-3", afford.price)}>
                  {inUse ? (
                    <div className="flex h-10 items-center justify-center gap-1.5 rounded-[12px] bg-brand-green/15 text-[12px] font-bold uppercase text-brand-green-light">
                      <TickIcon />{t("cosmetics.equipped")}
                    </div>
                  ) : has ? (
                    <button type="button" disabled={saving} onClick={() => void equip(def.id)} data-store-stadium-equip={def.id}
                      className="h-10 w-full rounded-[12px] border-2 border-brand-green text-[12px] font-bold uppercase text-white transition-colors hover:bg-brand-green/15 disabled:opacity-50">
                      {t("cosmetics.equip")}
                    </button>
                  ) : product ? (
                    <BuyButton price={product.price} coins={wallet?.coins} disabled={busy || !signedIn} onClick={() => { setNight(false); setPending({ id: def.id, slug: product.slug, price: product.price }); }}
                      style={{ ...HEADER, ...BUY }} data-store-stadium-buy={def.id} label={name} />
                  ) : null}
                </div>
              </div>
            </SearchItem>
          );
        })}
      </div>
      <PurchaseConfirmModal
        open={!!pending}
        onClose={() => {
          if (!busy) setPending(null);
        }}
        onConfirm={() => void confirm()}
        isPending={busy}
        name={pending ? stadiumName(pending.id, locale, catalogue[pending.id]) : ""}
        price={pending ? pending.price.toLocaleString(locale) : ""}
        priceInCoins
        preview={pending ? <StadiumPreview id={pending.id} night={night} onNight={setNight} /> : undefined}
        affordable={affordable}
      />
    </section>
  );
}

/** The confirm window's preview: the stadium by day or by night (a small switch under it). */
function StadiumPreview({ id, night, onNight }: { id: HomeStadiumId; night: boolean; onNight: (night: boolean) => void }) {
  const { t } = useLocale();
  return (
    <div className="flex w-full flex-col items-center gap-2" data-stadium-preview={id}>
      <div className="relative aspect-[400/240] w-full max-w-[320px] overflow-hidden rounded-[14px]">
        <StadiumPicture id={id} night={night} animate={night} />
      </div>
      <div className="inline-flex rounded-full bg-white/[0.08] p-0.5" role="radiogroup" aria-label={t("store.stadiumsTitle")}>
        {([false, true] as const).map((n) => (
          <button key={String(n)} type="button" role="radio" aria-checked={night === n} onClick={() => onNight(n)} data-stadium-preview-time={n ? "night" : "day"}
            className={cn("rounded-full px-3 py-1 text-[11px] font-bold uppercase transition-colors", night === n ? "bg-white text-surface-page" : "text-white/70 hover:text-white")}>
            {t(n ? "store.stadiumNight" : "store.stadiumDay")}
          </button>
        ))}
      </div>
    </div>
  );
}

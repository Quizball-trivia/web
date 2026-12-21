"use client";

import { ShelfFallback } from "@/features/store/ShelfFallback";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { STICKERS_ENABLED } from "@/lib/config";
import { cn } from "@/lib/utils";
import { PackOpening } from "./PackOpening";
import { PackArt } from "./PackArt";
import { packKindOf } from "./PackFront";
import { StickerError, useStickerActions, useStickerAlbum, type PackOfferId, type StickerGrant } from "./stickers.api";

const HEADER = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;

/** The Store's sticker section: the album's progress, packs waiting to be opened, and packs to buy with coins. */
export function StoreStickers() {
  const { t } = useLocale();
  const album = useStickerAlbum(STICKERS_ENABLED);
  const wallet = useStoreWallet({ enabled: STICKERS_ENABLED });
  const { buy } = useStickerActions();
  const [armed, setArmed] = useState<PackOfferId | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState<{ grant: StickerGrant; queue: StickerGrant[] } | null>(null);
  const data = album.data;
  if (!STICKERS_ENABLED) return null;
  if (!data) return (
    <ShelfFallback title={t("stickers.storeTitle")} loading={album.isLoading}>
      {process.env.NODE_ENV === "development" && data === null && (
        <div className="grid gap-3 sm:grid-cols-2">
          {([[1, 300], [3, 750]] as const).map(([packs, price]) => (
            <Link prefetch={false} key={packs} href="/dev/sticker-pack?style=packet" className="flex flex-col items-center gap-3 rounded-[20px] bg-store-card p-4 font-bold hover:bg-white/10">
              <PackStack packs={packs} />
              <span className="uppercase">{t(packs === 1 ? "stickers.offerOne" : "stickers.offerMany", { count: String(packs) })}</span>
              <span className="flex items-center gap-2"><CoinIcon size={18} />{price.toLocaleString()}</span>
              <span className="w-full rounded-[10px] bg-brand-yellow py-2 text-center text-black">Preview opening</span>
            </Link>
          ))}
        </div>
      )}
    </ShelfFallback>
  );
  const coins = wallet.data?.coins ?? 0;

  const onBuy = async (offer: PackOfferId) => {
    if (armed !== offer) {
      setArmed(offer);
      return;
    }
    setBusy(true);
    try {
      const { packs } = await buy(offer);
      setArmed(null);
      const [first, ...rest] = packs.filter((p) => !p.opened);
      if (first) setOpening({ grant: first, queue: rest });
    } catch (error) {
      const reason = error instanceof StickerError ? error.reason ?? error.code : null;
      toast.error(reason === "country_blocked" || reason === "country_unknown" ? t("stickers.countryBlocked") : reason === "not_enough_coins" ? t("stickers.notEnoughCoins") : t("stickers.buyFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mb-10" data-store-stickers>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-[28px] uppercase text-white sm:text-[32px]" style={HEADER}>{t("stickers.storeTitle")}</h3>
          <p className="mt-1.5 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={HEADER} data-album-progress>{t("stickers.albumProgress", { have: String(data.have), total: String(data.total) })}</p>
        </div>
        <Link href="/stickers" data-album-link
          className="shrink-0 rounded-[8px] px-1 text-[13px] font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
          {t("stickers.openAlbum")}
        </Link>
      </div>

      {data.unopened.length > 0 && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-[16px] border border-brand-yellow/30 bg-brand-yellow/[0.07] p-4 font-poppins text-white" data-unopened={data.unopened.length}>
          <span className="flex items-center gap-3">
            <PackArt kind={packKindOf(data.unopened[0]?.source)} className="h-12 w-[34px] shrink-0" />
            <span className="text-[14px] font-bold">{t("stickers.packsWaiting", { count: String(data.unopened.length) })}</span>
          </span>
          <button type="button" data-open-packs onClick={() => setOpening({ grant: data.unopened[0]!, queue: data.unopened.slice(1) })}
            className="h-10 shrink-0 rounded-[10px] bg-brand-yellow px-5 text-[14px] font-bold text-black hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
            {t("stickers.open")}
          </button>
        </div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-4">
        {data.offers.map((offer) => {
          const short = coins < offer.coins;
          const confirming = armed === offer.id;
          return (
            <div key={offer.id} className="flex items-center gap-4 rounded-[20px] bg-store-card p-4 font-poppins text-white" data-sticker-offer={offer.id}>
              <PackStack packs={offer.packs} />
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="text-[16px] uppercase leading-tight" style={HEADER}>{t(offer.packs === 1 ? "stickers.offerOne" : "stickers.offerMany", { count: String(offer.packs) })}</span>
                <span className="text-[12px] font-semibold text-white/55">{t("stickers.perPack", { count: String(data.odds.packSize) })}</span>
                <button type="button" disabled={busy || short} onClick={() => void onBuy(offer.id)} data-buy={offer.id} data-armed={confirming || undefined}
                  className={cn("inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] text-[15px] font-bold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                    short ? "bg-white/[0.08] text-white/50" : confirming ? "bg-brand-green text-white" : "bg-brand-yellow text-black hover:bg-brand-yellow-deep")}>
                  {confirming ? t("stickers.confirmBuy") : null}
                  <CoinIcon size={18} />{offer.coins.toLocaleString()}
                </button>
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-white/50" data-sticker-odds>
        {t("stickers.odds", { size: String(data.odds.packSize), extra: String(data.odds.extraOneIn) })}
      </p>

      {opening && <PackOpening key={opening.grant.id} grant={opening.grant} queue={opening.queue} onClose={() => setOpening(null)} />}
    </section>
  );
}

function PackStack({ packs }: { packs: number }) {
  return (
    <span className="relative flex h-[140px] w-[118px] shrink-0 items-center justify-center">
      {Array.from({ length: packs }, (_, i) => (
        <PackArt key={i} className="absolute h-[134px] w-[96px]" style={{ transform: `translateX(${(i - (packs - 1) / 2) * 14}px) rotate(${(i - (packs - 1) / 2) * 7}deg)` }} />
      ))}
    </span>
  );
}

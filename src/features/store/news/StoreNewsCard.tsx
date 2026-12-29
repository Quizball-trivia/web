"use client";

import Link from "next/link";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { useLocale } from "@/contexts/LocaleContext";
import { H, TIER_COLOR, TIER_NAME_KEY } from "@/features/store/coins/ChestContents";
import { useFanKitLook } from "@/features/store/coins/fanKitLook";
import { PlayerArt, StruckPrice, fullPrice, useLaunchNote } from "@/features/store/coins/OfferCards";
import { PackLookContext } from "@/features/store/coins/packLook";
import { formatUsd } from "@/features/store/coins/realMoney";
import { TOXIC } from "@/features/store/toxic/catalog";
import { ToxicReel } from "@/features/store/toxic/ToxicReel";
import { markStoreSource } from "@/lib/analytics/storeSource";
import { cn } from "@/lib/utils";
import type { NewsBundle } from "./bundles";

function Tile({ bundle: { chest, offer }, onGo }: { bundle: NewsBundle; onGo: () => void }) {
  const { t } = useLocale();
  const toxic = chest.tier === "toxic_cards";
  const look = useFanKitLook(!toxic, chest.fanKit);
  const launch = useLaunchNote(offer);
  return (
    <PackLookContext.Provider value={look}>
      <Link href={`/store?offer=${encodeURIComponent(chest.slug)}`} prefetch={false} onNavigate={onGo} data-news-bundle={chest.slug}
        className="flex min-w-0 overflow-hidden rounded-[18px] border-[3px] text-start transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex-col"
        style={{ backgroundColor: look?.floor ?? TOXIC.floor, borderColor: (look ?? TIER_COLOR[chest.tier]).main }}>
        <span className="relative block w-[42%] shrink-0 overflow-hidden sm:h-[min(230px,38dvh)] sm:w-full" aria-hidden>
          {toxic ? <ToxicReel className="absolute inset-0" emote={72} /> : <PlayerArt chest={chest} on={false} able={false} index={0} />}
        </span>
        <span className="flex min-h-[148px] min-w-0 flex-1 flex-col justify-center p-3 sm:min-h-0 sm:justify-start sm:p-4">
          <span className="text-[17px] leading-tight [overflow-wrap:anywhere] sm:text-[20px]" style={{ ...H, fontWeight: 800 }}>{t(TIER_NAME_KEY[chest.tier])}</span>
          <span className="mt-1 text-[13px] font-medium leading-snug text-white/85 sm:mb-3 sm:flex-1 sm:text-[14px]">{t(toxic ? "store.offer.toxic" : "store.offer.fan")}</span>
          <span className="mt-2.5 flex min-h-10 items-center justify-center gap-2 rounded-[12px] bg-brand-yellow px-3 text-[16px] tabular-nums text-black sm:mt-0 sm:min-h-11" style={{ ...H, fontWeight: 700 }}>
            <StruckPrice price={fullPrice(offer)} className="text-[0.8em] text-black/65" />{formatUsd(offer.quote.priceCents)}
          </span>
          {launch && <span className="mt-1.5 text-center text-[11px] font-semibold leading-tight text-white/80">{launch}</span>}
        </span>
      </Link>
    </PackLookContext.Provider>
  );
}

/** The new bundles, over Play: each opens its own buy window in the Store. */
export function StoreNewsCard({ bundles, onClose }: { bundles: readonly NewsBundle[]; onClose: () => void }) {
  const { t } = useLocale();
  const go = () => { markStoreSource("news_card"); onClose(); };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent aria-describedby={undefined} data-news-card
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-[24px] border-0 bg-surface-page-alt p-3.5 pb-2 font-poppins text-white sm:max-w-[600px] sm:p-6 sm:pb-3 [&>button:last-child]:hidden">
        <ModalCloseButton onClose={onClose} className="right-3.5 top-3.5 size-11 rtl:left-3.5 rtl:right-auto" />
        <DialogTitle className="flex min-h-11 items-center pe-14 text-start text-[22px] font-extrabold leading-tight sm:text-[28px]">{t("store.news.title")}</DialogTitle>
        <div className={cn("mt-3 grid gap-3", bundles.length > 1 && "sm:grid-cols-2")}>
          {bundles.map((bundle) => <Tile key={bundle.chest.slug} bundle={bundle} onGo={go} />)}
        </div>
        <Link href="/store" prefetch={false} onNavigate={go} data-news-go
          className="mx-auto mt-1 flex min-h-11 w-fit items-center rounded-[12px] px-4 text-[15px] font-bold text-white/85 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{t("store.news.all")}</Link>
      </DialogContent>
    </Dialog>
  );
}

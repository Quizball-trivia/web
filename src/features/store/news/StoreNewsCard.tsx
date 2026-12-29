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
      <Link href={`/store?offer=${encodeURIComponent(chest.slug)}`} prefetch={false} onClick={onGo} data-news-bundle={chest.slug}
        className="flex min-w-0 flex-col overflow-hidden rounded-[18px] border-[3px] text-start transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        style={{ backgroundColor: look?.floor ?? TOXIC.floor, borderColor: (look ?? TIER_COLOR[chest.tier]).main }}>
        <span className="relative block h-[min(190px,30dvh)] w-full overflow-hidden sm:h-[min(260px,40dvh)]" aria-hidden>
          {toxic ? <ToxicReel className="absolute inset-0" emote={84} /> : <PlayerArt chest={chest} on={false} able={false} index={0} />}
        </span>
        <span className="flex flex-1 flex-col p-3">
          <span className="text-[16px] leading-tight [overflow-wrap:anywhere] sm:text-[19px]" style={{ ...H, fontWeight: 800 }}>{t(TIER_NAME_KEY[chest.tier])}</span>
          <span className="mt-1 flex-1 text-[12px] font-medium leading-snug text-white/85 sm:text-[14px]">{t(toxic ? "store.offer.toxic" : "store.offer.fan")}</span>
          <span className="mt-2 flex items-baseline gap-1.5 text-[17px] tabular-nums" style={{ ...H, fontWeight: 700 }}>
            <StruckPrice price={fullPrice(offer)} className="text-[0.8em] text-white/65" />{formatUsd(offer.quote.priceCents)}
          </span>
          {launch && <span className="mt-0.5 text-[10px] font-semibold leading-tight text-white/75 sm:text-[11px]">{launch}</span>}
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
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-[26px] border-0 bg-surface-page-alt p-4 font-poppins text-white sm:max-w-[620px] sm:p-6 [&>button:last-child]:hidden">
        <ModalCloseButton onClose={onClose} className="end-3 right-auto top-3 size-11" />
        <DialogTitle className="flex min-h-11 items-center pe-14 text-start text-[22px] font-extrabold leading-tight sm:text-[28px]">{t("store.news.title")}</DialogTitle>
        <div className={cn("mt-3 grid gap-3", bundles.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
          {bundles.map((bundle) => <Tile key={bundle.chest.slug} bundle={bundle} onGo={go} />)}
        </div>
        <Link href="/store" prefetch={false} onClick={go} data-news-go
          className="mt-4 flex min-h-[52px] w-full items-center justify-center rounded-[16px] bg-brand-yellow px-4 text-center text-[17px] font-bold text-black transition-colors hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{t("store.offer.see")}</Link>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { TicketBanner, seasonRoadHref } from "@/features/season-road/SeasonRoadBanners";
import { useSeasonPass } from "@/features/season-road/usePass";
import { usePassCopy } from "@/features/season-road/passCopy";
import { useRoad } from "@/features/season-road/useRoad";
import { CoinIcon } from "../components/CoinIcon";

export function SeasonPassRow({ onPreview }: { onPreview?: () => void }) {
  const { t } = useLocale();
  const { copy, locale } = usePassCopy();
  const { road } = useRoad();
  const pass = useSeasonPass();
  const buy = pass.state === "locked" && pass.offer;
  if (!road || (!buy && pass.state !== "owned" && !pass.allHeld)) return <TicketBanner />;

  return (
    <div className="flex items-stretch overflow-hidden rounded-[14px] bg-road-night">
      <TicketBanner compact className="min-w-0 flex-1" />
      <Link
        href={buy ? `${seasonRoadHref()}?pass=buy` : seasonRoadHref()}
        onClick={onPreview && pass.dev && buy ? (event) => {
          event.preventDefault();
          onPreview();
        } : undefined}
        className="flex w-[34%] max-w-44 shrink-0 flex-col items-center justify-center gap-1 rounded-r-[14px] bg-road-stub px-1 text-center font-poppins text-road-night hover:bg-road-stub-hover focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand-blue"
      >
        {buy ? (
          <>
            <span className="flex items-center gap-1 text-sm font-extrabold tabular-nums sm:text-lg">
              <CoinIcon size={20} />{buy.price.toLocaleString(locale)}<span className="sr-only"> {t("common.altCoins")}</span>
            </span>
            <span className="flex items-center text-xs font-bold">
              {copy.unlock}<ChevronRight aria-hidden className="shrink-0" size={15} />
            </span>
          </>
        ) : pass.state !== "owned" ? (
          <span title={copy.allYours} className="flex flex-col items-center text-xs font-bold sm:text-sm">
            <span className="flex items-center gap-1"><Check aria-hidden size={16} />{road.passItems.length}/{road.passItems.length}</span>
            {copy.owned}
          </span>
        ) : (
          <span className="flex items-center gap-1 text-xs font-bold sm:text-sm">
            <Check aria-hidden size={16} />{copy.owned}
          </span>
        )}
      </Link>
    </div>
  );
}

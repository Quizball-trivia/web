"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ClipboardList, Trophy } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { poppins } from "@/features/auction/constants/auction.constants";
import { formatMoney } from "@/features/auction/data";
import { useAuthStore } from "@/stores/auth.store";
import { auctionRecordQueryKey, fetchAuctionRecord, type AuctionRecordData } from "@/lib/queries/auctionRecord.queries";
import { styleName } from "../managers";
import type { Auction2Seat } from "../types";
import { RatingChip } from "./Auction2Bits";
import { SquadOnPitch } from "./Auction2SetupScreens";

const heavy = { ...poppins, fontWeight: 900 } as const;

/**
 * A member's ranked auctions on the game's own page, before he plays: how many he has played and won, how good his
 * squads are on average, and the best squad he has ever built, on its pitch. Nothing on a server without the record.
 */
export function AuctionRecord({ preview }: { preview?: AuctionRecordData }) {
  const { t, locale } = useLocale();
  const owner = useAuthStore((state) => state.user?.id ?? null);
  const query = useQuery({
    queryKey: auctionRecordQueryKey(owner ?? ""),
    queryFn: ({ signal }) => fetchAuctionRecord(signal),
    enabled: owner !== null && !preview,
    refetchOnMount: "always",
    retry: 1,
  });
  const record = preview ?? query.data;
  if (!record) return query.isLoading ? <div className="h-56 animate-pulse rounded-[24px] bg-white/[0.04]" aria-hidden /> : null;
  const { best } = record;
  const seat = best ? ({ ...best.seat, seatId: "best", userId: null, displayName: "", avatarUrl: null, avatarCustomization: null, tier: null, rp: null, budget: 0, maxBid: 0, emptySlots: 0, forfeited: false } as Auction2Seat) : null;
  const winRate = record.played > 0 ? Math.round((record.wins / record.played) * 100) : null;
  const facts: [string, string][] = [
    [t("auction2.recordPlayed"), String(record.played)],
    [t("auction2.recordWinRate"), winRate === null ? "—" : `${winRate}%`],
    [t("auction2.recordFinals"), String(record.finals)],
    [t("auction2.recordAverage"), record.averageRating === null ? "—" : record.averageRating.toFixed(1)],
  ];
  return (
    <section aria-labelledby="auction-record-title" data-auction-record style={poppins}>
      <h2 id="auction-record-title" className="mb-3 pl-1 text-[20px] font-bold tracking-[-0.01em] text-white md:text-[22px]">{t("auction2.recordTitle")}</h2>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[minmax(0,0.62fr)_minmax(0,1.38fr)]">
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-1 md:grid-rows-4">
          {facts.map(([label, value]) => (
            <div key={label} className="flex min-w-0 flex-col justify-center rounded-[20px] border border-white/10 bg-white/[0.04] px-4 py-3.5 md:px-6">
              <dt className="text-[11px] uppercase leading-tight tracking-wide text-white/60">{label}</dt>
              <dd className="mt-1 text-3xl tabular-nums text-white md:text-5xl" style={heavy}>{value}</dd>
            </div>
          ))}
        </dl>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="min-w-0 rounded-[24px] border-2 border-brand-yellow/50 bg-gradient-to-b from-brand-yellow/15 to-black/40 p-3 sm:p-4" data-best-squad={best?.rating ?? ""}>
          <div className="mb-3 flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-yellow text-black"><Trophy className="size-5" aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-tight text-white sm:text-base" style={heavy}>{t("auction2.recordBest")}</p>
              {best && (
                <p className="mt-0.5 truncate text-xs text-white/65">
                  {[best.seat.formation, best.pack ? best.pack.title[locale] ?? best.pack.title.en : null, t("auction2.recordPlace", { n: best.place }), new Date(best.playedAt).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
            {best && <span className="shrink-0 [&>*]:!size-14 [&>*]:!text-3xl"><RatingChip rating={Math.round(best.rating)} /></span>}
          </div>
          {seat && best ? (
            <>
              {/* A phone gets the taller pitch, or the goalkeeper falls off its edge. */}
              <div className="max-sm:[&>div]:!aspect-[4/5]">
                <SquadOnPitch wide seat={seat} required={seat.required!} priceOf={(footballer) => (seat.paid[footballer.id] ? formatMoney(seat.paid[footballer.id]) : "")} />
              </div>
              {seat.manager && (
                <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-1.5 text-xs text-white">
                  <ClipboardList className="size-3.5 shrink-0 text-brand-yellow" aria-hidden />{seat.manager.name}<span className="text-brand-yellow">{styleName(seat.manager.style)}</span>
                </p>
              )}
            </>
          ) : <p className="rounded-2xl bg-black/30 px-4 py-10 text-center text-sm text-white/70">{t("auction2.recordEmpty")}</p>}
        </motion.div>
      </div>
    </section>
  );
}

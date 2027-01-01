"use client";

import Link from "next/link";
import { CheckCircle2, Clock3, Lock, Play } from "lucide-react";
import { PartnerGameArt } from "./PartnerGameArt";
import { cn } from "@/lib/utils";
import type { PartnerGameTile } from "../api/partnerApi.types";
import { partnerCopy, type PartnerLocale } from "../partnerCopy";
import { partnerGamePath } from "../partnerGames";
import { formatPartnerPoints, partnerTileState } from "./PartnerGameCard";
import { usePartnerRankedResume } from "../games/ranked/usePartnerRankedResume";
import { rankedCopy } from "../games/ranked/rankedCopy";

// "tile" is the big square that opens the game grid in a wide frame; "stacked" heads the phone list.
export type PartnerRankedVariant = "stacked" | "tile";

export function PartnerRankedCard({
  tile,
  locale,
  resetLabel,
  variant = "stacked",
}: {
  tile: PartnerGameTile;
  locale: PartnerLocale;
  resetLabel: string;
  variant?: PartnerRankedVariant;
}) {
  const copy = partnerCopy(locale);
  const state = partnerTileState(tile);
  // A running match (after a relaunch) is resumable even with no plays left: its play is already taken.
  const resume = usePartnerRankedResume(tile.available);
  const dimmed = state !== "playable" && !resume;

  const action =
    resume || state === "playable" ? (
      <Link
        href={resume ? `${partnerGamePath("ranked")}?resume=1` : partnerGamePath("ranked")}
        data-testid={resume ? "partner-ranked-resume" : undefined}
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--action)] px-6 font-poppins text-sm font-bold text-white transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <Play className="size-4 fill-current" aria-hidden />
        {resume ? rankedCopy(locale).resume : copy.play}
      </Link>
    ) : (
      <span className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-line/50 px-4 font-poppins text-xs font-semibold text-white/70">
        {state === "done" ? <CheckCircle2 className="size-4 text-[var(--leaf)]" aria-hidden /> : <Lock className="size-4" aria-hidden />}
        {state === "done" ? copy.comeBackTomorrow : copy.comingSoon}
      </span>
    );

  const title = (className: string) => (
    <h2 id="partner-ranked-title" className={cn("font-poppins font-semibold leading-tight text-white", className)}>
      {copy.rankedTitle}
    </h2>
  );

  const plays = (className = "") => (
    <p className={cn("font-poppins text-2xl font-bold tabular-nums leading-tight text-white", className)} data-testid="partner-ranked-plays">
      {tile.playsLeft} <span className="text-base font-semibold text-white/70">/ {tile.playsLimit}</span>
    </p>
  );

  const reset = resetLabel ? (
    <p className="flex min-w-0 items-center gap-1 font-poppins text-xs text-[var(--sun)]">
      <Clock3 className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{copy.resetsIn(resetLabel)}</span>
    </p>
  ) : (
    <p />
  );

  const lastMatch = tile.lastResult ? (
    <p className="mt-1 font-poppins text-xs font-semibold text-[var(--sun)]" data-testid="partner-ranked-last">
      {copy.lastMatchPoints(formatPartnerPoints(tile.lastResult.score, locale))}
    </p>
  ) : null;

  const sectionProps = {
    "data-testid": "partner-ranked-card",
    "data-state": state,
    "aria-labelledby": "partner-ranked-title",
  };

  if (variant === "tile") {
    return (
      <section {...sectionProps} className="col-span-2 row-span-2 flex min-h-[360px] flex-col overflow-hidden rounded-xl bg-[var(--violet)]">
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <div className="absolute inset-0">
            <PartnerGameArt gameId="ranked" className={cn("size-full", dimmed && "opacity-40")} />
          </div>
        </div>
        <div className="flex items-end justify-between gap-3 px-4 pt-3">
          <div className="min-w-0">
            {title("text-xl")}
            <p className="mt-0.5 font-poppins text-xs text-white/70">{copy.rankedSubtitle}</p>
            {lastMatch}
          </div>
          <div className="shrink-0 text-right">
            <p className="font-poppins text-xs font-semibold text-white/70">{copy.playsLeftToday}</p>
            {plays()}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 px-4 pb-4 pt-3">
          {reset}
          {action}
        </div>
      </section>
    );
  }

  return (
    <section {...sectionProps} className="overflow-hidden rounded-2xl bg-[var(--violet)]">
      <div className="relative aspect-[21/9] w-full overflow-hidden">
        <PartnerGameArt gameId="ranked" className={cn("size-full", dimmed && "opacity-40")} />
      </div>

      <div className="flex items-end justify-between gap-3 px-4 pt-3">
        <div className="min-w-0">
          {title("text-[17px] max-[359px]:text-[14px]")}
          <p className="mt-0.5 font-poppins text-xs text-white/70">{copy.rankedSubtitle}</p>
            {lastMatch}
        </div>
        <div className="shrink-0 text-right">
          <p className="font-poppins text-xs font-semibold text-white/70">{copy.playsLeftToday}</p>
          {plays()}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-4 pb-4 pt-3">
        {reset}
        {action}
      </div>
    </section>
  );
}

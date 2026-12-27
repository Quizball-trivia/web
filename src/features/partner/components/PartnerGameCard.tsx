"use client";

import Link from "next/link";
import { CheckCircle2, Clock3, Lock, Play } from "lucide-react";
import { PartnerGameArt } from "./PartnerGameArt";
import { cn } from "@/lib/utils";
import type { PartnerGameTile } from "../api/partnerApi.types";
import { partnerCopy, type PartnerLocale } from "../partnerCopy";
import { partnerGamePath, partnerGameTitle } from "../partnerGames";

export type PartnerTileState = "playable" | "done" | "coming_soon";

export function partnerTileState(tile: PartnerGameTile): PartnerTileState {
  if (!tile.available) return "coming_soon";
  // A play left midway (reload, relaunch) is reopened from its tile, whatever is left today. Ranked has its own resume.
  const resumable = tile.inProgress && tile.gameId !== "ranked";
  return tile.playsLeft > 0 || resumable ? "playable" : "done";
}

export function formatPartnerPoints(points: number, locale: PartnerLocale): string {
  return new Intl.NumberFormat(locale === "ka" ? "ka-GE" : locale === "ru" ? "ru-RU" : "en-GB").format(points);
}

export function PartnerGameCard({ tile, locale, index }: { tile: PartnerGameTile; locale: PartnerLocale; index: number }) {
  const copy = partnerCopy(locale);
  const state = partnerTileState(tile);
  const title = partnerGameTitle(tile.gameId, locale);
  const statusLabel =
    state === "done" ? copy.doneForToday
    : state === "coming_soon" ? copy.comingSoon
    : tile.inProgress && tile.gameId !== "ranked" ? copy.continuePlay
    : copy.playsLeft(tile.playsLeft);

  const body = (
    <>
      <div className="relative aspect-video w-full overflow-hidden">
        <PartnerGameArt
          gameId={tile.gameId}
          className={cn("size-full transition-transform duration-300", state === "playable" ? "group-hover:scale-[1.04]" : "opacity-30")}
        />
        {state !== "playable" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/45 text-center">
            {state === "done" ? (
              <CheckCircle2 className="size-6 text-brand-green-light" aria-hidden />
            ) : (
              <Lock className="size-5 text-white/80" aria-hidden />
            )}
            <span className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white">{statusLabel}</span>
            {state === "done" && tile.lastResult && (
              <span data-testid="partner-game-earned" className="font-poppins text-xl font-bold tabular-nums leading-tight text-brand-yellow">
                {copy.earnedPoints(formatPartnerPoints(tile.lastResult.score, locale))}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-2.5">
        <h3 className={cn("line-clamp-2 font-poppins text-[12px] font-semibold uppercase", state === "playable" ? "text-white" : "text-white/70")}>
          {title}
        </h3>
        {state === "done" ? (
          <p className="mt-auto flex items-center gap-1 pt-2 font-poppins text-[10px] text-brand-yellow">
            <Clock3 className="size-3" aria-hidden /> {copy.comeBackTomorrow}
          </p>
        ) : (
          // The line stays without a cap so every card in a row keeps the same height.
          <div className="mt-auto flex items-end justify-between gap-2 pt-2">
            <p className="min-w-0 font-poppins text-[11px] leading-snug text-white/75">
              {state === "playable" && <span className="block font-semibold text-brand-yellow">{statusLabel}</span>}
              {tile.maxScore !== null ? copy.upToPoints(formatPartnerPoints(tile.maxScore, locale)) : "\u00a0"}
            </p>
            {state === "playable" && (
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-yellow text-black transition-colors group-hover:bg-brand-yellow-deep" aria-hidden>
                <Play className="ml-0.5 size-3.5 fill-current" />
              </span>
            )}
          </div>
        )}
      </div>
    </>
  );

  if (state !== "playable") {
    return (
      <div
        data-testid="partner-game-card"
        data-game-id={tile.gameId}
        data-state={state}
        aria-label={`${title}: ${statusLabel}`}
        className={cn("relative flex flex-col overflow-hidden rounded-xl bg-brand-blue/50")}
      >
        {body}
      </div>
    );
  }

  return (
    <Link
      href={partnerGamePath(tile.gameId)}
      data-testid="partner-game-card"
      data-game-id={tile.gameId}
      data-state={state}
      aria-label={`${title}: ${statusLabel}`}
      className={cn(
        "group relative flex animate-in fade-in slide-in-from-bottom-2 flex-col overflow-hidden rounded-xl bg-brand-blue duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
      )}
      style={{ animationDelay: `${Math.min(index * 30, 300)}ms`, animationFillMode: "backwards" }}
    >
      {body}
      <span className="sr-only">{copy.play}</span>
    </Link>
  );
}

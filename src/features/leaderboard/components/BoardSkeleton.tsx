"use client";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { BoardParams } from "../boards";

const block = "rounded-md bg-white/[0.07]";

/** The Season 3 game strip's height, shared with GameSelector so nothing moves when it streams in. */
export const GAME_SELECTOR_HEIGHT_CLASS = "min-h-[66px] sm:min-h-[60px]";

/** The Season 3 game strip's tiles while it loads (GameSelector's tile and gap sizes). */
export function GameStripSkeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("grid grid-cols-3 gap-1.5 sm:gap-2", GAME_SELECTOR_HEIGHT_CLASS, className)} data-lb-games-skeleton>
      {Array.from({ length: 3 }, (_, tile) => (
        <div key={tile} className="rounded-[13px] bg-white/[0.07]" />
      ))}
    </div>
  );
}

/** Podium bar heights, avatar sizes and row heights mirror LeaderboardPodium and LeaderboardTable, so nothing moves when the board arrives. */
const PODIUM_BARS = [
  { key: 2, bar: "h-[84px] sm:h-40" },
  { key: 1, bar: "h-[102px] sm:h-52" },
  { key: 3, bar: "h-[66px] sm:h-32" },
] as const;

const ROWS = 8;

interface BoardSkeletonProps {
  /** Country and club boards show a "No.1 fan" badge above each podium bar. */
  withBadges?: boolean;
  /** Standings have no podium. */
  withPodium?: boolean;
}

export function BoardSkeleton(props: BoardSkeletonProps) {
  const { t } = useLocale();
  return (
    <div data-lb-skeleton role="status" aria-busy="true">
      <span className="sr-only">{t("leaderboard.loading")}</span>
      <BoardSkeletonShape {...props} />
    </div>
  );
}

function BoardSkeletonShape({ withBadges = false, withPodium = true }: BoardSkeletonProps) {
  return (
    <div data-lb-board aria-hidden className="animate-pulse space-y-5 sm:space-y-6">
      {withPodium && (
        <div className={cn("min-[380px]:px-4 sm:px-6", SEASON_3_ENABLED ? "sm:pt-6" : "pt-10 sm:pt-14")}>
          <div className="mx-auto flex w-full max-w-md items-end justify-center gap-1 min-[380px]:gap-2 sm:gap-4">
            {PODIUM_BARS.map(({ key, bar }) => (
              <div key={key} className="flex min-w-0 flex-1 flex-col items-center">
                {SEASON_3_ENABLED ? (
                  <>
                    {withBadges && <div className={cn(block, "mb-1 h-[17px] w-12")} />}
                    {/* LeaderboardPodium's standing figure: 44/64 px wide, feet sunk 3% into the bar. */}
                    <div className="h-[87px] w-11 rounded-md bg-white/[0.07] sm:h-[127px] sm:w-16" />
                  </>
                ) : (
                  <>
                    <div className="mb-3 size-10 rounded-full bg-white/[0.07] sm:mb-4 sm:size-16" />
                    {withBadges && <div className={cn(block, "mb-2 h-[17px] w-12")} />}
                  </>
                )}
                <div className={cn("w-full rounded-[10px] bg-white/[0.07]", bar)} />
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="space-y-3">
        <div className={cn(block, "h-6 w-1/2 sm:h-[30px]")} />
        <div>
          <div className="h-[27px] sm:h-7" />
          <div className="divide-y divide-brand-green/25 overflow-hidden rounded-[10px] border-2 border-brand-green/40">
            {Array.from({ length: ROWS }, (_, index) => (
              <div
                key={index}
                data-lb-skeleton-row
                className="grid grid-cols-12 items-center gap-2 px-3 py-3.5 sm:gap-4 sm:px-4 sm:py-4"
              >
                <div className="col-span-3 flex justify-center">
                  <div className={cn(block, "h-6 w-8 sm:h-7 sm:w-10")} />
                </div>
                <div className="col-span-4 flex min-w-0 items-center gap-2 sm:gap-3">
                  <div className="h-[62px] w-[44px] shrink-0 rounded-md bg-white/[0.07] sm:h-[81px] sm:w-[58px]" />
                  <div className={cn(block, "h-3.5 min-w-0 flex-1")} />
                </div>
                <div className="col-span-2 flex justify-center sm:col-span-3">
                  <div className={cn(block, "h-3 w-10 sm:w-16")} />
                </div>
                <div className="col-span-3 flex justify-center sm:col-span-2">
                  <div className={cn(block, "h-4 w-10 sm:h-5 sm:w-14")} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The viewer's slot above the board: rank strip plus its context line for a
 * ranked member. A guest's sign-in card, a visitor notice or nothing at all sit
 * in the same height, so the board never moves once the session is known.
 */
export const VIEWER_SLOT_CLASS = "min-h-[106px] sm:min-h-[138px]";

/** The rank strip and its context line while the session and rank load. */
export function ViewerSkeleton() {
  return (
    <div aria-hidden className="animate-pulse space-y-2" data-lb-viewer-skeleton>
      <div className="flex items-center gap-3 rounded-[10px] border-2 border-brand-green/40 px-3 py-1.5 sm:gap-4 sm:px-4 sm:py-3.5">
        <div className="h-[65px] w-[46px] sm:h-[81px] sm:w-[58px] shrink-0 rounded-md bg-white/[0.07]" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className={cn(block, "h-4 w-2/5 sm:h-5")} />
          <div className={cn(block, "h-3 w-1/4")} />
        </div>
        <div className={cn(block, "h-7 w-12 sm:h-8")} />
      </div>
      <div className={cn(block, "h-[17px] w-44")} />
    </div>
  );
}

/** Same reserved space as the season picker, so the row does not appear late. */
export function SeasonSelectSkeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("h-11 w-14 sm:w-[124px] animate-pulse rounded-lg border border-white/10 bg-black/40", className)} />;
}

/**
 * Streamed first while the screen waits to read its URL: the same regions the
 * screen renders for that board (measured heights), so it swaps in without moving.
 */
export function LeaderboardPageSkeleton({ params, soon = false }: { params: BoardParams; soon?: boolean }) {
  const { t } = useLocale();
  const group = params.scope && params.scope.kind !== "global";
  const standings = !soon && group && params.view === "standings";
  const controlsRow = !soon && (group || (params.mode === "ranked" && !standings));
  return (
    <div className="relative flex flex-col bg-transparent font-fun" style={{ minHeight: "calc(100vh - 4rem)" }}>
      <span role="status" className="sr-only">{t("leaderboard.loading")}</span>
      <div aria-hidden className="container mx-auto max-w-3xl flex-1 space-y-2 px-4 pb-6 pt-2 sm:space-y-6 sm:px-6 sm:pt-6">
        <div className={cn("animate-pulse", !SEASON_3_ENABLED && "h-[61px] sm:h-[88px]")}>
          <div className={cn(block, "h-9 w-56 sm:h-12 sm:w-80")} />
          {!SEASON_3_ENABLED && <div className={cn(block, "mt-2 h-[15px] w-40 sm:h-[17px]")} />}
        </div>
        <div className="animate-pulse space-y-2 sm:space-y-4">
          {SEASON_3_ENABLED ? (
            <GameStripSkeleton />
          ) : (
            <div className="flex h-[29px] gap-4 border-b border-white/10 sm:h-7 sm:gap-7">
              {[0, 1, 2].map((tab) => (
                <div key={tab} className={cn(block, "h-[18px] w-16")} />
              ))}
            </div>
          )}
          <div className={cn("flex flex-col gap-3", !group && controlsRow && "max-sm:flex-row max-sm:items-center max-sm:gap-1.5")}>
            <div className="h-[50px] grow rounded-xl border border-white/10 bg-black/40" />
            {group && <div className="h-[63px] rounded-xl border-2 border-white/10 sm:h-[67px]" />}
            {controlsRow && (
              <div className="flex h-11 items-center justify-between">
                {group ? <div className="h-[38px] w-40 rounded-lg border border-white/10 bg-black/40" /> : <span />}
                {params.mode === "ranked" && !standings && <SeasonSelectSkeleton />}
              </div>
            )}
          </div>
        </div>
        {/* Season 3 game without a table: the play prompt, then the empty board under its heading. */}
        {soon && (
          <div className="animate-pulse space-y-5 sm:space-y-6">
            <div className="h-[76px] rounded-[10px] border-2 border-brand-green/40 sm:h-[88px]" />
            <div className="space-y-3">
              <div className={cn(block, "h-6 w-1/2 sm:h-[30px]")} />
              <div className="h-[88px] rounded-[10px] border-2 border-white/10" />
            </div>
          </div>
        )}
        {!soon && !standings && (
          <div className={VIEWER_SLOT_CLASS}>
            <ViewerSkeleton />
          </div>
        )}
        {!soon && <BoardSkeletonShape withBadges={!!group} withPodium={!standings} />}
      </div>
    </div>
  );
}

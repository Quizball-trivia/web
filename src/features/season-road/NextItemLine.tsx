"use client";

import { useFlairCopy } from "@/features/flair/copy";
import { cn } from "@/lib/utils";
import { fill, gamesText, useRoadCopy } from "./copy";
import { MAX_GAMES_SHOWN, gamesFor, type RoadProgress } from "./road";
import { rewardName } from "./RoadRewardArt";

/** The line's words, for places that lay it out themselves. */
export function useNextItemText(progress: RoadProgress, xpPerGame: number): { lead: string; detail: string; fraction: number; complete?: boolean } {
  const { copy, locale } = useRoadCopy();
  const { copy: flair } = useFlairCopy();
  const n = (v: number) => v.toLocaleString(locale);
  const left = (xpLeft: number) => {
    const g = gamesFor(xpLeft, xpPerGame);
    const xpText = fill(copy.xpLeft, { n: n(xpLeft) });
    return g > MAX_GAMES_SHOWN ? xpText : `${xpText} · ${gamesText(copy, locale, g)}`;
  };
  const { nextItem, nextLevel } = progress;
  if (nextItem) {
    return {
      lead: fill(copy.nextItem, { item: rewardName(nextItem.reward, copy, flair, locale), level: nextItem.level }),
      detail: left(nextItem.xpLeft),
      fraction: nextItem.fraction,
    };
  }
  if (!nextLevel) return { lead: copy.roadComplete, detail: "", fraction: 1, complete: true };
  return {
    lead: copy.allItems,
    detail: `${fill(copy.roadLevel, { n: nextLevel.level })} · ${fill(copy.xpLeft, { n: n(nextLevel.xpLeft) })}`,
    fraction: nextLevel.fraction,
  };
}

/**
 * Progress to the next Road ITEM, not the next level (most levels only pay 50 coins): "Next item: Road Celebration
 * (L10) · 340 XP left · ~4 games", with a bar across the stretch since the last item. One component for the Road, the
 * store banner, the Play strip and the reward sheet.
 */
export function NextItemLine({ progress, xpPerGame, bar = true, className }: { progress: RoadProgress; xpPerGame: number; bar?: boolean; className?: string }) {
  const { lead, detail, fraction, complete } = useNextItemText(progress, xpPerGame);
  return (
    <div className={cn("min-w-0", className)} data-road-next-item={progress.nextItem?.level ?? "none"}>
      <p className="font-poppins text-[13px] font-semibold leading-snug text-white sm:text-[15px]">
        <span>{lead}</span>
        {detail && <span className="text-white/60"> · {detail}</span>}
      </p>
      {bar && !complete && (
        <div
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(fraction * 100)}
          aria-label={lead}
        >
          <div className="h-full rounded-full bg-brand-yellow transition-[width] duration-500" style={{ width: `${Math.max(2, fraction * 100)}%` }} />
        </div>
      )}
    </div>
  );
}

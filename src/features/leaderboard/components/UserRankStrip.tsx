import { RankEmblem } from "@/components/shared/RankEmblem";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { useFrameResolver } from "@/features/flair/useCardFrame";
import type { LeaderboardEntry } from "@/lib/domain/leaderboard";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useTierLabel } from "@/hooks/useTierLabel";
import { getTierAccent } from "@/utils/tierVisuals";
import { Trophy } from "lucide-react";
import { useActiveEventMode } from "@/lib/hooks/useActiveEventMode";

interface UserRankStripProps {
  userEntry: LeaderboardEntry;
  /** Unit suffix for the points figure. Defaults to the ranked "RP". */
  pointsUnit?: string;
  /** Hide the tier name — the auction board ranks on AP alone, not ranked tiers. */
  hideTier?: boolean;
}

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: "0",
  lineHeight: 1,
} as const;

export function UserRankStrip({ userEntry, pointsUnit = "RP", hideTier = false }: UserRankStripProps) {
  const frameOf = useFrameResolver();
  const tierLabelOf = useTierLabel();
  const { isEventMode } = useActiveEventMode();
  const tierAccent = getTierAccent(userEntry.tier);
  return (
    <div
      className="relative flex items-center gap-3 sm:gap-4 rounded-[10px] border-2 px-3 sm:px-4 py-3 sm:py-3.5"
      style={{ borderColor: isEventMode ? "#FF6C0A" : "#38B60E", backgroundColor: "transparent" }}
    >
      {/* Avatar + trophy badge */}
      <div className="relative shrink-0">
        <TierFrameAvatar leaderboard
          ballId={userEntry.flair?.ball}
          tier={userEntry.tier}
          avatarCustomization={userEntry.avatarCustomization ?? { base: userEntry.avatar || "avatar-1" }}
          avatarFallback={userEntry.avatar || "avatar-1"}
          countryCode={userEntry.country}
          size="md"
          flairFrame={frameOf(userEntry.avatarCustomization, userEntry.flair, userEntry.tier)}
        />
        <div className="absolute -top-1 -left-1 z-20 flex size-5 items-center justify-center rounded-full bg-brand-yellow shadow-sm ring-2 ring-black">
          <Trophy className="size-3 text-black" strokeWidth={2.5} />
        </div>
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <div
          className="truncate text-base sm:text-xl uppercase text-white"
          style={poppins}
        >
          {userEntry.username}
        </div>
        <div className="mt-1 flex items-center gap-2 text-[10px] sm:text-xs font-fun font-black uppercase tracking-wide">
          {!hideTier && (
            <span className="truncate" style={{ color: tierAccent }}>{userEntry.tier ? tierLabelOf(userEntry.tier) : ""}</span>
          )}
          <span className="tabular-nums shrink-0 text-white">
            {userEntry.pointsText ?? <>{userEntry.rankPoints.toLocaleString()} {pointsUnit}</>}
          </span>
        </div>
      </div>

      {SEASON_3_ENABLED && !hideTier && <RankEmblem tier={userEntry.tier} className="size-10 min-[380px]:size-14 sm:size-16" />}

      {/* Rank */}
      <div
        className="shrink-0 text-2xl sm:text-3xl text-white tabular-nums"
        style={poppins}
      >
        #{userEntry.rank}
      </div>
    </div>
  );
}

import { useTierLabel } from "@/hooks/useTierLabel";
import { useLocale } from "@/contexts/LocaleContext";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { useFrameResolver } from "@/features/flair/useCardFrame";
import type { LeaderboardEntry } from "@/lib/domain/leaderboard";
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
  const tierLabel = useTierLabel();
  const { locale } = useLocale();
  const frameOf = useFrameResolver();
  const { isEventMode } = useActiveEventMode();
  const tierAccent = getTierAccent(userEntry.tier);
  return (
    <div
      className="relative flex items-center gap-2 sm:gap-4 rounded-[10px] border-2 px-2 sm:px-4 py-1.5 sm:py-3.5"
      style={{ borderColor: isEventMode ? "#FF6C0A" : "#38B60E", backgroundColor: "transparent" }}
    >
      {/* Avatar + trophy badge */}
      <div className="relative shrink-0 max-sm:h-[65px] max-sm:w-[46px]">
        <TierFrameAvatar
          className="max-sm:origin-top-left max-sm:scale-[0.8] rtl:max-sm:origin-top-right"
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
        <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-1 text-[10px] sm:text-xs font-fun font-black uppercase sm:tracking-wide">
          {!hideTier && (
            <span className="min-w-0 [overflow-wrap:anywhere]" style={{ color: tierAccent }}>{tierLabel(userEntry.tier)}</span>
          )}
          <span className="tabular-nums shrink-0 text-white">
            {userEntry.pointsText ?? <>{userEntry.rankPoints.toLocaleString(locale)} {pointsUnit}</>}
          </span>
        </div>
      </div>

      {/* Rank */}
      <div
        className="shrink-0 text-xl sm:text-3xl text-white tabular-nums"
        style={poppins}
      >
        #{userEntry.rank}
      </div>
    </div>
  );
}

import Image from "next/image";
import { useFrameResolver } from "@/features/flair/useCardFrame";
import { useFlairCopy } from "@/features/flair/copy";
import { titleView } from "@/features/flair/display";
import { PlayerTitle } from "@/features/flair/PlayerTitle";
import { RankEmblem } from "@/components/shared/RankEmblem";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { LeaderboardEntry } from "@/lib/domain/leaderboard";
import { cn } from "@/lib/utils";
import { getTierAccent } from "@/utils/tierVisuals";
import { useLocale } from "@/contexts/LocaleContext";
import { useActiveEventMode } from "@/lib/hooks/useActiveEventMode";
import { useTierLabel } from "@/hooks/useTierLabel";

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  currentUserId?: string;
  onEntryClick?: (userId: string) => void;
  /**
   * Force the event (Betsson/World Cup) styling regardless of region. The
   * landing page passes this so the leaderboard matches the rest of its event
   * UI (gated on `eventEnabled`); in-app surfaces leave it undefined and fall
   * back to the region-gated `isEventMode`.
   */
  eventMode?: boolean;
  /**
   * Column heading for the points column. Defaults to the ranked "RP" label;
   * the auction board passes its "AP" label instead.
   */
  pointsLabel?: string;
  /**
   * Compact rows for the public game pages, whose board sits in a narrow
   * column: small avatar, wider name column, tier on up to two lines, nothing
   * clipped. The app leaderboard keeps its full-size layout.
   */
  compact?: boolean;
  /** Compact rows whose score is a long text (a height): a wider, smaller score column. */
  widePoints?: boolean;
}

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: "0",
  lineHeight: 1,
} as const;

export function LeaderboardTable({ entries, currentUserId, onEntryClick, eventMode, pointsLabel, compact = false, widePoints = false }: LeaderboardTableProps) {
  const { t } = useLocale();
  const hasTiers = entries.some(entry => !!entry.tier);
  const playerColumns = compact ? (hasTiers ? (widePoints ? "col-span-4" : "col-span-5") : (widePoints ? "col-span-7" : "col-span-8")) : (hasTiers ? "col-span-7 sm:col-span-4" : "col-span-7");
  const tierColumns = !hasTiers ? "hidden" : compact ? "col-span-3" : "hidden sm:block sm:col-span-3";
  const tierLabelOf = useTierLabel();
  const frameOf = useFrameResolver();
  const { copy: flairCopy, locale: flairLocale } = useFlairCopy();
  const { isEventMode: regionEventMode } = useActiveEventMode();
  const isEventMode = eventMode ?? regionEventMode;
  return (
    <div className="relative">
      {/* Column labels */}
      <div className={cn(
        "grid grid-cols-12 px-3 pb-3 text-[10px] font-fun font-black uppercase text-white/45",
        // Compact columns are narrow: long headings (Georgian) wrap inside their own column instead of running into the next.
        compact ? "gap-2 tracking-[0.04em] leading-tight [&>div]:min-w-0 [&>div]:[overflow-wrap:anywhere]" : "gap-2 [overflow-wrap:anywhere] sm:tracking-[0.12em] sm:gap-4 sm:px-4 sm:text-xs",
      )}>
        <div className={cn(compact ? "col-span-2" : "col-span-2 sm:col-span-3", "text-center")}>{t('leaderboard.colRank')}</div>
        <div className={cn(playerColumns, "text-left")}>{t('leaderboard.colPlayer')}</div>
        <div className={cn(tierColumns, "text-center")}>{t('leaderboard.colTier')}</div>
        <div className={cn(compact ? (widePoints ? "col-span-3" : "col-span-2") : "col-span-3 sm:col-span-2", "text-center")}>{pointsLabel ?? t('leaderboard.colRP')}</div>
      </div>

      {/* Table wrapper */}
      <div className="relative">
        {/* Betsson badge — event only, top-right corner of border */}
        {isEventMode && (
          <div
            className="absolute -top-1 -right-2 z-20 flex flex-col items-start rounded-md px-2 py-1"
            style={{ backgroundColor: '#FF6C0A', width: 120, height: 34, rotate: '-5.8deg', border: '2px solid #000', boxShadow: '0 4px 12px rgba(0,0,0,0.4)' }}
          >
            <span className="text-[6px] font-bold uppercase tracking-wider text-white/80 leading-none">{t('welcome.poweredBy')}</span>
            <Image src="/assets/betsson/3.png" alt="Betsson Sport" width={96} height={18} className="h-4 w-auto object-contain mt-0.5" />
          </div>
        )}

        {/* Bordered table */}
        <div
          className="overflow-visible rounded-[10px] border-2"
          style={{ borderColor: isEventMode ? "#FF6C0A" : "#38B60E" }}
        >
          <div className={cn("divide-y", isEventMode ? "divide-white/5" : "divide-brand-green/25")}>
            {entries.map((entry) => {
              const isCurrentUser = entry.isCurrentUser || entry.id === currentUserId;
              const isFirst = entry.rank === 1;
              const interactive = !!onEntryClick;
              const tierAccent = getTierAccent(entry.tier);

              return (
                <div key={entry.id} className="relative">
                  {/* Row content */}
                  <div
                    onClick={interactive ? () => onEntryClick(entry.id) : undefined}
                    onKeyDown={
                      interactive
                        ? (e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onEntryClick(entry.id);
                            }
                          }
                        : undefined
                    }
                    role={interactive ? "button" : undefined}
                    tabIndex={interactive ? 0 : undefined}
                    className={cn(
                      "grid grid-cols-12 items-center transition-colors",
                      compact ? "gap-2 px-3 py-2.5" : "gap-2 sm:gap-4 px-3 sm:px-4 py-3.5 sm:py-4",
                      isEventMode && isFirst
                        ? "text-white"
                        : isCurrentUser
                          ? "bg-brand-green"
                          : "hover:bg-white/[0.03]",
                      interactive && "cursor-pointer",
                    )}
                    style={isEventMode && isFirst ? { backgroundColor: '#FF6C0A' } : undefined}
                  >
                    {/* Rank */}
                    <div className={cn(compact ? "col-span-2" : "col-span-2 sm:col-span-3", "flex items-center justify-center gap-1.5 sm:gap-2")}>
                      <span
                        className={cn(compact ? "text-base" : "text-xl sm:text-2xl", "tabular-nums font-black text-white")}
                        style={poppins}
                      >
                        #{entry.rank}
                      </span>
                    </div>

                    {/* Player */}
                    <div className={cn(playerColumns, "gap-2 sm:gap-3", "flex items-center justify-start min-w-0")}>
                      {SEASON_3_ENABLED && !compact ? (
                        // One full-body figure per row (they are heavy), shrunk to the phone size below `sm`.
                        <div className="h-[62px] w-[44px] shrink-0 sm:h-[81px] sm:w-[58px]" dir="ltr">
                          <TierFrameAvatar leaderboard
                            ballId={entry.flair?.ball}
                            tier={entry.tier}
                            frameAlt={entry.tier ? tierLabelOf(entry.tier) : ""}
                            avatarCustomization={entry.avatarCustomization}
                            avatarFallback={entry.avatar || "avatar-1"}
                            countryCode={entry.country}
                            size="md"
                            flairFrame={frameOf(entry.avatarCustomization, entry.flair, entry.tier)}
                            className="origin-top-left scale-[0.76] sm:scale-100"
                          />
                        </div>
                      ) : (
                        <>
                          <div className={compact ? "block" : "block sm:hidden"}>
                            <TierFrameAvatar leaderboard
                              ballId={entry.flair?.ball}
                              flairFrame={SEASON_3_ENABLED ? frameOf(entry.avatarCustomization, entry.flair, entry.tier) : undefined}
                              tier={entry.tier}
                              frameAlt={entry.tier ? tierLabelOf(entry.tier) : ""}
                              avatarCustomization={entry.avatarCustomization}
                              avatarFallback={entry.avatar || "avatar-1"}
                              countryCode={entry.country}
                              size="sm"
                            />
                          </div>
                          {/* Season 3 compact rows keep only the small figure (the large one is never shown there). */}
                          {!(SEASON_3_ENABLED && compact) && (
                            <div className={compact ? "hidden" : "hidden sm:block"}>
                              <TierFrameAvatar leaderboard
                                ballId={entry.flair?.ball}
                                tier={entry.tier}
                                frameAlt={entry.tier ? tierLabelOf(entry.tier) : ""}
                                avatarCustomization={entry.avatarCustomization}
                                avatarFallback={entry.avatar || "avatar-1"}
                                countryCode={entry.country}
                                size="md"
                              />
                            </div>
                          )}
                        </>
                      )}
                      <span className="flex min-w-0 flex-col">
                        <span title={entry.username} className={compact
                          ? "min-w-0 truncate text-xs leading-tight font-fun font-black uppercase text-white"
                          : "[overflow-wrap:anywhere] text-sm sm:text-base font-fun font-black uppercase text-white"}>
                          {entry.username}
                        </span>
                        {SEASON_3_ENABLED && entry.flair?.title && (
                          <PlayerTitle title={titleView(entry.flair.title, flairCopy, flairLocale)} size="sm" className="mt-0.5" />
                        )}
                        {/* Phones have no tier column: the rank sits under the name. */}
                        {SEASON_3_ENABLED && !compact && entry.tier && (
                          <span
                            className="mt-1 flex min-w-0 items-center gap-1.5 text-[10px] font-fun font-black uppercase leading-tight sm:hidden"
                            style={{ color: (isEventMode && isFirst) || isCurrentUser ? "#FFFFFF" : tierAccent }}
                          >
                            <RankEmblem tier={entry.tier} className="size-7" />
                            <span className="min-w-0 truncate">{tierLabelOf(entry.tier)}</span>
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Tier */}
                    <div className={cn(tierColumns, "min-w-0 text-center")}>
                      {SEASON_3_ENABLED && <RankEmblem tier={entry.tier} className={cn("mx-auto", compact ? "size-8" : "size-13")} />}
                      <span
                        className={compact
                          ? "block whitespace-normal text-[10px] leading-tight font-fun font-black uppercase tracking-wide"
                          : "block truncate text-[10px] sm:text-sm font-fun font-black uppercase tracking-wide"}
                        style={{ color: (isEventMode && isFirst) || isCurrentUser ? "#FFFFFF" : tierAccent }}
                      >
                        {entry.tier ? tierLabelOf(entry.tier) : t('profileScreen.unranked')}
                      </span>
                    </div>

                    {/* RP */}
                    <div className={cn(compact ? (widePoints ? "col-span-3" : "col-span-2") : "col-span-3 sm:col-span-2", "text-center")}>
                      <span
                        className={cn(compact ? (widePoints ? "text-xs" : "text-sm") : "text-sm sm:text-lg", "tabular-nums font-black text-white")}
                        style={poppins}
                      >
                        {entry.pointsText ?? entry.rankPoints.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Vertical timeline line on the left border — event only */}
        {isEventMode && (
          <div className="absolute -left-[1px] top-0 bottom-0 w-0.5 z-10" style={{ backgroundColor: '#FF6C0A' }} />
        )}
      </div>
    </div>
  );
}

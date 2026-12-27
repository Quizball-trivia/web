"use client";

import Image from "next/image";
import { Calendar } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import type {
  BoardKind,
  BoardScope,
  BoardStanding,
  BoardView,
  LeaderboardEntry,
  LeaderboardStanding,
} from "@/lib/domain/leaderboard";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { isGameBoard, type LeaderboardMode } from "./boards";
import { BoardContext, GuestCta, VisitorNotice } from "./components/BoardContext";
import { BoardPicker } from "./components/BoardPicker";
import { BoardScopeBar } from "./components/BoardScopeBar";
import { BoardSkeleton, SeasonSelectSkeleton, VIEWER_SLOT_CLASS, ViewerSkeleton } from "./components/BoardSkeleton";
import { LeaderboardPodium } from "./components/LeaderboardPodium";
import { LeaderboardSelect, type LeaderboardSelectOption } from "./components/LeaderboardSelect";
import { LeaderboardTable } from "./components/LeaderboardTable";
import { StandingsBoard } from "./components/StandingsBoard";
import { BOARD_COUNTRY_CODES } from "./countryCodes";
import { BOARD_CLUB_IDS } from "@/lib/fanClubs";
import { TopBadge } from "./components/TopBadge";
import { useBoardName } from "./components/BoardBadge";
import { UserRankStrip } from "./components/UserRankStrip";

const poppinsTitle = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: "0",
  lineHeight: 1,
} as const;

/** Under this many players a club's table asks for more fans. */
const CLUB_BOARD_FEW = 10;

const MODE_TABS: { value: LeaderboardMode; labelKey: MessageKey }[] = [
  { value: "ranked", labelKey: "leaderboard.tabRanked" },
  { value: "auction", labelKey: "leaderboard.tabAuction" },
  { value: "ticTacToe", labelKey: "leaderboard.tabTicTacToe" },
];

export interface LeaderboardViewProps {
  mode: LeaderboardMode;
  /** Season 3: the rank layer's table stands in for this mode's legacy one (RP and tiers; Quiz Match keeps its past seasons). */
  rankLayer?: boolean;
  onModeChange: (mode: LeaderboardMode) => void;
  seasonOptions: LeaderboardSelectOption<string>[];
  seasonValue: string;
  onSeasonChange: (value: string) => void;
  isArchivedView: boolean;
  /** Seasons not loaded yet: hold the picker's place. */
  seasonsPending?: boolean;

  scope: BoardScope;
  view: BoardView;
  countryChoice: string | null;
  clubChoice: string | null;
  myCountry: string | null;
  myClub: string | null;
  onSelectKind: (kind: BoardKind) => void;
  onSelectGroup: (kind: "country" | "club", value: string) => void;
  onViewChange: (view: BoardView) => void;
  pickerKind: "country" | "club" | null;
  onOpenPicker: (kind: "country" | "club") => void;
  onClosePicker: () => void;
  /** Standings for the picker and the standings view of the active country/club kind. */
  pickerStandings: LeaderboardStanding[];
  standings: LeaderboardStanding[];
  standingsLoading: boolean;

  /** Undefined until this board's rows arrive (also while the session check holds the request back). */
  entries: LeaderboardEntry[] | undefined;
  isError: boolean;
  userEntry: LeaderboardEntry | null;
  /** The session or the viewer's own rank is still loading, so neither the rank strip nor a sign-in prompt is known yet. */
  viewerPending?: boolean;
  boardStanding: BoardStanding | null;
  /** Standings view: where the viewer's points sit inside their own group's top 10. */
  groupStanding: BoardStanding | null;
  currentPlayerId?: string;
  onEntryClick: (userId: string) => void;
  /** Set for signed-out visitors. */
  onSignIn?: () => void;

  isEventMode: boolean;
  /** Replaces the Ranked/Auction/Tic-Tac-Toe tabs (per-game tables prototype). */
  modeTabs?: React.ReactNode;
  title?: string;
  subtitle?: string;
  /** Season 3: the game has no ranked table yet, so the board stays empty under the chosen filter. */
  noBoard?: boolean;
  /** Season 3: shown where the rank strip goes when the viewer has no rank on this game (always, for `noBoard`). */
  playCta?: React.ReactNode;
}

export function LeaderboardView(props: LeaderboardViewProps) {
  const {
    mode, rankLayer = false, onModeChange, seasonOptions, seasonValue, onSeasonChange, isArchivedView, seasonsPending = false,
    scope, view, countryChoice, clubChoice, myCountry, myClub,
    onSelectKind, onSelectGroup, onViewChange, pickerKind, onOpenPicker, onClosePicker,
    pickerStandings, standings, standingsLoading,
    entries, isError, userEntry, viewerPending = false, boardStanding, groupStanding,
    currentPlayerId, onEntryClick, onSignIn, isEventMode, modeTabs, title: titleOverride, subtitle: subtitleOverride, noBoard = false, playCta,
  } = props;
  const { t } = useLocale();

  const isAuction = mode === "auction" && !rankLayer;
  const isTicTacToe = mode === "ticTacToe" && !rankLayer;
  const isRanked = mode === "ranked";
  // A per-game ranked table (Season 3): RP and tiers like Quiz Match's, no season picker yet.
  const isGame = rankLayer || isGameBoard(mode);
  // An archived season was played for ranked points (the profile says RP for it too); only the live layer is Elo.
  const pointsUnit = isAuction ? t("leaderboard.colAP") : isTicTacToe ? t("leaderboard.colTP") : isArchivedView ? "RP" : t("leaderboard.colRP");
  const subtitle = subtitleOverride ?? (modeTabs ? null : isAuction ? t("leaderboard.auctionSubtitle") : isTicTacToe ? t("leaderboard.ticTacToeSubtitle") : t("leaderboard.subtitle"));
  const accentHex = isEventMode ? "#FF6C0A" : undefined;

  const groupKind = scope.kind === "global" ? null : scope.kind;
  const boardName = useBoardName(groupKind);
  const groupValue = scope.kind === "country" ? scope.country : scope.kind === "club" ? scope.club : null;
  const mine = groupKind === "country" ? myCountry : groupKind === "club" ? myClub : null;
  const isVisitor = !!groupKind && !!groupValue && groupValue !== mine;
  const showStandings = !noBoard && !rankLayer && !!groupKind && view === "standings";
  const topThree = entries ? entries.slice(0, 3) : [];
  const besideCard = !!groupKind && !!groupValue;
  const seasonPicker = noBoard || !isRanked || showStandings
    ? undefined
    : seasonsPending
      ? <SeasonSelectSkeleton className={besideCard ? "h-full w-full rounded-xl" : undefined} />
      : seasonOptions.length > 1
        ? (
          <LeaderboardSelect
            eyebrow={t("leaderboard.seasonEyebrow")}
            ariaLabel={t("leaderboard.seasonSelectAriaLabel")}
            icon={Calendar}
            options={seasonOptions}
            value={seasonValue}
            onChange={onSeasonChange}
            accentHex={accentHex}
            fill={besideCard}
          />
        )
        // No past season (or the list failed): keep the row the skeleton held, so the board does not jump up. Beside the board card the card holds the row.
        : besideCard ? undefined : <div aria-hidden className="invisible"><SeasonSelectSkeleton /></div>;
  const boardHeading = groupKind === "club" && groupValue
    ? t("leaderboard.fansHeading", { name: boardName("club", groupValue) })
    : groupKind === "country" && groupValue
      ? t("leaderboard.countryHeading", { name: boardName("country", groupValue) })
      : t("leaderboard.rankings");

  return (
    <div className="relative flex flex-col bg-transparent font-fun" style={{ minHeight: "calc(100vh - 4rem)" }}>
      <div className="flex-1 container max-w-3xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-6 space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <h1 className="text-[clamp(28px,8.6vw,36px)] sm:text-5xl md:text-6xl uppercase text-white" style={poppinsTitle}>
              {titleOverride ?? t("leaderboard.title")}
            </h1>
            {subtitle && <p className="mt-2 text-[11px] sm:text-[13px] font-black uppercase tracking-[0.08em] text-white/70">{subtitle}</p>}
          </div>
          {userEntry && (
            <div
              className="ml-auto shrink-0 text-right text-[clamp(18px,5.6vw,24px)] sm:text-3xl md:text-4xl tabular-nums text-brand-yellow drop-shadow-[0_2px_12px_rgba(255,229,0,0.25)]"
              style={poppinsTitle}
            >
              {userEntry.rankPoints.toLocaleString()} {pointsUnit}
            </div>
          )}
        </div>

        {/* Mode tabs + season, then the board picker. */}
        <div className="space-y-4">
          {modeTabs ?? <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-white/10">
            <div className="flex items-center gap-4 sm:gap-7" role="tablist" aria-label={t("leaderboard.modeTablistAriaLabel")}>
              {MODE_TABS.map((tab) => {
                const isActive = mode === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onModeChange(tab.value)}
                    className={cn(
                      "relative -mb-px px-1 pb-2 pt-1 text-[11px] sm:text-xs font-fun font-black uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
                      isActive ? "text-white" : "text-white/40 hover:text-white/70",
                    )}
                  >
                    {t(tab.labelKey)}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-x-0 bottom-0 h-[3px] rounded-full transition-opacity",
                        isActive ? "opacity-100" : "opacity-0",
                        isEventMode ? "bg-[#FF6C0A]" : "bg-brand-orange",
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </div>}

          <BoardScopeBar
            scope={scope}
            countryChoice={countryChoice}
            clubChoice={clubChoice}
            view={view}
            accentHex={accentHex}
            standings={pickerStandingsFor(scope, standings)}
            pointsUnit={pointsUnit}
            trailing={seasonPicker}
            hideViewToggle={noBoard || rankLayer}
            onSelectKind={onSelectKind}
            onOpenPicker={onOpenPicker}
            onViewChange={onViewChange}
          />

          {!noBoard && isArchivedView && !showStandings && (
            <p className="text-right text-[10px] font-bold uppercase tracking-[0.18em] text-brand-yellow/80">
              {t("leaderboard.finalStandings")}
            </p>
          )}
        </div>

        {/* Where the viewer stands on this board. The slot keeps one height while the session and rank load, whatever ends up in it. */}
        {noBoard ? (
          playCta
        ) : !showStandings ? (
          <div className={VIEWER_SLOT_CLASS}>
            {userEntry && !isVisitor ? (
              <div className="relative space-y-2">
                <UserRankStrip userEntry={userEntry} pointsUnit={pointsUnit} hideTier={!isRanked && !isGame} />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  {groupKind && groupValue && boardStanding && boardStanding.rank <= 3 && (
                    <TopBadge kind={groupKind} value={groupValue} rank={boardStanding.rank as 1 | 2 | 3} />
                  )}
                  <BoardContext kind={scope.kind} value={groupValue} standing={boardStanding} pointsUnit={pointsUnit} />
                </div>
                {isEventMode && (
                  <div
                    className="absolute -top-1 -right-2 z-20 flex flex-col items-start rounded-md px-2 py-1"
                    style={{ backgroundColor: "#FF6C0A", width: 120, height: 34, rotate: "-5.8deg", border: "2px solid #000", boxShadow: "0 4px 12px rgba(0,0,0,0.4)" }}
                  >
                    <span className="text-[6px] font-bold uppercase tracking-wider text-white/80 leading-none">{t("welcome.poweredBy")}</span>
                    <Image src="/assets/betsson/3.png" alt="Betsson Sport" width={96} height={18} className="h-4 w-auto object-contain mt-0.5" />
                  </div>
                )}
              </div>
            ) : viewerPending ? (
              <ViewerSkeleton />
            ) : onSignIn ? (
              <GuestCta kind={scope.kind} value={groupValue} onSignIn={onSignIn} />
            ) : isVisitor && groupKind && groupValue ? (
              <VisitorNotice kind={groupKind} value={groupValue} mine={mine} onGoMine={() => mine && onSelectGroup(groupKind, mine)} />
            ) : (playCta ?? null)}
          </div>
        ) : (
          onSignIn && <GuestCta kind={scope.kind} value={groupValue} onSignIn={onSignIn} />
        )}

        {noBoard ? (
          <div className="space-y-3" data-lb-no-board>
            <h2 className="text-2xl sm:text-3xl uppercase text-white" style={poppinsTitle}>{boardHeading}</h2>
            <div className="rounded-[10px] border-2 border-white/10 px-4 py-8 text-center">
              <p className="text-sm font-fun font-black uppercase tracking-wide text-white/60">{t("leaderboard.noRanksYet")}</p>
            </div>
          </div>
        ) : showStandings && groupKind ? (
          standingsLoading ? (
            <BoardSkeleton withPodium={false} />
          ) : (
            <StandingsBoard
              kind={groupKind}
              standings={standings}
              mine={mine}
              myStanding={groupStanding}
              myPoints={groupStanding?.livePoints ?? null}
              pointsUnit={pointsUnit}
              onOpenGroup={(key) => onSelectGroup(groupKind, key)}
            />
          )
        ) : (
          <>
            {!entries && !isError && <BoardSkeleton withBadges={!!groupKind} />}
            {isError && (
              <div className="rounded-[10px] border-2 border-brand-red-soft/40 bg-brand-red-soft/10 px-4 py-6 text-center">
                <p className="text-sm font-fun font-black uppercase tracking-wide text-brand-red-soft">{t("leaderboard.loadFailed")}</p>
              </div>
            )}
            {!isError && entries && (
              <div className="space-y-5 sm:space-y-6">
                {entries.length >= 3 && (
                  <div>
                    <LeaderboardPodium
                      topThree={topThree}
                      onEntryClick={onEntryClick}
                      renderBadge={groupKind && groupValue ? (rank) => <TopBadge kind={groupKind} value={groupValue} rank={rank} /> : undefined}
                    />
                  </div>
                )}
                <div className="space-y-3">
                  <h2 className="text-2xl sm:text-3xl uppercase text-white" style={poppinsTitle}>{boardHeading}</h2>
                  {entries.length === 0 ? (
                    <div className="rounded-[10px] border-2 border-white/10 px-4 py-8 text-center">
                      <p className="text-sm font-fun font-black uppercase tracking-wide text-white/60">
                        {groupKind || isGame ? t("leaderboard.boardEmpty") : isAuction ? t("leaderboard.auctionEmpty") : t("leaderboard.ticTacToeEmpty")}
                      </p>
                    </div>
                  ) : (
                    <LeaderboardTable entries={entries} currentUserId={currentPlayerId} onEntryClick={onEntryClick} pointsLabel={pointsUnit} />
                  )}
                  {groupKind === "club" && entries.length < CLUB_BOARD_FEW && (
                    <p className="px-1 text-center font-poppins text-sm font-medium text-white/70" data-board-few-fans>{t("leaderboard.boardNeedsFans")}</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <BoardPicker
        kind={pickerKind}
        standings={pickerStandings}
        selected={pickerKind === "country" ? (scope.kind === "country" ? scope.country : countryChoice) : pickerKind === "club" ? (scope.kind === "club" ? scope.club : clubChoice) : null}
        mine={pickerKind === "country" ? myCountry : pickerKind === "club" ? myClub : null}
        catalogue={pickerKind === "club" ? BOARD_CLUB_IDS : BOARD_COUNTRY_CODES}
        pointsUnit={pointsUnit}
        onSelect={onSelectGroup}
        onClose={onClosePicker}
      />
    </div>
  );
}

function pickerStandingsFor(scope: BoardScope, standings: LeaderboardStanding[]) {
  return scope.kind === "global" ? [] : standings;
}

"use client";

import { useOwnedBall } from "@/features/zone-match/api/zoneItems";
import { useLocalCosmetic } from "@/features/store/useLocalCosmetic";
import { STORE_FRAMES } from "@/features/flair/catalog";
import { useIdentityLoadout, type Flair } from "@/features/flair/api";
import { FormPills, type FormResult } from "@/features/flair/FormPills";
import { PlayerRank } from "@/features/flair/PlayerRank";
import { ProfilePins, ProfileTitle } from "@/features/flair/profile/ProfileIdentity";
import { useCardFrame } from "@/features/flair/useCardFrame";
import { useProfileStandings } from "@/features/online-kit/useGameStandings";
import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Check, Lock, Pencil, X } from "lucide-react";
import { toast } from "sonner";

import { CountryFlag } from "@/components/CountryFlag";
import { getClub } from "@/lib/clubs";
import { BoardTrophyCard, parseBoardTrophySlug } from "@/components/shared/BoardTrophy";
import { WlChampionAchievementCard, isWlAwardSlug, wlAwardWeekLabel } from "@/components/shared/WlChampionAchievementCard";
import { WorldCupAchievementCard } from "@/components/shared/WorldCupAchievementCard";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/contexts/LocaleContext";
import { useCardAnimationLocker } from "@/features/card-animations/api";
import { isCardMoveId, type CardMoveId } from "@/features/card-animations/catalog";
import { RoadLevelLine } from "@/features/season-road/RoadLevelLine";
import { countryLabel } from "@/features/leaderboard/boards";
import { useGameName } from "@/features/leaderboard/components/GameSelector";
import { skyShotStreakQuery } from "@/features/play/season3/gamePage/skyShotBoardQuery";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useTierLabel } from "@/hooks/useTierLabel";
import type { HeadToHeadSummary, MatchStatsSummary, PreviousNickname, RankPosition } from "@/lib/domain";
import { useUserEventAwards } from "@/lib/queries/eventAwards.queries";
import { useSeasonHonours } from "@/lib/queries/seasonRecap.queries";
import { SeasonHonoursLive, type EventAwardLike } from "./SeasonHonoursLive";
import { useQuery } from "@tanstack/react-query";
import { useLeaderboardSeasons, useUserRank } from "@/lib/queries/leaderboard.queries";
import type { RankedProfileResponse } from "@/lib/repositories/ranked.repo";
import { cn } from "@/lib/utils";
import type { AvatarCustomization, PlayerStats } from "@/types/game";
import { AvatarPicker } from "../components/AvatarPicker";
import { RankFrameCard } from "../components/RankFrameCard";
import { ProfileStadiumBackdrop, useHomeStadium } from "@/features/stadiums/ProfileStadiumBackdrop";
import { ProfileStadiumPicker } from "@/features/stadiums/ProfileStadiumPicker";
import type { ProfileRecentMatch } from "../ProfileWeb";
import { PreferencesCard } from "./PreferencesCard";
import { profileRanks, type ProfileBoards } from "./rankRows";
import { AchievementsBlock } from "./Achievements";
import { useRewardsState } from "@/features/rewards/useRewards";
import { isStreakState } from "@/features/rewards/rewards.api";
import { ProfileStreakCard } from "@/features/streaks/ProfileStreakCard";
import { seasonGames } from "./seasonGames";
import {
  card,
  Label,
  poppins,
  RanksSection,
  RecentMatchesSection,
  StatGrid,
  StreakCard,
  type PastSeason,
} from "./sections";
import { useNicknameQuota } from "./useNicknameQuota";
import { PrivacyCard } from "./collection/PrivacyCard";
import { ProfileAlbumStrip, ProfileTabs } from "./collection/ProfileTabs";

const Hidden = dynamic(() => import("./collection/CollectionTab").then((m) => m.Hidden));

export interface ProfileSeason3Props {
  viewMode: "self" | "other";
  player: PlayerStats;
  avatarUrl?: string | null;
  country?: string | null;
  favoriteClub?: string | null;
  preferredLanguage?: string | null;
  globalRank?: RankPosition | null;
  matchStatsSummary?: MatchStatsSummary | null;
  rankedProfile?: RankedProfileResponse | null;
  rankedProfileLoading?: boolean;
  retryRank?: () => void;
  retryIdentity?: () => void;
  /** Tic Tac Toe and Auction places (public profile). */
  boards?: ProfileBoards | null;
  /** The card animation viewers see (public profile; null: still). */
  cardAnimation?: string | null;
  /** Season 3 identity from the public profile: frame + stamp, earned title, 3 pins. */
  flair?: Flair | null;
  recentMatches?: ProfileRecentMatch[];
  recentMatchesLoading?: boolean;
  recentMatchesError?: string | null;
  headToHead?: HeadToHeadSummary | null;
  previousNicknames?: PreviousNickname[];
  nicknameChangesRemaining?: number;
  nicknameChangesTotal?: number;
  nicknameNextChangeAt?: string | null;
  onNameChange?: (name: string) => Promise<void> | void;
  onAvatarChange?: (avatarUrl: string) => Promise<void> | void;
  onClubChange?: (club: string) => Promise<void> | void;
  onLanguageChange?: (language: string) => Promise<void> | void;
  isUpdating?: boolean;
  /** Honours season by season (SeasonHonours): shown in place of the flat Season Achievements list when given. */
  seasonHonours?: ReactNode;
}

/** The favourite club as its crest (the name for screen readers and as a tooltip); the name alone when it has no crest. */
function ClubMark({ club }: { club: string }) {
  const c = getClub(club);
  const [failed, setFailed] = useState<string>();
  if (!c?.logo || failed === c.logo) return <span className="max-w-full [overflow-wrap:anywhere]">{c?.label ?? club}</span>;
  return (
    <span className="inline-flex items-center gap-1.5" title={c.label}>
      {/* eslint-disable-next-line @next/next/no-img-element -- remote club crest, small and fixed size */}
      <img src={c.logo} onError={() => setFailed(c.logo)} alt={c.label} width={22} height={22} className="size-[22px] object-contain" loading="lazy" />
      <span className="sr-only">{c.label}</span>
    </span>
  );
}

/** Season 3 profile, layout "A · Ranks list": best-rank card + name, ranks per game, season / streak / stats / achievements, recent matches. */
export function ProfileSeason3({
  viewMode,
  player,
  avatarUrl,
  country = null,
  favoriteClub = null,
  preferredLanguage = null,
  globalRank = null,
  matchStatsSummary = null,
  rankedProfile = null,
  rankedProfileLoading: legacyLoading = false,
  retryRank,
  retryIdentity,
  boards = null,
  cardAnimation = null,
  flair = null,
  recentMatches = [],
  recentMatchesLoading = false,
  recentMatchesError = null,
  headToHead = null,
  previousNicknames = [],
  nicknameChangesRemaining,
  nicknameChangesTotal,
  nicknameNextChangeAt = null,
  onNameChange,
  onAvatarChange,
  onClubChange,
  onLanguageChange,
  isUpdating = false,
  seasonHonours,
}: ProfileSeason3Props) {
  const { t, locale } = useLocale();
  const tierLabel = useTierLabel();
  const gameName = useGameName();
  const isSelf = viewMode === "self";
  const ballId = useOwnedBall(isSelf);
  // Preferences sit in the aside on desktop and under the matches on phones; one copy only, so an open picker menu never belongs to a hidden twin.
  const isDesktop = useIsDesktop();
  // Season 3 per-game ranks; another player's only as far as their Stats visibility lets the viewer see them.
  // Only the two replacing boards feed profileRanks. A slow unrelated game
  // should not delay the card or send the entire catalogue of /me requests.
  const { games: gameRanks, hidden: ranksHidden, pending, matchUnavailable, retry: retryStandings } = useProfileStandings(player.id, isSelf, true);
  const rankedProfileLoading = pending || (legacyLoading && !("match" in gameRanks));
  // A failed live board is not proof the old table applies. Keep other
  // successfully read boards visible and offer retry for the missing ones.
  const ranks = useMemo(() => profileRanks(matchUnavailable ? null : rankedProfile, globalRank, boards, gameRanks), [rankedProfile, globalRank, boards, gameRanks, matchUnavailable]);
  const best = pending ? null : ranks.best;
  const missingRank = !!(retryRank || matchUnavailable) && !("match" in gameRanks);
  const retryRanks = missingRank || retryStandings ? () => {
    retryStandings?.();
    if (missingRank) retryRank?.();
  } : undefined;
  const cardTier = best ? tierLabel(best.tier) : missingRank || rankedProfileLoading ? "" : t("profileScreen.unranked");
  const customization = player.avatarCustomization ?? {};
  const [pickerOpen, setPickerOpen] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);

  // Own card: the locker answers at once after a change; others see what their public profile says.
  const { locker } = useCardAnimationLocker(isSelf);
  const { loadout } = useIdentityLoadout(isSelf);
  const frameChoice = useLocalCosmetic("frame", isSelf && loadout?.enabled === false);
  const localFrame = STORE_FRAMES.find(def => def.id === frameChoice?.selected);
  const move = useLocalCosmetic("card-animation", isSelf && locker?.enabled === false);
  const animation: CardMoveId | null = isCardMoveId(move?.selected) ? move.selected : isSelf && locker
    ? (locker.enabled && locker.on ? locker.equipped : null)
    : isCardMoveId(cardAnimation) ? cardAnimation : null;

  // Season: the current season, plus (own profile) the two latest finished ones with their final tier.
  const { data: seasonsData } = useLeaderboardSeasons();
  const seasonNumber = matchStatsSummary?.rankedSeasons?.currentSeasonNumber ?? seasonsData?.currentSeasonNumber ?? null;
  const archived = useMemo(
    () => [...(seasonsData?.seasons ?? [])].filter((s) => s.seasonNumber !== seasonNumber).sort((a, b) => b.seasonNumber - a.seasonNumber).slice(0, 2),
    [seasonsData, seasonNumber],
  );
  const { data: pastA } = useUserRank(isSelf && archived[0] ? player.id : "", "global", archived[0]?.id);
  const { data: pastB } = useUserRank(isSelf && archived[1] ? player.id : "", "global", archived[1]?.id);
  const past: PastSeason[] = isSelf
    ? archived.map((s, i) => {
        const result = i === 0 ? pastA : pastB;
        return { id: s.id, number: s.seasonNumber, tier: result === undefined ? undefined : result?.tier || null, rank: result?.rank ?? null, rp: result?.rankPoints ?? null };
      })
    : [];
  const seasonRecord = matchStatsSummary?.rankedSeasons?.current ?? null;
  const hasPastSeasons = past.some((p) => !!p.tier);
  const season = useMemo(
    () => seasonGames(rankedProfile, globalRank, boards, seasonRecord, hasPastSeasons),
    [rankedProfile, globalRank, boards, seasonRecord, hasPastSeasons],
  );

  const rewards = useRewardsState();
  const { data: skyStreak } = useQuery(skyShotStreakQuery(isSelf && !rewards ? player.id : undefined, locale));
  const streak = skyStreak?.current ?? null;

  const { data: eventAwards } = useUserEventAwards(player.id);
  const { data: honours, isLoading: honoursLoading } = useSeasonHonours(player.id);
  const renderEvent = (award: EventAwardLike) => {
    const trophy = parseBoardTrophySlug(award.eventSlug);
    if (trophy) return <BoardTrophyCard key={award.id} trophy={trophy} place={award.place as 1 | 2 | 3} flat />;
    return isWlAwardSlug(award.eventSlug) ? (
      <WlChampionAchievementCard key={award.id} place={award.place as 1 | 2 | 3} weekLabel={`Weekend League · ${wlAwardWeekLabel(award.eventSlug, locale) ?? ""}`} flat />
    ) : (
      <WorldCupAchievementCard key={award.id} place={award.place as 1 | 2 | 3} flat />
    );
  };
  // A member who hides their Collection from this viewer: no achievements at all (not the cached flat list).
  const honoursHidden = honours?.enabled === true && honours.hidden;
  // Season by season once a season's awards are published (and the switch is on); the flat list otherwise.
  const liveHonours = honours?.enabled && !honours.hidden && honours.seasons.length > 0 ? (
    <SeasonHonoursLive
      honours={honours}
      isSelf={isSelf}
      owner={{ nick: player.username, look: (player.avatarCustomization as AvatarCustomization | undefined) ?? null, country: country ?? null, club: favoriteClub ?? null }}
      eventAwards={eventAwards ?? []}
      renderEvent={renderEvent}
      title={t("profileScreen.achievementsTitle")}
    />
  ) : undefined;

  // Not loaded yet: a dash, never a made-up zero.
  const overall = matchStatsSummary?.overall;
  const num = (n: number | undefined) => (n === undefined ? "–" : n.toLocaleString(locale));
  const stats = [
    { label: t("profileScreen.matches"), value: num(overall?.gamesPlayed) },
    { label: t("profileScreen.winRate"), value: overall ? new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(overall.winRate / 100) : "–" },
    { label: t("profileScreen.win"), value: num(overall?.wins) },
    { label: t("profileScreen.winStreak"), value: num(rankedProfile?.currentWinStreak) },
  ];

  const handleAvatarSelect = async (nextUrl: string) => {
    if (!onAvatarChange || nextUrl === avatarUrl) {
      setPickerOpen(false);
      return;
    }
    try {
      setSavingAvatar(true);
      await onAvatarChange(nextUrl);
      setPickerOpen(false);
    } catch (error) {
      toast.error(t("profile.failedToUpdateAvatar"), { description: error instanceof Error ? error.message : t("profile.tryAgain") });
    } finally {
      setSavingAvatar(false);
    }
  };

  const preferences = isSelf ? (
    <>
      <PreferencesCard
        country={country}
        favoriteClub={favoriteClub}
        preferredLanguage={preferredLanguage}
        onClubChange={onClubChange}
        onLanguageChange={onLanguageChange}
        isUpdating={isUpdating}
      />
      <PrivacyCard />
    </>
  ) : null;

  const homeStadium = useHomeStadium(isSelf, flair);
  const frame = best ? best.tier : "Academy";
  const flairFrame = useCardFrame({ customization, flairFrame: flair ? flair.frame : undefined, tier: frame });
  const [pickerTab, setPickerTab] = useState<"animation" | "badges">("animation");
  const rankCard = (
    <RankFrameCard
      tier={frame}
      portrait
      ballId={isSelf ? ballId : flair?.ball}
      tierLabel={cardTier}
      rewardFrame
      flairFrame={localFrame ? { kind: "store", id: localFrame.id } : flairFrame}
      customization={customization}
      animation={animation}
      className="w-[112px] md:w-[150px]"
      sizes="(min-width: 768px) 150px, 112px"
    />
  );

  // RecentMatch only identifies ranked Kick Off results. Never attach those to another game's rank.
  const form = best?.slug === "match" && !ranksHidden && !recentMatchesLoading && !recentMatchesError
    ? recentMatches.filter((match) => match.competition === "ranked").slice(0, 3).reverse()
        .map((match): FormResult => match.result === "Win" ? "W" : match.result === "Loss" ? "L" : "D")
    : [];
  const bestChip = ranksHidden || rankedProfileLoading || (missingRank && !best) ? null : best ? (
    <Link
      href={`/leaderboard?game=${best.slug}`}
      title={`${t("profileS3.bestRank")} · ${gameName(best.slug)}${best.rank == null ? "" : " #" + best.rank.toLocaleString(locale)}`}
      className="mt-2 flex w-full flex-col items-center rounded-xl py-1 text-center hover:bg-white/10"
      data-profile-best
    >
      <PlayerRank tier={best.tier} label={tierLabel(best.tier)} rp={`${best.rp.toLocaleString(locale)} RP`} />
      {form.length > 0 && <FormPills form={form} size={20} />}
    </Link>
  ) : (
    <span className="mt-2 max-w-full rounded-full bg-white/10 px-3 py-1 text-center text-xs font-bold text-white/75">
      {t("profileScreen.unranked")}
    </span>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-3 font-poppins md:px-6 lg:pt-8" data-profile-s3={viewMode}>
      <div className="relative">
      {isSelf && <ProfileStadiumPicker className="relative z-10 mb-2 ms-auto flex w-fit md:absolute md:end-4 md:top-4" />}
      <ProfileStadiumBackdrop stadium={homeStadium}>
      <div className="flex items-center gap-3 md:gap-7">
        <div className="relative flex w-[112px] shrink-0 flex-col items-center md:w-[150px]" data-profile-card>
          {isSelf ? (
            <button type="button" onClick={() => setPickerOpen(true)} aria-label={t("profileScreen.changeAvatar")} className="group block rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
              {rankCard}
            </button>
          ) : rankCard}
          {bestChip}
        </div>
        <div className="min-w-0 flex-1">
          <NameBlock
            isSelf={isSelf}
            name={player.username}
            previousNicknames={previousNicknames}
            remaining={nicknameChangesRemaining}
            total={nicknameChangesTotal}
            nextChangeAt={nicknameNextChangeAt}
            onNameChange={onNameChange}
            isUpdating={isUpdating}
          />
          <ProfileTitle flair={flair} />
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-poppins text-[12px] font-semibold text-white/60">
            {country && (
              <span className="inline-flex items-center gap-1.5">
                <CountryFlag code={country} className="h-3 w-[18px] overflow-hidden rounded-[2px]" />
                {countryLabel(country, locale)}
              </span>
            )}
            {favoriteClub && <ClubMark club={favoriteClub} />}
          </div>
          {isSelf && <RoadLevelLine className="mt-2.5" />}
          <ProfilePins flair={flair} isSelf={isSelf} userId={player.id} onPinBadges={() => { setPickerTab("badges"); setPickerOpen(true); }} />
        </div>
      </div>
      </ProfileStadiumBackdrop>
      {(retryIdentity || retryStandings) && (
        <button type="button" className="mt-2 min-h-11 max-w-full rounded-xl bg-white/10 px-4 py-2 text-sm font-bold text-white" onClick={() => {
          retryIdentity?.();
          retryRanks?.();
        }}>
          {t("profileCollection.playStats.failed")} {t("profileCollection.collection.retry")}
        </button>
      )}
      </div>

      <ProfileTabs ownerId={player.id} ownerName={player.username} owner={customization} ownerClub={favoriteClub} ownerCountry={country} isSelf={isSelf} overview={
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8">
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
          {rankedProfileLoading ? (
            <div className={cn(card, "h-[160px] animate-pulse")} />
          ) : ranksHidden ? (
            <section data-profile-ranks><Label>{t("profileS3.ranks")}</Label><Hidden visibility={ranksHidden} name={player.username} kind="stats" /></section>
          ) : (
            <RanksSection retryRank={retryRanks} rows={ranks.rows} unranked={ranks.unranked} rankedCount={ranks.rankedCount} isSelf={isSelf} seasonNumber={seasonNumber} season={season} past={past} />
          )}
          {seasonHonours ?? liveHonours ?? (!honoursHidden && !honoursLoading && (eventAwards?.length ?? 0) > 0 && (
            <section data-profile-trophies>
              <Label>{t("profileScreen.achievementsTitle")}</Label>
              <div className="space-y-3">{eventAwards!.map(renderEvent)}</div>
            </section>
          ))}
        </div>

        <aside className="min-w-0 space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-[27.5px]" data-profile-aside>
          {isSelf && rewards && isStreakState(rewards.streak) ? <ProfileStreakCard streak={rewards.streak} /> : isSelf && streak !== null && <StreakCard days={streak} />}
          <StatGrid items={stats} />
          {!isSelf && headToHead && headToHead.total > 0 && (
            <section data-profile-h2h>
              <Label right={<span className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/40">{headToHead.total}</span>}>{t("friend.headToHead")}</Label>
              <div className={cn(card, "grid grid-cols-3 p-4 text-center")}>
                {[
                  { n: headToHead.winsA, l: t("profileScreen.win"), c: "text-brand-green" },
                  { n: headToHead.draws, l: t("profileScreen.draw"), c: "text-white" },
                  { n: headToHead.winsB, l: t("profileScreen.lose"), c: "text-brand-red" },
                ].map((cell) => (
                  <div key={cell.l}>
                    <div className={cn("text-[24px] tabular-nums", cell.c)} style={poppins}>{cell.n}</div>
                    <div className="mt-1.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55">{cell.l}</div>
                  </div>
                ))}
              </div>
            </section>
          )}
          <AchievementsBlock achievements={player.achievements} isSelf={isSelf} playerName={player.username} />
          {isDesktop && preferences}
        </aside>

        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          <RecentMatchesSection matches={recentMatches} loading={recentMatchesLoading} error={recentMatchesError} isSelf={isSelf} />
          <ProfileAlbumStrip />
          {/* Phone: settings come last, under the matches. */}
          {!isDesktop && preferences}
        </div>
      </div>
      } />

      {isSelf && (
        <AvatarPicker open={pickerOpen} onOpenChange={setPickerOpen} currentCustomization={player.avatarCustomization ?? null} onSelect={handleAvatarSelect} isSaving={savingAvatar}
          initialTab={pickerTab} card={{ tier: frame, tierLabel: cardTier, rpLabel: best ? `${best.rp}RP` : undefined }} />
      )}
    </div>
  );
}

function NameBlock({
  isSelf,
  name,
  previousNicknames,
  remaining,
  total,
  nextChangeAt,
  onNameChange,
  isUpdating,
}: {
  isSelf: boolean;
  name: string;
  previousNicknames: PreviousNickname[];
  remaining?: number;
  total?: number;
  nextChangeAt: string | null;
  onNameChange?: (name: string) => Promise<void> | void;
  isUpdating: boolean;
}) {
  const { t } = useLocale();
  const quota = useNicknameQuota(remaining, total, nextChangeAt);
  const canEdit = isSelf && quota.canEdit;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);

  // The last change can be spent in another tab while the editor is open: the editor closes once the quota says locked.
  const showEditor = editing && canEdit;

  const save = async () => {
    try {
      if (draft.trim() !== name) await onNameChange?.(draft.trim());
      setEditing(false);
    } catch {
      // onNameChange shows the error; the field stays open so the value isn't lost.
    }
  };

  return (
    <div className="min-w-0">
      {showEditor ? (
        <div className="flex items-center gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-11 w-48 rounded-[8px] border border-white/10 bg-black/30 px-3 text-2xl font-black text-white lg:w-64"
            autoFocus
            disabled={isUpdating}
            onKeyDown={(e) => e.key === "Enter" && void save()}
            aria-label={t("profileScreen.editNickname")}
          />
          <button type="button" onClick={() => void save()} disabled={isUpdating} className="flex size-10 items-center justify-center rounded-[8px] bg-brand-green text-white" aria-label={t("common.save")}>
            <Check className="size-5" />
          </button>
          <button type="button" onClick={() => setEditing(false)} disabled={isUpdating} className="flex size-10 items-center justify-center rounded-[8px] bg-white/[0.06] text-white/70" aria-label={t("common.cancel")}>
            <X className="size-5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <h1 className="min-w-0 [overflow-wrap:anywhere] text-[clamp(20px,6vw,26px)] uppercase leading-tight text-white md:text-[40px]" style={poppins} title={name} data-profile-name>{name}</h1>
          {isSelf && (canEdit ? (
            <button
              type="button"
              onClick={() => {
                setDraft(name);
                setEditing(true);
              }}
              disabled={isUpdating}
              aria-label={t("profileScreen.editNickname")}
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-white/60 hover:text-white disabled:opacity-50"
              data-profile-edit-name
            >
              <Pencil className="size-3.5" />
            </button>
          ) : (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.04] text-white/25" title={quota.label ?? quota.status ?? undefined} aria-label={quota.status ?? undefined}>
              <Lock className="size-3.5" />
            </span>
          ))}
        </div>
      )}
      {previousNicknames.length > 0 && (
        <div className="mt-1.5 text-[11px] text-white/40 [overflow-wrap:anywhere]">
          <span className="uppercase tracking-wide text-white/30">{t("profileScreen.previouslyKnownAs")}</span>{" "}
          <span className="text-white/55">{previousNicknames.map((entry) => entry.nickname).join(", ")}</span>
        </div>
      )}
      {isSelf && !showEditor && quota.status && (
        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-white/40" data-profile-name-quota>
          {quota.locked && <Lock className="size-3 shrink-0" />}
          <span>{quota.status}</span>
        </div>
      )}
    </div>
  );
}

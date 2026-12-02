import { cn } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import Image from 'next/image';
import Link from 'next/link';
import { HomeRecentMatches } from '@/components/shared/HomeRecentMatches';
import { AllGamesGrid } from '@/features/play/AllGamesGrid';
import { PlayAnnouncements } from '@/features/play/PlayAnnouncements';
import { useLocale } from '@/contexts/LocaleContext';
import { useTierLabel } from '@/hooks/useTierLabel';
import { getI18nText } from '@/lib/utils/i18n';
import type { MatchStatsSummary } from '@/lib/domain';
import type { RankedProfileResponse } from '@/lib/repositories/ranked.repo';
import { useObjectives } from '@/lib/queries/objectives.queries';
import { useObjectivesEnabled } from '@/lib/hooks/useObjectivesEnabled';
import { useActiveEventMode } from '@/lib/hooks/useActiveEventMode';

import { colors } from '@/lib/colors';
import { isAuctionCardEnabled, isTicTacToeEnabled } from '@/lib/features/playModes';
import { WeekendLeagueProgressExperimentRail } from '@/features/weekend-league/components/WeekendLeagueProgressExperimentRail';
import { WEEKEND_LEAGUE_PAUSED } from '@/features/weekend-league/paused';
import { trackWlBannerClicked, trackWlBannerViewed } from '@/lib/analytics/game-events';

import { getNextTierBand } from '@/utils/rankedTier';
import { footballGridAssetUrl } from '@/lib/football-grid/assets';
import { useIsGuest } from '@/lib/auth/useIsGuest';
import { WinRateStat } from './WinRateStat';
import { CARD_WIDTH, CardScroller } from './CardScroller';
import { usePlayModeFlows, type PlayModeFlowOptions } from './usePlayModeFlows';
import { TrabzonsporQuizCard } from '@/features/campaigns/trabzonspor/TrabzonsporQuizCard';

const PLAY_ENTRANCE_SESSION_KEY = 'quizball.playEntranceSeen';
const PLAY_ENTRANCE_INITIAL = { opacity: 0.88, scale: 0.985 } as const;
const PLAY_ENTRANCE_ANIMATE = { opacity: 1, scale: 1 } as const;
// Keyframes from the pre-state: `initial` stays false so the server HTML and the first client render match.
const PLAY_ENTRANCE_KEYFRAMES = { opacity: [PLAY_ENTRANCE_INITIAL.opacity, 1], scale: [PLAY_ENTRANCE_INITIAL.scale, 1] };
const PLAY_ENTRANCE_TRANSITION = { duration: 0.22, ease: 'easeOut' } as const;

function shouldPlayEntranceAnimation() {
  if (typeof window === 'undefined') return false;

  try {
    return window.sessionStorage.getItem(PLAY_ENTRANCE_SESSION_KEY) !== '1';
  } catch {
    return false;
  }
}


function RpProgressBar({ current, target }: { current: number; target: number }) {
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  return (
    <div
      className="h-3.5 md:h-[18px] w-full overflow-hidden rounded-[5px]"
      style={{ backgroundColor: '#195006' }}
    >
      <div
        className="h-full rounded-[5px] bg-brand-yellow transition-all duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Compact mode card (bottom row): title + subtitle, big pictogram icon
 *  bottom-right, optional NEW pill. The whole card is the tap target. */
function MiniModeCard({
  bg,
  dark = false,
  title,
  subtitle,
  iconSrc,
  badge,
  badge2 = null,
  ctaLabel,
  className,
  href,
  onClick,
}: {
  bg: string;
  /** true = black text (light card colors) */
  dark?: boolean;
  title: string;
  subtitle: string;
  iconSrc: string;
  badge?: string | null;
  /** Second pill next to the first (e.g. NEW + game count). */
  badge2?: string | null;
  ctaLabel: string;
  className?: string;
  /** Route target — renders a real link (a11y, open-in-new-tab). */
  href?: string;
  /** Modal opener — used when there is no href. */
  onClick?: () => void;
}) {
  const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;
  const text = dark ? 'text-black' : 'text-white';
  const cardClassName = cn(
    '@container relative block h-full min-h-[250px] lg:min-h-[300px] cursor-pointer overflow-hidden rounded-[10px] p-3.5 md:p-6 text-left active:translate-y-[2px] transition-all focus-visible:outline-none focus-visible:ring-2',
    className,
  );
  // Phones: pills sit in flow above the title (Georgian titles are too wide to
  // share the line with a floating badge); desktop keeps them floating.
  const inner = (
    <>
      {(badge || badge2) && (
        <div className="z-20 mb-1.5 flex items-center gap-1.5 md:absolute md:top-4 md:right-4 md:mb-0">
          {badge && (
            <div
              className="rounded-full bg-brand-yellow px-2.5 py-1 text-[8px] uppercase tracking-wide text-black md:text-[11px]"
              style={poppins}
            >
              {badge}
            </div>
          )}
          {badge2 && (
            <div
              className={`rounded-full px-2.5 py-1 text-[8px] md:text-[11px] uppercase tracking-wide ${dark ? 'bg-black text-white' : 'bg-white/20 text-white'}`}
              style={poppins}
            >
              {badge2}
            </div>
          )}
        </div>
      )}
      <div className="relative z-10 flex h-full flex-col">
        {/* keep-all: Georgian has no hyphenation — auto-hyphens split words
            mid-syllable with no visible hyphen ("გამოწვევ/ა"). The 11cqi cap
            shrinks a word too long for a narrow card ("Товарищеский" at 360). */}
        <h3
          className={`${badge || badge2 ? 'md:pr-12' : 'pr-1'} text-[min(1rem,11cqi)] md:text-[min(clamp(1.4rem,2.2vw,2rem),11cqi)] leading-[1.12] uppercase [overflow-wrap:normal] [word-break:keep-all] [hyphens:none] ${text}`}
          style={poppins}
        >
          {title}
        </h3>
        <p className={`mt-1.5 text-[10px] uppercase md:text-[14px] ${dark ? 'text-black/70' : 'text-white/80'}`} style={poppins}>
          {subtitle}
        </p>
        <div className="mt-2 flex flex-1 items-center justify-center lg:hidden">
          <Image
            src={iconSrc}
            alt=""
            width={200}
            height={200}
            className="pointer-events-none h-[104px] w-[104px] object-contain opacity-90"
          />
        </div>
        <div
          className="mt-2 flex h-9 w-full items-center justify-center rounded-[8px] bg-black text-[12px] uppercase tracking-wide text-white lg:hidden"
          style={poppins}
        >
          {ctaLabel}
        </div>

        <div className="mt-auto hidden items-end gap-3 pt-6 lg:flex">
          <div
            className="flex h-11 w-[136px] shrink-0 items-center justify-center rounded-[8px] bg-black text-base uppercase tracking-wide text-white"
            style={poppins}
          >
            {ctaLabel}
          </div>
          <div className="flex min-w-0 flex-1 justify-end">
            <Image
              src={iconSrc}
              alt=""
              width={200}
              height={200}
              className="pointer-events-none h-24 w-full max-w-24 object-contain object-right opacity-90"
            />
          </div>
        </div>
      </div>
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cardClassName} style={{ backgroundColor: bg }}>
        {inner}
      </Link>
    );
  }
  return (
    <div
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      role="button"
      tabIndex={0}
      className={cardClassName}
      style={{ backgroundColor: bg }}
    >
      {inner}
    </div>
  );
}

/** Auction / Tic-Tac-Toe / Codenames card in the main swipe row: title,
 *  subtitle, pictogram, black PLAY bar. The whole card is the tap target. */
function CompactModeCard({
  bg,
  title,
  subtitle,
  iconSrc,
  ctaLabel,
  badge,
  href,
  onClick,
}: {
  bg: string;
  title: string;
  subtitle: string;
  iconSrc: string;
  ctaLabel: string;
  badge?: string;
  href?: string;
  onClick?: () => void;
}) {
  const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;
  const className = cn(
    CARD_WIDTH,
    'relative block cursor-pointer overflow-hidden rounded-[10px] p-3 md:p-6 text-left active:translate-y-[2px] transition-all focus-visible:outline-none focus-visible:ring-2',
  );
  const inner = (
    <>
      {/* Phones centre the title, so there the badge sits on the picture instead (below). */}
      {badge && (
        <span
          className="absolute right-4 top-4 z-20 hidden rotate-[8deg] rounded-md bg-brand-yellow px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-black shadow-[0_3px_10px_rgba(0,0,0,0.35)] md:block"
          style={poppins}
        >
          {badge}
        </span>
      )}
      <Image
        src={iconSrc}
        alt=""
        width={160}
        height={160}
        className="hidden lg:block absolute right-4 bottom-4 h-36 w-36 object-contain opacity-90 pointer-events-none"
      />
      <div className="relative z-10 flex h-full flex-col items-center text-center md:items-start md:text-left">
        <h3
          className="text-[0.95rem] leading-[1.05] uppercase text-white [overflow-wrap:normal] [word-break:keep-all] [hyphens:none] md:text-[clamp(1.5rem,2.4vw,2.25rem)]"
          style={poppins}
        >
          {/* An invisible copy of the badge, floated: the title stays level with the
              other cards and only a word that cannot fit beside the badge drops below it.
              -mr-2: the badge sits 8px into the card padding. */}
          {badge && (
            <span
              aria-hidden
              className="invisible float-right -mr-2 mb-2 ml-2 hidden rounded-md px-2.5 py-1 text-[11px] font-black leading-normal tracking-wide md:block"
            >
              {badge}
            </span>
          )}
          {title}
        </h3>
        <p className="mt-1 text-[10px] md:mt-1.5 md:text-base uppercase text-white" style={poppins}>{subtitle}</p>
        <div className="mt-1.5 flex flex-1 items-center justify-center lg:hidden">
          <div className="relative">
            <Image
              src={iconSrc}
              alt=""
              width={500}
              height={500}
              className="h-[110px] w-[110px] object-contain pointer-events-none"
            />
            {badge && (
              <span
                className="absolute -right-1 -top-1 z-20 rotate-[8deg] rounded-md bg-brand-yellow px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-black shadow-[0_3px_10px_rgba(0,0,0,0.35)] md:hidden"
                style={poppins}
              >
                {badge}
              </span>
            )}
          </div>
        </div>
        <div className="mt-1.5 flex h-[36px] w-full items-center justify-center rounded-[8px] bg-black text-[12px] uppercase tracking-wide text-white lg:hidden" style={poppins}>
          {ctaLabel}
        </div>
        <div className="mt-auto hidden pt-8 lg:block">
          <div className="flex h-11 w-[136px] shrink-0 items-center justify-center rounded-[8px] bg-black text-base uppercase tracking-wide text-white" style={poppins}>
            {ctaLabel}
          </div>
        </div>
      </div>
    </>
  );
  if (href) {
    return (
      <Link href={href} onClick={onClick} className={className} style={{ backgroundColor: bg }}>
        {inner}
      </Link>
    );
  }
  return (
    <div
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      role="button"
      tabIndex={0}
      className={className}
      style={{ backgroundColor: bg }}
    >
      {inner}
    </div>
  );
}

export interface ModeSelectionScreenProps extends PlayModeFlowOptions {
  /** Optional experiment-owned content immediately below the Weekend League rail. */
  playHomeNotice?: React.ReactNode;
  matchStatsSummary?: MatchStatsSummary | null;
  rankedProfile: RankedProfileResponse | null;
  rankedProfileLoading?: boolean;
  /** Server-rendered content the public hub places between the cards and the footer. */
  beforeFooter?: React.ReactNode;
  adSlot?: React.ReactNode;
}


// Owner call: Recent Matches is hidden on the Play page for now.
const SHOW_RECENT_MATCHES = false;

export function ModeSelectionScreen({
  onSelectMode,
  playHomeNotice,
  initialMode,
  onRankedIntercept,
  trainingOffer,
  auctionTraining,
  gridTraining,
  ticketsRemaining = 0,
  matchStatsSummary = null,
  rankedProfile,
  rankedProfileLoading = false,
  beforeFooter,
  adSlot,
}: ModeSelectionScreenProps) {
  const { t, locale } = useLocale();
  const tierLabelOf = useTierLabel();

  // Funnel top: the WL rail is above the fold on every /play visit, so a
  // mount IS an impression. Ref-guarded so dev Strict Mode's double-effect
  // doesn't double-count when a dev build points at real analytics.
  const bannerViewedRef = useRef(false);
  useEffect(() => {
    if (WEEKEND_LEAGUE_PAUSED || bannerViewedRef.current) return;
    bannerViewedRef.current = true;
    trackWlBannerViewed();
  }, []);
  const { isEventMode } = useActiveEventMode();
  const { openRankedFlow, openFriendly, openGridCard, openAuctionCard, openCodenamesCard, rankedDemoOpen, modals } = usePlayModeFlows({
    onSelectMode, initialMode, onRankedIntercept, trainingOffer, auctionTraining, gridTraining, ticketsRemaining,
  });
  // Seeded false so the server and the first client render agree; the
  // session check runs after hydration and only then triggers the entrance.
  const [playEntranceAnimation, setPlayEntranceAnimation] = useState(false);
  useEffect(() => {
    if (!shouldPlayEntranceAnimation()) return;
    queueMicrotask(() => setPlayEntranceAnimation(true));
  }, []);
  // Ranked entry point shared by the hero card's click and keyboard handlers:
  // brand-new players get the training offer first; everyone else goes straight
  // to the confirm modal.
  const isPlacementInProgress = rankedProfile ? rankedProfile.placementStatus !== 'placed' : false;
  const placementPlayed = rankedProfile?.placementPlayed ?? 0;
  const placementRequired = Math.max(1, rankedProfile?.placementRequired ?? 3);
  const placementMatchesLeft = Math.max(0, placementRequired - placementPlayed);
  const displayRp = isPlacementInProgress ? 0 : (rankedProfile?.rp ?? 0);
  const rankedWinRate = Math.round(matchStatsSummary?.ranked.winRate ?? 0);
  const rankedGamesPlayed = matchStatsSummary?.ranked.gamesPlayed ?? 0;
  const nextTierBand = getNextTierBand(displayRp);
  const nextTierTargetRp = nextTierBand?.minRp ?? null;
  // Guest mode: signed-out visitors browse the Play page; anything that needs an account asks them to sign in.
  const isGuest = useIsGuest();
  const objectivesFeatureEnabled = useObjectivesEnabled();
  const objectivesEnabled = objectivesFeatureEnabled && !isGuest;
  const { data: objectivesData, isLoading: objectivesLoading } = useObjectives({ enabled: objectivesEnabled });
  const rankedTitleStyle = {
    fontFamily: "'Poppins', sans-serif",
    fontWeight: 600,
    letterSpacing: "0",
    lineHeight: 1,
  } as const;
  // Shared Poppins style for body/label/button text (replaces the old
  // font-black/font-bold Duolingo weights). Only Poppins 600 is loaded.
  const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;

  useEffect(() => {
    if (!playEntranceAnimation) return;

    try {
      window.sessionStorage.setItem(PLAY_ENTRANCE_SESSION_KEY, '1');
    } catch {
      // Session storage can be unavailable in private or restricted contexts.
    }
  }, [playEntranceAnimation]);

  const previewObjectives = [...(objectivesData?.daily.objectives ?? [])]
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const aPct = a.target > 0 ? a.progress / a.target : 0;
      const bPct = b.target > 0 ? b.progress / b.target : 0;
      return bPct - aPct;
    })
    .slice(0, 4);
  const hasPreviewObjectives = previewObjectives.length > 0;

  return (
    <motion.div
      initial={false}
      animate={playEntranceAnimation ? PLAY_ENTRANCE_KEYFRAMES : PLAY_ENTRANCE_ANIMATE}
      transition={playEntranceAnimation ? PLAY_ENTRANCE_TRANSITION : { duration: 0 }}
      className="max-w-5xl mx-auto px-4 py-3 space-y-4 md:py-6 md:space-y-5 font-fun"
    >

      {/* ─── 0. Weekend League — the weekly objective, aligned to the mode cards ─── */}
      {/* Instrumented at the placement, not inside Rail — the dev gallery
          mounts every Rail variant and would fire an impression per skin. */}
      {!WEEKEND_LEAGUE_PAUSED && (
        <div onClickCapture={trackWlBannerClicked}>
          <WeekendLeagueProgressExperimentRail />
        </div>
      )}

      {playHomeNotice}

      {/* ─── 1. Ranked Hero Card ─── */}
      <div
        onClick={openRankedFlow}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openRankedFlow();
          }
        }}
        role="button"
        tabIndex={0}
        className="relative overflow-hidden rounded-[10px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 active:translate-y-[2px] transition-all"
        style={{ backgroundColor: colors.green.base }}
      >
        {/* Ranked trophy — centred horizontally at ~52.6%, anchored from the top
            at ~15% and sized to ~90% of card height so the wrists run off the
            bottom edge and clip there (matches Figma node 1361:52, which sits
            ~104% down the card). The card's overflow-hidden does the clipping. */}
        <Image
          src="/assets/brand/ranked-hands-ucl.webp"
          alt=""
          width={600}
          height={682}
          className="hidden lg:block absolute left-[52.6%] top-[15%] h-[90%] w-auto -translate-x-1/2 object-contain object-top pointer-events-none"
        />

        <div className="relative z-10 p-4 md:p-7">
          {/* ── Desktop layout ── */}
          <div className="hidden lg:flex items-stretch gap-6">
            {/* Left: Title + Play. Title is capped at the trophy's left edge
                (~40% of the card) so long locales (e.g. Georgian) wrap onto a
                second line instead of running under the absolute trophy. */}
            <div className="flex flex-1 min-w-0 flex-col">
              <h2
                className="max-w-[20rem] text-[clamp(1.75rem,3vw,2.75rem)] uppercase text-white [overflow-wrap:normal] [word-break:keep-all] [hyphens:none]"
                style={{ ...rankedTitleStyle, lineHeight: 1.15 }}
              >
                {isEventMode ? t('play.rankedMatchEvent') : t('play.rankedMatch')}
              </h2>
              <div className="mt-1.5 text-lg uppercase tracking-wide text-white/90" style={poppins}>
                {rankedProfileLoading
                  ? t('play.rankedSubtitle')
                  : isPlacementInProgress
                    ? t('play.rankedPlacement', { played: placementPlayed, required: placementRequired })
                    : t('play.rankedSubtitle')}
              </div>

              {/* Play sits flush with the card's bottom padding, matching the
                  secondary mode cards. */}
              <div className="mt-auto pt-5">
                <div className="flex h-[56px] w-[180px] items-center justify-center rounded-[8px] bg-surface-page text-xl uppercase tracking-wide text-white" style={poppins}>
                  {t('common.play')}
                </div>
              </div>
            </div>

            {/* Right: RP stats */}
            <div className="text-right shrink-0 w-[280px]">
              <div className="inline-flex flex-col items-stretch">
                <div className="text-4xl text-brand-yellow drop-shadow-[0_2px_12px_rgba(255,229,0,0.25)] whitespace-nowrap" style={poppins}>
                  {displayRp}/{nextTierTargetRp ?? 600} RP
                </div>
                <div className="mt-2">
                  <RpProgressBar current={displayRp} target={nextTierTargetRp ?? 600} />
                </div>
              </div>
              {!rankedProfileLoading && (
                <WinRateStat
                  text={t('play.winRateLine', { rate: rankedWinRate, games: rankedGamesPlayed })}
                  className="mt-2 block text-[13px] uppercase leading-snug tracking-wide text-white"
                  style={poppins}
                />
              )}
              <div className="mt-1 text-[17px] uppercase tracking-wide text-white" style={poppins}>
                {isPlacementInProgress
                  ? t(
                      placementMatchesLeft === 1
                        ? 'play.matchesToRankReveal'
                        : 'play.matchesToRankRevealPlural',
                      { count: placementMatchesLeft },
                    )
                  : nextTierBand
                    ? <>{t('play.rpToTier', { rp: Math.max(0, (nextTierTargetRp ?? 0) - displayRp) })}<span className="text-brand-yellow">{tierLabelOf(nextTierBand.tier)}</span></>
                    : t('play.maxRankReached')}
              </div>
              {/* Betsson badge — in flow below the rank text so it can never
                  cover it, whatever height the text block reaches. */}
              {isEventMode && (
                <div
                  className="mt-2 inline-flex flex-col items-start rounded-lg px-3 py-1.5"
                  style={{ backgroundColor: '#1a1a1a', border: '1px solid rgba(255,255,255,0.15)' }}
                >
                  <span className="text-[8px] font-bold uppercase tracking-wider text-white/60 leading-none">Powered by</span>
                  <Image src="/assets/betsson/3.png" alt="Betsson Sport" width={96} height={18} className="h-4 w-auto object-contain mt-0.5" />
                </div>
              )}
            </div>
          </div>

          {/* ── Mobile layout ── */}
          <div className="lg:hidden">
            {/* Top row: title (left) | RP block (right) */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2
                  className="text-[1.55rem] leading-[1.05] uppercase text-white [overflow-wrap:normal] [word-break:keep-all] [hyphens:none]"
                  style={rankedTitleStyle}
                >
                  {t('play.rankedMatch')}
                </h2>
                <div className="mt-1.5 text-[11px] uppercase tracking-wide text-white/90" style={poppins}>
                  {rankedProfileLoading
                    ? t('play.rankedSubtitle')
                    : isPlacementInProgress
                      ? t('play.rankedPlacement', { played: placementPlayed, required: placementRequired })
                      : t('play.rankedSubtitle')}
                </div>
                {/* World Cup event info — mobile, event only */}
              </div>
              <div className="shrink-0 text-right w-[125px]">
                <div className="text-[1.4rem] leading-none text-brand-yellow drop-shadow-[0_2px_12px_rgba(255,229,0,0.25)]" style={poppins}>
                  {displayRp}/{nextTierTargetRp ?? 600} RP
                </div>
                <div className="mt-2">
                  <RpProgressBar current={displayRp} target={nextTierTargetRp ?? 600} />
                </div>
                <div className="mt-1.5 text-[12px] uppercase leading-snug tracking-wide text-white" style={poppins}>
                  {isPlacementInProgress
                    ? t(
                        placementMatchesLeft === 1
                          ? 'play.matchesLeft'
                          : 'play.matchesLeftPlural',
                        { count: placementMatchesLeft },
                      )
                    : nextTierBand
                      ? <>{t('play.rpToTier', { rp: Math.max(0, (nextTierTargetRp ?? 0) - displayRp) })}<span className="text-brand-yellow">{tierLabelOf(nextTierBand.tier)}</span></>
                      : t('play.maxRankReached')}
                </div>
                {/* Betsson badge — mobile only, below tier label, event only */}
                {isEventMode && (
                  <div
                    className="-mt-0.5 inline-flex flex-col items-end rounded-md px-2 py-1 lg:hidden"
                    style={{ backgroundColor: '#1a1a1a', border: '1px solid rgba(255,255,255,0.15)' }}
                  >
                    <span className="text-[5px] font-bold uppercase tracking-wider text-white/60 leading-none">Powered by</span>
                    <Image src="/assets/betsson/3.png" alt="Betsson Sport" width={72} height={14} className="h-2.5 w-auto object-contain mt-0.5" />
                  </div>
                )}
              </div>
            </div>

            {/* Bottom row: trophy icon + win rate (left) | PLAY (right) */}
            <div className="mt-3 flex items-end justify-between gap-3">
              <div className="flex flex-col items-start gap-2">
                <Image
                  src="/assets/brand/ranked-hands-ucl.webp"
                  alt=""
                  width={600}
                  height={682}
                  className="h-[176px] w-auto object-contain pointer-events-none"
                />
                {!rankedProfileLoading && (
                  <WinRateStat
                    text={t('play.winRateLine', { rate: rankedWinRate, games: rankedGamesPlayed })}
                    className="block text-[13px] uppercase leading-snug tracking-wide text-white"
                    style={poppins}
                  />
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="mb-1 flex h-[44px] w-[120px] items-center justify-center rounded-[8px] bg-surface-page text-[15px] uppercase tracking-wide text-white" style={poppins}>
                  {t('common.play')}
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      <PlayAnnouncements />

      {/* ─── 2. Mode Cards — Friendly, Tic-Tac-Toe, Codenames, Auction in the
          same swipe row as the daily games (owner call 2026-10-19). Every other
          game lives in the All Games rows below. */}
      <CardScroller>
        <div className={cn(CARD_WIDTH, 'flex')}>
          <MiniModeCard
            bg={colors.blue.brand}
            title={t('play.friendlyMatch')}
            subtitle={t('play.friendlySubtitle')}
            iconSrc="/assets/friendly_match-icon.webp"
            ctaLabel={t('common.play')}
            onClick={openFriendly}
            className="w-full"
          />
        </div>
        {isTicTacToeEnabled && (
          <CompactModeCard
            bg={colors.red.mid}
            title={t('play.footballGridTitle')}
            subtitle={t('play.footballGridSubtitle')}
            iconSrc={footballGridAssetUrl('/assets/football-grid/card-icon.png')!}
            ctaLabel={t('common.play')}
            onClick={openGridCard}
          />
        )}
        <CompactModeCard
          bg={colors.green.shadow}
          title={t('play.codenamesTitle')}
          subtitle={t('play.codenamesSubtitle')}
          iconSrc="/assets/codenames-card-icon.webp"
          ctaLabel={t('common.play')}
          badge={t('play.newBadge')}
          onClick={openCodenamesCard}
        />
        {isAuctionCardEnabled && (
          <CompactModeCard
            bg="#6B2FB3"
            title={t('play.auctionTitle')}
            subtitle={t('play.auctionSubtitle')}
            iconSrc="/assets/auction-card-icon.webp"
            ctaLabel={t('common.play')}
            onClick={openAuctionCard}
          />
        )}
      </CardScroller>

      {/* ─── 3. Objectives ─── */}
      {objectivesEnabled && (
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base text-white uppercase" style={poppins}>
            {t('play.objectivesTitle')}
          </h2>
          <Link
            href="/objectives"
            style={poppins}
            className="flex items-center justify-center w-[120px] h-[40px] rounded-xl border-2 border-brand-green-light text-xs text-white uppercase tracking-wide hover:bg-brand-green-light/10 transition-colors"
          >
            {t('common.viewAll')}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:hidden">
          {objectivesLoading && [0, 1].map((item) => (
            <div
              key={item}
              className="rounded-xl bg-brand-green-deep/70 p-3"
            >
              <div className="mb-2 flex items-center justify-center">
                <div className="size-12 animate-pulse rounded-[10px] bg-white/10" />
              </div>
              <div className="h-3 w-3/4 animate-pulse rounded-full bg-white/12" />
              <div className="mt-2 h-2 w-full animate-pulse rounded-full bg-white/8" />
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-surface-mode-trough">
                <div className="h-full w-1/4 animate-pulse rounded-full bg-brand-green-light/55" />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div className="h-2 w-8 animate-pulse rounded-full bg-white/12" />
                <div className="h-2 w-14 animate-pulse rounded-full bg-white/12" />
              </div>
            </div>
          ))}
          {!objectivesLoading && !hasPreviewObjectives && (
            <Link
              href="/objectives"
              className="col-span-2 rounded-xl bg-brand-green-deep p-4 transition-all hover:bg-brand-green"
            >
              <div className="mb-2 flex items-center justify-center">
                <Image src="/assets/obj_icon.png" alt="" width={45} height={44} className="size-12 object-contain opacity-90" />
              </div>
              <h4 className="text-center text-[11px] leading-tight text-white uppercase" style={poppins}>{t('play.objectivesUnavailable')}</h4>
              <p className="mt-1 text-center text-[10px] leading-tight text-white/75">{t('play.objectivesUnavailableHint')}</p>
            </Link>
          )}
          {previewObjectives.map((objective) => {
            const progressPercent = objective.target > 0
              ? Math.min(100, Math.round((objective.progress / objective.target) * 100))
              : 0;

            return (
              <Link
                key={objective.id}
                href="/objectives"
                className="rounded-xl bg-brand-green-deep p-3 transition-all hover:bg-brand-green"
              >
                <div className="mb-2 flex items-center justify-center">
                  <Image src="/assets/obj_icon.png" alt="" width={45} height={44} className="size-12 object-contain opacity-90" />
                </div>
                <h4 className="text-[10px] leading-tight text-white uppercase truncate" style={poppins}>{getI18nText(objective.title, locale)}</h4>
                <p className="mt-0.5 line-clamp-2 min-h-[22px] text-[9px] leading-tight text-white/80">{getI18nText(objective.description, locale)}</p>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-surface-mode-trough">
                  <div className="h-full rounded-full bg-brand-green-light" style={{ width: `${progressPercent}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-[9px] uppercase" style={poppins}>
                  <span className="text-white">{objective.progress}/{objective.target}</span>
                  <span className="text-white/65">{t('play.objectiveRewardCoins', { count: objective.rewardCoins })}</span>
                </div>
              </Link>
            );
          })}
        </div>
        <div className="hidden lg:flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4">
          {objectivesLoading && [0, 1, 2].map((item) => (
            <div
              key={item}
              className="shrink-0 w-[260px] rounded-[10px] bg-surface-mode-card/80 p-4 md:w-[300px]"
            >
              <div className="mb-3 flex items-center gap-3">
                <div className="size-12 shrink-0 animate-pulse rounded-[10px] bg-white/10" />
                <div className="min-w-0 flex-1">
                  <div className="h-3 w-3/4 animate-pulse rounded-full bg-white/12" />
                  <div className="mt-2 h-2 w-full animate-pulse rounded-full bg-white/8" />
                </div>
              </div>
              <div className="mb-2.5 h-3 overflow-hidden rounded-full bg-surface-mode-trough-deep">
                <div className="h-full w-1/4 animate-pulse rounded-full bg-brand-green-light/55" />
              </div>
              <div className="flex items-center justify-between">
                <div className="h-3 w-10 animate-pulse rounded-full bg-white/12" />
                <div className="h-3 w-20 animate-pulse rounded-full bg-white/12" />
              </div>
            </div>
          ))}
          {!objectivesLoading && !hasPreviewObjectives && (
            <Link
              href="/objectives"
              className="shrink-0 w-[260px] rounded-[10px] bg-surface-mode-card p-4 transition-all hover:bg-surface-mode-card-hover md:w-[300px]"
            >
              <div className="mb-3 flex items-center gap-3">
                <Image src="/assets/obj_icon.png" alt="" width={45} height={44} className="size-12 object-contain" />
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-sm uppercase text-white" style={poppins}>{t('play.objectivesUnavailable')}</h4>
                  <p className="truncate text-[11px] uppercase text-white/60" style={poppins}>{t('play.objectivesUnavailableHint')}</p>
                </div>
              </div>
              <div className="mb-2.5 h-3 overflow-hidden rounded-full bg-surface-mode-trough-deep">
                <div className="h-full w-[8%] rounded-full bg-brand-green-light" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-white" style={poppins}>0/1</span>
                <span className="text-xs uppercase text-white" style={poppins}>{t('play.objectiveRewardCoinsAndXp')}</span>
              </div>
            </Link>
          )}
          {previewObjectives.map((objective) => {
            const progressPercent = objective.target > 0
              ? Math.min(100, Math.round((objective.progress / objective.target) * 100))
              : 0;

            return (
              <Link
                key={objective.id}
                href="/objectives"
                className={cn(
                  "shrink-0 w-[260px] rounded-[10px] bg-surface-mode-card p-4 transition-all hover:bg-surface-mode-card-hover md:w-[300px]",
                  objective.completed && "ring-1 ring-brand-green-light/30"
                )}
              >
                <div className="mb-3 flex items-center gap-3">
                  <Image src="/assets/obj_icon.png" alt="" width={45} height={44} className="size-12 object-contain" />
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate text-sm uppercase text-white" style={poppins}>{getI18nText(objective.title, locale)}</h4>
                    <p className="truncate text-[11px] uppercase text-white/60" style={poppins}>{getI18nText(objective.description, locale)}</p>
                  </div>
                </div>
                <div className="mb-2.5 h-3 overflow-hidden rounded-full bg-surface-mode-trough-deep">
                  <div className="h-full rounded-full bg-brand-green-light" style={{ width: `${progressPercent}%` }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white" style={poppins}>{objective.progress}/{objective.target}</span>
                  <span className="text-xs uppercase text-white" style={poppins}>{t('play.objectiveRewardCoins', { count: objective.rewardCoins })}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
      )}

      {/* ─── 5. All Games — every mode as an artwork card, 3 per row on
              desktop / 2 on mobile (owner call). Sits above Recent Matches. ─── */}
      <TrabzonsporQuizCard onMoreGames={() => document.getElementById('play-all-games')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />

      <div id="play-all-games" className="mt-6 scroll-mt-4 md:mt-8">
        <AllGamesGrid />
      </div>

      {/* ─── 6. Recent Matches — hidden per owner call; kept mounted behind
              this flag so it can be restored in one line. ─── */}
      {SHOW_RECENT_MATCHES && <HomeRecentMatches collapsedOnly />}

      {/* ─── 6. Modals ─── */}
      {modals}
      {beforeFooter}
      {!rankedDemoOpen && adSlot}
      <SiteFooter />
    </motion.div>
  );
}

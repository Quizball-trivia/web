'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Zap, X } from 'lucide-react';
import { AnimatedPointsCounter } from './AnimatedPointsCounter';
import { FLIGHT_TOTAL_MS } from './BarBattleFlightOverlay';
import { MatchHudAvatar, MatchHudIconButton } from './MatchHudPrimitives';
import { useLocale } from '@/contexts/LocaleContext';
import type { AvatarCustomization } from '@/types/game';

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: '0',
  lineHeight: 1,
} as const;

interface PossessionHUDProps {
  playerGoals: number;
  opponentGoals: number;
  playerPoints?: number;
  opponentPoints?: number;
  /** Replaces the points under each score (e.g. attacks left in the zone-match prototype). */
  renderPoints?: (side: 'player' | 'opponent') => ReactNode;
  /** Replaces the half label over the clock, on every screen size (e.g. the round in the zone-match prototype). */
  centerLabel?: string;
  /** Replaces each side's tier-shield avatar (e.g. Quiz Match's full-body seat cards). */
  renderAvatar?: (side: 'player' | 'opponent') => ReactNode;
  playerName: string;
  opponentName: string;
  playerAvatarUrl: string;
  opponentAvatarUrl: string;
  playerAvatarCustomization?: AvatarCustomization | null;
  opponentAvatarCustomization?: AvatarCustomization | null;
  playerRankPoints?: number | null;
  opponentRankPoints?: number | null;
  timeRemaining: number | null;
  /** No clock running: leave the pill out instead of the "··" placeholder. */
  hideIdleTimer?: boolean;
  half: 1 | 2;
  questionInHalf: number;
  zone: string;
  zoneColor: string;
  onQuit?: () => void;
  opponentAnswered?: boolean;
  opponentAnsweredCorrectly?: boolean | null;
  /** True when the player currently holds the 2× speed streak. */
  speedStreakMine?: boolean;
  /** True when the opponent currently holds the 2× speed streak. */
  speedStreakOpponent?: boolean;
}

export function PossessionHUD({
  playerGoals,
  opponentGoals,
  playerPoints = 0,
  opponentPoints = 0,
  renderPoints,
  centerLabel,
  renderAvatar,
  playerName,
  opponentName,
  playerAvatarCustomization = null,
  opponentAvatarCustomization = null,
  playerRankPoints = null,
  opponentRankPoints = null,
  timeRemaining,
  hideIdleTimer = false,
  half,
  onQuit,
  speedStreakMine = false,
  speedStreakOpponent = false,
}: PossessionHUDProps) {
  const { t } = useLocale();
  const showTimer = timeRemaining !== null;
  const timerLabel = showTimer
    ? (timeRemaining! >= 10 ? `${timeRemaining}` : `0${timeRemaining}`)
    : '\u00B7\u00B7';

  return (
    <div className="relative w-full mb-3 px-3">
      {/* Quit button — anchored in the match header so it scrolls away with the HUD. */}
      {onQuit && (
        <MatchHudIconButton
          onClick={onQuit}
          // Pinned to the screen (fixed) with the SAME top offsets as the mute
          // button in RealtimePossessionMatchScreen, so the two top-corner HUD
          // buttons stay vertically aligned on every screen. (Previously this
          // was `absolute` relative to the vertically-centered HUD row, so it
          // sat lower than the screen-pinned mute button.)
          className="fixed right-[calc(env(safe-area-inset-right)+0.75rem)] top-[calc(env(safe-area-inset-top)+0.25rem)] z-[70] sm:right-[calc(env(safe-area-inset-right)+0.5rem)] sm:top-[calc(env(safe-area-inset-top)+0.5rem)] lg:right-[calc(env(safe-area-inset-right)+1rem)] lg:top-[calc(env(safe-area-inset-top)+1rem)]"
          title={t('possession.leaveMatch')}
          aria-label={t('possession.leaveMatch')}
        >
          <X className="size-5" />
        </MatchHudIconButton>
      )}

      <div className="flex items-center justify-between gap-1 px-12 sm:gap-3 sm:px-3">
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-3">
          {renderAvatar ? <div className="shrink-0" data-hud-figure="player" data-score-beside>{renderAvatar('player')}</div> : <MatchHudAvatar customization={playerAvatarCustomization} side="player" rankPoints={playerRankPoints} />}
          <div className="min-w-0">
            <div className="hidden truncate text-xs font-bold text-white/85 sm:block">{playerName}</div>
            <div className="flex items-center gap-2 sm:gap-2.5">
              <div className="text-2xl font-black leading-6 tabular-nums text-white sm:text-3xl sm:leading-7">
                <motion.span
                  key={`p-${playerGoals}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {playerGoals}
                </motion.span>
              </div>
              <SpeedStreakBadge active={speedStreakMine} side="player" />
            </div>
            {renderPoints ? (
              renderPoints('player')
            ) : (
              <>
                <div className="hidden sm:block">
                  <AnimatedPointsCounter value={playerPoints} accentClassName="text-brand-yellow" />
                </div>
                <div className="text-[8px] font-black uppercase leading-none tracking-[0.08em] text-white/45 sm:hidden">
                  {playerPoints} {t('possession.pointsLabel')}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex min-w-[52px] shrink-0 flex-col items-center justify-center sm:min-w-[104px]">
          {centerLabel ? (
            <div className="mb-1 whitespace-nowrap text-[9px] font-black uppercase tracking-[0.08em] text-white/70 sm:text-[10px] sm:tracking-[0.18em]">
              {centerLabel}
            </div>
          ) : (
            <div className="mb-1 hidden text-[10px] font-black uppercase tracking-[0.18em] text-white/45 sm:block">
              {half === 1 ? t('possession.firstHalf') : t('possession.secondHalf')}
            </div>
          )}
          <div
            className={`flex h-9 min-w-[52px] items-center justify-center rounded-[16px] bg-brand-blue px-2 text-white tabular-nums sm:h-[44px] sm:min-w-[78px] sm:px-4 ${!showTimer && hideIdleTimer ? 'invisible' : ''}`}
            style={{ ...poppins, fontSize: 'clamp(16px, 2vw, 24px)' }}
          >
            {timerLabel}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-end gap-1 sm:gap-3">
          <div className="min-w-0 text-right">
            <div className="ml-auto hidden truncate text-xs font-bold text-white/85 sm:block">{opponentName}</div>
            <div className="flex items-center justify-end gap-2 sm:gap-2.5">
              <SpeedStreakBadge active={speedStreakOpponent} side="opponent" />
              <div className="text-2xl font-black leading-6 tabular-nums text-white sm:text-3xl sm:leading-7">
                <motion.span
                  key={`o-${opponentGoals}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {opponentGoals}
                </motion.span>
              </div>
            </div>
            {renderPoints ? (
              renderPoints('opponent')
            ) : (
              <>
                <div className="hidden sm:block">
                  <AnimatedPointsCounter
                    value={opponentPoints}
                    align="right"
                    accentClassName="text-brand-red-soft"
                  />
                </div>
                <div className="text-[8px] font-black uppercase leading-none tracking-[0.08em] text-white/45 sm:hidden">
                  {opponentPoints} {t('possession.pointsLabel')}
                </div>
              </>
            )}
          </div>
          {renderAvatar ? <div className="shrink-0" data-hud-figure="opponent" data-score-beside>{renderAvatar('opponent')}</div> : <MatchHudAvatar customization={opponentAvatarCustomization} side="opponent" flipped rankPoints={opponentRankPoints} />}
        </div>
      </div>
    </div>
  );
}

/**
 * 2× speed-streak badge — shown beside a score while the streak is active.
 * `data-speed-streak-badge` anchors the score flight detour where +N doubles.
 */
// Time for the incoming "2×" flight token to travel from the answer source to
// this slot. Derived from the overlay's own flight duration so the two can't
// drift (single source of truth).
const SPEED_STREAK_FLIGHT_MS = FLIGHT_TOTAL_MS;

function SpeedStreakBadge({ active, side }: { active: boolean; side: 'player' | 'opponent' }) {
  // Reveal the sticky badge only after the flying 2× token has had time to
  // arrive (so it doesn't sit here while the token is still mid-air).
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    if (!active) {
      queueMicrotask(() => setLanded(false));
      return;
    }
    const timer = setTimeout(() => setLanded(true), SPEED_STREAK_FLIGHT_MS);
    return () => clearTimeout(timer);
  }, [active]);

  const show = active && landed;
  const dropDistance = 720;

  // The wrapper + AnimatePresence stay mounted across the whole streak (and
  // beyond) so the badge's EXIT animation can run when the streak breaks —
  // if we unmounted the wrapper on `!active`, the badge would just vanish.
  // While shown, an invisible spacer reserves the badge's box so the
  // flight-target anchor sits at the true badge center (no landing jump).
  return (
    <div className="relative z-[120] inline-flex items-center justify-center overflow-visible">
      {/* Spacer reserves the badge-sized box for the WHOLE active streak — not
          just after reveal — so the flight target (data-speed-streak-slot) is
          measured at the true badge center while the token is still in flight
          (otherwise it centers on a zero-size box and the landing jumps). */}
      {active && (
        <div aria-hidden className="invisible inline-flex w-max items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-1 sm:gap-1.5 sm:px-3 sm:py-1.5">
          <Zap className="size-4 sm:size-5" />
          <span className="font-poppins text-lg font-black leading-none sm:text-2xl">2×</span>
        </div>
      )}
      {/* center-of-badge anchor — the flight token lands here */}
      <span
        data-speed-streak-slot={side}
        className="pointer-events-none absolute left-1/2 top-1/2 size-px -translate-x-1/2 -translate-y-1/2"
      />
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 0, rotate: 0 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
            // Lose the streak: the badge unsticks and drops away under gravity
            // (mirrors the failed/zero-point flight fall), tilting as it falls.
            exit={{
              opacity: [1, 1, 0],
              y: [0, -12, dropDistance],
              rotate: [0, -8, 22],
              scale: [1, 1.05, 0.8],
              transition: { duration: 1.05, times: [0, 0.12, 1], ease: [0.45, 0, 0.9, 1] },
            }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
            className="absolute inset-0 z-[120] flex items-center justify-center"
          >
            <div
              data-speed-streak-badge={side}
              className="inline-flex w-max items-center gap-1 whitespace-nowrap rounded-xl bg-brand-yellow px-2.5 py-1 shadow-[0_3px_10px_rgba(0,0,0,0.35)] sm:gap-1.5 sm:px-3 sm:py-1.5"
            >
              <Zap className="size-4 fill-black text-black sm:size-5" />
              <span className="font-poppins text-lg font-black leading-none text-black sm:text-2xl">2×</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

'use client';

/**
 * Desktop standings sidebar for the realtime party quiz screen
 * (`lg:` and up). Renders one row per player with the rank pill,
 * avatar, name+crown, live points, delta flash, status dot, and the
 * outside-the-card "YOU" pill for self.
 *
 * Each row's avatar exposes the `data-party-score-anchor` /
 * `data-party-score-anchor-placement="desktop"` markers consumed by
 * `usePartyScoreFlights` to land flights on the right element.
 */

import { AnimatePresence, motion } from 'motion/react';
import { Crown } from 'lucide-react';

import { AvatarDisplay } from '@/components/AvatarDisplay';
import { SeatFlairAvatar, SeatFlairTitle } from '@/features/flair/SeatFlair';
import { cn } from '@/lib/utils';
import { useLocale } from '@/contexts/LocaleContext';

import type { PartyStandingViewModel } from './partyQuizScreen.types';
import { getRankStyle, getStandingDotStatus, type RankPalette } from './partyQuizScreen.helpers';

interface PartyQuizStandingsSidebarProps {
  standings: PartyStandingViewModel[];
  roundResolved: boolean;
  showOptions: boolean;
  /** 'medals': gold / silver / bronze for the top three (other games reusing these standings). */
  palette?: RankPalette;
}

export function PartyQuizStandingsSidebar({
  standings,
  roundResolved,
  showOptions,
  palette = 'medals',
}: PartyQuizStandingsSidebarProps) {
  const { t } = useLocale();

  return (
    <div className="hidden lg:block">
      <div className="text-[10px] font-fun font-black uppercase tracking-[0.26em] text-white/45 px-1 mb-2">
        {t('partyResults.standings')}
      </div>
      <div className="space-y-1.5">
        {standings.map((player) => {
          const isDropped = player.status === 'dropped';
          const dotStatus = isDropped
            ? 'idle'
            : getStandingDotStatus({
                roundResolved,
                answered: player.answered,
                showOptions,
              });
          const rankStyle = getRankStyle(player.rank, palette);
          return (
            <motion.div
              key={player.userId}
              layout
              layoutId={`standing-${player.userId}`}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="flex items-center gap-2"
            >
              <div
                className={cn(
                  'relative flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors border-2',
                  rankStyle.border,
                  isDropped && 'opacity-60 grayscale',
                  player.isSelf ? rankStyle.tint : 'bg-transparent',
                )}
                style={player.isSelf ? { boxShadow: rankStyle.selfGlow } : undefined}
              >
                {/* Rank pill */}
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-base font-black tabular-nums text-white',
                    rankStyle.pillBg,
                  )}
                  style={{ boxShadow: rankStyle.glow }}
                >
                  {player.rank}
                </span>

                {/* Avatar */}
                <div
                  className="shrink-0"
                  data-party-score-anchor={player.userId}
                  data-party-score-anchor-placement="desktop"
                >
                  <SeatFlairAvatar
                    customization={player.avatarCustomization ?? { base: player.avatarUrl ?? undefined }}
                    flair={player.flair}
                    width={34}
                    fallback={
                      <AvatarDisplay
                        customization={player.avatarCustomization ?? { base: player.avatarUrl ?? undefined }}
                        size="sm"
                        shape="circle"
                        className="bg-transparent"
                      />
                    }
                  />
                </div>

                {/* Name + leader crown */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-base font-bold text-white">{player.username}</span>
                    {player.isLeader && <Crown className="size-4 shrink-0 text-brand-yellow-deep" />}
                    {isDropped && (
                      <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-[0.08em] text-white/70">
                        {player.statusLabel ?? t('partyResults.dropped')}
                      </span>
                    )}
                  </div>
                  <SeatFlairTitle flair={player.flair} className="mt-0.5" />
                </div>

                {/* Points */}
                <span className="text-base font-black tabular-nums text-white shrink-0">
                  {player.totalPoints}
                </span>

                {/* Delta flash */}
                <AnimatePresence mode="wait">
                  {player.roundDelta != null && player.roundDelta > 0 && (
                    <motion.span
                      key={`delta-${player.userId}-${player.totalPoints}`}
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 4 }}
                      transition={{ duration: 0.25 }}
                      className="text-sm font-black text-brand-green-light shrink-0"
                    >
                      +{player.roundDelta}
                    </motion.span>
                  )}
                </AnimatePresence>

                {/* Status dot */}
                <span
                  className={cn(
                    'size-3 rounded-full shrink-0',
                    dotStatus === 'correct' && 'bg-brand-green-light',
                    dotStatus === 'answering' && 'bg-brand-cyan animate-pulse',
                    dotStatus === 'resolved' && 'bg-brand-purple animate-pulse',
                    dotStatus === 'idle' && 'bg-white/20',
                  )}
                />

                {/* "YOU" badge — a small tilted orange tab pinned onto the
                    card's right edge, echoing the tilted name badges in the
                    possession game instead of a separate floating pill. */}
                {player.isSelf && (
                  <span
                    className="pointer-events-none absolute -right-2 -top-2 -rotate-[8deg] rounded-lg bg-brand-orange px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-white"
                    style={{ boxShadow: '0 1.76px 6.334px 1.32px rgba(255,150,0,0.4)' }}
                  >
                    {t('common.you')}
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

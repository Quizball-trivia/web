'use client';

import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, ChevronUp, ClipboardList, Equal, Scale, Shield, Swords } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { tacticEdge } from '../logic';
import type { Auction2Fixture, Auction2Seat, Auction2Tactic } from '../types';
import { tacticLabel } from './Auction2SetupScreens';

type Translate = ReturnType<typeof useLocale>['t'];

const ICON: Record<Auction2Tactic, typeof Scale> = { balanced: Scale, counter: Shield, aggressive: Swords, manager: ClipboardList };

export function TacticIcon({ tactic, className }: { tactic: Auction2Tactic; className?: string }) {
  const Icon = ICON[tactic] ?? Scale;
  return <Icon className={className} aria-hidden="true" />;
}

/** Said over a goal the tactic made. (A manager's own style beats nothing, so it is never the reason.) */
export const tacticWorked = (t: Translate, tactic: Auction2Tactic): string => t(tactic === 'counter' ? 'auction2.workedCounter' : tactic === 'aggressive' ? 'auction2.workedAggressive' : 'auction2.workedBalanced');

export interface SideTactic {
  seat: Auction2Seat | null; tactic: Auction2Tactic; color: string; self: boolean;
  /** He changed it at half-time. */
  changed?: boolean;
}
export type MatchTactics = [home: SideTactic, away: SideTactic];

/** Who chose better, and why, in two short lines. */
function edgeLines(t: Translate, sides: MatchTactics): { edge: 0 | 1 | null; title: string; why: string } {
  const [home, away] = sides;
  const label = (side: SideTactic) => tacticLabel(t, side.tactic, side.seat?.manager);
  const edge = tacticEdge(home.tactic, away.tactic);
  if (edge !== null) {
    const winner = sides[edge], loser = sides[1 - edge];
    return {
      edge,
      title: winner.self ? t('auction2.edgeYou') : t('auction2.edgeOther', { name: winner.seat?.displayName ?? '' }),
      why: t('auction2.edgeWhy', { winner: label(winner), loser: label(loser) }),
    };
  }
  return {
    edge: null,
    title: t('auction2.edgeNone'),
    why: home.tactic === 'manager' || away.tactic === 'manager' ? t('auction2.edgeManager') : t('auction2.edgeSame', { tactic: label(home) }),
  };
}

/** Over the pitch while the teams line up: what each manager chose, and whose choice beats the other's. */
export function KickoffTactics({ sides, quick = false, secondHalf = false }: {
  sides: MatchTactics;
  /** Seen before: everything comes up sooner, for a shorter card. */
  quick?: boolean;
  secondHalf?: boolean;
}) {
  const { t } = useLocale();
  const { edge, title, why } = edgeLines(t, sides);
  const mine = edge !== null && sides[edge].self;
  // Green when it helps me (or when I only watch), red when it is against me.
  const against = edge !== null && !mine && sides[1 - edge].self;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-black/65 p-3 sm:gap-4"
      style={poppins}
      role="status"
    >
      {secondHalf && <p className="text-base leading-none text-white sm:text-2xl">{t('auction2.secondHalf')}</p>}
      <div className="flex w-full max-w-md items-stretch justify-center gap-2 sm:gap-3">
        {sides.map((side, index) => {
          const Icon = ICON[side.tactic];
          const wins = edge === index;
          return (
            <motion.div
              key={side.seat?.seatId ?? index}
              initial={{ x: index === 0 ? -60 : 60, opacity: 0 }}
              animate={{ x: 0, opacity: 1, scale: wins ? [1, 1, 1.07, 1.03] : 1 }}
              transition={{ duration: quick ? 0.22 : 0.35, scale: { times: [0, 0.55, 0.8, 1], duration: quick ? 0.7 : 1.3 } }}
              className={`relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl border-[3px] bg-black px-2 pb-2.5 pt-5 text-center sm:gap-1.5 sm:pb-4 sm:pt-6 ${wins ? 'border-brand-green' : 'border-line'}`}
            >
              <span className="flex max-w-full items-center gap-1.5 text-xs text-white/70 sm:text-sm">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: side.color }} aria-hidden="true" />
                <span className={`truncate ${side.self ? 'text-brand-yellow' : ''}`}>{side.seat?.displayName ?? ''}</span>
              </span>
              <Icon className={`size-7 sm:size-10 ${wins ? 'text-brand-green' : 'text-white'}`} aria-hidden="true" />
              <span className="max-w-full text-balance text-sm leading-tight text-white sm:text-xl">{tacticLabel(t, side.tactic, side.seat?.manager)}</span>
              {side.changed && <span className="rounded-md bg-brand-yellow px-1.5 text-xs leading-5 text-black">{t('auction2.tacticChanged')}</span>}
              {wins && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: quick ? 0.35 : 0.8, type: 'spring', stiffness: 380, damping: 16 }}
                  className="absolute -top-3 flex size-7 items-center justify-center rounded-full border-2 border-black bg-brand-green text-black"
                  aria-hidden="true"
                >
                  <ChevronUp className="size-5" strokeWidth={4} />
                </motion.span>
              )}
            </motion.div>
          );
        })}
      </div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: quick ? 0.3 : 0.75 }} className="max-w-full text-center">
        <p className={`inline-block rounded-xl px-4 py-1 text-base leading-tight text-black sm:text-xl ${edge === null ? 'bg-white' : against ? 'bg-brand-red-soft' : 'bg-brand-green'}`}>{title}</p>
        <p className="mt-1 text-xs text-white sm:text-sm">{why}</p>
      </motion.div>
    </motion.div>
  );
}

/**
 * The same thing under the score for the rest of the match: one bar, each manager's half under his own name, and a mark
 * in the middle that points at the better choice. (Names wrap rather than being cut: a cut line also loses its descenders.)
 */
export function TacticsStrip({ sides }: { sides: MatchTactics }) {
  const { t } = useLocale();
  const { edge, title, why } = edgeLines(t, sides);
  const Mark = edge === null ? Equal : edge === 0 ? ChevronLeft : ChevronRight;
  return (
    <div className="@container mx-auto mt-2.5 w-full max-w-2xl" style={poppins} data-tactics-bar={edge === null ? 'level' : edge === 0 ? 'home' : 'away'}>
      <div className="relative grid grid-cols-2 gap-1">
        {sides.map((side, index) => {
          const Icon = ICON[side.tactic] ?? Scale;
          const label = tacticLabel(t, side.tactic, side.seat?.manager);
          // (One long word has nowhere to wrap: it is set smaller, so it is never broken in two.)
          const long = label.split(/[\s-]/).some((word) => word.length > 11);
          return (
            <span
              key={side.seat?.seatId ?? index}
              className={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-x-2 gap-y-0.5 py-1.5 @xs:flex-row @xl:min-h-12 @xl:gap-x-2.5 ${index === 0 ? 'rounded-s-xl pe-5 ps-2' : 'rounded-e-xl pe-2 ps-5'} ${edge === index ? 'bg-brand-green text-black' : 'bg-line/50 text-white'}`}
            >
              <Icon className="size-5 shrink-0 @xl:size-6" aria-hidden="true" />
              <span className={`max-w-full min-w-0 text-balance break-words text-center leading-tight @xl:text-base @xl:leading-tight ${long ? 'text-xs' : 'text-sm'}`}>{label}</span>
            </span>
          );
        })}
        <span className={`absolute left-1/2 top-1/2 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-black ${edge === null ? 'bg-line text-white' : 'bg-white text-black'}`} aria-hidden="true">
          {/* (The site mirrors chevrons by itself where the page runs right to left.) */}
          <Mark className="size-4" strokeWidth={3.5} />
        </span>
      </div>
      <p className="mt-1.5 text-balance text-center text-xs leading-normal text-white/70 sm:text-sm sm:leading-normal">{edge === null ? title : why}</p>
    </div>
  );
}

/** Two numbers that keep their order in a right-to-left line. */
const scoreText = (first: number, second: number) => `\u2066${first}–${second}\u2069`;

/** What the tactics did in this match, in one line at full time: the change at half-time first, then the goals one of them made. */
export function fullTimeLine(t: Translate, fixture: Auction2Fixture, home: Auction2Seat | null, away: Auction2Seat | null, selfSeatId: string | null): string | null {
  const first = fixture.tactics;
  if (!first) return null;
  const second = fixture.secondHalfTactics ?? first;
  const mine = selfSeatId === fixture.homeSeatId ? 'home' : selfSeatId === fixture.awaySeatId ? 'away' : null;
  if (mine && fixture.atBreak && first[mine] !== second[mine]) {
    const after = { home: fixture.homeGoals - fixture.atBreak.home, away: fixture.awayGoals - fixture.atBreak.away };
    const theirs = mine === 'home' ? 'away' : 'home';
    if (after[mine] !== after[theirs]) return t(after[mine] > after[theirs] ? 'auction2.ftChangeWorked' : 'auction2.ftChangeFailed', { score: scoreText(after[mine], after[theirs]) });
  }
  const made = (seatId: string) => (fixture.events ?? []).filter((event) => event.type === 'goal' && !event.ownGoal && event.tactic && event.seatId === seatId);
  const goals = { home: made(fixture.homeSeatId), away: made(fixture.awaySeatId) };
  const best = mine && goals[mine].length > 0 && goals[mine].length >= goals[mine === 'home' ? 'away' : 'home'].length ? mine : goals.home.length >= goals.away.length ? 'home' : 'away';
  if (goals[best].length > 0) {
    const seat = best === 'home' ? home : away;
    // (He may have scored from one tactic before the break and from another after it: the one that made more is named, with its own goals.)
    const of = (tactic?: Auction2Tactic) => goals[best].filter((event) => event.tactic === tactic).length;
    const tactic = goals[best].reduce((top, event) => (of(event.tactic) > of(top) ? event.tactic : top), goals[best][0].tactic)!;
    const values = { tactic: tacticLabel(t, tactic, seat?.manager), count: of(tactic), name: seat?.displayName ?? '' };
    return t(best === mine ? 'auction2.ftTacticMine' : mine ? 'auction2.ftTacticAgainst' : 'auction2.ftTacticOther', values);
  }
  const { edge, title } = edgeLines(t, [
    { seat: home, tactic: second.home, color: '', self: mine === 'home' },
    { seat: away, tactic: second.away, color: '', self: mine === 'away' },
  ]);
  return edge === null ? title : t(sideIsMine(edge, mine) ? 'auction2.ftEdgeMine' : 'auction2.ftEdgeOther', { name: (edge === 0 ? home : away)?.displayName ?? '' });
}
const sideIsMine = (edge: 0 | 1, mine: 'home' | 'away' | null) => (edge === 0 ? mine === 'home' : mine === 'away');

export function FullTimeLine({ fixture, home, away, selfSeatId }: { fixture: Auction2Fixture; home: Auction2Seat | null; away: Auction2Seat | null; selfSeatId: string | null }) {
  const { t } = useLocale();
  const line = fullTimeLine(t, fixture, home, away, selfSeatId);
  return line ? <p className="flex max-w-full items-center justify-center gap-1.5 text-balance text-xs leading-tight text-white sm:text-base"><ClipboardList className="size-4 shrink-0 text-brand-yellow" aria-hidden="true" />{line}</p> : null;
}

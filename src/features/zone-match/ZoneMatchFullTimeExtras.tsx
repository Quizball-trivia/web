'use client';

/** Full time, under the two players: the moment that settled it, your best category, and what to play next. */

import { motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import { cn } from '@/lib/utils';
import { CategoryMark } from './ZoneMatchCategories';
import { fill } from './zoneMatch.copy';
import type { Category, MatchState } from './zoneMatch.machine';
import { decisiveGoal, type GoalMoment } from './zoneMatch.replay';
import { useSoundOn } from './useZoneSounds';
import { useZoneCopy } from './useZoneCopy';
import { useZoneRematch } from './useZoneRematch';

/** The goal to remember: the one that won it, or in a match settled on penalties the one that took it there. */
export function keyMomentOf(goals: GoalMoment[], state: Pick<MatchState, 'score' | 'shootout'>, winner: DuelSide | null): GoalMoment | null {
  const last = goals[goals.length - 1];
  if (!last) return null;
  if (state.shootout) return last.score.player === state.score.player && last.score.opponent === state.score.opponent ? last : null;
  return decisiveGoal(goals, state.score, winner);
}

export interface BestCategory { category: Category; answered: number; correct: number }

export function FullTimeHighlights({ moment, best, opponentName }: { moment: GoalMoment | null; best: BestCategory | null; opponentName: string }) {
  const { c } = useZoneCopy();
  if (!moment && !best) return null;
  const f = c.stage.feed;
  const outcome = moment?.state.outcome;
  const stolen = outcome?.kind === 'goal' && outcome.stolen;
  const event = !moment ? '' : moment.scorer === 'player' ? (stolen ? f.stoleYou : f.scoredYou) : fill(stolen ? f.stoleThem : f.scoredThem, { name: opponentName });
  const category = moment?.state.roundCategory ?? null;
  const tile = 'flex min-w-0 flex-1 flex-col gap-2 rounded-2xl bg-raised p-3 text-left sm:p-4';
  return (
    <motion.div className="mx-auto flex w-full max-w-[498px] items-stretch gap-2 px-1 sm:gap-3 sm:px-0" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.3 }} data-zm-ft-highlights>
      {moment && (
        <div className={tile} data-zm-ft-key-moment={moment.scorer}>
          <span className="text-xs font-semibold text-white/70">{c.live.keyMoment}</span>
          <span className="flex items-center gap-2">
            <span className={cn('shrink-0 rounded-lg px-2 py-1 text-base font-bold tabular-nums', moment.scorer === 'player' ? 'bg-win text-play-ink' : 'bg-loss text-play-ink')} dir="ltr">{moment.score.player}–{moment.score.opponent}</span>
            <span className="min-w-0 text-sm font-bold leading-tight text-white [overflow-wrap:anywhere]">{event}</span>
          </span>
          {category && <span className="truncate text-xs font-semibold text-white/70">{category.name}</span>}
        </div>
      )}
      {best && (
        <div className={tile} data-zm-ft-best={best.category.id}>
          <span className="text-xs font-semibold text-white/70">{c.live.bestCategory}</span>
          <span className="flex items-center gap-2">
            <CategoryMark category={best.category} size={32} />
            <span className="min-w-0 text-sm font-bold leading-tight text-white [overflow-wrap:anywhere]">{best.category.name}</span>
          </span>
          <span className="text-xs font-semibold text-win">{fill(c.live.countOf, { n: best.correct, total: best.answered })}</span>
        </div>
      )}
    </motion.div>
  );
}

/** What next: the same rival again while they are still here (`rematchOf`: the match just played), or a new one. */
export function FullTimeActions({ rematchOf = null, ...props }: ActionsProps & { rematchOf?: string | null }) {
  if (rematchOf) return <WithRematch key={rematchOf} rematchOf={rematchOf} {...props} />;
  return (
    <div className="mx-auto w-full max-w-[498px]" data-zm-rematch="none">
      <Button size="lg" className="w-full" onClick={props.onPlayAgain} data-zm-play-again>{props.label}</Button>
    </div>
  );
}

interface ActionsProps { opponentName: string; label: string; onPlayAgain: () => void }

function WithRematch({ rematchOf, opponentName, label, onPlayAgain }: ActionsProps & { rematchOf: string }) {
  const { c } = useZoneCopy();
  const { state, ask, leave } = useZoneRematch(rematchOf);
  useSoundOn(state === 'asked' ? 'asked' : null, 'kickoffRivalIn');
  const offered = state === 'open' || state === 'asked' || state === 'waiting' || state === 'matched';
  const waiting = state === 'waiting' || state === 'matched';
  const note = state === 'asked' ? fill(c.live.rematchAsked, { name: opponentName }) : waiting ? fill(c.live.rematchWaiting, { name: opponentName }) : state === 'gone' ? fill(c.live.rematchGone, { name: opponentName }) : null;
  const again = () => { leave(); onPlayAgain(); };
  return (
    // While the rival can still be asked, it stays in reach however long the page: the offer does not last.
    <div className={cn('mx-auto flex w-full max-w-[498px] flex-col items-stretch gap-2', offered && 'sticky bottom-0 z-20 rounded-2xl bg-surface-page-alt/95 p-2')} data-zm-rematch={state}>
      {note && <p className={cn('text-center text-sm font-bold', state === 'asked' ? 'text-brand-yellow' : 'text-white/70')} aria-live="polite">{note}</p>}
      {offered && (
        <motion.div animate={state === 'asked' ? { scale: [1, 1.03, 1] } : { scale: 1 }} transition={state === 'asked' ? { duration: 0.8, repeat: Infinity } : { duration: 0.15 }}>
          <Button size="lg" className="w-full" onClick={ask} disabled={waiting} data-zm-rematch-ask>
            {waiting && <Loader2 className="animate-spin" aria-hidden />}
            {c.fullTime.rematch}
          </Button>
        </motion.div>
      )}
      <Button size={offered ? 'default' : 'lg'} variant={offered ? 'secondary' : 'default'} className="w-full" onClick={again} data-zm-play-again>{label}</Button>
    </div>
  );
}

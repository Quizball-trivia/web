'use client';

/** The old ranked's "+7" beside a player whose answer was right: the quicker the answer, the bigger the number. */

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { ArenaScoreSplash } from '@/components/game/ArenaScoreSplash';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import type { MatchState } from './zoneMatch.machine';
import { questionMs } from './zoneMatch.machine';
import { answerPoints } from './zoneMatch.shootout';

export interface PointsSplashAt {
  /** One splash per question and side. */
  key: string;
  points: number;
}

/**
 * What to splash beside `side` now: yours the moment your answer is confirmed right, the rival's when the answers are
 * shown. (A penalty's points already fly to the players by themselves.)
 */
export function pointsFor(state: MatchState, side: DuelSide): PointsSplashAt | null {
  const { mcq } = state;
  if (!mcq || state.shootout || mcq.answers[side] === null || mcq.answeredAt[side] === null) return null;
  const revealed = state.battleStep === 'mcqReveal' || state.battleStep === 'outcome';
  if (side === 'opponent' && !revealed) return null;
  const right = mcq.answers[side] === mcq.question.correctIndex || (side === 'player' && mcq.mine === 'correct');
  const points = answerPoints(right, mcq.answeredAt[side]! - mcq.startedAt, questionMs(mcq)) / 10;
  return points > 0 ? { key: `${mcq.key}-${mcq.question.id}`, points } : null;
}

/** From the middle of the body to the number (the right-9 / sm:right-14 below) and a little air at the screen's edge. */
const gap = () => (window.innerWidth < 640 ? 36 : 56) + 4;

/** Hidden until the owner decides on it (2026-12-22). */
const SHOWN: boolean = false;
export const pointsSplash = (state: MatchState, side: DuelSide): PointsSplashAt | null => (SHOWN ? pointsFor(state, side) : null);

/** Sits on the player's body anchor: the number pops out to their outer side. */
export function PointsSplash({ at, side }: { at: PointsSplashAt | null; side: 'left' | 'right' }) {
  // Only one arriving now: a screen that opens on an answer already in (a reconnect) stays quiet.
  const [seen, setSeen] = useState(at?.key ?? null);
  const [live, setLive] = useState<PointsSplashAt | null>(null);
  if (at && at.key !== seen) {
    setSeen(at.key);
    setLive(at);
  }
  const done = useCallback(() => setLive(null), []);
  const outer = useRef<HTMLDivElement>(null);
  const [inward, setInward] = useState(false);
  const key = live?.key;
  // A player at the edge of the screen has no room on the outer side: the number pops on the inner one.
  useLayoutEffect(() => {
    const body = outer.current?.parentElement?.getBoundingClientRect();
    const view = outer.current?.closest('[data-zm-3d]')?.getBoundingClientRect();
    if (!key || !body || !view) return;
    setInward((side === 'left' ? body.left - view.left : view.right - body.left) < outer.current!.offsetWidth + gap());
  }, [key, side]);
  const left = (side === 'left') !== inward;
  return (
    <div ref={outer} className={cn('absolute bottom-0', left ? 'right-9 sm:right-14' : 'left-9 sm:left-14')} data-zm-points={live?.points}>
      <ArenaScoreSplash key={key} show={live !== null} points={live?.points ?? null} side={left ? 'left' : 'right'} onComplete={done} />
    </div>
  );
}

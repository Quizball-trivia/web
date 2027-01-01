'use client';

/**
 * How both players look while a question is open: thinking, running out of time, or done: sure of it when the answer was
 * right, gutted when it was wrong. And on the other player's name, the moment they answer, how it went and how long it took.
 */

import { useMemo } from 'react';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import type { MatchState } from './zoneMatch.machine';
import type { PlayerMood } from './zoneMatch3d.moods';
import { useZoneCopy } from './useZoneCopy';
import { useZoneTime } from './zoneMatch.clock';
import { fill } from './zoneMatch.copy';
import { answerSeconds } from './zoneMatch.points';
import type { AnswerResult } from './zoneMatch.view';

const NERVOUS_MS = 3000;

/** A word on a player's name: that they are in, or how their answer went. */
export interface Said {
  text: string;
  tone: 'in' | 'right' | 'wrong';
}

export interface DuelLife {
  moods: Record<DuelSide, PlayerMood> | undefined;
  said: Partial<Record<DuelSide, Said | null>> | undefined;
}

export function useDuelLife(state: Pick<MatchState, 'battleStep' | 'mcq' | 'numeric'>, { now, opponentAnswered, opponentResult = null, opponentGuessed }: { now?: number; opponentAnswered: boolean; opponentResult?: AnswerResult | null; opponentGuessed: boolean }): DuelLife {
  const { c } = useZoneCopy();
  const mcq = state.battleStep === 'mcq' ? state.mcq : null;
  const numeric = state.battleStep === 'numeric' ? state.numeric : null;
  const deadline = mcq?.deadline ?? numeric?.deadline ?? null;
  const late = useZoneTime((t) => deadline !== null && deadline - t <= NERVOUS_MS, now);
  const you = mcq ? mcq.answers.player !== null : !!numeric && numeric.guesses.player.value !== null;
  const them = mcq ? opponentAnswered || opponentResult !== null || mcq.answers.opponent !== null : !!numeric && (opponentGuessed || numeric.guesses.opponent.value !== null);
  const open = deadline !== null;
  const { answered } = c.live;
  const { secondsShort } = c.common;
  // Only while the multiple choice is open: a guess has no right or wrong yet.
  const mine = mcq?.mine ?? null;
  const theirs = mcq && opponentResult ? (opponentResult.right ? 'right' : 'wrong') : null;
  const took = mcq && opponentResult ? answerSeconds(opponentResult.ms) : null;
  return useMemo(() => {
    if (!open) return { moods: undefined, said: undefined };
    const mood = (done: boolean, wrong: boolean): PlayerMood => (done ? (wrong ? 'gutted' : 'sure') : late ? 'nervous' : 'think');
    const said: Said | null = theirs && took !== null ? { text: fill(secondsShort, { s: took }), tone: theirs } : them ? { text: answered, tone: 'in' } : null;
    return { moods: { player: mood(you, mine === 'wrong'), opponent: mood(them, theirs === 'wrong') }, said: { opponent: said } };
  }, [open, late, you, them, mine, theirs, took, answered, secondsShort]);
}

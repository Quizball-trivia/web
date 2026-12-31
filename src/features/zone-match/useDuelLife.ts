'use client';

/**
 * How both players look while a question is open: thinking, done or running out of time, and "Answered" on the other
 * player's name the moment they are. Never whether anybody is right.
 */

import { useMemo } from 'react';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import type { MatchState } from './zoneMatch.machine';
import type { PlayerMood } from './zoneMatch3d.moods';
import { useZoneCopy } from './useZoneCopy';
import { useZoneTime } from './zoneMatch.clock';

const NERVOUS_MS = 3000;

export interface DuelLife {
  moods: Record<DuelSide, PlayerMood> | undefined;
  said: Partial<Record<DuelSide, string | null>> | undefined;
}

export function useDuelLife(state: Pick<MatchState, 'battleStep' | 'mcq' | 'numeric'>, { now, opponentAnswered, opponentGuessed }: { now?: number; opponentAnswered: boolean; opponentGuessed: boolean }): DuelLife {
  const { c } = useZoneCopy();
  const mcq = state.battleStep === 'mcq' ? state.mcq : null;
  const numeric = state.battleStep === 'numeric' ? state.numeric : null;
  const deadline = mcq?.deadline ?? numeric?.deadline ?? null;
  const late = useZoneTime((t) => deadline !== null && deadline - t <= NERVOUS_MS, now);
  const you = mcq ? mcq.answers.player !== null : !!numeric && numeric.guesses.player.value !== null;
  const them = mcq ? opponentAnswered || mcq.answers.opponent !== null : !!numeric && (opponentGuessed || numeric.guesses.opponent.value !== null);
  const open = deadline !== null;
  const { answered } = c.live;
  return useMemo(() => {
    if (!open) return { moods: undefined, said: undefined };
    const mood = (done: boolean): PlayerMood => (done ? 'sure' : late ? 'nervous' : 'think');
    return { moods: { player: mood(you), opponent: mood(them) }, said: { opponent: them ? answered : null } };
  }, [open, late, you, them, answered]);
}

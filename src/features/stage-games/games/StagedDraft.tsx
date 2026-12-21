'use client';

/**
 * Football Draft on the stage: the real draft screens and engine (the playground's DraftSim, invented universe). Each
 * signing is a hop; the locked XI walks out and lines up beside its manager; the season ticker runs on the stadium
 * scoreboard; your goals are strikes with your ball, goals against a groan; a title is the trophy lift with your
 * tifo and celebration. The duel version plays the two XIs' match the same way.
 */

import { useCallback } from 'react';
import { DraftSim, type DraftMoment, type DraftSimConfig } from '@/features/playground/DraftSim';
import type { StageGameProps } from '../types';

const BASE: DraftSimConfig = { data: 'invented', mode: 'daily', seats: 1, variant: 'budget', leagueId: 'sol', era: 'all', formation: '4-3-3', botSkill: 0.7, speed: 1, coins: 120, intro: false, seed: 'stage' };
const noop = () => undefined;

function useDraftCue({ cue }: Pick<StageGameProps, 'cue'>, duel: boolean) {
  return useCallback(
    (m: DraftMoment) => {
      if (m.kind === 'pick') cue.onCorrect(m.seat);
      else if (m.kind === 'xi') for (let i = 0; i < m.seats; i += 1) cue.onLineup(i);
      else if (m.kind === 'kickoff') cue.setBoard('Kick-off');
      else if (m.kind === 'goal') {
        if (m.mine) cue.onScore(0);
        else if (duel) cue.onScore(1);
        else cue.onMiss(0);
      } else if (m.kind === 'table') cue.setBoard(m.played ? `MD ${m.played} · ${m.w}-${m.d}-${m.l} · ${m.points} pts` : 'Kick-off');
      else if (m.kind === 'result') {
        if (m.winner === null) {
          cue.onMiss(0);
          return;
        }
        if (m.title || duel) cue.setProp(m.winner, 'trophy');
        cue.onWin(m.winner);
      }
    },
    [cue, duel],
  );
}

export function StagedDraft(props: StageGameProps) {
  const onMoment = useDraftCue(props, false);
  return <DraftSim config={BASE} locale={props.locale} log={noop} onMoment={onMoment} clear />;
}

export function StagedDraftDuel(props: StageGameProps) {
  const onMoment = useDraftCue(props, true);
  return <DraftSim config={{ ...BASE, mode: 'duel', seats: 2, seed: 'stage-duel' }} locale={props.locale} log={noop} onMoment={onMoment} clear />;
}

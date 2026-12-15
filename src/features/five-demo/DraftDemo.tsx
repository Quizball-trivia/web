'use client';

/** Dev: a two-seat Football Draft on the show set against a scripted rival (the playground's engine and squads), no server. */

import { useEffect, useMemo, useState } from 'react';
import { activeSeat, botPick, finish, newDraft, pick, signAcademy, timeoutPick, type DraftState } from '@/features/draft/draft.engine';
import type { DraftRoomCommand, DraftRoomView } from '@/features/draft/draft.room';
import { draftScreens } from '@/features/draft/DraftRoom';
import { UNIVERSE, seatsFor } from '@/features/playground/DraftSim';
import { stageSnapshot, stubRoom } from '@/features/stage-games/games/StagedRoomGames';
import { RoomStage } from '@/features/wordgames/RoomStage';
import { Frame } from '@/features/wordgames/ui';
import { DEMO_NAMES, demoLooks, type DemoProps } from './demo';

const LEAGUE = UNIVERSE.leagues[0];
const PICK_MS = 15_000;
const fresh = () => newDraft(UNIVERSE, { mode: 'duel', variant: 'classic', leagueId: LEAGUE.id, era: 'all', formation: '4-3-3', seed: `five-${Math.random()}`, seats: seatsFor(2, 'You') });

function viewOf(s: DraftState, deadline: number): DraftRoomView {
  const over = s.phase !== 'picking';
  return {
    phase: over ? 'over' : 'picking', seats: 2, you: 0, round: s.round, turn: s.turn, activeSeat: over ? null : activeSeat(s), deadline, status: ['in', 'in'],
    variant: s.variant, era: s.era, formation: s.formation, budget: null, league: LEAGUE, spin: s.spin, taken: s.taken, feed: s.feed, picks: s.seats.map((x) => x.picks),
    seasons: null, tie: s.match ?? null, winner: s.match ? s.match.winner : null, lines: null,
  };
}

export function DraftDemo({ auto, tier, locale }: DemoProps) {
  const [s, setS] = useState(fresh);
  const [game, setGame] = useState(0);
  const turnKey = `${game}:${s.round}:${s.turn}:${s.phase}`;
  // The turn's deadline starts with the turn it belongs to.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- dev page: one deadline per turn
  const deadline = useMemo(() => Date.now() + PICK_MS, [turnKey]);
  useEffect(() => {
    if (s.phase === 'ready') { const id = window.setTimeout(() => setS((x) => finish(UNIVERSE, x)), 1_800); return () => window.clearTimeout(id); }
    if (s.phase !== 'picking') return;
    const bot = auto || activeSeat(s) !== 0;
    const id = window.setTimeout(() => setS((x) => (bot ? botPick(UNIVERSE, x, 0.8) : timeoutPick(UNIVERSE, x))), bot ? 1_900 : PICK_MS);
    return () => window.clearTimeout(id);
  }, [s, auto]);
  const room = useMemo(() => ({
    ...stubRoom<DraftRoomCommand>(),
    send: (c: DraftRoomCommand) => { setS((x) => (c.type === 'pick' ? pick(UNIVERSE, x, c.playerId, c.slotId) : signAcademy(UNIVERSE, x, c.slotId))); return true; },
  }), []);
  const looks = useMemo(() => demoLooks(), []);
  const view = useMemo(() => viewOf(s, deadline), [s, deadline]);
  const snapshot = useMemo(() => stageSnapshot('draft', DEMO_NAMES, looks, view), [looks, view]);
  const again = () => { setS(fresh()); setGame((g) => g + 1); };
  const { Board, Results, stage } = draftScreens;
  return (
    <RoomStage key={game} spec={stage!} snapshot={snapshot} view={view} wide locale={locale} tier={tier}>
      {view.tie ? <Results view={view} snapshot={snapshot} locale={locale} onRoom={again} onExit={again} /> : <Frame lang={locale} wide clear><Board view={view} snapshot={snapshot} room={room} locale={locale} error={null} /></Frame>}
    </RoomStage>
  );
}

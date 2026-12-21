'use client';

/** Dev: a Played for Both duel on the show set against a scripted rival, no server. */

import { useEffect, useMemo, useRef, useState } from 'react';
import { sharedPlayerScreens } from '@/features/shared-player/SharedPlayerRoom';
import type { SharedPlayerCommand, SharedPlayerResult, SharedPlayerView } from '@/features/shared-player/sharedPlayer.view';
import { stageSnapshot, stubRoom } from '@/features/stage-games/games/StagedRoomGames';
import type { ClubView } from '@/features/wordgames/ClubTile';
import { RoomStage } from '@/features/wordgames/RoomStage';
import { Frame } from '@/features/wordgames/ui';
import { DEMO_NAMES, demoLooks, inMs, sameName, type DemoProps } from './demo';

const club = (name: string): ClubView => ({ key: name.toLowerCase().replace(/ /g, '-'), name, crest: `club:${name}` });
const ROUNDS: { clubs: [ClubView, ClubView]; players: string[] }[] = [
  { clubs: [club('Arsenal'), club('Barcelona')], players: ['Thierry Henry', 'Cesc Fàbregas', 'Alexis Sánchez'] },
  { clubs: [club('Chelsea'), club('Real Madrid')], players: ['Eden Hazard', 'Thibaut Courtois', 'Claude Makélélé'] },
  { clubs: [club('Manchester United'), club('Juventus')], players: ['Cristiano Ronaldo', 'Paul Pogba', 'Carlos Tévez'] },
  { clubs: [club('Liverpool'), club('Barcelona')], players: ['Luis Suárez', 'Philippe Coutinho', 'Javier Mascherano'] },
  { clubs: [club('AC Milan'), club('Inter')], players: ['Andrea Pirlo', 'Zlatan Ibrahimović', 'Clarence Seedorf'] },
  { clubs: [club('Paris Saint-Germain'), club('Barcelona')], players: ['Neymar', 'Lionel Messi', 'Ronaldinho'] },
];
const TO_WIN = 3;
const COUNT_MS = 3_000;
const RACE_MS = 10_000;
const REVEAL_MS = 7_000;

const seatsWith = (scores: readonly number[]) => [0, 1].map((seat) => ({ seat, status: 'in' as const, answered: false, score: scores[seat] }));
const start = (round: number, scores: readonly number[], results: SharedPlayerResult[]): SharedPlayerView => ({
  phase: 'countdown', round, totalRounds: ROUNDS.length, format: 'duel', pointsToWin: TO_WIN, clubs: null, crests: [...new Set(ROUNDS.flatMap((r) => r.clubs.map((c) => c.crest)))],
  seats: seatsWith(scores), mySeat: 0, myAttempt: 0, myLockedUntil: null, myHit: null, myLast: null, reveal: null, results, standings: null, deadline: inMs(COUNT_MS),
});
function reveal(v: SharedPlayerView, winner: number | null, name: string | null): SharedPlayerView {
  const r = ROUNDS[v.round];
  const result: SharedPlayerResult = { round: v.round, clubs: r.clubs, winners: winner === null ? [] : [winner], answers: [0, 1].map((s) => (s === winner ? name : null)), gains: [0, 1].map((s) => Number(s === winner)), examples: r.players, total: r.players.length };
  return { ...v, phase: 'reveal', reveal: result, results: [...v.results, result], seats: v.seats.map((s) => ({ ...s, answered: s.seat === winner, score: s.score + result.gains[s.seat] })), deadline: inMs(REVEAL_MS) };
}
function onward(v: SharedPlayerView): SharedPlayerView {
  const scores = v.seats.map((s) => s.score);
  if (v.round + 1 < ROUNDS.length && Math.max(...scores) < TO_WIN) return start(v.round + 1, scores, v.results);
  return { ...v, phase: 'over', deadline: null, standings: scores.map((points, seat) => ({ seat, points, roundWins: points, place: points >= Math.max(...scores) ? 1 : 2 })) };
}

export function BothDemo({ auto, tier, locale }: DemoProps) {
  const [view, setView] = useState(() => start(0, [0, 0], []));
  const [game, setGame] = useState(0);
  const now = useRef(view);
  useEffect(() => { now.current = view; }, [view]);
  const plan = useRef({ round: -1, at: 0 });
  useEffect(() => {
    const id = window.setInterval(() => {
      const v = now.current;
      const t = Date.now();
      const done = Date.parse(v.deadline ?? '2100-01-01') <= t;
      let next = v;
      if (v.phase === 'countdown' && done) next = { ...v, phase: 'race', clubs: ROUNDS[v.round].clubs, deadline: inMs(RACE_MS) };
      else if (v.phase === 'race') {
        if (plan.current.round !== v.round) plan.current = { round: v.round, at: t + (auto ? 4_200 : 7_500) + Math.random() * 2_000 };
        // The rival knows two rounds in three; on autopilot you take the others.
        else if (t >= plan.current.at && v.round % 3 === 1) next = reveal(v, 1, ROUNDS[v.round].players[0]);
        else if (t >= plan.current.at && auto) next = reveal(v, 0, ROUNDS[v.round].players[0]);
        else if (t >= plan.current.at && v.round % 3 === 0) next = reveal(v, 1, ROUNDS[v.round].players[1]);
        else if (done) next = reveal(v, null, null);
      } else if (v.phase === 'reveal' && done) next = onward(v);
      if (next !== v) setView(next);
    }, 120);
    return () => window.clearInterval(id);
  }, [auto]);
  const room = useMemo(() => ({
    ...stubRoom<SharedPlayerCommand>(),
    send: (c: SharedPlayerCommand) => {
      setView((v) => {
        if (v.phase !== 'race') return v;
        const hit = ROUNDS[v.round].players.find((p) => sameName(c.text, p));
        return hit ? reveal(v, 0, hit) : { ...v, myAttempt: v.myAttempt + 1, myLast: { attempt: v.myAttempt, kind: 'wrong', text: c.text }, myLockedUntil: inMs(1_500) };
      });
      return true;
    },
  }), []);
  const looks = useMemo(() => demoLooks(), []);
  const snapshot = useMemo(() => stageSnapshot('shared_player', DEMO_NAMES, looks, view), [looks, view]);
  const again = () => { plan.current.round = -1; setView(start(0, [0, 0], [])); setGame((g) => g + 1); };
  const { Board, Results, stage } = sharedPlayerScreens;
  return (
    <RoomStage key={game} spec={stage!} snapshot={snapshot} view={view} wide={false} locale={locale} tier={tier}>
      {view.phase === 'over' ? <Results view={view} snapshot={snapshot} locale={locale} onRoom={again} onExit={again} /> : <Frame lang={locale} clear><Board view={view} snapshot={snapshot} room={room} locale={locale} error={null} /></Frame>}
    </RoomStage>
  );
}

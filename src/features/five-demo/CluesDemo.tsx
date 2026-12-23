'use client';

/** Dev: ranked Football Clues on the show set against a scripted rival, no server. */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { PistasDuelClue } from '@/features/duel/duel.views';
import { pistasRankedScreens, type PistasRankedCommand, type PistasRankedView } from '@/features/pistas/PistasRanked';
import { stageSnapshot, stubRoom } from '@/features/stage-games/games/StagedRoomGames';
import { RoomStage } from '@/features/wordgames/RoomStage';
import { Frame } from '@/features/wordgames/ui';
import { DEMO_NAMES, demoLooks, inMs, sameName, type DemoProps } from './demo';

const fact = (text: string): PistasDuelClue => ({ kind: 'fact', icon: null, text });
const QUIZ: { name: string; clues: PistasDuelClue[] }[] = [
  { name: 'Luka Modrić', clues: [{ kind: 'confed', icon: 'UEFA', text: 'Played for a European country' }, { kind: 'position', icon: 'MID', text: 'Midfielder' }, { kind: 'decade', icon: '1980', text: 'Born in the 1980s' }, fact('Started out at Dinamo Zagreb'), fact('Spent four seasons in London'), fact('Lost a World Cup final'), fact('Wore number 10 for Real Madrid'), fact('Won the Ballon d’Or in 2018'), fact('Captained Croatia'), fact('His first name is Luka')] },
  { name: 'Didier Drogba', clues: [{ kind: 'confed', icon: 'CAF', text: 'Played for an African country' }, { kind: 'position', icon: 'FWD', text: 'Forward' }, { kind: 'decade', icon: '1970', text: 'Born in the 1970s' }, fact('Played one season for Marseille'), fact('Played in Istanbul for Galatasaray'), fact('Won four Premier League titles'), fact('Scored in the 2012 Champions League final'), fact('Captained Ivory Coast'), fact('Wore number 11 for Chelsea'), fact('His first name is Didier')] },
  { name: 'Zlatan Ibrahimović', clues: [{ kind: 'confed', icon: 'UEFA', text: 'Played for a European country' }, { kind: 'position', icon: 'FWD', text: 'Forward' }, { kind: 'decade', icon: '1980', text: 'Born in the 1980s' }, fact('Started out at Malmö'), fact('Played for both Milan clubs'), fact('Scored four goals in one match against England'), fact('Won the league in four countries'), fact('Played for Paris Saint-Germain'), fact('Captained Sweden'), fact('His first name is Zlatan')] },
];
const CLUE_MS = 45_000;
/** Clues left after the first miss. */
const LAST_CHANCE = 3;
const REVEAL_MS = 5_000;

const start = (round: number, scores: [number, number], results: PistasRankedView['results'] = []): PistasRankedView => ({
  phase: 'clue', round, totalRounds: QUIZ.length, difficulty: 'easy', clue: 1, ceiling: 10, pointsInPlay: 10, clues: QUIZ[round].clues.slice(0, 1),
  seats: [0, 1].map(() => ({ locked: false, passed: false, wrong: null })), settled: null, results, scores, idle: [0, 0],
  seatStatus: ['in', 'in'], over: false, standings: null, deadline: inMs(CLUE_MS),
});
function nextClue(v: PistasRankedView): PistasRankedView {
  if (v.clue >= v.ceiling || v.seats.every((s) => s.locked)) return settle(v, null);
  return { ...v, clue: v.clue + 1, pointsInPlay: v.pointsInPlay - 1, clues: QUIZ[v.round].clues.slice(0, v.clue + 1), seats: v.seats.map((s) => ({ ...s, passed: false })), deadline: inMs(CLUE_MS) };
}
function settle(v: PistasRankedView, winner: 0 | 1 | null): PistasRankedView {
  const points = winner === null ? 0 : v.pointsInPlay;
  const scores: [number, number] = [v.scores[0] + (winner === 0 ? points : 0), v.scores[1] + (winner === 1 ? points : 0)];
  return { ...v, phase: 'reveal', scores, settled: { winner, clue: v.clue, points, answer: QUIZ[v.round].name }, results: [...v.results, { winner, clue: v.clue, points }], deadline: inMs(REVEAL_MS) };
}
function guess(v: PistasRankedView, seat: 0 | 1, text: string): PistasRankedView {
  if (v.phase !== 'clue' || v.seats[seat].locked) return v;
  if (sameName(text, QUIZ[v.round].name)) return settle(v, seat);
  const next = { ...v, ceiling: Math.min(v.ceiling, v.clue + LAST_CHANCE), seats: v.seats.map((s, i) => (i === seat ? { ...s, locked: true, wrong: text } : s)) };
  return next.seats.every((s) => s.locked) ? settle(next, null) : next;
}
function onward(v: PistasRankedView): PistasRankedView {
  if (v.round + 1 < QUIZ.length) return start(v.round + 1, v.scores, v.results);
  const [a, b] = v.scores;
  return { ...v, phase: 'over', over: true, deadline: null, standings: [0, 1].map((seat) => ({ seat, points: v.scores[seat], place: a === b ? 1 : (seat === 0) === a > b ? 1 : 2 })) };
}

export function CluesDemo({ auto, tier, locale }: DemoProps) {
  const [view, setView] = useState(() => start(0, [0, 0]));
  const [game, setGame] = useState(0);
  const now = useRef(view);
  useEffect(() => { now.current = view; }, [view]);
  const plan = useRef({ key: '', at: 0, seat: 1 as 0 | 1, right: true });
  useEffect(() => {
    const id = window.setInterval(() => {
      const v = now.current;
      const t = Date.now();
      let next = v;
      if (v.phase === 'clue') {
        // One seat answers a few clues in: in the second round the rival goes wrong first.
        const key = `${v.round}:${v.seats.map((s) => Number(s.locked)).join('')}`;
        if (plan.current.key !== key) plan.current = { key, at: t + (auto ? 8_000 : 26_000) + Math.random() * 3_000, seat: auto && (v.round === 0 || v.seats[1].locked) ? 0 : 1, right: v.round !== 1 || v.seats[1].locked };
        else if (t >= plan.current.at && !v.seats[plan.current.seat].locked) next = guess(v, plan.current.seat, plan.current.right ? QUIZ[v.round].name : 'Samuel Eto’o');
        if (next === v && (Date.parse(v.deadline!) <= t || (auto && Date.parse(v.deadline!) - t < CLUE_MS - 2_600))) next = nextClue(v);
      } else if (v.phase === 'reveal' && Date.parse(v.deadline!) <= t) next = onward(v);
      if (next !== v) setView(next);
    }, 150);
    return () => window.clearInterval(id);
  }, [auto]);
  const room = useMemo(() => ({
    ...stubRoom<PistasRankedCommand>(),
    send: (c: PistasRankedCommand) => {
      setView((v) => (c.type === 'guess' ? guess(v, 0, c.text) : nextClue(v)));
      return true;
    },
  }), []);
  const looks = useMemo(() => demoLooks(), []);
  const snapshot = useMemo(() => stageSnapshot('darts501', DEMO_NAMES, looks, view), [looks, view]);
  const again = () => { setView(start(0, [0, 0])); setGame((g) => g + 1); };
  const { Board, Results, stage } = pistasRankedScreens;
  return (
    <RoomStage key={game} spec={stage!} snapshot={snapshot} view={view} wide={false} locale={locale} tier={tier}>
      {view.over ? <Results view={view} snapshot={snapshot} locale={locale} onRoom={again} onExit={again} /> : <Frame lang={locale} clear><Board view={view} snapshot={snapshot} room={room} locale={locale} error={null} /></Frame>}
    </RoomStage>
  );
}

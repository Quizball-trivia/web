'use client';

/**
 * The room and duel games on the stage: each renders its real board with an invented fixture (the invented universe;
 * no real club, footballer or question). The online rooms' boards need a server snapshot and a room link, so a stub
 * of each stands in (nothing is sent anywhere). Played for Both, Name Chain, Word Party and What Minute are still
 * screens that step through a short script (the reel plays the same moments on the stage); Football Treble runs its
 * real engine, bots and all, and the stage follows what the board does.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MinutoDuelBoard } from '@/features/duel/MinutoDuelBoard';
import { duelCopy } from '@/features/duel/duel.copy';
import type { MinutoDuelView } from '@/features/duel/duel.views';
import { BoardScreen } from '@/features/football-board/BoardScreen';
import { botMove } from '@/features/football-board/board.bots';
import { act, BoardError, canAct, createGame, indexPack, lengthConfig, presentMs, STANDARD_RULES, tick, type Action, type BoardEvent, type BoardState } from '@/features/football-board/board.rules';
import { buildView, fromView } from '@/features/football-board/board.view';
import type { MinutoGoalCard } from '@/features/minuto/minuto.logic';
import { chainLetters } from '@/features/name-chain/chainLetter';
import { nameChainScreens } from '@/features/name-chain/NameChainRoom';
import type { NameChainCommand, NameChainView } from '@/features/name-chain/nameChain.view';
import { inventedBoardPack } from '@/features/playground/fixtures/football-board';
import { CLUB, PLAYERS } from '@/features/playground/fixtures/universe';
import { sharedPlayerScreens } from '@/features/shared-player/SharedPlayerRoom';
import type { SharedPlayerCommand, SharedPlayerResult, SharedPlayerView } from '@/features/shared-player/sharedPlayer.view';
import type { StageCue } from '@/features/stage/stageCue';
import type { ClubView } from '@/features/wordgames/ClubTile';
import { NO_SIGNALS } from '@/features/room/roomSignals';
import type { RoomConnection } from '@/features/wordgames/RoomGameShell';
import { Frame } from '@/features/wordgames/ui';
import type { Locale } from '@/lib/i18n/locale';
import type { RoomGameId, RoomStatePayload } from '@/lib/realtime/socket.types';
import type { AvatarCustomization } from '@/types/game';
import { RIVAL_SEATS } from '../fixtures';
import { useReel } from '../reel';
import type { StageGameProps } from '../types';

/** The seats' names on the screen and on the stage: you, then the gallery's rivals. */
const seatNames = (n: number) => ['You', ...RIVAL_SEATS.slice(0, n - 1).map((s) => s.name)];
const nameSeats = (n: number) => seatNames(n).map((name) => ({ name }));

/** Which moment of its script a still screen shows; `at` is when it began, so a turn clock restarts with it. */
function useBeat() {
  const [beat, setBeat] = useState(() => ({ n: 0, at: Date.now() }));
  const go = useCallback((n: number) => setBeat({ n, at: Date.now() }), []);
  return [beat, go] as const;
}

const inMs = (at: number, ms: number) => new Date(at + ms).toISOString();

/** The room link the boards ask for, without a socket: answers are accepted and go nowhere. */
export function stubRoom<C>(): RoomConnection<C> {
  const link: Pick<RoomConnection<C>, 'send' | 'nowMs' | 'inFlight' | 'retained' | 'connected' | 'resendRetained' | 'leave' | 'report' | 'rival' | 'signal'> = {
    send: () => true, nowMs: () => Date.now(), inFlight: 0, retained: null, connected: true, resendRetained: () => undefined, leave: () => undefined, report: () => true, rival: NO_SIGNALS, signal: () => undefined,
  };
  return link as RoomConnection<C>;
}
const PLAYED_ROOM = stubRoom<SharedPlayerCommand>();
const CHAIN_ROOM = stubRoom<NameChainCommand>();

export function stageSnapshot(game: RoomGameId, names: string[], looks: AvatarCustomization[], view: unknown): RoomStatePayload {
  return {
    matchId: 'stage', lobbyId: 'stage', game, stateVersion: 1, status: 'active', phaseToken: 1, phaseDeadlineAt: null, serverNow: '2031-01-01T00:00:00.000Z',
    me: { userId: 'stage-0', admitted: true, active: true, seat: 0, slot: 0, ready: true },
    seats: names.map((username, seat) => ({
      seat, slot: seat, userId: `stage-${seat}`, username, avatarUrl: null, avatarCustomization: looks[seat] ?? null,
      isGuest: false, ready: true, connected: true, admitted: true, active: true,
    })),
    view, result: null,
  };
}

/** Crests as "club:<name>": the app's crest registry has no such club, so each tile shows its fallback art. */
const club = (key: string, name: string): ClubView => ({ key, name, crest: `club:${name}` });
const CLUB_A = club('aurora', CLUB.aurora);
const CLUB_B = club('brisa', CLUB.brisa);

/* ── Played for Both ─────────────────────────────────────────────────── */

const PFB_ANSWER = PLAYERS[0];
const PFB_REVEAL: SharedPlayerResult = {
  round: 2, clubs: [CLUB_A, CLUB_B], winners: [0], answers: [PFB_ANSWER, null], gains: [1, 0], examples: [PFB_ANSWER, PLAYERS[8], PLAYERS[5]], total: 5,
};

function playedView(n: number, at: number): SharedPlayerView {
  const reveal = n >= 2;
  return {
    phase: reveal ? 'reveal' : 'race', round: 2, totalRounds: 5, format: 'duel', pointsToWin: 2, clubs: [CLUB_A, CLUB_B], crests: [CLUB_A.crest, CLUB_B.crest],
    seats: [
      { seat: 0, status: 'in', answered: n >= 1, score: reveal ? 2 : 1 },
      { seat: 1, status: 'in', answered: reveal, score: 1 },
    ],
    mySeat: 0, myAttempt: n >= 1 ? 1 : 0, myLockedUntil: null, myHit: n >= 1 ? PFB_ANSWER : null,
    myLast: n >= 1 ? { attempt: 0, kind: 'ok', text: PFB_ANSWER } : null,
    reveal: reveal ? PFB_REVEAL : null, results: [], standings: null, deadline: reveal ? null : inMs(at, n === 0 ? 10_000 : 7_000),
  };
}

export function StagedPlayedForBoth({ cue, seats, locale, setSeats }: StageGameProps) {
  const [beat, go] = useBeat();
  useEffect(() => setSeats(nameSeats(2)), [setSeats]);
  useReel(cue, [
    [700, (c) => { go(0); c.onTurn(0); }],
    [2800, (c) => { go(1); c.onCorrect(0); }],
    [1400, (c) => c.onTurn(1)],
    [1800, (c) => { go(2); c.onMiss(1); }],
    [1500, (c) => { c.setBoard('Round 3 · 2–1'); c.onWin(0); }],
  ]);
  const looks = useMemo(() => seats.map((s) => s.look), [seats]);
  const view = useMemo(() => playedView(beat.n, beat.at), [beat]);
  const snapshot = useMemo(() => stageSnapshot('shared_player', seatNames(2), looks, view), [looks, view]);
  return (
    <Frame lang={locale} clear>
      <sharedPlayerScreens.Board view={view} snapshot={snapshot} room={PLAYED_ROOM} locale={locale} error={null} />
    </Frame>
  );
}

/* ── Name Chain (duel) and Word Party (four seats) ───────────────────── */

/** An invented chain: each name starts with the letter the one before it ends on. */
const LINKS = [
  { name: 'Tomás Varelo', game: 'Varelo' },
  { name: 'Gael Ortuzar', game: 'Ortuzar' },
  { name: 'Ignacio Retamal', game: 'Retamal' },
  { name: 'Fede Luquín', game: 'Luquín' },
  { name: 'Nahuel Nogaledo', game: 'Nogaledo' },
  { name: 'Oriol Olmedal', game: 'Olmedal' },
];
const COULD = ['Lorenzal', 'Lumbreñal'];

const letterAfter = (game: string) => {
  const { letters, at } = chainLetters(game);
  return (at >= 0 ? letters[at] : '?').toUpperCase();
};

interface ChainBeat {
  /** How many of LINKS are on the chain. */
  links: number;
  turn: number | null;
  /** Seats out of the round so far. */
  out?: number[];
  /** The seat that just lost its turn, and how. */
  ended?: { seat: number; reason: 'time' | 'pass' };
  /** The link just said, and by whom. */
  said?: number;
  winner?: number;
  scores: number[];
}

function chainView(format: 'duel' | 'party', by: Array<number | null>, b: ChainBeat, n: number, at: number): NameChainView {
  const chain = LINKS.slice(0, b.links).map((l, i) => ({ ...l, by: by[i] }));
  const tail = chain[chain.length - 1];
  const said = b.said !== undefined ? chain[b.said] : null;
  const done = b.winner !== undefined;
  return {
    phase: done ? 'roundEnd' : 'turn', round: 1, maxRounds: 3, pointsToWin: 2, format, turnMs: 20_000, letter: letterAfter(tail.game), turn: done ? null : b.turn,
    epoch: n + 1, attempt: 0, chain,
    seats: b.scores.map((score, seat) => ({ seat, status: 'in', alive: !b.out?.includes(seat), score, answers: 2 })),
    mySeat: 0,
    last: said && said.by !== null ? { epoch: n, attempt: 0, seat: said.by, kind: 'ok', text: said.game, name: said.game, starts: [] } : null,
    ended: b.ended ?? null, roundWinner: b.winner ?? null, could: done ? COULD : [], final: done, standings: null, deadline: done ? null : inMs(at, 20_000),
  };
}

function ChainBoard({ view, seats, locale, wide }: { view: NameChainView; seats: StageGameProps['seats']; locale: string; wide: boolean }) {
  const looks = useMemo(() => seats.map((s) => s.look), [seats]);
  const snapshot = useMemo(() => stageSnapshot('name_chain', seatNames(view.seats.length), looks, view), [looks, view]);
  return (
    <Frame lang={locale} clear wide={wide}>
      <nameChainScreens.Board view={view} snapshot={snapshot} room={CHAIN_ROOM} locale={locale} error={null} />
    </Frame>
  );
}

const DUEL_BY = [null, 0, 1, 0, 1, 0];
const DUEL_BEATS: ChainBeat[] = [
  { links: 3, turn: 0, scores: [1, 1] },
  { links: 4, turn: 1, said: 3, scores: [1, 1] },
  { links: 5, turn: 0, said: 4, scores: [1, 1] },
  { links: 6, turn: 1, said: 5, scores: [1, 1] },
  { links: 6, turn: null, out: [1], ended: { seat: 1, reason: 'time' }, winner: 0, scores: [2, 1] },
];

export function StagedNameChain({ cue, seats, locale, setSeats }: StageGameProps) {
  const [beat, go] = useBeat();
  useEffect(() => setSeats(nameSeats(2)), [setSeats]);
  useReel(cue, [
    [700, (c) => { go(0); c.onTurn(0); }],
    [2400, (c) => { go(1); c.onCorrect(0); }],
    [900, (c) => c.onTurn(1)],
    [2200, (c) => { go(2); c.onCorrect(1); }],
    [900, (c) => c.onTurn(0)],
    [2200, (c) => { go(3); c.onCorrect(0); }],
    [900, (c) => c.onTurn(1)],
    [2800, (c) => { go(4); c.onMiss(1); }],
    [1500, (c) => { c.setBoard('Round 2 · 2–1'); c.onWin(0); }],
  ]);
  const view = useMemo(() => chainView('duel', DUEL_BY, DUEL_BEATS[beat.n], beat.n, beat.at), [beat]);
  return <ChainBoard view={view} seats={seats} locale={locale} wide={false} />;
}

/** Four seats: each seat that misses is out of the round (greyed in the standings); the last one standing takes the point. */
const PARTY_BY = [null, 2, 3, 0, 2];
const PARTY_BEATS: ChainBeat[] = [
  { links: 3, turn: 0, scores: [1, 0, 1, 1] },
  { links: 4, turn: 1, said: 3, scores: [1, 0, 1, 1] },
  { links: 4, turn: 2, out: [1], ended: { seat: 1, reason: 'time' }, scores: [1, 0, 1, 1] },
  { links: 5, turn: 3, said: 4, out: [1], scores: [1, 0, 1, 1] },
  { links: 5, turn: 0, out: [1, 3], ended: { seat: 3, reason: 'pass' }, scores: [1, 0, 1, 1] },
  { links: 5, turn: null, out: [1, 3, 0], ended: { seat: 0, reason: 'time' }, winner: 2, scores: [1, 0, 2, 1] },
];

export function StagedWordParty({ cue, seats, locale, setSeats }: StageGameProps) {
  const [beat, go] = useBeat();
  useEffect(() => setSeats(nameSeats(4)), [setSeats]);
  useReel(cue, [
    [700, (c) => { go(0); c.onTurn(0); }],
    [2200, (c) => { go(1); c.onCorrect(0); }],
    [800, (c) => c.onTurn(1)],
    [2000, (c) => { go(2); c.onMiss(1); }],
    [800, (c) => c.onTurn(2)],
    [2200, (c) => { go(3); c.onCorrect(2); }],
    [800, (c) => c.onTurn(3)],
    [2000, (c) => { go(4); c.onMiss(3); }],
    [800, (c) => c.onTurn(0)],
    [2000, (c) => { go(5); c.onMiss(0); }],
    [1500, (c) => { c.setBoard('Round 2 · last one standing'); c.onWin(2); }],
  ]);
  const view = useMemo(() => chainView('party', PARTY_BY, PARTY_BEATS[beat.n], beat.n, beat.at), [beat]);
  return <ChainBoard view={view} seats={seats} locale={locale} wide />;
}

/* ── What Minute ─────────────────────────────────────────────────────── */

const name = (s: string) => ({ es: s, en: s, ka: s, tr: s });
const GOAL: MinutoGoalCard = {
  id: 'stage-goal', tier: 'easy', comp: 'CL', year: 2031, date: '2031-05-24', stage: 'final', group: null, leg: null,
  home: { kind: 'club', crest: null, name: name(CLUB.aurora) }, away: { kind: 'club', crest: null, name: name(CLUB.brisa) },
  score: [2, 1], aet: false, pens: null, side: 'home', scorer: { name: name(PLAYERS[0]), photo: null }, penalty: false, scoreAfter: [2, 1], image: null,
};
const PAST: Array<[number, number]> = [[1, 0], [0, 3], [3, 0], [1, 1], [0, 1], [3, 0], [1, 0], [0, 0], [3, 1]];
const pastResults = PAST.map((points, i): MinutoDuelView['results'][number] => ({ guesses: [20 + i * 7, 30 + i * 5], answer: { base: 25 + i * 6, added: 0 }, points }));
const SETTLED: NonNullable<MinutoDuelView['settled']> = { guesses: [47, 61], answer: { base: 47, added: 0 }, points: [3, 0] };

function minutoView(n: number): MinutoDuelView {
  const revealed = n >= 2;
  return {
    phase: n >= 3 ? 'over' : revealed ? 'reveal' : 'guess', round: 9, totalRounds: 10, goal: GOAL,
    me: { answered: n >= 1, guess: n >= 1 ? 47 : null }, rival: { answered: revealed },
    answered: [n >= 1, revealed], settled: revealed ? SETTLED : null,
    results: revealed ? [...pastResults, SETTLED] : pastResults, scores: revealed ? [15, 6] : [12, 6], idle: [0, 0],
  };
}

export function StagedWhatMinute({ cue, seats, locale, setSeats }: StageGameProps) {
  const [beat, go] = useBeat();
  useEffect(() => setSeats(nameSeats(2)), [setSeats]);
  useReel(cue, [
    [500, (c) => { go(0); c.onIntro(); }],
    [3200, () => go(1)],
    [1800, (c) => { go(2); c.onCorrect(0); c.setBoard("Exact minute · 47'"); }],
    [900, (c) => c.onCelebrate(0)],
    [1600, (c) => c.onMiss(1)],
    [2400, (c) => { go(3); c.setBoard('Full time · 15–6'); c.onWin(0); }],
  ]);
  const view = useMemo(() => minutoView(beat.n), [beat.n]);
  const names = seatNames(2) as [string, string];
  const [mine, theirs] = [seats[0].look, seats[1].look];
  return (
    <Frame lang={locale} clear wide>
      <MinutoDuelBoard view={view} mySeat={0} names={names} avatars={[mine, theirs]} copy={duelCopy(locale as Locale)} locale={locale as Locale} finished={beat.n >= 3} busy={false} onGuess={() => undefined} />
    </Frame>
  );
}

/* ── Football Treble ─────────────────────────────────────────────────── */

const TREBLE_SEATS = 4;
const BOT_SKILL = 0.6;
const BOT_THINK_MS = 800;
const BOT_SPREAD_MS = 900;
/** You play seat 0; when you leave it alone this long, a bot takes the move so the gallery plays itself. */
const YOU_IDLE_MS = 8_000;
const CUP_MS = 2_700;

/** What the stage plays for one board event (null: nothing); `cup` raises the trophy for a seat that just won one. */
function eventCue(cue: StageCue, e: BoardEvent, cup: (seat: number) => void): (() => void) | null {
  switch (e.k) {
    case 'buy': return () => cue.onCorrect(e.seat);
    case 'challenge': return () => (e.right ? cue.onCorrect(e.seat) : cue.onMiss(e.seat));
    case 'badLuck': return () => cue.onMiss(e.seat);
    case 'jail': return e.how === 'sent' ? () => cue.onMiss(e.seat) : null;
    case 'lap': return e.gained > 0 ? () => cup(e.seat) : null;
    default: return null;
  }
}

function TrebleTable({ cue, seats, locale, seed, onAgain }: { cue: StageCue; seats: StageGameProps['seats']; locale: string; seed: number; onAgain: () => void }) {
  const pack = useMemo(() => inventedBoardPack(), []);
  const idx = useMemo(() => indexPack(pack), [pack]);
  const names = useMemo(() => seatNames(TREBLE_SEATS), []);
  const avatars = useMemo(() => seats.map((s) => s.look), [seats]);
  const [state, setState] = useState<BoardState>(() => createGame(pack, names, seed, Date.now(), { ...STANDARD_RULES, ...lengthConfig(TREBLE_SEATS, 'quick') }));
  const [now, setNow] = useState(() => Date.now());
  const stateRef = useRef(state);
  const commit = useCallback((s: BoardState) => {
    stateRef.current = s;
    setState(s);
  }, []);

  // The engine's clock and the bots, as the single-player page runs them; nobody moves while the screen still plays the last move.
  useEffect(() => {
    let r = seed * 7 + 3;
    const random = () => {
      r = (r * 1664525 + 1013904223) >>> 0;
      return r / 4294967296;
    };
    const plans = new Map<number, { key: string; at: number }>();
    let seen = { version: stateRef.current.version, nextId: stateRef.current.nextEventId, until: 0 };
    const present = (s: BoardState, t: number) => {
      if (s.version === seen.version) return;
      seen = { version: s.version, nextId: s.nextEventId, until: Math.max(seen.until, t + presentMs(s.config, s.events.filter((e) => e.id >= seen.nextId))) };
    };
    const timer = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      let s = tick(stateRef.current, idx, t);
      present(s, t);
      const after = Math.max(t, seen.until);
      for (let seat = 0; seat < s.seats.length; seat += 1) {
        if (!canAct(s, seat)) {
          plans.delete(seat);
          continue;
        }
        const plan = plans.get(seat);
        const p = s.phase;
        const key = `${s.round}:${s.turn}:${p.k}:${p.k === 'challenge' || p.k === 'scout' || p.k === 'stake' ? p.card : s.version}`;
        if (!plan || plan.key !== key) {
          plans.set(seat, { key, at: after + (seat === 0 ? YOU_IDLE_MS : BOT_THINK_MS + random() * BOT_SPREAD_MS) });
          continue;
        }
        if (t < plan.at || t < seen.until) continue;
        const move = botMove(s, idx, seat, BOT_SKILL, random, 'smart');
        plans.delete(seat);
        if (!move) continue;
        try {
          s = act(s, idx, seat, move, t);
        } catch (e) {
          if (!(e instanceof BoardError)) throw e;
        }
        present(s, t);
      }
      if (s !== stateRef.current) commit(s);
    }, 200);
    return () => window.clearInterval(timer);
  }, [idx, seed, commit]);

  // The stage follows the board: each event after the die and the walk before it, the winner once the last card has played.
  const cued = useRef(state.nextEventId);
  const timers = useRef<number[]>([]);
  const finished = useRef(false);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  useEffect(() => {
    const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));
    const fresh = state.events.filter((e) => e.id >= cued.current);
    cued.current = state.nextEventId;
    const cup = (seat: number) => {
      cue.setProp(seat, 'trophy');
      cue.onCelebrate(seat);
      later(CUP_MS, () => {
        if (!finished.current) cue.setProp(seat, null);
      });
    };
    fresh.forEach((e, i) => {
      const play = eventCue(cue, e, cup);
      if (play) later(presentMs(state.config, fresh.slice(0, i)), play);
    });
    const over = state.phase.k === 'over' ? state.phase : null;
    cue.onTurn(over ? null : state.turn);
    cue.setBoard(over ? `Full time · ${over.winner === null ? 'a draw' : `${state.seats[over.winner].name} wins`}` : `Round ${Math.min(state.round, state.config.maxRounds)} of ${state.config.maxRounds} · cups ${state.seats.map((s) => s.trophies).join(' · ')}`);
    if (over && !finished.current) {
      finished.current = true;
      later(presentMs(state.config, fresh) + 300, () => {
        if (over.winner !== null) cue.setProp(over.winner, 'trophy');
        cue.onWin(over.winner);
      });
    }
  }, [state, cue]);

  const seenState = useMemo(() => fromView(buildView(state, pack, idx, 0, locale), names, 0, locale), [state, pack, idx, names, locale]);
  const onAction = useCallback(
    (action: Action) => {
      try {
        commit(act(stateRef.current, idx, 0, action, Date.now()));
      } catch (e) {
        if (!(e instanceof BoardError)) throw e;
      }
    },
    [idx, commit],
  );
  return <BoardScreen state={seenState.state} pack={pack} idx={seenState.idx} mySeat={0} locale={locale} now={now} avatars={avatars} onAction={onAction} onPlayAgain={onAgain} bare audio={false} />;
}

export function StagedTreble({ cue, seats, locale, setSeats }: StageGameProps) {
  const [game, setGame] = useState(0);
  useEffect(() => setSeats(nameSeats(TREBLE_SEATS)), [setSeats]);
  const again = useCallback(() => {
    cue.onReset();
    cue.setBoard(null);
    setGame((g) => g + 1);
  }, [cue]);
  return (
    <Frame lang={locale} clear wide>
      <TrebleTable key={game} cue={cue} seats={seats} locale={locale} seed={20 + game * 7} onAgain={again} />
    </Frame>
  );
}

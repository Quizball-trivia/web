'use client';

/**
 * Tic Tac Toe on its goal wall. The match's own state drives it: a new claim is a run-up and a shot that smashes into
 * its square (the square shows its footballer once the ball is in), a wrong answer comes back off the wall, two in a
 * line lights the square that would win, and the line that wins gets the overhead kick, the net and the celebration.
 * With no 3D (or less motion) the same board sits flat in the page and claims show at once.
 */

import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { MatchStage, type StageSeat, type StageTheme } from '@/features/stage/MatchStage';
import { Callout, type CalloutWord } from '@/features/stage/set/Callout';
import { SetPin } from '@/features/stage/set/SetPin';
import type { AnchorPoint } from '@/features/stage/set/stageSet';
import { useStageCue } from '@/features/stage/stageCue';
import { stageBurst, type StageShot } from '@/features/stage/stageExtras';
import type { StageTierChoice } from '@/features/stage/stageTier';
import { KICK_LAND_MS } from '@/features/stage/stageTiming';
import type { Locale } from '@/lib/i18n/messages';
import type { FootballGridState } from '@/lib/realtime/socket.types';
import { GridWinLine } from '../components/GridWinLine';
import { gridWinLine } from '../winLine';
import type { WallHit, WallInput } from './GoalWallScene';
import { claimedPlayerName } from '@/lib/football-grid/playerName';
import { ALREADY_USED, MATCH_POINT } from './gridStage.copy';
import { useStageLab } from '@/features/stage/lab/stageLab';
import type { KickKind } from '@/features/stage/kicks';
import { GRID_SCENE_GAP_MS, MOMENT_TIMING, hasMoment, pickMoment, type Moment } from '@/features/zone-match/dark-arts/moments';
import { useSceneKit } from '@/features/zone-match/dark-arts/host/useSceneKit';
import type { ScenePlace } from '@/features/zone-match/dark-arts/host/SceneDriver';
import { WALL_W, WALL_Z, onWall, threats, wallBottom, wallLayout, type WallRect } from './gridWall';

const GoalWallScene = lazy(() => import('./GoalWallScene'));

export interface GridMiss {
  /** Changes with every refused answer. */
  key: string;
  userId: string;
  cell: number | null;
  /**
   * The answer was right for the square, but that footballer is already on the board: the wall says so instead of
   * leaving it to look like a wrong answer. `cell` is the square he sits in, when this player is told who it was.
   */
  used?: { cell: number | null };
  /** A wrong answer: the footballer it named, struck through on its square once the ball is back out. */
  name?: string | null;
}

export interface GridWallStageProps {
  state: FootballGridState;
  selfUserId: string;
  locale: Locale;
  seats: StageSeat[];
  theme?: StageTheme | null;
  /** Your items are known (useMyLoadout().ready): the walk-on waits for them so it raises your tifo. Default true. */
  itemsReady?: boolean;
  header: ReactNode;
  /** Under the wall: the turn panel and its sheet. */
  foot: ReactNode;
  overlay?: ReactNode;
  /** The game's board for the claims that are already in. */
  board: (state: FootballGridState) => ReactNode;
  selectedCell: number | null;
  miss: GridMiss | null;
  /** The clock is in its last seconds. */
  tense: boolean;
  /** The daily: one player filling all nine squares. No lines to win and no rival; a full board is the win. */
  solo?: boolean;
  tier?: StageTierChoice;
  reduced?: boolean;
  /** Told whether answers are being shot at the wall (3D, full motion): what waits for a ball to land waits only then. */
  onShooting?: (shooting: boolean) => void;
}

const YOU = '#1CB0F6';
const LAB_CELLS = ['Top left', 'Top', 'Top right', 'Left', 'Centre', 'Right', 'Bottom left', 'Bottom', 'Bottom right'].map((label, cell) => ({ label, cell }));
const RIVAL = '#FF4B4B';
/** A taken square's scene, beside the wall: large enough to read. On a phone nearer the middle, where both of them fit the picture. */
const TALL_SCENE = { x: 0.45, z: 1.3, scale: 1.45 };
const WIDE_SCENE = { x: 1.08, z: 0.4, scale: 1.45 };
/** A short phone has the wide layout with little room beside the wall: on the grass in front of it, under the names. */
const SHORT_PHONE_SCENE = { x: 0.28, z: 8.6, scale: 0.88 };
/** From a shot leaving to the scorer starting on the other one (ms): the ball is in and the square has shown whose it is. */
const SCENE_AFTER_MS = { gridSquare: KICK_LAND_MS + GRID_SCENE_GAP_MS, gridMiss: KICK_LAND_MS + GRID_SCENE_GAP_MS, gridWon: KICK_LAND_MS + 550 } as const;
/** The win's scene ends with the time the finished board is held (GRID_WALL_WIN_HOLD_MS). */
const WIN_SCENE_S = 3.2;
const NO_CELLS: ReadonlySet<number> = new Set();
/** How long the square already holding a refused footballer stays ringed. */
const USED_SHOWN_MS = 4_200;
/** How long a wrong answer's name stays struck through on its square. */
const TRIED_SHOWN_MS = 2_200;

interface Boxes {
  w: number;
  h: number;
  cells: WallRect[];
}

/** The board's own layout: its size and the nine squares in it (px, before the wall scales it). */
function readBoxes(host: HTMLElement): Boxes {
  const cells = Array.from({ length: 9 }, (_, i) => {
    const el = host.querySelector<HTMLElement>(`[data-grid-anchor="cell-${i}"]`);
    let x = 0;
    let y = 0;
    for (let node: HTMLElement | null = el; node && node !== host; node = node.offsetParent as HTMLElement | null) {
      x += node.offsetLeft;
      y += node.offsetTop;
    }
    return { x, y, w: el?.offsetWidth ?? 0, h: el?.offsetHeight ?? 0 };
  });
  return { w: host.offsetWidth, h: host.offsetHeight, cells };
}

const sameBoxes = (a: Boxes | null, b: Boxes) => !!a && a.w === b.w && a.h === b.h && a.cells.every((c, i) => c.x === b.cells[i].x && c.y === b.cells[i].y && c.w === b.cells[i].w && c.h === b.cells[i].h);

export function GridWallStage({ state, selfUserId, locale, seats, theme = null, itemsReady = true, header, foot, overlay, board, selectedCell, miss, tense, solo = false, tier = 'auto', reduced = false, onShooting }: GridWallStageProps) {
  const cue = useStageCue();
  const [mode, setMode] = useState<{ wall: boolean; reduced: boolean }>({ wall: false, reduced });
  const onMode = useCallback((m: string, o: { reduced: boolean }) => setMode((cur) => (cur.wall === (m === 'set') && cur.reduced === o.reduced ? cur : { wall: m === 'set', reduced: o.reduced })), []);
  const shooting = mode.wall && !mode.reduced;
  useEffect(() => { onShooting?.(shooting); }, [onShooting, shooting]);
  const seatOf = useCallback((userId: string | null) => (userId === null ? null : userId === selfUserId ? 0 : 1), [selfUserId]);

  /* ── the wall's measurements ── */
  const [boxes, setBoxes] = useState<Boxes | null>(null);
  const host = useRef<HTMLDivElement | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const attach = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    host.current = el;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const read = () => setBoxes((cur) => { const next = readBoxes(el); return sameBoxes(cur, next) ? cur : next; });
    observer.current = new ResizeObserver(read);
    observer.current.observe(el);
    read();
  }, []);
  const tallRef = useRef(true);
  const ratio = boxes && boxes.w > 0 ? boxes.h / boxes.w : 1.06;
  const layout = useCallback((tall: boolean) => {
    tallRef.current = tall && !solo; // alone, the wall always stands low
    return wallLayout(tall, ratio, solo);
  }, [ratio, solo]);
  const spotOf = useCallback((cell: number) => (boxes ? onWall(boxes.cells[cell], boxes, tallRef.current) : null), [boxes]);

  // The squares can change under the same board size (the daily's kick-off puts the clues up): measure them again.
  useLayoutEffect(() => {
    const el = host.current;
    if (el) setBoxes((cur) => { const next = readBoxes(el); return sameBoxes(cur, next) ? cur : next; });
  }, [state.phase, state.matchId]);

  /* ── balls in the air ── */
  const timers = useRef(new Set<number>());
  const later = useCallback((ms: number, run: () => void) => {
    const id = window.setTimeout(() => { timers.current.delete(id); run(); }, ms);
    timers.current.add(id);
  }, []);
  const clear = useCallback(() => { timers.current.forEach((id) => window.clearTimeout(id)); timers.current.clear(); }, []);
  useEffect(() => clear, [clear]);
  const hits = useRef<WallHit[]>([]);
  // A reset takes the balls off (the director drops them): their impacts on the wall go too.
  useEffect(() => cue.subscribe((e) => {
    if (e.kind !== 'reset') return;
    const t = performance.now() / 1000;
    hits.current = hits.current.filter((h) => h.at <= t);
  }), [cue]);
  const [ready, setReady] = useState(false);
  const nextHit = useRef(1);
  const [landed, setLanded] = useState<{ match: string; cells: ReadonlySet<number> }>(() => ({ match: state.matchId, cells: new Set(state.claims.map((c) => c.cellIndex)) }));
  // A new game starts with what is already on its board in place (nothing, or a match resumed half way).
  // Claims made while the scene was still loading have no ball to wait for either.
  if (landed.match !== state.matchId || (!ready && state.claims.some((c) => !landed.cells.has(c.cellIndex)))) setLanded({ match: state.matchId, cells: new Set(state.claims.map((c) => c.cellIndex)) });
  const inPlace = landed.match === state.matchId ? landed.cells : NO_CELLS;
  const claims = useMemo(() => (shooting ? state.claims.filter((c) => inPlace.has(c.cellIndex)) : state.claims), [shooting, state.claims, inPlace]);
  const shown = useMemo(() => (claims === state.claims ? state : { ...state, claims }), [claims, state]);
  const [impact, setImpact] = useState<{ id: number; cell: number; tone: string; off: boolean } | null>(null);

  const played = useRef<{ match: string; claims: ReadonlySet<number>; over: boolean; miss: string | null } | null>(null);
  const shoot = useCallback((seat: number, cell: number, kind: WallHit['kind'], kick?: KickKind) => {
    const at = spotOf(cell);
    if (!at) return false;
    cue.onShoot(seat, { x: at.x, y: at.y, z: WALL_Z }, { off: kind === 'off', finisher: kind === 'win', kick });
    const id = nextHit.current++;
    const color = seat === 0 ? YOU : RIVAL;
    hits.current = [...hits.current, { id, at: (performance.now() + KICK_LAND_MS) / 1000, x: at.x, y: at.y, color, kind }].slice(-6);
    later(KICK_LAND_MS, () => setImpact({ id, cell, tone: kind === 'off' ? RIVAL : color, off: kind === 'off' }));
    return true;
  }, [cue, later, spotOf]);

  /* ── celebrations at the other one's expense ── */
  const kit = useSceneKit(shooting && !solo && hasMoment(seats.map((s) => s.items.moments), 'gridSquare', 'gridMiss', 'gridWon'));
  const [stamped, setStamped] = useState<{ key: string; cell: number; tone: string } | null>(null);
  const scenePlace = useRef<ScenePlace>({ x: 0, y: 0, z: 2.5, scale: 1, cut: false });
  /** `by` does it to the other seat, once the ball is there. The win is a close-up; the rest happens where the other one stands, with the board in view. */
  const celebrate = (moment: Extract<Moment, 'gridSquare' | 'gridMiss' | 'gridWon'>, by: number, key: string, cell: number | null = null): boolean => {
    const scorer = seats[by];
    const victim = seats[1 - by];
    const art = kit && shooting && scorer && victim ? pickMoment(scorer.items.moments, moment, key) : null;
    if (!kit || !art) return false;
    const cut = moment === 'gridWon';
    const { rate, length } = MOMENT_TIMING[moment];
    later(SCENE_AFTER_MS[moment], () => {
      const home = wallLayout(tallRef.current, ratio).spots[1 - by];
      const beside = tallRef.current ? TALL_SCENE : window.innerWidth < 640 ? SHORT_PHONE_SCENE : WIDE_SCENE;
      scenePlace.current = cut ? { x: 0, y: 0, z: 2.5, scale: 1, cut } : { x: home.x * beside.x, y: 0, z: home.z + beside.z, scale: beside.scale, cut };
      const seconds = cut ? WIN_SCENE_S : length;
      const who = (seat: number) => ({ name: seats[seat].name, look: seats[seat].look, color: seat === 0 ? YOU : RIVAL });
      kit.host.play({ key, art, scorer: who(by), victim: who(1 - by), dir: by === 0 ? 1 : -1, at: kit.host.clock() + 0.03, length: seconds, rate });
      stageBurst(seconds + 0.6);
      if (art === 'stamp' && cell !== null) setStamped({ key, cell, tone: by === 0 ? YOU : RIVAL });
    });
    return true;
  };
  // A new shot (or a new board) takes the stage back.
  const stopScene = useCallback(() => kit?.host.stop(), [kit]);
  useEffect(() => cue.subscribe((e) => { if (e.kind === 'reset') stopScene(); }), [cue, stopScene]);
  const onScene = useCallback((on: boolean) => {
    const root = host.current?.closest('[data-match-stage]');
    if (root && root.hasAttribute('data-scene') !== on) root.toggleAttribute('data-scene', on);
  }, []);

  const lab = useStageLab();
  useEffect(() => (lab && shooting && boxes ? lab.shooter({ shoot: (seat, target, kind, kick) => { if (target.cell !== undefined) shoot(seat, target.cell, kind === 'big' ? 'in' : kind, kick); }, targets: LAB_CELLS }) : undefined), [lab, shooting, boxes, shoot]);

  useEffect(() => {
    if (!ready || !itemsReady) return;
    const prev = played.current;
    const fresh = !prev || prev.match !== state.matchId;
    const over = state.phase === 'terminal';
    const full = solo && over && state.claims.length === 9;
    const lineWon = full || over && gridWinLine(state.claims.map((c) => ({ cellIndex: c.cellIndex, owner: c.claimantUserId })), state.winnerUserId) !== null;
    if (fresh) {
      clear();
      hits.current = [];
      if (prev) cue.onReset();
      if (!over && state.claims.length === 0) cue.onIntro();
      played.current = { match: state.matchId, claims: new Set(state.claims.map((c) => c.cellIndex)), over, miss: miss?.key ?? null };
      return;
    }
    // By square, not by position: the daily lists its squares in board order, and a ball may still be in the air.
    const added = state.claims.filter((c) => !prev.claims.has(c.cellIndex));
    if (added.length) {
      const match = state.matchId;
      added.forEach((c) => {
        const seat = seatOf(c.claimantUserId) ?? 1;
        const wins = lineWon && (full || c.claimantUserId === state.winnerUserId);
        stopScene();
        const flies = shooting && shoot(seat, c.cellIndex, wins ? 'win' : 'in');
        if (flies && !over) celebrate('gridSquare', seat, `${match}:${c.cellIndex}`, c.cellIndex);
        if (!flies) cue.onCorrect(seat);
        const put = () => setLanded((l) => (l.match === match ? { match, cells: new Set([...l.cells, c.cellIndex]) } : l));
        if (flies) later(KICK_LAND_MS, put);
        else put();
      });
    }
    if (miss && miss.key !== prev.miss) {
      const seat = seatOf(miss.userId) ?? 1;
      if (shooting && miss.cell !== null && shoot(seat, miss.cell, 'off')) {
        stopScene();
        later(KICK_LAND_MS + 60, () => cue.onMiss(seat));
        // (Right, but already on the board: that is not a wrong answer.)
        if (!over && !miss.used) celebrate('gridMiss', 1 - seat, miss.key);
      } else cue.onMiss(seat);
    }
    if (over && !prev.over) {
      const winner = full ? 0 : seatOf(state.winnerUserId);
      // A daily that ends short of nine is not a defeat (nor a draw): the player just stops there.
      if (solo && !full) cue.onTurn(null);
      else if (shooting && lineWon) {
        later(KICK_LAND_MS + 500, () => cue.onWin(winner));
        if (winner !== null && !solo) celebrate('gridWon', winner, `${state.matchId}:won`);
      }
      else cue.onWin(winner);
    }
    played.current = { match: state.matchId, claims: new Set(state.claims.map((c) => c.cellIndex)), over, miss: miss?.key ?? null };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one step per new state; what is in place is read as it is
  }, [ready, itemsReady, state, miss, shooting]);

  useEffect(() => {
    cue.onTurn(state.phase === 'turn' ? seatOf(state.currentPlayerUserId) : null);
  }, [cue, seatOf, state.phase, state.currentPlayerUserId, state.matchId]);

  /* ── what is at stake ── */
  const line = state.phase === 'terminal' ? gridWinLine(claims.map((c) => ({ cellIndex: c.cellIndex, owner: c.claimantUserId })), state.winnerUserId) : null;
  const owned = claims.map((c) => ({ cellIndex: c.cellIndex, owner: c.claimantUserId }));
  const rivalId = state.players.find((p) => p.userId !== selfUserId)?.userId ?? '';
  const mine = solo || state.phase === 'terminal' ? [] : threats(owned, selfUserId);
  const theirs = solo || state.phase === 'terminal' ? [] : threats(owned, rivalId);
  const threatKey = `${state.matchId}:${mine.join()}|${theirs.join()}`;
  const count = solo && impact && !impact.off ? claims.length : 0;
  const word = useMemo<CalloutWord | null>(() => {
    if (count) return { key: `${state.matchId}:${count}`, text: `${count}/9`, tone: 'gold' };
    if (!mine.length && !theirs.length) return null;
    return { key: threatKey, text: MATCH_POINT[locale] ?? MATCH_POINT.en, tone: mine.length ? 'gold' : 'bad', delayMs: 250 };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the threats themselves
  }, [threatKey, locale, count]);

  // A refused answer that was right but already on the board says why, once the ball is back out. Kept apart from
  // `miss`: the rival may move again before the ball lands, and the reason must still be said.
  const [used, setUsed] = useState<{ key: string; cell: number | null; delayMs: number; on: boolean; impact: number | null } | null>(null);
  if (miss?.used) {
    if (used?.key !== miss.key) setUsed({ key: miss.key, cell: miss.used.cell, delayMs: shooting && miss.cell !== null ? KICK_LAND_MS + 60 : 0, on: true, impact: impact?.id ?? null });
    // Who it was can arrive a moment after the refusal itself.
    else if (used.on && miss.used.cell !== null && used.cell !== miss.used.cell) setUsed({ ...used, cell: miss.used.cell });
  }
  // The daily's progress word takes the same place: a square won since the refusal (a ball landing after it, not the
  // one still showing from before) is the newer news.
  if (used?.on && count && impact && impact.id !== used.impact) setUsed({ ...used, on: false });
  const usedKey = used?.on ? used.key : null;
  const usedDelayMs = used?.delayMs ?? 0;
  useEffect(() => {
    if (!usedKey) return;
    const id = window.setTimeout(() => setUsed((cur) => (cur && cur.key === usedKey ? { ...cur, on: false } : cur)), usedDelayMs + USED_SHOWN_MS);
    return () => window.clearTimeout(id);
  }, [usedKey, usedDelayMs]);
  const usedCell = used?.on ? used.cell : null;
  const usedName = claimedPlayerName(state.claims, usedCell, locale);
  const usedWord = useMemo<CalloutWord | null>(
    () => (usedKey ? { key: `used:${usedKey}`, text: [usedName, ALREADY_USED[locale] ?? ALREADY_USED.en].filter(Boolean).join('\n'), tone: 'bad', delayMs: usedDelayMs } : null),
    [usedKey, usedName, usedDelayMs, locale],
  );

  // A wrong answer's name, struck through on the square it was tried on, from the moment its ball comes back out.
  const [tried, setTried] = useState<{ key: string; cell: number; name: string; delayMs: number; on: boolean } | null>(null);
  if (miss?.name && miss.cell !== null && tried?.key !== miss.key) {
    setTried({ key: miss.key, cell: miss.cell, name: miss.name, delayMs: shooting ? KICK_LAND_MS + 60 : 0, on: true });
  }
  // A new board has no square left from the old one's last miss.
  if (tried?.on && !tried.key.startsWith(`${state.matchId}:`)) setTried({ ...tried, on: false });
  const triedKey = tried?.on ? tried.key : null;
  const triedDelayMs = tried?.delayMs ?? 0;
  useEffect(() => {
    if (!triedKey) return;
    const id = window.setTimeout(() => setTried((cur) => (cur && cur.key === triedKey ? { ...cur, on: false } : cur)), triedDelayMs + TRIED_SHOWN_MS);
    return () => window.clearTimeout(id);
  }, [triedKey, triedDelayMs]);

  /* ── the scene ── */
  const mouth = useMemo<WallRect>(() => {
    if (!boxes) return { x: 0, y: 0, w: 0, h: 0 };
    const a = boxes.cells[0];
    const b = boxes.cells[8];
    return { x: a.x, y: a.y, w: b.x + b.w - a.x, h: b.y + b.h - a.y };
  }, [boxes]);
  const input = useRef<WallInput>({ tall: true, mouth: { x: 0, y: 0, w: 0, h: 0 }, hits: [], turn: null, tense: false });
  const turnSeat = state.phase === 'turn' ? seatOf(state.currentPlayerUserId) : null;
  useLayoutEffect(() => {
    const before = input.current;
    const next: WallInput = {
      tall: tallRef.current,
      mouth: boxes ? onWall(mouth, boxes, tallRef.current) : { x: 0, y: 0, w: 0, h: 0 },
      hits: hits.current,
      turn: turnSeat === null ? null : turnSeat === 0 ? YOU : RIVAL,
      tense: tense && !mode.reduced,
    };
    input.current = next;
    // Full speed only when the wall has something new to draw: the live clock re-renders this every 100 ms.
    const m = before.mouth;
    const n = next.mouth;
    if (before.hits !== next.hits || before.turn !== next.turn || before.tense !== next.tense || before.tall !== next.tall || m.x !== n.x || m.y !== n.y || m.w !== n.w || m.h !== n.h) stageBurst(0.2);
  });
  const scene = useMemo(() => (
    <>
      <Suspense fallback={null}><GoalWallScene input={input} /></Suspense>
      {kit && <kit.SceneDriver host={kit.host} place={() => scenePlace.current} onFrame={() => onScene(true)} onEnd={() => onScene(false)} />}
    </>
  ), [kit, onScene]);

  // The camera leans in on the square you picked.
  const shot = useRef<StageShot | null>(null);
  useEffect(() => {
    const at = selectedCell !== null && boxes && !mode.reduced ? spotOf(selectedCell) : null;
    if (!at) {
      shot.current = null;
    } else {
      const f = wallLayout(tallRef.current, ratio).frame;
      const back = Math.max(f.h / 0.65, (f.w / 0.65) * (tallRef.current ? 1.35 : 0.5)) * 0.9;
      shot.current = { pos: [at.x * 0.5, f.y + (at.y - f.y) * 0.5, back], look: [at.x * 0.35, f.y + (at.y - f.y) * 0.35, WALL_Z] };
    }
    stageBurst(0.8);
  }, [selectedCell, boxes, ratio, spotOf, mode.reduced]);

  const place = useCallback((now: number, out: AnchorPoint) => {
    const hit = hits.current[hits.current.length - 1];
    const t = hit ? now - hit.at : -1;
    const shake = t > 0 && t < 0.6 ? Math.exp(-t * 8) * Math.sin(t * 48) * (hit.kind === 'win' ? 0.12 : 0.06) : 0;
    out.x = shake;
    out.y = wallBottom(tallRef.current) + (WALL_W * ratio) / 2;
    out.z = WALL_Z;
    return true;
  }, [ratio]);

  const inner = (
    <div className="relative">
      {board(shown)}
      {line && <GridWinLine cells={line} tone={state.winnerUserId === selfUserId ? 'self' : 'rival'} />}
      {boxes && !line && [...mine.map((cell) => [cell, YOU] as const), ...theirs.map((cell) => [cell, RIVAL] as const)].map(([cell, tone]) => (
        <span key={`${tone}-${cell}`} aria-hidden data-grid-threat={cell} className="pointer-events-none absolute animate-pulse rounded-[18px] border-[3px]" style={{ left: boxes.cells[cell].x, top: boxes.cells[cell].y, width: boxes.cells[cell].w, height: boxes.cells[cell].h, borderColor: tone, boxShadow: `0 0 22px ${tone}, inset 0 0 18px ${tone}55` }} />
      ))}
      {boxes && usedKey && usedCell !== null && boxes.cells[usedCell] && (
        <motion.span
          key={`used-${usedKey}`}
          aria-hidden
          data-grid-used={usedCell}
          className="pointer-events-none absolute z-10 rounded-[18px] border-4 border-brand-yellow shadow-[0_0_26px_rgba(255,200,0,0.9),inset_0_0_18px_rgba(255,200,0,0.45)]"
          style={{ left: boxes.cells[usedCell].x, top: boxes.cells[usedCell].y, width: boxes.cells[usedCell].w, height: boxes.cells[usedCell].h }}
          initial={{ opacity: 0, scale: 1 }}
          animate={mode.reduced ? { opacity: [0, 1, 1, 0] } : { opacity: [0, 1, 0.35, 1, 0.35, 1, 1, 0], scale: [1.18, 1, 1.05, 1, 1.05, 1, 1, 1] }}
          transition={{ duration: USED_SHOWN_MS / 1000, delay: usedDelayMs / 1000, ease: 'easeInOut' }}
        />
      )}
      {boxes && tried?.on && boxes.cells[tried.cell] && !state.claims.some((c) => c.cellIndex === tried.cell) && (
        <motion.span
          key={`tried-${tried.key}`}
          role="status"
          data-grid-tried={tried.cell}
          className="pointer-events-none absolute z-10 flex flex-col items-center justify-center gap-0.5 overflow-hidden rounded-[18px] border-2 border-brand-red-soft bg-brand-red-rust-deep/90 px-1.5 text-center shadow-[0_0_18px_rgba(255,75,75,0.55)]"
          style={{ left: boxes.cells[tried.cell].x, top: boxes.cells[tried.cell].y, width: boxes.cells[tried.cell].w, height: boxes.cells[tried.cell].h }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: [0, 1, 1, 0], scale: mode.reduced ? 1 : [0.9, 1, 1, 1] }}
          transition={{ duration: TRIED_SHOWN_MS / 1000, delay: tried.delayMs / 1000, times: [0, 0.1, 0.85, 1], ease: 'easeOut' }}
        >
          <span aria-hidden className="font-poppins text-sm font-black leading-none text-brand-red-soft">✕</span>
          <span dir="auto" className="line-clamp-3 w-full font-poppins text-[11px] font-black leading-tight text-white line-through decoration-brand-red-soft decoration-2 [overflow-wrap:anywhere]">{tried.name}</span>
        </motion.span>
      )}
      {stamped && boxes && boxes.cells[stamped.cell] && <StampMark key={stamped.key} box={boxes.cells[stamped.cell]} tone={stamped.tone} />}
      {impact && boxes && mode.wall && <Impact key={impact.id} box={boxes.cells[impact.cell]} tone={impact.tone} off={impact.off} />}
    </div>
  );
  return (
    <MatchStage
      seats={seats}
      cue={cue}
      theme={theme}
      tier={tier}
      reduced={reduced}
      column={448}
      header={header}
      onMode={onMode}
      onReady={setReady}
      scene={scene}
      shot={shot}
      overlay={overlay}
      set={{
        layout,
        // The daily has more to say under the board (its result, the rankings): beside the wall on a wide screen.
        dock: solo ? 'side' : 'foot',
        flat: (
          <div className="mx-auto w-full max-w-[28rem] px-3 pt-3">
            <div ref={mode.wall ? undefined : attach} className="relative">
              {inner}
              {!mode.wall && <Callout word={usedWord} holdMs={2400} className="absolute inset-x-0 top-[38%] z-30" />}
            </div>
          </div>
        ),
        over: kit && <kit.SceneLayer host={kit.host} />,
        pins: (
          <>
            <SetPin at={place} width={WALL_W} className="pointer-events-auto">
              <style>{WALL_CSS}</style>
              <div ref={mode.wall ? attach : undefined} className="relative w-[360px] sm:w-[470px]" data-grid-wall>{inner}</div>
            </SetPin>
            <Callout word={word} className="absolute inset-x-0 top-[24%] z-10" />
            <Callout word={usedWord} holdMs={2400} className="absolute inset-x-0 top-[24%] z-10" />
          </>
        ),
      }}
    >
      <div className="mx-auto flex w-full max-w-[28rem] flex-col px-3 pb-3 pt-1">{foot}</div>
    </MatchStage>
  );
}

/** The Stamp: the square gets one too, as he slams the first one down. */
function StampMark({ box, tone }: { box: WallRect; tone: string }) {
  return (
    <motion.span aria-hidden className="pointer-events-none absolute z-20 grid place-items-center" style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
      initial={{ scale: 2.4, opacity: 0, rotate: -30 }} animate={{ scale: [2.4, 0.94, 1, 1], opacity: [0, 1, 1, 0], rotate: -14 }} transition={{ duration: 2.6, times: [0, 0.07, 0.12, 1], ease: 'easeOut' }}>
      <span className="grid aspect-square w-[78%] place-items-center rounded-full border-[5px] border-double text-4xl font-black" style={{ borderColor: '#fff', color: '#fff', background: `${tone}66` }}>✓</span>
    </motion.span>
  );
}

/** The ball arriving: a ring off the square and pieces of it flying (red and short when it comes back out). */
function Impact({ box, tone, off }: { box: WallRect; tone: string; off: boolean }) {
  return (
    <span aria-hidden className="pointer-events-none absolute z-20" style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
      <motion.span className="absolute inset-0 rounded-[18px]" style={{ background: off ? tone : '#fff' }} initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} transition={{ duration: off ? 0.5 : 0.35 }} />
      <motion.span className="absolute inset-0 rounded-full border-[5px]" style={{ borderColor: tone }} initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: off ? 1.3 : 2.1, opacity: 0 }} transition={{ duration: 0.55, ease: 'easeOut' }} />
      {Array.from({ length: off ? 6 : 14 }, (_, i) => {
        const a = (i / (off ? 6 : 14)) * Math.PI * 2 + 0.3;
        const d = box.w * (off ? 0.6 : 0.95 + (i % 3) * 0.2);
        return (
          <motion.span key={i} className="absolute left-1/2 top-1/2 h-2.5 w-1.5 rounded-sm" style={{ background: i % 3 === 0 ? '#fff' : tone }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d + 24, opacity: 0, rotate: 260 }} transition={{ duration: 0.7, ease: [0.15, 0.8, 0.4, 1] }} />
        );
      })}
    </span>
  );
}

const TARGET = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60' fill='none' stroke='white' stroke-opacity='.38' stroke-width='1.6'%3E%3Ccircle cx='30' cy='30' r='17'/%3E%3Ccircle cx='30' cy='30' r='7'/%3E%3Cpath d='M30 6v10M30 44v10M6 30h10M44 30h10'/%3E%3C/svg%3E\")";
/** The real board as the goal wall: room for the posts between the clues and the squares, and the squares as targets. */
const WALL_CSS = [
  '[data-grid-wall] [data-grid-anchor="board"] { gap: 9px; }',
  '[data-grid-wall] [data-grid-anchor="board"] > :nth-child(4n+1) { margin-right: 7px; }',
  '[data-grid-wall] [data-grid-anchor="board"] > :nth-child(-n+4) { margin-bottom: 7px; }',
  '[data-grid-wall] [data-grid-anchor^="cell-"] { opacity: 1 !important; backdrop-filter: none; }',
  `[data-grid-wall] [data-grid-anchor^="cell-"]:not([class*="border-brand"]):not(:hover):not(:focus-visible) { border-color: rgba(255,255,255,0.5); }`,
  `[data-grid-wall] [data-grid-anchor^="cell-"]:not(:has([data-stage-label])) { background: rgba(7,18,43,0.5) ${TARGET} center / 62% no-repeat; }`,
  '[data-grid-wall] [data-grid-anchor^="cell-"]:has([data-stage-label]).border-brand-cyan { background: linear-gradient(160deg, rgba(28,176,246,0.92), rgba(16,66,160,0.94)); }',
  '[data-grid-wall] [data-grid-anchor^="cell-"]:has([data-stage-label]).border-brand-red-soft { background: linear-gradient(160deg, rgba(255,75,75,0.92), rgba(140,20,40,0.94)); }',
  '[data-grid-wall] [data-grid-anchor^="cell-"] [data-stage-label] { color: #fff; font-size: 11px; text-shadow: 0 1px 3px rgba(0,0,0,0.6); }',
  '[data-grid-wall] [data-grid-anchor^="cell-"] > .text-lg { visibility: hidden; }',
  // A finished board's open squares carry the answers they would have taken: no target behind the names.
  '[data-grid-wall] [data-grid-anchor^="cell-"]:has([data-grid-recap]) { background: rgba(7,18,43,0.86) !important; border-color: rgba(255,255,255,0.28) !important; }',
].join('\n');

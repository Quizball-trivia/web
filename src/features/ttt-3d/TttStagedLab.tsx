'use client';

/**
 * Dev prototype (/dev/ttt-3d): Tic Tac Toe the Quiz Match way — the real 2D game in front (football-grid's own HUD,
 * board, win line and answer sheet, fed the mock match through ttt3d.grid) and the 3D match stage behind it
 * (features/stage), which plays out what the game does: the walk-on, a hop for a claim, a groan for a miss, the
 * winner's tifo and celebration on a line. Invented content only. The 3D-board version is kept at `?v=board`.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { MotionConfig } from 'motion/react';
import { Shirt, Smartphone } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { useLocker } from '@/features/play-redesign/cosmetics/locker';
import { MATCHDAY_MIX } from '@/features/zone-match/zoneMatch.tifos';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { CriterionHeader, FOOTBALL_GRID_COPY, FootballGridTurnPanel, GridHud, GridResultHero, MatchBoard, completionTitle } from '@/features/football-grid/FootballGridFlowScreen';
import { criterionLabel as localizedCriterionLabel } from '@/features/football-grid/criterionLabel';
import type { FootballGridCriterionView } from '@/lib/realtime/socket.types';
import type { Locale } from '@/lib/i18n/locale';
import { GridWinLine } from '@/features/football-grid/components/GridWinLine';
import { MatchStage, StageReadout, groundTarget, type GroundUpright, type StageSeat } from '@/features/stage/MatchStage';
import { useStageCue, type StageCue } from '@/features/stage/stageCue';
import type { AvatarCustomization } from '@/types/game';
import { KICK_LAND_MS as MATCH_KICK_LAND_MS, STREET_KICK_LAND_MS, stageCelebrationMs } from '@/features/stage/stageTiming';
import { createFpsMeter, type StageTier, type StageTierChoice } from '@/features/stage/stageTier';
import { TTT_LOOKS, TTT_RIVAL, footballerFace, tttContent } from './ttt3d.fixtures';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import type { FootballGridClaimState } from '@/lib/realtime/socket.types';

/** Invented players have no photos: their face is one of our avatars (the same one every time). */
const facePortrait = (claim: FootballGridClaimState) => (
  <AvatarDisplay customization={footballerFace(claim.displayName ?? claim.footballPlayerId)} size="sm" className="size-11 bg-white/10 ring-2 ring-white/25 shadow-[0_5px_15px_rgba(0,0,0,.35)] sm:size-12" />
);
import type { Seat, SceneEvent, TttState, TttTiming } from './ttt3d.game';
import { useTttGame, type TttDemo } from './useTttGame';
import { RIVAL_INFO, rosterOf, SELF_ID, gridSeries, gridState } from './ttt3d.grid';
import { Ttt3DLockerPanel, type TttItems, type TttOwned } from './Ttt3DLockerPanel';
import { DEFAULT_BALL, TRICK_LABEL, ballFor, boughtCelebrations, celebrationFor, seedOf, stageTifoFor, trickFor, tricksOf } from '@/features/locker-games/shuffle';
import { useMyCosmetics } from '@/features/play-redesign/cosmetics/quizMatchItems';
import { stageTifo } from '@/features/stage/myLoadout';
import { useCardAnimationLocker } from '@/features/card-animations/api';

/** The rival's purchases in the lab: a couple of celebrations, a tifo and two card animations that kick. */
const RIVAL_OWNED: TttOwned = { celebrations: ['samba', 'dab'], tifos: ['torch-wave'], cards: ['rabona-lift', 'keepy-ups'], balls: ['classicred', 'aztec86'] };
const RIVAL_TRICKS = tricksOf(RIVAL_OWNED.cards);
import { TttPlayground } from './TttPlayground';

/** The real game's beats: a claim hands the turn over at once (the board pops the claim; the stage hops). */
const STAGED_TIMING: TttTiming = { introMs: 2_600, claimLockMs: 1_100, missLockMs: 900, nextBoardMs: 1_600 };
/** With the board on the pitch a claim is a run and a kick: the turn hands over once the ball has landed. */
const kickedTiming = (land: Record<Seat, number>): TttTiming => ({ ...STAGED_TIMING, claimLockMs: land.you + 300, claimLockBySeat: { you: land.you + 300, rival: land.rival + 300 } });
/** The lab's own words in Georgian (other languages: the game's grid copy where it has them, else English). */
const LAB_KA = {
  unknown: 'ასეთ ფეხბურთელს ვერ ვიცნობთ',
  rivalMissed: 'მეტოქემ ააცდინა',
  locked: 'დაფა შეივსო',
  skipYou: 'გამოტოვე',
  skipRival: 'მეტოქემ გამოტოვა',
  timeoutYou: 'დრო ამოიწურა — სვლა გადავიდა',
  timeoutRival: 'მეტოქეს დრო ამოეწურა',
  squares: 'უჯრები ამ თამაშში',
  gamesWon: 'მოგებული თამაშები',
  nextGame: 'შემდეგი თამაში',
};
type GridCopy = { [K in 'alreadyUsed' | 'wrong' | 'drawRequested' | 'noteDrawAgreed' | 'drawDeclinedNote']: string };
/** A note in the player's language: English keeps the game's own sentence (it names the player). */
function noteText(note: NonNullable<TttState['note']>, locale: Locale, copy: GridCopy): string {
  if (locale === 'en') return note.text;
  const ka = locale === 'ka';
  const you = note.by === 'you';
  switch (note.code) {
    case 'unknown':
      return you ? (ka ? LAB_KA.unknown : note.text) : ka ? LAB_KA.rivalMissed : note.text;
    case 'used':
      return you ? copy.alreadyUsed : ka ? LAB_KA.rivalMissed : note.text;
    case 'wrong':
      return you ? copy.wrong : ka ? LAB_KA.rivalMissed : note.text;
    case 'locked':
      return ka ? LAB_KA.locked : note.text;
    case 'skip':
      return ka ? (you ? LAB_KA.skipYou : LAB_KA.skipRival) : note.text;
    case 'timeout':
      return ka ? (you ? LAB_KA.timeoutYou : LAB_KA.timeoutRival) : note.text;
    case 'drawRequested':
      return copy.drawRequested;
    case 'drawAgreed':
      return copy.noteDrawAgreed;
    case 'drawDeclined':
      return copy.drawDeclinedNote;
  }
}
const labWord = (locale: Locale, key: 'squares' | 'gamesWon' | 'nextGame', en: string) => (locale === 'ka' ? LAB_KA[key] : en);

/** A media query, kept live (a resized window re-renders). */
function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (on) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', on);
      return () => m.removeEventListener('change', on);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
/** Narrow screens (a window resized to a phone width moves the lab's buttons too). */
const usePhoneWidth = () => useMediaQuery('(max-width: 640px)');
// Also a phone on its side: under ~480 px tall the board on the pitch shrinks to slivers between the HUD and the bar.
const CRAMPED_QUERY = '(max-width: 340px), (max-height: 640px) and (max-width: 640px), (max-height: 480px)';

/** Bumps when the page comes back from the background (a sheet left mid-exit there is dropped, not finished). */
function useResumeCount(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const on = () => {
      if (document.visibilityState === 'visible') setCount((c) => c + 1);
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return count;
}

/** Over everything on a phone held sideways: turn it upright (the game waits; nothing is lost). */
function TurnUpright({ locale }: { locale: Locale }) {
  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-3 bg-surface-page px-6 text-center font-poppins text-white" role="alert" data-ttt-turn-upright>
      <Smartphone className="size-10 text-brand-yellow" aria-hidden />
      <p className="text-base font-black">{locale === 'ka' ? 'შეაბრუნე ტელეფონი ვერტიკალურად' : 'Turn your phone upright'}</p>
      <p className="max-w-xs text-sm text-white/60">{locale === 'ka' ? 'დაფა და სტადიონი ერთად მხოლოდ ასე ეტევა.' : 'The board and the stadium only fit together that way.'}</p>
    </div>
  );
}

/** How long the HUD steps back for a raised tifo (the stage holds it about this long). */
const TIFO_WALK_ON_MS = 4_500;
const TIFO_WIN_MS = 5_500;
const NO_LANDINGS: Record<number, number> = {};
const NO_CELLS: number[] = [];
const seatIndex = (s: Seat) => (s === 'you' ? 0 : 1);
/** A celebration, or one per game (picked from what the seat bought). */
type Pick = string | ((game: number) => string);

export interface TttStagedLabProps {
  tier?: StageTierChoice;
  demo?: TttDemo;
  reduced?: boolean;
  items?: Partial<TttItems>;
  panel?: boolean;
  /** The board flat in front of the stage instead of lying on the pitch. */
  flat?: boolean;
  /** Step-through playground: no autoplay, no clock, every move a button. */
  playground?: boolean;
  /** Variant (`?moves=street`): claims are street tricks on the spot instead of match kicks. */
  street?: boolean;
  /** Variant (`?arena=futsal`): an indoor futsal hall instead of the stadium. */
  arena?: 'stadium' | 'futsal';
}

const criterionText = (c: FootballGridCriterionView, locale: Locale) => localizedCriterionLabel(c, locale);

/** Over the crowd the outline-only Skip / Draw buttons vanish: solid dark fills on the stage only. */
const HUD_ON_STAGE_CSS = [
  '[data-ttt-hud] [data-grid-anchor="hud-actions"] button { background-color: rgba(7,18,43,0.92); }',
  '[data-ttt-hud] [data-grid-anchor="hud-actions"] button:disabled { opacity: 0.7; }',
  // A finished game has no one to move: no turn pill over the result.
  '[data-ttt-hud][data-ttt-over] [data-grid-anchor="turn-pill"] { visibility: hidden; }',
  // "Declined — try again in a few turns" under the buttons: faint grey text vanished into the crowd.
  '[data-ttt-hud] p[class*="text-white/45"] { display: table; margin: 6px auto 0; padding: 3px 10px; border-radius: 9999px; background: rgba(7,18,43,0.92); color: rgba(255,255,255,0.85); font-size: 11px; }',
].join('\n');

/** The HUD ticks on its own (the turn clock), so the board and the stage never re-render with it. */
function TttHud({ state, act, look, live }: { state: TttState; act: ReturnType<typeof useTttGame>['act']; look: AvatarCustomization; live: boolean }) {
  const { locale } = useLocale();
  const copy = FOOTBALL_GRID_COPY[locale] ?? FOOTBALL_GRID_COPY.en;
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 250);
    return () => window.clearInterval(id);
  }, []);
  // On the game's own clock (`live`), not this 250 ms tick: the turn pill changes with the board and the answer bar.
  const grid = gridState(state, live ? Math.max(now, state.lockedUntil) : Math.min(now, state.lockedUntil - 1));
  const over = state.status === 'won' || state.status === 'drawn';
  return (
    <div className="mx-auto w-full max-w-[28rem] px-3 pt-2" data-ttt-hud data-ttt-over={over || undefined}>
      <style>{HUD_ON_STAGE_CSS}</style>
      <GridHud
        state={grid}
        series={gridSeries(state)}
        selfUserId={SELF_ID}
        selfName={copy.you}
        selfCustomization={look}
        opponent={RIVAL_INFO}
        remaining={grid.turnRemainingMs ?? 0}
        isMyTurn={grid.phase === 'turn' && grid.currentPlayerUserId === SELF_ID}
        copy={copy}
        pendingCommand={false}
        myOfferPending={state.draw.pending === 'you'}
        onSkip={() => act({ type: 'skip' })}
        onOfferDraw={() => act({ type: 'requestDraw' })}
      />
    </div>
  );
}

/**
 * The match, its HUD and its board, playing its moments on `cue`: for the lab (HUD in the stage's header) and the
 * stage gallery (HUD at the top of the body). `you`: your look and items; `rivalCelebration`: the rival's.
 */
export function useTttStaged({ cue, you, rivalCelebration, demo = false, reduced = false, kicking = false, manual = false, street = false, tricks }: { cue: StageCue; you: { look: AvatarCustomization; celebration: Pick }; rivalCelebration: Pick; demo?: TttDemo; reduced?: boolean; kicking?: boolean; manual?: boolean; street?: boolean; tricks?: Partial<Record<Seat, boolean>> }) {
  // A seat that kicks with street tricks (the Street variant, or card animations it bought) lands later: the board, the
  // turn and the result wait for its own landing.
  const landYou = street || tricks?.you ? STREET_KICK_LAND_MS : MATCH_KICK_LAND_MS;
  const landRival = street || tricks?.rival ? STREET_KICK_LAND_MS : MATCH_KICK_LAND_MS;
  const landOf = useCallback((seat: Seat) => (seat === 'you' ? landYou : landRival), [landYou, landRival]);
  const { locale } = useLocale();
  const copy = FOOTBALL_GRID_COPY[locale] ?? FOOTBALL_GRID_COPY.en;
  const look = you.look;
  const items = { celebration: you.celebration };
  const pick = (p: Pick, game: number) => (typeof p === 'function' ? p(game) : p);
  // The autopilot's next board waits for this screen's own result (below), not a fixed time.
  const { state, act, live } = useTttGame(demo, STAGED_TIMING, manual, false);
  useEffect(() => act({ type: 'timing', timing: { ...(kicking ? kickedTiming({ you: landYou, rival: landRival }) : STAGED_TIMING), clockless: manual } }), [act, kicking, manual, landYou, landRival]);

  // With the board on the pitch, a claimed square shows once the kicked ball lands in it (and the line after that).
  // Per game (`round`): a landing left over from the last game never hides a square of the next.
  const [landingByRound, setLanding] = useState<{ round: number; cells: Record<number, number> }>({ round: -1, cells: {} });
  const landing = landingByRound.round === state.round ? landingByRound.cells : NO_LANDINGS;
  const kickingRef = useRef(kicking);
  useEffect(() => {
    kickingRef.current = kicking;
  });

  // The game's events → the stage's cues (each id once). Landings and the delayed win belong to their claim, so they
  // are not cancelled by the next event: only when the screen goes.
  const played = useRef(0);
  const timers = useRef(new Set<number>());
  // A new game (or leaving) cancels the last game's pending landings and win cue.
  useEffect(() => {
    const live = timers.current;
    return () => {
      live.forEach((t) => window.clearTimeout(t));
      live.clear();
    };
  }, [state.round]);
  // While a tifo is up (the walk-on, a win) nothing on the HUD can be used: it steps back so the stand shows through it
  // (on a phone the stand sits right behind it).
  // Counted per game: a new game cancels the last one's timers, so its count can't be left standing.
  const [tifoCount, setTifoCount] = useState({ round: -1, n: 0 });
  const tifoUp = tifoCount.round === state.round ? tifoCount.n : 0;
  const showTifo = (after: number, length: number) => {
    const round = state.round;
    const bump = (by: number) => setTifoCount((c) => ({ round, n: Math.max(0, (c.round === round ? c.n : 0) + by) }));
    later(after, () => bump(1));
    later(after + length, () => bump(-1));
  };
  const later = useCallback((ms: number, run: () => void) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      run();
    }, ms);
    timers.current.add(id);
  }, []);
  useEffect(() => {
    for (const e of state.events as SceneEvent[]) {
      if (e.id <= played.current) continue;
      played.current = e.id;
      const target = e.kind === 'claim' && kickingRef.current ? groundTarget(document.querySelector(`[data-stage-ground] [data-grid-anchor="cell-${e.cell}"]`)) : null;
      if (e.kind === 'intro') {
        cue.onIntro();
        showTifo(0, TIFO_WALK_ON_MS);
      }
      else if (e.kind === 'claim' && target) {
        const finisher = (state.events as SceneEvent[]).some((x) => x.kind === 'win' && x.id === e.id + 1);
        cue.onKick(seatIndex(e.by), target, { finisher });
        const cell = e.cell;
        const round = state.round;
        const ms = landOf(e.by);
        setLanding((l) => ({ round, cells: { ...(l.round === round ? l.cells : {}), [cell]: performance.now() + ms } }));
        later(ms, () => setLanding((l) => { if (l.round !== round) return l; const cells = { ...l.cells }; delete cells[cell]; return { round, cells }; }));
      } else if (e.kind === 'claim') cue.onCorrect(seatIndex(e.by));
      else if (e.kind === 'miss') cue.onMiss(seatIndex(e.by));
      else if (e.kind === 'win' || e.kind === 'drawn') {
        const by = e.kind === 'win' ? seatIndex(e.by) : null;
        const wait = kickingRef.current ? (e.kind === 'win' ? landOf(e.by) : Math.max(landYou, landRival)) + 150 : 0;
        if (wait) later(wait, () => cue.onWin(by));
        else cue.onWin(by);
        if (e.kind === 'win') showTifo(wait, TIFO_WIN_MS);
      } else if (e.kind === 'reset') cue.onReset();
      else if (e.kind === 'celebrate') cue.onCelebrate(seatIndex(e.by));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- state.round is read with the events it came with
  }, [state.events, cue, later, landOf, landYou, landRival]);
  useEffect(() => {
    cue.onTurn(live ? seatIndex(state.turn) : null);
  }, [cue, live, state.turn]);


  // A square stays picked only during the turn it was picked in.
  const [picked, setPicked] = useState<{ cell: number; turn: number; round: number } | null>(null);
  const [answer, setAnswer] = useState('');
  const pickable = live && state.turn === 'you' && !demo;
  const selected = pickable && picked && picked.round === state.round && picked.turn === state.turnNumber && !state.cells[picked.cell] ? picked.cell : null;
  const onSelect = useCallback((cell: number) => {
    setPicked({ cell, turn: state.turnNumber, round: state.round });
    setAnswer('');
  }, [state.turnNumber, state.round]);

  // The result waits for the winner's celebration on the stage (it would cover nothing, but it would steal the moment).
  const [showResult, setShowResult] = useState(false);
  useEffect(() => {
    setShowResult(false);
    if (state.status !== 'won' && state.status !== 'drawn') return;
    const celebration = pick(state.winner === 'you' ? items.celebration : rivalCelebration, state.round);
    const land = state.winner ? landOf(state.winner) : Math.max(landYou, landRival);
    const wait = (kicking ? land : 0) + (state.status === 'won' ? 1_800 + stageCelebrationMs(celebration, reduced) : 2_200);
    const id = window.setTimeout(() => setShowResult(true), wait);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per result, with the items it ended with
  }, [state.status, state.round]);
  // Autopilot: the next game once its result has been up long enough to read.
  useEffect(() => {
    if (!demo || manual || !showResult) return;
    const id = window.setTimeout(() => act({ type: 'next' }), 3_500);
    return () => window.clearTimeout(id);
  }, [demo, manual, showResult, act]);

  // Again when the board goes live: the hand-over to the next turn waits for the claim to land (ttt3d.grid).
  const grid = useMemo(() => gridState(state, live ? Math.max(performance.now(), state.lockedUntil) : performance.now()), [state, live]);
  const shownGrid = useMemo(() => (Object.keys(landing).length ? { ...grid, claims: grid.claims.filter((c) => !(c.cellIndex in landing)) } : grid), [grid, landing]);
  const lineShown = state.status === 'won' && state.line && state.line.every((i) => !(i in landing));
  const series = gridSeries(state);
  const over = state.status === 'won' || state.status === 'drawn';
  const won = state.winner === 'you';
  const myClaims = state.cells.filter((c) => c?.by === 'you').length;
  const theirClaims = state.cells.filter((c) => c?.by === 'rival').length;

  // The sheet's exit takes a moment: a second tap on Submit there must not land on what lies beneath it.
  const [closing, setClosing] = useState(false);
  const closeSheet = () => {
    setClosing(true);
    later(900, () => setClosing(false));
  };
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selected === null || !answer.trim()) return;
    act({ type: 'answer', cell: selected, name: answer });
    setPicked(null);
    setAnswer('');
    closeSheet();
  };

  const resumed = useResumeCount();
  const hud = (
    <div style={{ opacity: tifoUp > 0 ? 0.28 : 1, transition: 'opacity 0.45s' }} data-ttt-tifo-up={tifoUp > 0 || undefined}>
      <TttHud state={state} act={act} look={look} live={live} />
    </div>
  );
  const roster = useMemo(rosterOf, []);
  // The square under the pointer (or picked): its two criteria and its player, said flat under the board.
  const [hovered, setHovered] = useState<number | null>(null);
  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    const cell = (e.target as Element).closest('[data-grid-anchor^="cell-"]')?.getAttribute('data-grid-anchor');
    setHovered(cell ? Number(cell.slice(5)) : null);
  };
  const board = (
    <div className="relative" onPointerOver={onPointer} onPointerLeave={() => setHovered(null)}>
      <MotionConfig reducedMotion={reduced ? 'always' : 'user'}>
      <MatchBoard key={state.round} state={shownGrid} selfUserId={SELF_ID} locale={locale} selectedCell={selected} onSelect={onSelect} renderPortrait={tttContent.real ? undefined : facePortrait} selectableCells={pickable ? null : NO_CELLS} />
      </MotionConfig>
      {lineShown && state.line && <GridWinLine cells={state.line} tone={won ? 'self' : 'rival'} />}
    </div>
  );
  const focus = selected ?? hovered;
  const focusClaim = focus === null ? null : shownGrid.claims.find((c) => c.cellIndex === focus) ?? null;
  const focusLine =
    focus === null ? null : (
      <p className="mt-2 text-center font-poppins text-sm font-black text-white" data-ttt-focus>
        {criterionText(shownGrid.board.rows[Math.floor(focus / 3)], locale)} <span className="text-white/50">×</span> {criterionText(shownGrid.board.columns[focus % 3], locale)}
        {focusClaim && <span className={focusClaim.claimantUserId === SELF_ID ? 'text-brand-cyan' : 'text-brand-red-soft'}> · {focusClaim.displayName}</span>}
      </p>
    );
  // On the pitch the headers stand upright at their spots (never foreshortened); the board's own headers are hidden
  // there (GroundFelt). A claimed square shows its player's face and name inside it, as in the game (owner 12-08).
  const uprights: GroundUpright[] = [
    ...shownGrid.board.columns.map((c, i) => ({ key: `col-${state.round}-${c.id}`, anchor: `[data-grid-anchor="board"] > :nth-child(${i + 2})`, node: <UprightHeader criterion={c} axis="column" locale={locale} /> })),
    ...shownGrid.board.rows.map((c, i) => ({ key: `row-${state.round}-${c.id}`, anchor: `[data-grid-anchor="board"] > :nth-child(${5 + i * 4})`, node: <UprightHeader criterion={c} axis="row" locale={locale} /> })),
  ];
  const body = (
  <div className="mx-auto flex w-full max-w-[28rem] flex-col px-3 pb-6 pt-3">
    {showResult && over && createPortal(
      // Over the whole screen, outside the stage's scrolling and blurred panels (where it fell below the fold or was
      // clipped), and above the lab's own panel.
      <div
        className="fixed inset-x-0 bottom-0 z-[60] mx-auto max-h-[85dvh] w-full max-w-[28rem] overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-10 text-center"
        style={{ background: 'linear-gradient(to top, rgba(5,11,18,0.97) 72%, rgba(5,11,18,0))' }}
        data-ttt-result
      >
        <GridResultHero
          copy={copy}
          title={completionTitle(grid.completionReason, won, state.status === 'drawn', copy, series, SELF_ID)}
          tone={state.status === 'drawn' ? 'draw' : won ? 'win' : 'loss'}
          selfName={copy.you}
          selfCustomization={look}
          opponentName={TTT_RIVAL.name}
          opponentCustomization={TTT_RIVAL.look}
          note={state.series.over ? labWord(locale, 'gamesWon', 'Games won') : labWord(locale, 'squares', 'Squares this game')}
          myScore={state.series.over ? state.series.you : myClaims}
          theirScore={state.series.over ? state.series.rival : theirClaims}
        />
        <button type="button" onClick={() => act({ type: 'next' })} className="mt-4 h-12 w-full rounded-2xl bg-brand-green text-sm font-black uppercase tracking-wide text-white" data-ttt-next>
          {state.series.over ? copy.rematch ?? 'Play again' : labWord(locale, 'nextGame', 'Next game')}
        </button>
      </div>,
      document.body,
    )}
    {focusLine}
    {state.note && (
      <p role="status" className={`mt-3 text-center text-xs font-bold ${state.note.tone === 'bad' ? 'text-brand-red-soft' : state.note.tone === 'good' ? 'text-brand-green' : 'text-brand-yellow'}`}>
        {noteText(state.note, locale, copy)}
      </p>
    )}
    {!over && (
      <FootballGridTurnPanel
        key={resumed}
        state={grid}
        locale={locale}
        isMyTurn={pickable}
        selectedCell={selected}
        answer={answer}
        onAnswerChange={setAnswer}
        onSubmit={onSubmit}
        onCancel={() => {
          setPicked(null);
          closeSheet();
        }}
        roster={roster}
      />
    )}
  </div>
  );
  // The answer sheet or the result is up: the lab's own buttons step aside on a phone.
  const covered = selected !== null || closing || (showResult && over);
  return { hud, board, body, act, state, uprights, live, covered };
}

/**
 * The board as it lies on the grass: a dark felt with a white frame behind the real board, and its empty squares
 * drawn solid (the live board's faint empty squares are made for its dark page, not for grass).
 */
function GroundFelt({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[26px] p-2" style={{ background: 'rgba(7,18,43,0.74)', boxShadow: '0 0 0 3px rgba(255,255,255,0.6), 0 10px 30px rgba(0,0,0,0.35)' }} data-ttt-felt>
      <style>{GROUND_CELLS_CSS}</style>
      {children}
    </div>
  );
}
/** A real header card, stood upright over the pitch: bigger, bolder words, two lines at most. */
function UprightHeader({ criterion, axis, locale }: { criterion: FootballGridCriterionView; axis: 'column' | 'row'; locale: Locale }) {
  // The clue must be read whole before a square is picked: its words shrink (never cut, never split) until they fit
  // the card, which the stage resizes with the pitch (phone sizes, long Georgian clues, "Played with" + a full name).
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const fit = () => {
      const words = box.querySelector<HTMLElement>('button > span:last-child');
      const title = words?.lastElementChild as HTMLElement | null;
      const picture = box.querySelector<HTMLElement>('button > span:nth-of-type(2)');
      if (!words || !title) return;
      const eyebrow = title.previousElementSibling as HTMLElement | null;
      const whole = (el: HTMLElement) => el.scrollWidth <= el.clientWidth + 2 && el.scrollHeight <= el.clientHeight + 1;
      const sizeTo = (low: number) => {
        for (let px = FIT_MAX_PX; px >= low; px -= 0.5) {
          title.style.setProperty('font-size', `${px}px`, 'important');
          eyebrow?.style.setProperty('font-size', `${Math.min(9.5, px)}px`, 'important');
          if (whole(title) && (!eyebrow || whole(eyebrow)) && words.scrollHeight <= words.clientHeight + 1) return true;
        }
        return false;
      };
      picture?.style.removeProperty('display');
      title.style.removeProperty('overflow-wrap');
      // The crest or photo stays (owner QA: a clue is read by its picture too): the words shrink first. Only words that
      // still run out of height drop it; a word too wide for the card breaks instead (below), the picture can't help.
      if (sizeTo(FIT_MIN_PX)) return;
      if (picture && words.scrollHeight > words.clientHeight + 1) {
        picture.style.setProperty('display', 'none', 'important');
        if (sizeTo(FIT_MIN_PX)) return;
      }
      // A single word wider than the card (a long Georgian word): it may break rather than be cut.
      title.style.setProperty('overflow-wrap', 'anywhere', 'important');
      sizeTo(FIT_MIN_PX);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    return () => watch.disconnect();
  }, [criterion.id, locale]);
  return (
    // A row header keeps within its row's height on the pitch (--upright-h, set by the stage), or the three overlap.
    <div ref={ref} className="drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]" style={{ height: axis === 'row' ? 'min(88px, var(--upright-h, 88px))' : 88 }} data-ttt-upright>
      <CriterionHeader criterion={criterion} axis={axis} locale={locale} />
    </div>
  );
}

/** The upright clue's words: from this size down to the smallest that still reads (px). */
const FIT_MAX_PX = 12.5;
const FIT_MIN_PX = 7.5;

const GROUND_CELLS_CSS = [
  '[data-stage-ground] [data-ttt-felt] [data-grid-anchor="board"] > button:not([data-grid-anchor]) { visibility: hidden; }',
  // The upright header card: a smaller crest, the words big, bold and whole (never split inside a word), two lines.
  '[data-ttt-upright] button { padding: 6px 4px !important; gap: 3px !important; }',
  '[data-ttt-upright] button > span:nth-of-type(2) { height: 26px !important; }',
  // A teammate's or manager's photo stays a whole circle (a 26 px high crest box cut it to a strip of eyes).
  '[data-ttt-upright] button > span:nth-of-type(2).rounded-full { width: 36px !important; height: 36px !important; }',
  // Up to three lines: a teammate clue ("Played with" + a full name) must be read whole before picking a square.
  '[data-ttt-upright] button > span:last-child > span:last-child { font-size: 11.5px !important; line-height: 1.1; -webkit-line-clamp: 4; overflow-wrap: normal !important; word-break: normal; }',
  '[data-ttt-upright] button > span:last-child > span:first-child:not(:last-child) { font-size: 9.5px !important; -webkit-line-clamp: 2; overflow-wrap: normal !important; word-break: normal; }',
  // Short or narrow uprights (a phone): a smaller picture and words, so a name like "Portugal" stays whole.
  '[data-ttt-upright] { container-type: size; }',
  '@container (max-height: 78px) { [data-ttt-upright] button { padding: 3px 3px !important; gap: 1px !important; } [data-ttt-upright] button > span:nth-of-type(2) { height: 18px !important; } [data-ttt-upright] button > span:nth-of-type(2).rounded-full { width: 20px !important; height: 20px !important; } [data-ttt-upright] button > span:last-child > span:last-child { font-size: 10px !important; line-height: 1.05; } }',
  '@container (max-width: 86px) { [data-ttt-upright] button > span:last-child > span:last-child { font-size: 10px !important; } }',
  // Georgian clues run longer: a fourth line, a touch smaller.
  '[data-ttt-upright] button > span:last-child:lang(ka) > span:last-child { -webkit-line-clamp: 4; font-size: 9.5px !important; line-height: 1.05; }',
  // A claimed square's name under its face: a touch bigger on the pitch, where the board lies back.
  '[data-stage-ground] [data-ttt-felt] [data-grid-anchor^="cell-"] [data-stage-label] { font-size: 11px; }',
  '[data-ttt-felt] [data-grid-anchor^="cell-"] { opacity: 1 !important; }',
  '[data-ttt-felt] [data-grid-anchor^="cell-"]:not([class*="border-brand"]):not(:hover):not(:focus-visible) { border-color: rgba(255,255,255,0.55); background-color: rgba(255,255,255,0.07); }',
  '[data-ttt-felt] [data-grid-anchor^="cell-"] > span { color: rgba(255,255,255,0.35); }',
].join('\n');

export function TttStagedLab({ tier: tierPreset = 'auto', demo = false, reduced = false, items: itemPreset, panel: panelPreset = false, flat: flatPreset = false, playground: playgroundPreset = false, street: streetPreset = false, arena: arenaPreset = 'stadium' }: TttStagedLabProps) {
  const [playground, setPlayground] = useState(playgroundPreset);
  const [street, setStreet] = useState(streetPreset);
  const [arena, setArena] = useState(arenaPreset);
  const locker = useLocker();
  // Owner 12-08: what each seat bought; nothing bought plays the default set, otherwise each game picks at random.
  const [ownedState, setOwnedState] = useState<TttOwned>(() => ({ celebrations: boughtCelebrations(locker.celebrations), tifos: locker.tifos.filter((id) => id !== MATCHDAY_MIX), cards: [], balls: locker.balls.filter((id) => id !== DEFAULT_BALL) }));
  // Card animations come from the account until the panel changes them.
  const accountCards = useCardAnimationLocker().locker?.owned;
  const [cardsOverride, setCardsOverride] = useState<string[] | null>(null);
  const owned = useMemo<TttOwned>(() => ({ ...ownedState, cards: cardsOverride ?? accountCards ?? [] }), [ownedState, cardsOverride, accountCards]);
  const setOwned = useCallback((o: TttOwned) => {
    setOwnedState(o);
    setCardsOverride(o.cards);
  }, []);
  const [items, setItems] = useState<TttItems>(() => ({
    celebration: itemPreset?.celebration ?? locker.celebration,
    ball: (itemPreset?.ball ?? locker.ball) as BallStyle,
    tifo: itemPreset?.tifo ?? (locker.tifo === MATCHDAY_MIX ? 'roaring-lion' : locker.tifo),
    look: itemPreset?.look ?? 'green',
  }));
  const [choice, setChoice] = useState<StageTierChoice>(tierPreset);
  const [shownTier, setShownTier] = useState<StageTier | null>(null);
  const [meter] = useState(createFpsMeter);
  const [panelOpen, setPanelOpen] = useState(panelPreset);
  const phone = usePhoneWidth();
  // A screen too small for the board on the pitch to be read (the iPhone SE): the board stands flat in front instead.
  const flat = useMediaQuery(CRAMPED_QUERY) || flatPreset;
  // A phone on its side has no room for the board and the stadium together (QA 12-09): it asks to be turned upright.
  const sideways = useMediaQuery('(max-height: 480px) and (orientation: landscape) and (pointer: coarse)');
  const { locale } = useLocale();

  const cue = useStageCue();
  const look = TTT_LOOKS.find((l) => l.id === items.look)?.look ?? TTT_LOOKS[0].look;
  const [mode, setMode] = useState<{ mode: 'set' | 'ground' | 'wings' | 'band'; reduced: boolean }>({ mode: 'band', reduced });
  const onMode = useCallback((m: 'set' | 'ground' | 'wings' | 'band', o: { reduced: boolean }) => setMode({ mode: m, reduced: o.reduced }), []);
  // Owner 12-16: your seat plays the ball, celebration and tifo you equipped (the avatar editor); the rival's are seeded.
  const mine = useMyCosmetics();
  const youCelebration = mine.celebration;
  const rivalCelebration = useCallback((game: number) => celebrationFor(RIVAL_OWNED.celebrations, seedOf(`ttt:${game}:rival`)), []);
  const youTricks = useMemo(() => tricksOf(owned.cards), [owned.cards]);
  const { hud, board, body, act, state, uprights, live, covered } = useTttStaged({ cue, you: { look, celebration: itemPreset?.celebration ?? youCelebration }, rivalCelebration, demo: playground ? false : demo, reduced: mode.reduced, kicking: mode.mode === 'ground' && !mode.reduced && flat !== true, manual: playground, street, tricks: { you: youTricks.length > 0, rival: RIVAL_TRICKS.length > 0 } });
  // Seeded per game shown (a new series doesn't replay the same picks).
  const game = state.round;
  // `?c= &b= &t=` (screenshots) fix the item instead of the equipped one.
  const picks = useMemo(() => {
    const tricks = trickFor(owned.cards, seedOf(`ttt:${game}:you:kick`));
    return {
      celebration: itemPreset?.celebration ?? youCelebration,
      tifo: itemPreset?.tifo ?? stageTifo(mine.tifo),
      ball: (itemPreset?.ball ?? mine.ball) as BallStyle,
      tricks,
      kicks: tricks.length ? `${TRICK_LABEL[tricks[0]]}, every claim this game` : 'Pass, drive, chip, volley, header (+ backheel, overhead)',
      equippedTifo: mine.tifo,
      preset: { celebration: !!itemPreset?.celebration, tifo: !!itemPreset?.tifo, ball: !!itemPreset?.ball },
    };
  }, [owned, game, youCelebration, mine.tifo, mine.ball, itemPreset?.celebration, itemPreset?.tifo, itemPreset?.ball]);
  const seats = useMemo<StageSeat[]>(
    () => [
      { name: FOOTBALL_GRID_COPY[locale]?.you ?? 'You', look, items: { celebration: picks.celebration, ball: picks.ball, tifo: picks.tifo, tricks: picks.tricks } },
      {
        name: TTT_RIVAL.name,
        look: TTT_RIVAL.look,
        items: { celebration: rivalCelebration(game), ball: ballFor(RIVAL_OWNED.balls, seedOf(`ttt:${game}:rival:ball`)) as BallStyle, tifo: stageTifoFor(RIVAL_OWNED.tifos, seedOf(`ttt:${game}:rival:tifo`)), tricks: trickFor(RIVAL_OWNED.cards, seedOf(`ttt:${game}:rival:kick`)) },
      },
    ],
    [look, picks, rivalCelebration, game, locale],
  );

  const controls = (
    <>
      <span className="hidden rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold text-white/85 sm:inline">
        <StageReadout tier={shownTier} meter={shownTier && shownTier !== '2d' ? meter : null} />
      </span>
      <button type="button" onClick={() => setArena((a) => (a === 'futsal' ? 'stadium' : 'futsal'))} aria-pressed={arena === 'futsal'} className={`rounded-full px-3 py-1 text-[11px] font-extrabold uppercase ${arena === 'futsal' ? 'bg-brand-yellow text-black' : 'bg-black/55 text-white'}`} data-ttt-arena>
        Futsal
      </button>
      <button type="button" onClick={() => setStreet((v) => !v)} aria-pressed={street} className={`rounded-full px-3 py-1 text-[11px] font-extrabold uppercase ${street ? 'bg-brand-yellow text-black' : 'bg-black/55 text-white'}`} data-ttt-street>
        Street
      </button>
      <button type="button" onClick={() => setPlayground((p) => !p)} aria-pressed={playground} className={`rounded-full px-3 py-1 text-[11px] font-extrabold uppercase ${playground ? 'bg-brand-yellow text-black' : 'bg-black/55 text-white'}`} data-ttt-playground-toggle>
        Playground
      </button>
      <button type="button" onClick={() => setPanelOpen((o) => !o)} className="flex items-center gap-1 rounded-full bg-brand-blue p-2 text-[11px] font-extrabold uppercase text-white sm:px-3 sm:py-1" aria-label="Locker" aria-expanded={panelOpen} data-ttt-locker>
        <Shirt className="size-3.5" /><span className="hidden sm:inline">Locker</span>
      </button>
    </>
  );
  const overlay = panelOpen && (
    <Ttt3DLockerPanel
      items={items}
      onItems={setItems}
      owned={owned}
      onOwned={setOwned}
      picks={picks}
      choice={choice}
      onChoice={setChoice}
      tier={shownTier}
      meter={shownTier && shownTier !== '2d' ? meter : null}
      stepped={0}
      dpr={1}
      onPlayCelebration={() => act({ type: 'preview', what: 'celebrate', by: 'you' })}
      onReplayEntrance={() => act({ type: 'preview', what: 'intro' })}
      onClose={() => setPanelOpen(false)}
      phone={phone}
    />
  );

  return (
    <div data-ttt3d-status={state.status}>
      {sideways && <TurnUpright locale={locale} />}
      {playground && <TttPlayground state={state} live={live} act={act} onClose={() => setPlayground(false)} />}
      <MatchStage seats={seats} cue={cue} kicks={street ? 'street' : 'match'} arena={arena} tier={choice} reduced={reduced} column={448} meter={meter} onTier={setShownTier} overlay={overlay} controls={phone && covered ? null : controls} header={hud} ground={flat ? null : { board: <GroundFelt>{board}</GroundFelt>, width: phone ? 350 : 460, uprights }} onMode={onMode}>
        {flat && board}
        {body}
      </MatchStage>
    </div>
  );
}

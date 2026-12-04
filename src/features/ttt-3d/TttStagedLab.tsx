'use client';

/**
 * Dev prototype (/dev/ttt-3d): Tic Tac Toe the Quiz Match way — the real 2D game in front (football-grid's own HUD,
 * board, win line and answer sheet, fed the mock match through ttt3d.grid) and the 3D match stage behind it
 * (features/stage), which plays out what the game does: the walk-on, a hop for a claim, a groan for a miss, the
 * winner's tifo and celebration on a line. Invented content only. The 3D-board version is kept at `?v=board`.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from 'react';
import { Shirt } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { useLocker } from '@/features/play-redesign/helplines/locker';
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
import { KICK_LAND_MS, stageCelebrationMs } from '@/features/stage/stageTiming';
import { createFpsMeter, type StageTier, type StageTierChoice } from '@/features/stage/stageTier';
import { TTT_LOOKS, TTT_RIVAL } from './ttt3d.fixtures';
import type { Seat, SceneEvent, TttState, TttTiming } from './ttt3d.game';
import { useTttGame, type TttDemo } from './useTttGame';
import { INVENTED_ROSTER, RIVAL_INFO, SELF_ID, gridSeries, gridState } from './ttt3d.grid';
import { Ttt3DLockerPanel, type TttItems } from './Ttt3DLockerPanel';
import { TttPlayground } from './TttPlayground';

/** The real game's beats: a claim hands the turn over at once (the board pops the claim; the stage hops). */
const STAGED_TIMING: TttTiming = { introMs: 2_600, claimLockMs: 1_100, missLockMs: 900, nextBoardMs: 1_600 };
/** With the board on the pitch a claim is a run and a kick: the turn hands over once the ball has landed. */
const KICKED_TIMING: TttTiming = { ...STAGED_TIMING, claimLockMs: KICK_LAND_MS + 300 };
const seatIndex = (s: Seat) => (s === 'you' ? 0 : 1);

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
}

const criterionText = (c: FootballGridCriterionView, locale: Locale) => localizedCriterionLabel(c, locale);

/** Over the crowd the outline-only Skip / Draw buttons vanish: solid dark fills on the stage only. */
const HUD_ON_STAGE_CSS = [
  '[data-ttt-hud] [data-grid-anchor="hud-actions"] button { background-color: rgba(7,18,43,0.92); }',
  '[data-ttt-hud] [data-grid-anchor="hud-actions"] button:disabled { opacity: 0.7; }',
].join('\n');

/** The HUD ticks on its own (the turn clock), so the board and the stage never re-render with it. */
function TttHud({ state, act, look }: { state: TttState; act: ReturnType<typeof useTttGame>['act']; look: AvatarCustomization }) {
  const { locale } = useLocale();
  const copy = FOOTBALL_GRID_COPY[locale] ?? FOOTBALL_GRID_COPY.en;
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 250);
    return () => window.clearInterval(id);
  }, []);
  const grid = gridState(state, now);
  return (
    <div className="mx-auto w-full max-w-[28rem] px-3 pt-2" data-ttt-hud>
      <style>{HUD_ON_STAGE_CSS}</style>
      <GridHud
        state={grid}
        series={gridSeries(state)}
        selfUserId={SELF_ID}
        selfName="You"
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
export function useTttStaged({ cue, you, rivalCelebration, demo = false, reduced = false, kicking = false, manual = false }: { cue: StageCue; you: { look: AvatarCustomization; celebration: string }; rivalCelebration: string; demo?: TttDemo; reduced?: boolean; kicking?: boolean; manual?: boolean }) {
  const { locale } = useLocale();
  const copy = FOOTBALL_GRID_COPY[locale] ?? FOOTBALL_GRID_COPY.en;
  const look = you.look;
  const items = { celebration: you.celebration };
  const { state, act, live } = useTttGame(demo, STAGED_TIMING, manual);
  useEffect(() => act({ type: 'timing', timing: { ...(kicking ? KICKED_TIMING : STAGED_TIMING), clockless: manual } }), [act, kicking, manual]);

  // With the board on the pitch, a claimed square shows once the kicked ball lands in it (and the line after that).
  const [landing, setLanding] = useState<Record<number, number>>({});
  const kickingRef = useRef(kicking);
  useEffect(() => {
    kickingRef.current = kicking;
  });

  // The game's events → the stage's cues (each id once). Landings and the delayed win belong to their claim, so they
  // are not cancelled by the next event: only when the screen goes.
  const played = useRef(0);
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const live = timers.current;
    return () => live.forEach((t) => window.clearTimeout(t));
  }, []);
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
      if (e.kind === 'intro') cue.onIntro();
      else if (e.kind === 'claim' && target) {
        const finisher = (state.events as SceneEvent[]).some((x) => x.kind === 'win' && x.id === e.id + 1);
        cue.onKick(seatIndex(e.by), target, { finisher });
        const cell = e.cell;
        setLanding((l) => ({ ...l, [cell]: performance.now() + KICK_LAND_MS }));
        later(KICK_LAND_MS, () => setLanding((l) => { const next = { ...l }; delete next[cell]; return next; }));
      } else if (e.kind === 'claim') cue.onCorrect(seatIndex(e.by));
      else if (e.kind === 'miss') cue.onMiss(seatIndex(e.by));
      else if (e.kind === 'win' || e.kind === 'drawn') {
        const by = e.kind === 'win' ? seatIndex(e.by) : null;
        if (kickingRef.current) later(KICK_LAND_MS + 150, () => cue.onWin(by));
        else cue.onWin(by);
      } else if (e.kind === 'reset') cue.onReset();
      else if (e.kind === 'celebrate') cue.onCelebrate(seatIndex(e.by));
    }
  }, [state.events, cue, later]);
  useEffect(() => {
    cue.onTurn(live ? seatIndex(state.turn) : null);
  }, [cue, live, state.turn]);


  // A square stays picked only during the turn it was picked in.
  const [picked, setPicked] = useState<{ cell: number; turn: number } | null>(null);
  const [answer, setAnswer] = useState('');
  const pickable = live && state.turn === 'you' && !demo;
  const selected = pickable && picked && picked.turn === state.turnNumber && !state.cells[picked.cell] ? picked.cell : null;
  const onSelect = useCallback((cell: number) => {
    setPicked({ cell, turn: state.turnNumber });
    setAnswer('');
  }, [state.turnNumber]);

  // The result waits for the winner's celebration on the stage (it would cover nothing, but it would steal the moment).
  const [showResult, setShowResult] = useState(false);
  useEffect(() => {
    setShowResult(false);
    if (state.status !== 'won' && state.status !== 'drawn') return;
    const celebration = state.winner === 'you' ? items.celebration : rivalCelebration;
    const wait = (kicking ? KICK_LAND_MS : 0) + (state.status === 'won' ? 1_800 + stageCelebrationMs(celebration, reduced) : 2_200);
    const id = window.setTimeout(() => setShowResult(true), wait);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per result, with the items it ended with
  }, [state.status, state.series.game]);

  const grid = useMemo(() => gridState(state, performance.now()), [state]);
  const shownGrid = useMemo(() => (Object.keys(landing).length ? { ...grid, claims: grid.claims.filter((c) => !(c.cellIndex in landing)) } : grid), [grid, landing]);
  const lineShown = state.status === 'won' && state.line && state.line.every((i) => !(i in landing));
  const series = gridSeries(state);
  const over = state.status === 'won' || state.status === 'drawn';
  const won = state.winner === 'you';
  const myClaims = state.cells.filter((c) => c?.by === 'you').length;
  const theirClaims = state.cells.filter((c) => c?.by === 'rival').length;

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selected === null || !answer.trim()) return;
    act({ type: 'answer', cell: selected, name: answer });
    setPicked(null);
    setAnswer('');
  };

  const hud = <TttHud state={state} act={act} look={look} />;
  // The square under the pointer (or picked): its two criteria and its player, said flat under the board.
  const [hovered, setHovered] = useState<number | null>(null);
  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    const cell = (e.target as Element).closest('[data-grid-anchor^="cell-"]')?.getAttribute('data-grid-anchor');
    setHovered(cell ? Number(cell.slice(5)) : null);
  };
  const board = (
    <div className="relative" onPointerOver={onPointer} onPointerLeave={() => setHovered(null)}>
      <MatchBoard state={shownGrid} selfUserId={SELF_ID} locale={locale} selectedCell={selected} onSelect={onSelect} />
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
  // On the pitch the headers stand upright at their spots (never foreshortened) and each claimed square gets an
  // upright name chip; the board's own headers are hidden there (GroundFelt).
  const uprights: GroundUpright[] = [
    ...shownGrid.board.columns.map((c, i) => ({ key: `col-${c.id}`, anchor: `[data-grid-anchor="board"] > :nth-child(${i + 2})`, node: <UprightHeader criterion={c} axis="column" locale={locale} /> })),
    ...shownGrid.board.rows.map((c, i) => ({ key: `row-${c.id}`, anchor: `[data-grid-anchor="board"] > :nth-child(${5 + i * 4})`, node: <UprightHeader criterion={c} axis="row" locale={locale} /> })),
    ...shownGrid.claims.map((c) => ({
      key: `name-${c.cellIndex}-${c.displayName}`,
      anchor: `[data-grid-anchor="cell-${c.cellIndex}"]`,
      node: (
        <span className={`pointer-events-none mx-auto line-clamp-2 block w-fit max-w-full rounded-xl px-2 py-0.5 text-center font-poppins text-[11.5px] font-black leading-tight text-black shadow-[0_2px_8px_rgba(0,0,0,0.45)] ${c.claimantUserId === SELF_ID ? 'bg-brand-cyan' : 'bg-brand-red-soft'}`}>
          {c.displayName}
        </span>
      ),
    })),
  ];
  const body = (
  <div className="mx-auto flex w-full max-w-[28rem] flex-col px-3 pb-6 pt-3">
    {showResult && over && (
      <div className="mb-3 text-center" data-ttt-result>
        <GridResultHero
          copy={copy}
          title={completionTitle(grid.completionReason, won, state.status === 'drawn', copy, series, SELF_ID)}
          tone={state.status === 'drawn' ? 'draw' : won ? 'win' : 'loss'}
          selfName="You"
          selfCustomization={look}
          opponentName={TTT_RIVAL.name}
          opponentCustomization={TTT_RIVAL.look}
          myScore={state.series.over ? state.series.you : myClaims}
          theirScore={state.series.over ? state.series.rival : theirClaims}
        />
        <button type="button" onClick={() => act({ type: 'next' })} className="mt-4 h-12 w-full rounded-2xl bg-brand-green text-sm font-black uppercase tracking-wide text-white" data-ttt-next>
          {state.series.over ? copy.rematch ?? 'Play again' : 'Next game'}
        </button>
      </div>
    )}
    {focusLine}
    {state.note && (
      <p role="status" className={`mt-3 text-center text-xs font-bold ${state.note.tone === 'bad' ? 'text-brand-red-soft' : state.note.tone === 'good' ? 'text-brand-green' : 'text-brand-yellow'}`}>
        {state.note.text}
      </p>
    )}
    {!over && (
      <FootballGridTurnPanel
        state={grid}
        locale={locale}
        isMyTurn={pickable}
        selectedCell={selected}
        answer={answer}
        onAnswerChange={setAnswer}
        onSubmit={onSubmit}
        onCancel={() => setPicked(null)}
        roster={INVENTED_ROSTER}
      />
    )}
  </div>
  );
  return { hud, board, body, act, state, uprights, live };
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
  return (
    <div className="h-[88px] drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]" data-ttt-upright>
      <CriterionHeader criterion={criterion} axis={axis} locale={locale} />
    </div>
  );
}

const GROUND_CELLS_CSS = [
  '[data-stage-ground] [data-ttt-felt] [data-grid-anchor="board"] > button:not([data-grid-anchor]) { visibility: hidden; }',
  // The upright header card: a smaller crest, the words big, bold and whole (never split inside a word), two lines.
  '[data-ttt-upright] button { padding: 6px 4px !important; gap: 3px !important; }',
  '[data-ttt-upright] button > span:nth-of-type(2) { height: 26px !important; }',
  '[data-ttt-upright] button > span:last-child > span:last-child { font-size: 12.5px !important; line-height: 1.12; -webkit-line-clamp: 2; overflow-wrap: normal !important; word-break: normal; }',
  '[data-ttt-upright] button > span:last-child > span:first-child:not(:last-child) { font-size: 9.5px !important; -webkit-line-clamp: 1; }',
  // A claimed square's name is said by its upright chip; the small one inside the square would show through it.
  '[data-stage-ground] [data-ttt-felt] [data-grid-anchor^="cell-"] .line-clamp-3 { visibility: hidden; }',
  '[data-ttt-felt] [data-grid-anchor^="cell-"] { opacity: 1 !important; }',
  '[data-ttt-felt] [data-grid-anchor^="cell-"]:not([class*="border-brand"]):not(:hover):not(:focus-visible) { border-color: rgba(255,255,255,0.55); background-color: rgba(255,255,255,0.07); }',
  '[data-ttt-felt] [data-grid-anchor^="cell-"] > span { color: rgba(255,255,255,0.35); }',
].join('\n');

export function TttStagedLab({ tier: tierPreset = 'auto', demo = false, reduced = false, items: itemPreset, panel: panelPreset = false, flat = false, playground: playgroundPreset = false }: TttStagedLabProps) {
  const [playground, setPlayground] = useState(playgroundPreset);
  const locker = useLocker();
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
  const phone = typeof window !== 'undefined' && window.innerWidth <= 640;

  const cue = useStageCue();
  const look = TTT_LOOKS.find((l) => l.id === items.look)?.look ?? TTT_LOOKS[0].look;
  const [mode, setMode] = useState<{ mode: 'ground' | 'wings' | 'band'; reduced: boolean }>({ mode: 'band', reduced });
  const onMode = useCallback((m: 'ground' | 'wings' | 'band', o: { reduced: boolean }) => setMode({ mode: m, reduced: o.reduced }), []);
  const { hud, board, body, act, state, uprights, live } = useTttStaged({ cue, you: { look, celebration: items.celebration }, rivalCelebration: TTT_RIVAL.celebration, demo: playground ? false : demo, reduced: mode.reduced, kicking: mode.mode === 'ground' && !mode.reduced && flat !== true, manual: playground });
  const seats = useMemo<StageSeat[]>(
    () => [
      { name: 'You', look, items: { celebration: items.celebration, ball: items.ball, tifo: items.tifo } },
      { name: TTT_RIVAL.name, look: TTT_RIVAL.look, items: { celebration: TTT_RIVAL.celebration, ball: TTT_RIVAL.ball as BallStyle, tifo: TTT_RIVAL.tifo } },
    ],
    [look, items.celebration, items.ball, items.tifo],
  );

  const controls = (
    <>
      <span className="hidden rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold text-white/85 sm:inline">
        <StageReadout tier={shownTier} meter={shownTier && shownTier !== '2d' ? meter : null} />
      </span>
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
      {playground && <TttPlayground state={state} live={live} act={act} onClose={() => setPlayground(false)} />}
      <MatchStage seats={seats} cue={cue} tier={choice} reduced={reduced} column={448} meter={meter} onTier={setShownTier} overlay={overlay} controls={controls} header={hud} ground={flat ? null : { board: <GroundFelt>{board}</GroundFelt>, width: phone ? 350 : 460, uprights }} onMode={onMode}>
        {flat && board}
        {body}
      </MatchStage>
    </div>
  );
}

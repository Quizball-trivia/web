'use client';

/**
 * Tic Tac Toe played in the stadium (3D variant): the real board (football-grid's MatchBoard, invented universe) lies
 * on the centre of the pitch; the row and column headers stand upright beside and above it at a fixed readable size;
 * a claim is your figure running to the board and kicking your bought ball into the square, where it stays as your
 * mark with your name chip. Three in a row flashes the scorer's tifo across the line, raises it in the stands and the
 * scorer does their celebration in front of the board. The HUD and the answer sheet are the real ones, in the body;
 * with no canvas (2D tier) the board sits flat in the body and the game plays the same.
 */

import { createPortal } from 'react-dom';
import { Suspense, lazy, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { CriterionHeader } from '@/features/football-grid/FootballGridFlowScreen';
import { StageSeatCard } from '@/features/stage/MatchStage';
import { KICK_LAND_MS, stageCelebrationMs } from '@/features/stage/stageTiming';
import { layoutBox } from '@/features/stage/homography';
import { useTttStaged } from '@/features/ttt-3d/TttStagedLab';
import { TTT_RIVAL } from '@/features/ttt-3d/ttt3d.fixtures';
import { gridState } from '@/features/ttt-3d/ttt3d.grid';
import { ballImage } from '@/features/zone-match/zoneMatch.ballSkin';
import type { FootballGridCriterionView } from '@/lib/realtime/socket.types';
import type { Locale } from '@/lib/i18n/locale';
import type { StageGameProps } from '../../types';
import { BoardLayer, HIDE_STAGE_FIGURES, boardCue, useDemoParam, usePrefersReduced, useRigSeats, useRigState, useStageRoot, useTifoImage } from './boardDom';
import { createRig, hslTriplet, inkOn, pinRef, type BoardSpec, type Rig } from './rig';

const BoardScene = lazy(() => import('./boardScene').then((m) => ({ default: m.BoardScene })));

/** Upright headers: one fixed, readable size whatever the board's size on screen (owner, 12-01: words were clipping). */
const HEAD_W = 88;
const COL_HEAD_H = 78;
const ROW_HEAD_H = 50;
const GAP = 6;

const TTT_SPEC: BoardSpec = {
  worldW: 9,
  centerZ: -1,
  elev: { tall: 0.64, wide: 0.5 },
  stands: { tall: 0.22, wide: 0.22 },
  pads: { left: HEAD_W + GAP + 4, right: 4, top: COL_HEAD_H + GAP + 2, bottom: 2 },
  homes: ({ w, d, z, wide }) =>
    wide
      ? [
          { x: -(w / 2 + 5.2), z: z + d * 0.2, face: 1 },
          { x: w / 2 + 2.4, z: z + d * 0.2, face: -1 },
        ]
      : [
          { x: -w * 0.3, z: z + d / 2 + 2.3, face: 1 },
          { x: w * 0.3, z: z + d / 2 + 2.3, face: -1 },
        ],
  ballR: 0.55,
};

/** The board as it lies on the pitch: only the 3×3 squares (the headers stand up as pins), long squares so the
 *  rows keep their height in perspective, a dark felt, and the in-square names left to the upright chips. */
const ON_PITCH_CSS = [
  '[data-b3-ttt] [data-grid-anchor="board"] { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 8px !important; }',
  '[data-b3-ttt] [data-grid-anchor="board"] > :not([data-grid-anchor^="cell-"]) { display: none !important; }',
  '[data-b3-ttt] [data-grid-anchor^="cell-"] { min-height: 0 !important; aspect-ratio: 1 / 1.55 !important; opacity: 1 !important; border-radius: 16px !important; }',
  '[data-b3-ttt] [data-grid-anchor^="cell-"]:not([class*="border-brand"]) { border-color: rgba(255,255,255,0.62); background-color: rgba(7,18,43,0.32); }',
  '[data-b3-ttt] [data-grid-anchor^="cell-"]:not([class*="border-brand"]):not(:disabled):hover { background-color: rgba(255,255,255,0.18); }',
  '[data-b3-ttt] [data-grid-anchor^="cell-"] > * { visibility: hidden; }',
  // The real header card, upright: a smaller crest, the words whole (never split inside a word), two lines.
  '[data-b3-head] button { padding: 5px 4px 6px !important; gap: 3px !important; border-radius: 14px !important; }',
  '[data-b3-head] button > span:nth-of-type(2) { height: 24px !important; }',
  // Rows: the words only (the crest would not fit a row's height on a phone); the full card is a tap away.
  '[data-b3-head="row"] button { grid-template-rows: minmax(0,1fr) !important; padding: 4px 5px !important; }',
  '[data-b3-head="row"] button > span:nth-of-type(2) { display: none !important; }',
  '[data-b3-head] button > span:last-child > span:last-child { font-size: 11.5px !important; line-height: 1.12 !important; -webkit-line-clamp: 2 !important; overflow-wrap: normal !important; word-break: normal !important; hyphens: auto; }',
  '[data-b3-head] button > span:last-child > span:first-child:not(:last-child) { font-size: 9px !important; -webkit-line-clamp: 1 !important; }',
  '@keyframes b3-tifo { 0% { opacity: 0; } 12% { opacity: 0.95; } 30% { opacity: 0.35; } 46% { opacity: 0.9; } 64% { opacity: 0.4; } 82% { opacity: 0.85; } 100% { opacity: 0.55; } }',
].join('\n');

function UprightHeader({ criterion, axis, locale }: { criterion: FootballGridCriterionView; axis: 'column' | 'row'; locale: Locale }) {
  return (
    <div className="pointer-events-auto drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]" style={{ width: HEAD_W, height: axis === 'column' ? COL_HEAD_H : ROW_HEAD_H }} data-b3-head={axis}>
      <CriterionHeader criterion={criterion} axis={axis} locale={locale} />
    </div>
  );
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The squares' boxes inside the board element (layout px), measured after every layout change. */
function useCellBoxes(rig: Rig, live: boolean): Box[] | null {
  const [boxes, setBoxes] = useState<Box[] | null>(null);
  useEffect(() => {
    if (!live || !rig.board) return;
    const board = rig.board;
    const read = () => {
      const next: Box[] = [];
      for (let i = 0; i < 9; i += 1) {
        const cell = board.querySelector<HTMLElement>(`[data-grid-anchor="cell-${i}"]`);
        const box = cell ? layoutBox(cell, board) : null;
        if (!box) return;
        next.push(box);
      }
      setBoxes((prev) => (prev && prev.every((b, i) => b.x === next[i].x && b.y === next[i].y && b.w === next[i].w && b.h === next[i].h) ? prev : next));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(board);
    return () => ro.disconnect();
  }, [rig, live]);
  return live ? boxes : null;
}

export function TicTacToe3D({ cue, seats, setSeats, setScene, shot, locale }: StageGameProps) {
  const [rig] = useState(() => createRig(TTT_SPEC));
  const { mounted, live } = useRigState(rig);
  const reduced = usePrefersReduced();
  rig.setReduced(reduced);
  const demo = useDemoParam();
  const board3 = useRigSeats(rig, seats, 2);
  useEffect(() => setSeats([{ name: 'You' }, { name: TTT_RIVAL.name, look: TTT_RIVAL.look }]), [setSeats]);
  const proxy = useMemo(() => boardCue(cue, rig), [cue, rig]);
  useEffect(() => () => proxy.dispose(), [proxy]);

  const you = seats[0];
  const { hud, board, body, state, uprights } = useTttStaged({
    cue: proxy,
    you: { look: you.look, celebration: you.items.celebration },
    rivalCelebration: seats[1]?.items.celebration ?? TTT_RIVAL.celebration,
    demo,
    reduced,
    kicking: live && !reduced,
  });

  useEffect(() => {
    setScene(
      <Suspense fallback={null}>
        <BoardScene rig={rig} shot={shot} />
      </Suspense>,
    );
    return () => setScene(null);
  }, [setScene, rig, shot]);

  const [rootRef, root] = useStageRoot();
  const band = root?.querySelector<HTMLElement>('[data-stage-band]') ?? null;
  const boxes = useCellBoxes(rig, mounted);
  const grid = useMemo(() => gridState(state, 0).board, [state]);

  // The claims as the board shows them (a kicked claim appears when its ball lands): from the hook's name chips.
  const shown = useMemo(
    () =>
      uprights
        .filter((u) => u.key.startsWith('name-'))
        .map((u) => {
          const rest = u.key.slice(5);
          const cell = Number(rest.slice(0, rest.indexOf('-')));
          return { cell, name: rest.slice(rest.indexOf('-') + 1), seat: state.cells[cell]?.by === 'rival' ? 1 : 0 };
        }),
    [uprights, state.cells],
  );
  const lineShown = state.status === 'won' && !!state.line && state.line.every((c) => shown.some((s) => s.cell === c));
  const scorer = state.winner === 'rival' ? 1 : 0;
  const tifoImg = useTifoImage(board3[scorer]?.tifo ?? null, board3[scorer]?.color ?? '#ffffff');

  // The winner's card (frame, title, card animation) once their celebration has played, as the result comes up.
  const [winnerCard, setWinnerCard] = useState(false);
  useEffect(() => {
    setWinnerCard(false);
    if (state.status !== 'won') return;
    const id = window.setTimeout(() => setWinnerCard(true), (live ? KICK_LAND_MS : 0) + 1_800 + stageCelebrationMs(seats[scorer]?.items.celebration ?? 'classic', reduced));
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per result
  }, [state.status, state.series.game]);

  const scope = useMemo<CSSProperties>(
    () => ({ ['--brand-cyan' as string]: hslTriplet(board3[0]?.color ?? '#1CB0F6'), ['--brand-red-soft' as string]: hslTriplet(board3[1]?.color ?? '#FF4B4B') }),
    [board3],
  );

  const felt = (
    <div className="relative rounded-[24px] p-2.5" style={{ background: 'rgba(7,18,43,0.5)', boxShadow: '0 0 0 3px rgba(255,255,255,0.7), 0 14px 30px rgba(0,0,0,0.35)' }} data-b3-ttt>
      {board}
      {lineShown && state.line && boxes && (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {state.line.map((c, k) => (
            <span
              key={c}
              className="absolute rounded-[16px]"
              style={{
                left: boxes[c].x,
                top: boxes[c].y,
                width: boxes[c].w,
                height: boxes[c].h,
                background: tifoImg ? `center / cover url(${tifoImg})` : board3[scorer]?.color,
                imageRendering: 'pixelated',
                animation: reduced ? undefined : `b3-tifo 2.6s ${0.15 + k * 0.12}s ease-out both`,
                opacity: reduced ? 0.6 : undefined,
              }}
              data-b3-tifo-flash
            />
          ))}
        </div>
      )}
    </div>
  );

  const pins = boxes && (
    <>
      <div ref={pinRef(rig, 'cols', { x: (boxes[0].x + boxes[2].x + boxes[2].w) / 2, y: 0, mode: 'fixed', ox: -0.5, oy: -1 })} className="absolute left-0 top-0 z-[2] flex opacity-0 transition-opacity duration-300" style={{ gap: GAP, paddingBottom: GAP }} data-b3-cols>
        {grid.columns.map((c) => (
          <UprightHeader key={c.id} criterion={c} axis="column" locale={locale as Locale} />
        ))}
      </div>
      {grid.rows.map((r, i) => (
        <div key={r.id} ref={pinRef(rig, `row-${i}`, { x: 4, y: boxes[i * 3].y + boxes[i * 3].h / 2, mode: 'fixed', ox: -1, oy: -0.5 })} className="absolute left-0 top-0 z-[2] opacity-0 transition-opacity duration-300" style={{ paddingRight: GAP }}>
          <UprightHeader criterion={r} axis="row" locale={locale as Locale} />
        </div>
      ))}
      {shown.map((s) => {
        const b = boxes[s.cell];
        const seat = board3[s.seat];
        return (
          <div key={`claim-${s.cell}-${s.name}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the claimer's bought ball, resting in the square */}
            <img ref={pinRef(rig, `ball-${s.cell}`, { x: b.x + b.w / 2, y: b.y + b.h * 0.42, mode: 'ball', r: TTT_SPEC.ballR })} src={ballImage(seat?.ball ?? 'classic')} alt="" className="absolute left-0 top-0 z-[1] opacity-0 drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]" />
            <span
              ref={pinRef(rig, `name-${s.cell}`, { x: b.x + b.w / 2, y: b.y + b.h - 6, mode: 'fixed', ox: -0.5, oy: -1 })}
              className="absolute left-0 top-0 z-[2] line-clamp-2 w-max max-w-[92px] rounded-xl px-2 py-0.5 text-center text-[11.5px] font-black leading-tight opacity-0 shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
              style={{ background: seat?.color, color: inkOn(seat?.color ?? '#ffffff') }}
            >
              {s.name}
            </span>
          </div>
        );
      })}
    </>
  );

  const winner = state.status === 'won' ? seats[scorer] : null;
  return (
    <div ref={rootRef} className="flex flex-col" data-b3-game="tic-tac-toe-3d" data-b3-status={state.status} data-b3-live={live ? 'yes' : 'no'}>
      <style>{ON_PITCH_CSS + HIDE_STAGE_FIGURES}</style>
      {mounted && root && <BoardLayer rig={rig} root={root} width={340} board={felt} pins={pins} style={scope} />}
      {winner && winnerCard && (
        <div className="mx-auto mt-3 flex w-full max-w-[28rem] items-center justify-between gap-2 rounded-2xl border border-brand-yellow/60 bg-black/30 px-3 py-2" data-b3-winner>
          <StageSeatCard seat={winner} color={board3[scorer]?.color ?? '#ffffff'} />
          <span className="text-[11px] font-black uppercase text-brand-yellow">Three in a row</span>
        </div>
      )}
      {hud}
      {/* No canvas (2D tier, or the scene still loading): the real board flat, where the stage band would be. */}
      {!live && (band ? createPortal(<div className="absolute inset-0 overflow-y-auto px-3 pt-1" data-b3-flat><div className="mx-auto w-full max-w-[26rem]">{board}</div></div>, band) : <div className="mx-auto w-full max-w-[28rem] px-3 pt-3">{board}</div>)}
      {live && state.status === 'play' && state.turn === 'you' && <p className="mx-auto -mb-1 mt-1 text-center text-[11px] font-bold uppercase tracking-wide text-white/55">Pick a square on the pitch</p>}
      {body}
    </div>
  );
}

'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, other, useSceneLoop, type Side } from '../stageApi';

type Mark = 'x' | 'o';
type Cell = Mark | null;

/** Practice games, X (you) first: a column, an O diagonal, a fork, a draw. */
const SCRIPTS: number[][] = [
  [1, 0, 4, 8, 7],
  [0, 4, 1, 2, 5, 6],
  [4, 1, 0, 8, 6, 3, 2],
  [4, 0, 2, 6, 3, 5, 8, 1, 7],
];
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]] as const;

function winningLine(cells: Cell[]): readonly [number, number, number] | null {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) return line;
  }
  return null;
}

function boardAt(game: number, moves: number): Cell[] {
  const cells: Cell[] = Array(9).fill(null);
  SCRIPTS[game]!.slice(0, moves).forEach((cell, i) => {
    cells[cell] = i % 2 === 0 ? 'x' : 'o';
  });
  return cells;
}

/** A square's middle, as a share of the prop (the board's view box runs −8…308). */
const cellPoint = (cell: number) => ({ x: ((cell % 3) * 100 + 58) / 316, y: (Math.floor(cell / 3) * 100 + 58) / 316 });

function XMark({ dim }: { dim: boolean }) {
  return (
    <g style={{ filter: `drop-shadow(0 0 6px ${SIDE_COLOR.me}99)` }} opacity={dim ? 0.3 : 1}>
      {[
        'M-24 -24 L24 24',
        'M24 -24 L-24 24',
      ].map((d, i) => (
        <motion.path
          key={d}
          d={d}
          stroke={SIDE_COLOR.me}
          strokeWidth={13}
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.16, delay: i * 0.14, ease: 'easeOut' }}
        />
      ))}
    </g>
  );
}

function OMark({ dim }: { dim: boolean }) {
  return (
    <g style={{ filter: `drop-shadow(0 0 6px ${SIDE_COLOR.rival}99)` }} opacity={dim ? 0.3 : 1}>
      <motion.circle
        r={26}
        stroke={SIDE_COLOR.rival}
        strokeWidth={13}
        strokeLinecap="round"
        fill="none"
        transform="rotate(-90)"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      />
    </g>
  );
}

const centreOf = (cell: number) => ({ x: (cell % 3) * 100 + 50, y: Math.floor(cell / 3) * 100 + 50 });

function Board({
  cells,
  line,
  winner,
  draw,
  wiping,
  split,
  centre,
}: {
  cells: Cell[];
  line: readonly [number, number, number] | null;
  winner: Mark | null;
  draw: boolean;
  wiping: boolean;
  split: boolean;
  centre: React.ReactNode;
}) {
  const from = line ? centreOf(line[0]) : null;
  const to = line ? centreOf(line[2]) : null;
  const ext = from && to ? { dx: (to.x - from.x) * 0.2, dy: (to.y - from.y) * 0.2 } : null;
  return (
    <div className="relative aspect-square w-full">
      <motion.svg
        viewBox="-8 -8 316 316"
        className="absolute inset-0 size-full overflow-visible"
        aria-hidden
        animate={draw ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.45 }}
      >
        <rect x={-8} y={-8} width={316} height={316} rx={30} fill="rgba(6,10,24,0.55)" stroke="rgba(255,255,255,0.12)" strokeWidth={2} />
        {Array.from({ length: 9 }, (_, cell) => {
          const col = cell % 3;
          const tint = split ? (col === 0 ? SIDE_COLOR.me : col === 2 ? SIDE_COLOR.rival : null) : null;
          const onLine = line?.includes(cell as never) ?? false;
          return (
            <motion.rect
              key={cell}
              x={col * 100 + 5}
              y={Math.floor(cell / 3) * 100 + 5}
              width={90}
              height={90}
              rx={18}
              initial={false}
              animate={{
                fill: onLine && winner ? (winner === 'x' ? 'rgba(28,176,246,0.22)' : 'rgba(255,75,75,0.22)') : tint ? `${tint}2e` : 'rgba(255,255,255,0.06)',
                stroke: tint ? `${tint}66` : 'rgba(255,255,255,0.08)',
              }}
              transition={{ duration: 0.35, delay: split ? (col === 1 ? 0 : 0.08 * Math.floor(cell / 3)) : 0 }}
              strokeWidth={2}
            />
          );
        })}
        <AnimatePresence>
          {!wiping &&
            cells.map((mark, cell) => {
              if (!mark) return null;
              const { x, y } = centreOf(cell);
              const dim = Boolean(line && !line.includes(cell as never)) || draw;
              return (
                <motion.g
                  key={`${cell}-${mark}`}
                  transform={`translate(${x} ${y})`}
                  exit={{ opacity: 0, scale: 0.3, transition: { duration: 0.25, delay: (cell % 3) * 0.04 + Math.floor(cell / 3) * 0.04 } }}
                >
                  {mark === 'x' ? <XMark dim={dim} /> : <OMark dim={dim} />}
                  <motion.rect
                    x={-45}
                    y={-45}
                    width={90}
                    height={90}
                    rx={18}
                    fill="none"
                    stroke={mark === 'x' ? SIDE_COLOR.me : SIDE_COLOR.rival}
                    strokeWidth={3}
                    initial={{ opacity: 0.9, scale: 1 }}
                    animate={{ opacity: 0, scale: 1.25 }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                  />
                </motion.g>
              );
            })}
        </AnimatePresence>
        <AnimatePresence>
          {from && to && ext && winner && !wiping && (
            <motion.path
              key={line!.join('')}
              d={`M${from.x - ext.dx} ${from.y - ext.dy} L${to.x + ext.dx} ${to.y + ext.dy}`}
              stroke="#fff"
              strokeWidth={12}
              strokeLinecap="round"
              fill="none"
              style={{ filter: `drop-shadow(0 0 10px ${winner === 'x' ? SIDE_COLOR.me : SIDE_COLOR.rival})` }}
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: 0.35, delay: 0.2, ease: 'easeOut' }}
            />
          )}
        </AnimatePresence>
      </motion.svg>
      <div className="pointer-events-none absolute left-[33.5%] top-[33.5%] grid size-[33%] place-items-center">{centre}</div>
    </div>
  );
}


/**
 * Tic Tac Toe: practice games on the board, each of you kicking a ball into the square you take; the mark goes down
 * as the ball lands. Once a game the shadow leaps at one of your shots. Three in a row: the winner's own celebration,
 * the loser's facepalm; a draw leaves both thinking. Found: the board splits into your half and
 * theirs, the VS (or the kickoff countdown) in the middle square.
 */
function TttProp({ api, running, found, reduced, countdown }: SceneProps) {
  const [play, setPlay] = useState({ game: 0, moves: reduced ? 4 : 0, wiping: false });
  const game = useRef(0);
  useSceneLoop(api, running, async (a) => {
    const g = game.current;
    const script = SCRIPTS[g]!;
    setPlay({ game: g, moves: 0, wiping: false });
    let won = false;
    for (let i = 0; i < script.length; i += 1) {
      const side: Side = i % 2 === 0 ? 'me' : 'rival';
      const foe = other(side);
      await a.wait(i === 0 ? 500 : 380);
      const shot = a.kick(side, cellPoint(script[i]!));
      // Once a game the shadow leaps at one of your shots, and gets nowhere near it.
      if (side === 'me' && i === 2 + (g % 2) * 2) {
        await a.wait(300);
        void a.act('rival', 'jump', { ms: 800 });
        await shot;
        a.emote('rival', '?!', 1100);
      } else await shot;
      setPlay({ game: g, moves: i + 1, wiping: false });
      if (winningLine(boardAt(g, i + 1))) {
        won = true;
        await a.wait(350);
        void a.act(foe, 'facepalm', { ms: 1500 });
        await a.celebrate(side);
        break;
      }
      // The opponent sometimes turns his back on the board between turns, looking about.
      if (side === 'rival' && i === 3 && g % 2 === 0) {
        await a.act('rival', 'look', { ms: 900 });
      }
    }
    if (!won) {
      a.emote('me', '?', 1200);
      a.emote('rival', '?', 1200);
      void a.act('me', 'think', { ms: 1200 });
      await a.act('rival', 'think', { ms: 1200 });
    }
    await a.wait(300);
    setPlay((p) => ({ ...p, wiping: true }));
    await a.wait(420);
    game.current = (g + 1) % SCRIPTS.length;
  });

  const cells = boardAt(play.game, play.moves);
  const line = winningLine(cells);
  const winner = line ? cells[line[0]]! : null;
  const draw = !line && play.moves === SCRIPTS[play.game]!.length;
  const centre = found ? (
    <AnimatePresence mode="popLayout" initial={false}>
      {countdown !== null ? (
        <motion.span
          key={countdown}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.5, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
          className="font-poppins text-[min(15cqw,4.5rem)] font-black tabular-nums text-brand-yellow drop-shadow-[0_4px_20px_rgba(255,229,0,.4)]"
        >
          {countdown}
        </motion.span>
      ) : (
        <motion.span
          key="vs"
          initial={{ scale: 0, rotate: -25 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 14, delay: 0.25 }}
          className="grid size-[78%] place-items-center rounded-full bg-white font-poppins text-[min(6cqw,1.75rem)] font-black text-surface-page shadow-[0_10px_30px_rgba(0,0,0,.45)]"
        >
          VS
        </motion.span>
      )}
    </AnimatePresence>
  ) : null;
  return (
    <Board
      cells={found ? Array<Cell>(9).fill(null) : cells}
      line={found ? null : line}
      winner={found ? null : winner}
      draw={!found && draw}
      wiping={play.wiping}
      split={found}
      centre={centre}
    />
  );
}

export const tttScene: SearchScene = { Prop: TttProp, ownsFound: true };

'use client';

import { useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, other, useSceneLoop, type Side } from '../stageApi';

/** Flat group colours, with the icon colour that reads on each. */
const GROUPS = [
  { fill: '#F5C518', ink: '#0A0F1C' },
  { fill: '#3FB950', ink: '#0A0F1C' },
  { fill: '#4C6FFF', ink: '#FFFFFF' },
  { fill: '#A162F7', ink: '#FFFFFF' },
];
/** Which group each tile belongs to: four of each. */
const GROUP_OF = [0, 1, 2, 3, 2, 0, 3, 1, 1, 3, 0, 2, 3, 2, 1, 0];
/** A group's tiles, in the order they fill its row. */
const TILES_OF = GROUPS.map((_, g) => GROUP_OF.flatMap((group, tile) => (group === g ? [tile] : [])));

/** Abstract symbols, one per tile (view box −12…12). */
const ICONS: ReactNode[] = [
  <circle key="c" r={7} fill="currentColor" />,
  <rect key="s" x={-6.5} y={-6.5} width={13} height={13} rx={2} fill="currentColor" />,
  <path key="t" d="M0 -8 L8 6 L-8 6 Z" fill="currentColor" />,
  <path key="d" d="M0 -8.5 L8.5 0 L0 8.5 L-8.5 0 Z" fill="currentColor" />,
  <path key="st" d="M0 -9 L2.6 -2.8 L9 -2.8 L3.9 1.2 L5.8 8 L0 4 L-5.8 8 L-3.9 1.2 L-9 -2.8 L-2.6 -2.8 Z" fill="currentColor" />,
  <circle key="r" r={6.5} fill="none" stroke="currentColor" strokeWidth={3} />,
  <path key="p" d="M-2 -8 H2 V-2 H8 V2 H2 V8 H-2 V2 H-8 V-2 H-2 Z" fill="currentColor" />,
  <path key="x" d="M-7 -7 L7 7 M7 -7 L-7 7" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" />,
  <path key="h" d="M-4 -7.5 H4 L8 0 L4 7.5 H-4 L-8 0 Z" fill="currentColor" />,
  <path key="b" d="M2 -9 L-6 1.5 H-0.5 L-2 9 L6 -1.5 H0.5 Z" fill="currentColor" />,
  <path key="m" d="M3 -8 A8 8 0 1 0 8 4 A6.5 6.5 0 1 1 3 -8 Z" fill="currentColor" />,
  <path key="w" d="M-9 -2 Q-4.5 -7 0 -2 T9 -2 M-9 4 Q-4.5 -1 0 4 T9 4" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />,
  <g key="dots" fill="currentColor"><circle cx={-6} r={2.6} /><circle r={2.6} /><circle cx={6} r={2.6} /></g>,
  <path key="ch" d="M-7 -5 L0 2 L7 -5 M-7 2 L0 9 L7 2" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 -2)" />,
  <path key="half" d="M-8 2 A8 8 0 0 1 8 2 Z" fill="currentColor" />,
  <path key="sq" d="M-7 -7 H7 V7 H-7 Z M-3 -3 V3 H3 V-3 Z" fill="currentColor" fillRule="evenodd" />,
];

/**
 * Games: how full each row (= group) starts, then the drops in turn: a tile of `group` falls to `side`, who heads it
 * into `row` (its own row, or a wrong one it bounces off). The one who completes the last row wins.
 */
interface Game {
  start: number[];
  drops: { side: Side; group: number; row: number }[];
}
const GAMES: Game[] = [
  {
    start: [3, 2, 3, 2],
    drops: [
      { side: 'me', group: 0, row: 0 },
      { side: 'rival', group: 1, row: 1 },
      { side: 'me', group: 3, row: 2 },
      { side: 'rival', group: 2, row: 2 },
      { side: 'me', group: 3, row: 3 },
      { side: 'rival', group: 1, row: 1 },
    ],
  },
  {
    start: [2, 3, 2, 3],
    drops: [
      { side: 'me', group: 1, row: 1 },
      { side: 'rival', group: 0, row: 3 },
      { side: 'me', group: 0, row: 0 },
      { side: 'rival', group: 3, row: 3 },
      { side: 'me', group: 0, row: 0 },
      { side: 'rival', group: 2, row: 2 },
      { side: 'me', group: 2, row: 2 },
    ],
  },
];

/** The board: 4 % border, tiles 21.5 % with 2 % gaps (it is square, so one scale serves both axes). Row r holds group r. */
const PAD = 4;
const STEP = 23.5;
const SIZE = 21.5;
const slotAt = (row: number, col: number) => ({ left: PAD + col * STEP, top: PAD + row * STEP });
const slotPoint = (row: number, col: number) => {
  const { left, top } = slotAt(row, col);
  return { x: (left + SIZE / 2) / 100, y: (top + SIZE / 2) / 100 };
};
/** Roughly where each player's head is, as shares of this square prop: the tile falls onto it. */
const HEAD: Record<Side, { x: number; y: number }> = { me: { x: -0.31, y: 0.17 }, rival: { x: 1.31, y: 0.17 } };
const FALL_MS = 480;

function Tile({ tile, row, col, by }: { tile: number; row: number; col: number; by: Side | null }) {
  const group = GROUPS[GROUP_OF[tile]!]!;
  const { left, top } = slotAt(row, col);
  return (
    <motion.div
      className="absolute grid place-items-center rounded-[18%]"
      style={{ left: `${left}%`, top: `${top}%`, width: `${SIZE}%`, height: `${SIZE}%`, background: group.fill, color: group.ink, zIndex: 2 }}
      initial={by ? { scale: 0.5, y: '-30%' } : false}
      animate={{ scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.22, delay: col * 0.04 } }}
      transition={{ type: 'spring', stiffness: 560, damping: 14 }}
    >
      <svg viewBox="-12 -12 24 24" className="size-[56%]" aria-hidden>
        {ICONS[tile]}
      </svg>
      {by && <span className="absolute right-[8%] top-[8%] size-[24%] rounded-full border-2 border-stage-ink" style={{ background: SIDE_COLOR[by] }} />}
    </motion.div>
  );
}

/** The tile on its way down to a player's head. */
function Falling({ tile, side }: { tile: number; side: Side }) {
  const group = GROUPS[GROUP_OF[tile]!]!;
  const head = HEAD[side];
  return (
    <motion.div
      className="pointer-events-none absolute grid -translate-x-1/2 -translate-y-full place-items-center rounded-[18%] shadow-[0_6px_14px_rgba(0,0,0,.4)]"
      style={{ left: `${head.x * 100}%`, width: `${SIZE * 0.8}%`, height: `${SIZE * 0.8}%`, background: group.fill, color: group.ink, zIndex: 3 }}
      initial={{ top: `${(head.y - 0.55) * 100}%`, opacity: 0, rotate: side === 'me' ? -40 : 40 }}
      animate={{ top: `${head.y * 100}%`, opacity: 1, rotate: 0 }}
      exit={{ opacity: 0, scale: 0.4, transition: { duration: 0.12 } }}
      transition={{ duration: FALL_MS / 1000, ease: [0.5, 0, 0.9, 0.7] }}
    >
      <svg viewBox="-12 -12 24 24" className="size-[56%]" aria-hidden>
        {ICONS[tile]}
      </svg>
    </motion.div>
  );
}

interface Placed {
  tile: number;
  row: number;
  col: number;
  by: Side | null;
}
interface Play {
  game: number;
  placed: Placed[];
  locked: number[];
  falling: { tile: number; side: Side; id: number } | null;
  bounce: { row: number; col: number; id: number } | null;
  clearing: boolean;
}

/** How a game's board starts: each row filled from the left with its own group's tiles. */
function startOf(game: number): Placed[] {
  return GAMES[game]!.start.flatMap((n, row) => TILES_OF[row]!.slice(0, n).map((tile, col) => ({ tile, row, col, by: null })));
}

/**
 * Conexiones: four colour rows on the board, partly filled. Tiles drop out of the sky onto your heads and you each head
 * yours into its row; a full row locks with a flash, a tile headed into the wrong row bounces off with a ✕ (and the
 * other one claps). Whoever completes the last row jumps for it.
 */
function ConnectionsProp({ api, running, reduced }: SceneProps) {
  const [play, setPlay] = useState<Play>(() => {
    const placed: Placed[] = reduced ? [...startOf(0), { tile: TILES_OF[0]![3]!, row: 0, col: 3, by: 'me' }] : startOf(0);
    return { game: 0, placed, locked: reduced ? [0] : [], falling: null, bounce: null, clearing: false };
  });
  const game = useRef(0);
  const id = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const g = game.current % GAMES.length;
    const { start, drops } = GAMES[g]!;
    const fill = [...start];
    setPlay({ game: g, placed: startOf(g), locked: [], falling: null, bounce: null, clearing: false });
    await a.wait(350);
    // Hands-free game: the only ball in play is the tile coming down onto his head.
    a.ball('me', 'hidden');
    a.ball('rival', 'hidden');
    await a.wait(250);
    let last: Side = 'me';
    for (const drop of drops) {
      const tile = TILES_OF[drop.group]![Math.min(3, drop.group === drop.row ? fill[drop.row]! : 3)]!;
      const n = ++id.current;
      setPlay((p) => ({ ...p, falling: { tile, side: drop.side, id: n } }));
      await a.wait(FALL_MS);
      setPlay((p) => ({ ...p, falling: null }));
      const right = drop.group === drop.row;
      const col = Math.min(3, fill[drop.row]!);
      await a.kick(drop.side, slotPoint(drop.row, col), { style: 'header', fromHead: true, flightS: 0.42, arc: 0.3, shrink: 0.45, after: right ? 'vanish' : 'drop' });
      if (!right) {
        setPlay((p) => ({ ...p, bounce: { row: drop.row, col, id: n } }));
        a.emote(drop.side, '?!', 1000);
        void a.act(other(drop.side), 'clap', { ms: 900 });
        await a.wait(500);
        continue;
      }
      fill[drop.row] = col + 1;
      const done = col === 3;
      setPlay((p) => ({
        ...p,
        placed: [...p.placed, { tile, row: drop.row, col, by: drop.side }],
        locked: done ? [...p.locked, drop.row] : p.locked,
      }));
      if (done) {
        last = drop.side;
        a.emote(drop.side, '!', 900);
      }
      await a.wait(done ? 420 : 220);
    }
    a.emote(last, '★', 1400);
    void a.act(other(last), 'facepalm', { ms: 1300 });
    await a.act(last, 'jump', { ms: 900 });
    await a.wait(450);
    a.ball('me', 'feet');
    a.ball('rival', 'feet');
    setPlay((p) => ({ ...p, clearing: true }));
    await a.wait(500);
    game.current += 1;
  });

  return (
    <div className="relative aspect-square w-full rounded-[7%] border border-white/15 bg-stage-ink">
      {GROUPS.map((group, row) => (
        <div
          key={row}
          className="absolute rounded-[5%/22%] border border-dashed"
          style={{ left: `${PAD - 1}%`, top: `${PAD - 1 + row * STEP}%`, width: `${100 - 2 * PAD + 2}%`, height: `${SIZE + 2}%`, borderColor: `${group.fill}55`, background: `${group.fill}0f` }}
        />
      ))}
      <AnimatePresence>
        {!play.clearing &&
          play.locked.map((row) => (
            <motion.div
              key={row}
              className="absolute rounded-[5%/22%]"
              style={{ left: `${PAD - 1}%`, top: `${PAD - 1 + row * STEP}%`, width: `${100 - 2 * PAD + 2}%`, height: `${SIZE + 2}%`, background: GROUPS[row]!.fill, zIndex: 1 }}
              initial={{ opacity: 0, scaleX: 0.86 }}
              animate={{ opacity: 1, scaleX: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ delay: 0.18, type: 'spring', stiffness: 700, damping: 16 }}
            >
              {/* The snap: a white flash round the row as it locks. */}
              <motion.span
                className="absolute inset-0 rounded-[inherit] border-[3px] border-white"
                initial={{ opacity: 1, scale: 1 }}
                animate={{ opacity: 0, scale: 1.12 }}
                transition={{ delay: 0.2, duration: 0.45, ease: 'easeOut' }}
              />
            </motion.div>
          ))}
      </AnimatePresence>
      <AnimatePresence>
        {!play.clearing &&
          play.placed.map((p) => <Tile key={`${play.game}-${p.tile}`} tile={p.tile} row={p.row} col={p.col} by={play.locked.includes(p.row) ? null : p.by} />)}
      </AnimatePresence>
      <AnimatePresence>{play.falling && <Falling key={play.falling.id} tile={play.falling.tile} side={play.falling.side} />}</AnimatePresence>
      {/* A wrong row: the tile bounces off the slot, which flashes a ✕. */}
      {play.bounce && (
        <motion.div
          key={play.bounce.id}
          className="pointer-events-none absolute grid place-items-center rounded-[18%] border-2 border-white/80"
          style={{ left: `${slotAt(play.bounce.row, play.bounce.col).left}%`, top: `${slotAt(play.bounce.row, play.bounce.col).top}%`, width: `${SIZE}%`, height: `${SIZE}%`, zIndex: 3 }}
          initial={{ opacity: 1, x: 0 }}
          animate={{ opacity: [1, 1, 0], x: [0, -5, 5, -3, 0] }}
          transition={{ duration: 0.9, opacity: { duration: 0.9, times: [0, 0.6, 1] } }}
        >
          <span className="grid size-[60%] place-items-center rounded-full bg-stage-ink font-poppins text-[min(3.6cqw,1rem)] font-black leading-none text-white">✕</span>
        </motion.div>
      )}
    </div>
  );
}

export const connectionsScene: SearchScene = { Prop: ConnectionsProp };

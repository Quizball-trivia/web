'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, other, useSceneLoop, type Side } from '../stageApi';

/**
 * A crossing: who sweeps, where the mines are, the tiles he clears (the last one is a mine if it goes off), and
 * the watcher's trick on the way: a real warning, a warning ignored, a bluff, or the sweeper showing off.
 */
interface Crossing {
  walker: Side;
  mines: number[];
  path: number[];
  gag: { step: number; kind: 'warn' | 'ignored' | 'bluff' | 'showoff'; tile?: number };
}
const GAMES: Crossing[] = [
  { walker: 'me', mines: [14, 7, 0], path: [12, 13, 9, 10, 7], gag: { step: 2, kind: 'warn', tile: 14 } },
  { walker: 'rival', mines: [9, 2, 12], path: [15, 14, 10, 9], gag: { step: 3, kind: 'ignored', tile: 9 } },
  { walker: 'me', mines: [5, 10, 3], path: [8, 13, 14, 11], gag: { step: 2, kind: 'bluff', tile: 14 } },
  { walker: 'rival', mines: [4, 9, 2], path: [15, 14, 13, 12], gag: { step: 1, kind: 'showoff' } },
];
const NUMBER_COLOR = ['#9AA3B5', '#1CB0F6', '#3FB950', '#FF4B4B'];

/** A tile's middle as a share of the prop (4 × 4 tiles with a 3% border). */
const tilePoint = (tile: number) => ({ x: 0.03 + ((tile % 4) + 0.5) * 0.235, y: 0.03 + (Math.floor(tile / 4) + 0.5) * 0.235 });

const minesAround = (tile: number, mines: number[]) => {
  const r = Math.floor(tile / 4);
  const c = tile % 4;
  return mines.filter((m) => m !== tile && Math.abs(Math.floor(m / 4) - r) <= 1 && Math.abs((m % 4) - c) <= 1).length;
};

interface Open {
  side: Side | null;
  under: number | 'mine';
}
interface Board {
  open: Record<number, Open>;
  flag: { tile: number; side: Side } | null;
  blast: number | null;
}

const STILL: Board = {
  open: Object.fromEntries([12, 13, 9].map((t) => [t, { side: 'me', under: minesAround(t, GAMES[0]!.mines) }])),
  flag: { tile: 14, side: 'rival' },
  blast: null,
};
const EMPTY: Board = { open: {}, flag: null, blast: null };

/**
 * Football Minesweeper: from his own spot one of you clears a path across the turf, tile by tile, each one turning
 * over as his ball lands on it, while the other warns, bluffs or just watches; a mine goes off, he holds his head and
 * the other claps, a clean path earns him his celebration. The one sweeping alternates.
 */
function MinesweeperProp({ api, running, reduced }: SceneProps) {
  const [board, setBoard] = useState<Board>(reduced ? STILL : EMPTY);
  const game = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const g = GAMES[game.current % GAMES.length]!;
    const w = g.walker;
    const o = other(w);
    const boom = g.mines.includes(g.path[g.path.length - 1]!);
    const reveal = (tile: number) =>
      setBoard((b) => ({
        ...b,
        open: { ...b.open, [tile]: { side: w, under: g.mines.includes(tile) ? 'mine' : minesAround(tile, g.mines) } },
        flag: b.flag?.tile === tile ? null : b.flag,
      }));
    const sweep = async (tile: number) => {
      await a.kick(w, tilePoint(tile), { flightS: 0.55, arc: 0.35, shrink: 0.5 });
      reveal(tile);
      a.ball(w, 'feet');
    };
    setBoard(EMPTY);
    a.emote(w, '…', 900);
    await a.act(w, 'think', { ms: 700 });
    await sweep(g.path[0]!);
    for (let i = 1; i < g.path.length; i += 1) {
      const tile = g.path[i]!;
      const last = i === g.path.length - 1;
      await a.wait(200);
      if (g.gag.step === i && g.gag.kind !== 'showoff') {
        const flagged = g.gag.tile!;
        void a.act(o, 'point', { at: tilePoint(flagged), ms: 1000 });
        a.emote(o, '!!', 1000);
        await a.wait(300);
        setBoard((b) => ({ ...b, flag: { tile: flagged, side: o } }));
        if (g.gag.kind === 'ignored') {
          // He waves the warning away and steps straight onto it.
          a.emote(w, '✕', 800);
          await a.act(w, 'wave', { ms: 700 });
        } else {
          a.emote(w, '?', 900);
          await a.act(w, 'think', { ms: 800 });
        }
      } else if (last && boom) {
        a.emote(w, '?', 800);
        void a.act(o, 'crouch', { ms: 1100 });
        await a.act(w, 'think', { ms: 700 });
      }
      await sweep(tile);
      if (g.gag.step === i && g.gag.kind === 'bluff') {
        a.emote(o, '?!', 900);
        await a.wait(400);
      }
      if (g.gag.step === i && g.gag.kind === 'showoff') {
        a.emote(w, '♪', 1000);
        a.emote(o, '?!', 900);
        await a.act(w, 'dance', { ms: 900 });
      }
    }
    if (boom) {
      setBoard((b) => ({
        ...b,
        blast: g.path[g.path.length - 1]!,
        open: {
          ...Object.fromEntries(g.mines.map((m) => [m, { side: null, under: 'mine' as const }])),
          ...b.open,
        },
      }));
      a.emote(w, '💥', 1300);
      void a.act(o, 'clap', { ms: 1300 });
      await a.wait(150);
      a.emote(o, '♪', 1100);
      await a.act(w, 'facepalm', { ms: 1300 });
      await a.wait(300);
    } else {
      a.emote(w, '✓', 900);
      await a.wait(300);
      void a.act(o, 'facepalm', { ms: 1400 });
      await a.celebrate(w);
      await a.wait(250);
    }
    game.current += 1;
  });

  const { open, flag, blast } = board;
  return (
    <motion.div
      className="relative grid aspect-square w-full grid-cols-4 gap-[1.2%] rounded-[6%] border border-white/10 bg-stage-pitch p-[3%]"
      animate={blast !== null ? { x: [0, -7, 6, -4, 3, 0], y: [0, 3, -4, 2, 0] } : { x: 0, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {Array.from({ length: 16 }, (_, tile) => {
        const o = open[tile];
        const stripe = (tile % 4) % 2 === Math.floor(tile / 4) % 2;
        return (
          <div key={tile} className="relative [perspective:400px]">
            <motion.div
              className="absolute inset-0 [transform-style:preserve-3d]"
              initial={false}
              animate={{ rotateX: o ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            >
              {/* Unturned turf. */}
              <div
                className="absolute inset-0 rounded-[14%] shadow-[inset_0_-4px_0_rgba(0,0,0,0.25)] [backface-visibility:hidden]"
                style={{ background: stripe ? 'linear-gradient(180deg,#43B556,#36A048)' : 'linear-gradient(180deg,#3AA84D,#2F8F3F)' }}
              />
              {/* Dug: the number, or the mine. */}
              <div
                className="absolute inset-0 grid place-items-center rounded-[14%] [backface-visibility:hidden] [transform:rotateX(180deg)]"
                style={{
                  background: o?.under === 'mine' ? (tile === blast ? '#5A1616' : '#2A1416') : '#E8E2CF',
                  boxShadow: o?.side ? `inset 0 0 0 3px ${SIDE_COLOR[o.side]}` : undefined,
                }}
              >
                {o?.under === 'mine' ? (
                  <svg viewBox="-20 -20 40 40" className={tile === blast ? 'size-[62%]' : 'size-[48%] opacity-70'} aria-hidden>
                    {[0, 45, 90, 135].map((r) => <rect key={r} x={-2} y={-17} width={4} height={34} rx={2} fill="#1B1D22" transform={`rotate(${r})`} />)}
                    <circle r={11} fill="#1B1D22" />
                    <circle cx={-4} cy={-4} r={3} fill="#fff" opacity={0.7} />
                  </svg>
                ) : o && o.under > 0 ? (
                  <span className="font-poppins text-[min(6cqw,1.9rem)] font-black" style={{ color: NUMBER_COLOR[o.under] }}>{o.under}</span>
                ) : null}
              </div>
            </motion.div>
            <AnimatePresence>
              {flag?.tile === tile && !o && (
                <motion.svg
                  key="flag"
                  viewBox="0 0 24 28"
                  className="pointer-events-none absolute left-[28%] top-[14%] h-[66%] overflow-visible"
                  initial={{ y: -14, scale: 0.4, opacity: 0 }}
                  animate={{ y: 0, scale: 1, opacity: 1 }}
                  exit={{ y: -10, rotate: 40, opacity: 0, transition: { duration: 0.25 } }}
                  transition={{ type: 'spring', stiffness: 480, damping: 16 }}
                  aria-hidden
                >
                  <rect x={3} y={2} width={2.6} height={24} rx={1.3} fill="#fff" />
                  <path d="M5.6 3 L21 8.5 L5.6 14 Z" fill={SIDE_COLOR[flag.side]} />
                  <ellipse cx={4.3} cy={26} rx={5} ry={1.6} fill="rgba(0,0,0,0.3)" />
                </motion.svg>
              )}
            </AnimatePresence>
          </div>
        );
      })}
      <AnimatePresence>
        {blast !== null && (
          <motion.div
            key={blast}
            className="pointer-events-none absolute"
            style={{ left: `${tilePoint(blast).x * 100}%`, top: `${tilePoint(blast).y * 100}%` }}
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* The blast: a flash, a ring of fire and smoke drifting up. */}
            <motion.span
              className="absolute size-[min(30cqw,10rem)] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ background: 'radial-gradient(closest-side, #FFF6C2, #FFB020 40%, #FF4B4B 65%, transparent)' }}
              initial={{ scale: 0.1, opacity: 1 }}
              animate={{ scale: 1.2, opacity: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.span
                key={i}
                className="absolute size-[min(9cqw,3rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-stage-muted"
                initial={{ x: 0, y: 0, scale: 0.3, opacity: 0.9 }}
                animate={{ x: (i - 2) * 18, y: -50 - (i % 3) * 14, scale: 1.3, opacity: 0 }}
                transition={{ duration: 1.4, delay: 0.1 + i * 0.05, ease: 'easeOut' }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export const minesweeperScene: SearchScene = { Prop: MinesweeperProp };

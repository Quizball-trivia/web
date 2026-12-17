'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, SIDES, other, useSceneLoop, type Side } from '../stageApi';
import { ScenePanel } from './ScenePanel';

/** A 4-3-3 in the 100 × 100 view box, attacking up: keeper, back four, midfield three, front three. */
const SPOTS = [
  { x: 50, y: 86, n: 1 },
  { x: 16, y: 69, n: 3 },
  { x: 38, y: 71, n: 5 },
  { x: 62, y: 71, n: 4 },
  { x: 84, y: 69, n: 2 },
  { x: 27, y: 49, n: 8 },
  { x: 50, y: 52, n: 6 },
  { x: 73, y: 49, n: 10 },
  { x: 20, y: 26, n: 11 },
  { x: 50, y: 22, n: 9 },
  { x: 80, y: 26, n: 7 },
];
/**
 * Schoolyard drafts in two halves (one loop pass each), picks alternating from whoever won the toss: the first pick
 * is the 9, which you both go for; the last pick is the keeper nobody wants.
 */
const DRAFTS: { first: Side; halves: number[][] }[] = [
  { first: 'me', halves: [[9, 7, 6, 10, 8, 5], [2, 3, 1, 4, 0]] },
  { first: 'rival', halves: [[9, 6, 10, 5, 8, 7], [3, 2, 4, 1, 0]] },
];
const KEEPER = 0;
const STRIKER = 9;

/** The pitch inside the 4:3 prop (percent of its box), with a draw reel either side of it. */
const PITCH = { left: 23, top: 13, w: 54, h: 72 };
const spotPct = (i: number) => ({ x: PITCH.left + (SPOTS[i]!.x / 100) * PITCH.w, y: PITCH.top + (SPOTS[i]!.y / 100) * PITCH.h });
const REEL: Record<Side, { x: number; y: number }> = { me: { x: 11.5, y: 50 }, rival: { x: 88.5, y: 50 } };
/** The numbers on each reel, in reel order, and how many times the strip repeats (it spins down through them). */
const REEL_NUMBERS = [7, 3, 10, 1, 9, 5, 11, 2, 8, 4, 6];
const LAPS = 5;
const STRIP = Array.from({ length: REEL_NUMBERS.length * LAPS }, (_, i) => REEL_NUMBERS[i % REEL_NUMBERS.length]!);
/** Where a spin stops: the number's place on the second-last lap. */
const stopAt = (n: number) => (LAPS - 2) * REEL_NUMBERS.length + REEL_NUMBERS.indexOf(n);
const SPIN_S = 1.5;

const SHIRT =
  'M-2.4 -6.5 L-4.4 -6.2 L-7.2 -3.4 L-5.4 -1.2 L-4.4 -2.2 L-4.4 6.5 L4.4 6.5 L4.4 -2.2 L5.4 -1.2 L7.2 -3.4 L4.4 -6.2 L2.4 -6.5 Q0 -4.4 -2.4 -6.5 Z';

const LINE = { fill: 'none', stroke: 'rgba(255,255,255,0.75)', strokeWidth: 0.6 } as const;

function Pitch() {
  return (
    <>
      <rect x={2} y={2} width={96} height={96} rx={7} fill="#2F8F3F" />
      {Array.from({ length: 8 }, (_, i) =>
        i % 2 === 0 ? <rect key={i} x={2} y={6 + i * 11} width={96} height={11} fill="#36A048" /> : null,
      )}
      <rect x={7} y={6} width={86} height={88} rx={1} {...LINE} />
      <line x1={7} y1={50} x2={93} y2={50} {...LINE} />
      <circle cx={50} cy={50} r={9} {...LINE} />
      <circle cx={50} cy={50} r={0.9} fill="rgba(255,255,255,0.75)" />
      <rect x={29} y={6} width={42} height={14} {...LINE} />
      <rect x={40} y={6} width={20} height={5} {...LINE} />
      <rect x={29} y={80} width={42} height={14} {...LINE} />
      <rect x={40} y={89} width={20} height={5} {...LINE} />
    </>
  );
}

/** One side's draw: a reel spinning to a number (`spin` counts spins), or resting on the last one. */
interface Draw {
  spin: number;
  n: number | null;
  landed: boolean;
}
const IDLE: Draw = { spin: 0, n: null, landed: false };

function Shirt({ side, n, className }: { side: Side; n: number; className?: string }) {
  return (
    <svg viewBox="-8 -8 16 16" className={className} aria-hidden>
      <path d={SHIRT} fill={SIDE_COLOR[side]} stroke="rgba(255,255,255,0.9)" strokeWidth={0.6} strokeLinejoin="round" />
      <text y={3.4} textAnchor="middle" fontSize={6} fontWeight={900} fill="#fff" fontFamily="var(--font-poppins), sans-serif">
        {n}
      </text>
    </svg>
  );
}

/** A draw reel on his side of the pitch: kicked, it spins through the shirts and stops on his pick. */
function Reel({ side, draw, taken }: { side: Side; draw: Draw; taken: boolean }) {
  const color = SIDE_COLOR[side];
  const len = STRIP.length;
  const to = draw.n == null ? 0 : stopAt(draw.n);
  return (
    <div className="absolute w-[17%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${REEL[side].x}%`, top: `${REEL[side].y}%` }}>
      <motion.div
        className="relative aspect-[3/4] overflow-hidden rounded-[18%] border-[3px] bg-stage-ink"
        initial={false}
        animate={{
          borderColor: draw.landed ? color : 'rgba(255,255,255,0.2)',
          boxShadow: draw.landed ? `0 0 22px ${color}aa` : '0 8px 20px rgba(0,0,0,0.45)',
          x: taken ? [0, -6, 6, -4, 3, 0] : 0,
        }}
        transition={{ duration: 0.35 }}
      >
        <motion.div
          key={draw.spin}
          className="absolute inset-x-0 top-0"
          style={{ height: `${len * 100}%` }}
          initial={{ y: '0%' }}
          animate={{ y: `${(-to * 100) / len}%` }}
          transition={draw.spin ? { duration: SPIN_S, ease: [0.12, 0.75, 0.2, 1] } : { duration: 0 }}
        >
          {STRIP.map((n, i) => (
            <div key={i} className="grid place-items-center" style={{ height: `${100 / len}%` }}>
              <Shirt side={side} n={n} className="w-[70%] overflow-visible" />
            </div>
          ))}
        </motion.div>
        {/* Glass: dark top and bottom, a highlight across the middle. */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,15,28,0.95),rgba(10,15,28,0)_30%,rgba(10,15,28,0)_70%,rgba(10,15,28,0.95))]" />
        {draw.n == null && (
          <div className="absolute inset-0 grid place-items-center bg-stage-ink/80 font-poppins text-[min(7cqw,2rem)] font-black text-white/50">?</div>
        )}
      </motion.div>
      {/* The pointer the reel stops against. */}
      <div
        className="absolute top-1/2 size-0 -translate-y-1/2 border-y-[min(1.6cqw,0.5rem)] border-y-transparent"
        style={side === 'me' ? { right: '-9%', borderRightWidth: 'min(2cqw,0.6rem)', borderRightColor: color } : { left: '-9%', borderLeftWidth: 'min(2cqw,0.6rem)', borderLeftColor: color }}
      />
    </div>
  );
}

/**
 * Football Draft, manager mode: a mini pitch with eleven empty spots in a 4-3-3 and a draw reel on each side. In turn
 * you each kick your ball into your own reel; it spins through the shirts and stops on your pick, and that shirt flies
 * onto its spot in your colour. Both reels stop on the 9, but only one shirt goes on; the one whose reel ends on the
 * keeper sulks while the other dances.
 */
function DraftProp({ api, running, reduced }: SceneProps) {
  const [shirts, setShirts] = useState<Partial<Record<number, Side>>>(() => (reduced ? { 9: 'me', 6: 'rival', 8: 'me', 2: 'rival', 0: 'me' } : {}));
  const [draws, setDraws] = useState<Record<Side, Draw>>({ me: IDLE, rival: IDLE });
  const [taken, setTaken] = useState<Side | null>(null);
  const [fly, setFly] = useState<{ id: number; side: Side; spot: number } | null>(null);
  const at = useRef({ draft: 0, half: 0, pick: 0, spins: 0 });

  useSceneLoop(api, running, async (a) => {
    const now = at.current;
    const { first, halves } = DRAFTS[now.draft % DRAFTS.length]!;
    if (now.half === 0) {
      now.pick = 0;
      setShirts({});
      setDraws({ me: IDLE, rival: IDLE });
    }

    const spin = async (side: Side, spot: number) => {
      await a.kick(side, { x: REEL[side].x / 100, y: REEL[side].y / 100 }, { flightS: 0.55, arc: 0.35, shrink: 0.55 });
      now.spins += 1;
      setDraws((d) => ({ ...d, [side]: { spin: now.spins, n: SPOTS[spot]!.n, landed: false } }));
    };
    const land = (side: Side) => setDraws((d) => ({ ...d, [side]: { ...d[side], landed: true } }));
    const place = async (side: Side, spot: number) => {
      setFly({ id: now.pick, side, spot });
      await a.wait(560);
      setShirts((s) => ({ ...s, [spot]: side }));
      setFly(null);
      setDraws((d) => ({ ...d, [side]: { ...d[side], landed: false } }));
      a.ball(side, 'feet');
      now.pick += 1;
    };

    for (const spot of halves[now.half]!) {
      const side: Side = now.pick % 2 === 0 ? first : other(first);
      const foe = other(side);
      await a.wait(300);
      if (spot === STRIKER) {
        // Both kick at once and both reels stop on the 9: only one shirt goes on.
        const foeSpin = spin(foe, spot);
        foeSpin.catch(() => {});
        await spin(side, spot);
        await foeSpin;
        void a.act(foe, 'think', { ms: 1300 });
        await a.act(side, 'think', { ms: 1300 });
        land(side);
        land(foe);
        a.emote(side, '!', 800);
        a.emote(foe, '!', 800);
        await a.wait(350);
        await place(side, spot);
        setTaken(foe);
        a.emote(foe, '?!', 1000);
        setDraws((d) => ({ ...d, [foe]: { ...d[foe], landed: false } }));
        a.ball(foe, 'feet');
        await a.act(foe, 'facepalm', { ms: 1000 });
        setTaken(null);
      } else {
        await spin(side, spot);
        await a.act(side, spot === KEEPER ? 'look' : 'think', { ms: 1350 });
        land(side);
        if (spot === KEEPER) {
          // His reel ends on the keeper: nobody wants to go in goal.
          a.emote(side, '…', 1300);
          a.sulk(side, 900);
          void a.act(foe, 'dance', { ms: 1800 });
          await a.wait(700);
          await place(side, spot);
          a.emote(foe, '♪', 1000);
          await a.act(side, 'facepalm', { ms: 1000 });
        } else {
          a.emote(side, '💡', 700);
          await a.wait(250);
          await place(side, spot);
        }
      }
    }

    now.half += 1;
    if (now.half < halves.length) {
      await a.wait(300);
      return;
    }
    // Advance before the cancellable ending so a restart always has a valid half.
    now.draft += 1;
    now.half = 0;
    await a.wait(700);
    setShirts({});
    setDraws({ me: IDLE, rival: IDLE });
    await a.wait(500);
  });

  return (
    <ScenePanel className="aspect-[4/3]">
      <svg
        viewBox="0 0 100 100"
        className="absolute overflow-visible"
        style={{ left: `${PITCH.left}%`, top: `${PITCH.top}%`, width: `${PITCH.w}%`, height: `${PITCH.h}%` }}
        aria-hidden
      >
        <Pitch />
        {SPOTS.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={4.6} fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.8)" strokeWidth={0.7} strokeDasharray="2 1.5" />
        ))}
        <AnimatePresence>
          {SPOTS.map((p, i) => {
            const side = shirts[i];
            if (!side) return null;
            return (
              <g key={`${i}-${side}`} transform={`translate(${p.x} ${p.y})`}>
                {!reduced && (
                  <motion.circle
                    r={5}
                    fill="none"
                    stroke={SIDE_COLOR[side]}
                    strokeWidth={1.2}
                    style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                    initial={{ scale: 1, opacity: 0.9 }}
                    animate={{ scale: 2.6, opacity: 0 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                  />
                )}
                <motion.g
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                  initial={reduced ? false : { scale: 1.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.2, opacity: 0, transition: { duration: 0.25, delay: (i % 4) * 0.04 } }}
                  transition={{ type: 'spring', stiffness: 420, damping: 15 }}
                >
                  <ellipse cx={0} cy={7.4} rx={5} ry={1.3} fill="rgba(0,0,0,0.3)" />
                  <path d={SHIRT} fill={SIDE_COLOR[side]} stroke="rgba(255,255,255,0.9)" strokeWidth={0.6} strokeLinejoin="round" />
                  <text y={3.4} textAnchor="middle" fontSize={6} fontWeight={900} fill="#fff" fontFamily="var(--font-poppins), sans-serif">
                    {p.n}
                  </text>
                </motion.g>
              </g>
            );
          })}
        </AnimatePresence>
      </svg>
      {SIDES.map((side) => (
        <Reel key={side} side={side} draw={draws[side]} taken={taken === side} />
      ))}
      {/* The picked shirt, from his reel onto its spot. */}
      <AnimatePresence>
        {fly && (
          <motion.div
            key={fly.id}
            className="pointer-events-none absolute w-[9%] -translate-x-1/2 -translate-y-1/2"
            initial={{ left: `${REEL[fly.side].x}%`, top: `${REEL[fly.side].y}%`, scale: 1.3, rotate: 0 }}
            animate={{ left: `${spotPct(fly.spot).x}%`, top: [`${REEL[fly.side].y}%`, `${Math.min(REEL[fly.side].y, spotPct(fly.spot).y) - 14}%`, `${spotPct(fly.spot).y}%`], scale: 0.9, rotate: fly.side === 'me' ? 360 : -360 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.55, ease: 'easeInOut' }}
          >
            <Shirt side={fly.side} n={SPOTS[fly.spot]!.n} className="w-full overflow-visible drop-shadow-[0_6px_10px_rgba(0,0,0,.5)]" />
          </motion.div>
        )}
      </AnimatePresence>
    </ScenePanel>
  );
}

export const draftScene: SearchScene = { Prop: DraftProp };

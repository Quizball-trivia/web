'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, SIDES, other, useSceneLoop, type Side } from '../stageApi';
import { ScenePanel } from './ScenePanel';

/** Steps from the start to the line. */
const FINISH = 8;
/** The three holes along the bottom (what each is worth, where it sits, how big), as shares of the prop. */
const HOLES = [
  { worth: 1, x: 0.27, size: 0.17 },
  { worth: 2, x: 0.5, size: 0.13 },
  { worth: 3, x: 0.73, size: 0.095 },
] as const;
const HOLE_Y = 0.77;
/** A kick that clips the rim and drops away. */
const MISS = { x: 0.5, y: 0.6 };

/** Each race, kick by kick (a hole's index, or null for a miss), taking turns from whoever starts. */
const RACES: { first: Side; kicks: (0 | 1 | 2 | null)[] }[] = [
  { first: 'me', kicks: [1, 0, 2, 2, null, 1, 2] },
  { first: 'rival', kicks: [1, 0, null, 2, 2, 1, 2] },
];

/** The two lanes along the top and where a runner stands after `steps` (percent of the prop). */
const LANE_Y: Record<Side, number> = { me: 17, rival: 37 };
const laneX = (steps: number) => 9 + (Math.min(steps, FINISH) / FINISH) * 76;

function Runner({ side, steps, hop, won }: { side: Side; steps: number; hop: number; won: boolean }) {
  return (
    <motion.div
      className="absolute -translate-x-1/2 -translate-y-1/2"
      style={{ top: `${LANE_Y[side]}%`, zIndex: 2 }}
      initial={false}
      animate={{ left: `${laneX(steps)}%` }}
      transition={{ type: 'spring', stiffness: 120, damping: 16 }}
    >
      <motion.span
        key={hop}
        className="grid size-[min(9cqw,3rem)] place-items-center rounded-full border-[3px] border-white font-poppins text-white shadow-[0_6px_16px_rgba(0,0,0,.45)]"
        style={{ background: SIDE_COLOR[side], boxShadow: won ? `0 0 22px ${SIDE_COLOR[side]}` : undefined }}
        initial={false}
        animate={hop > 0 ? { y: [0, -12, 0, -7, 0], rotate: [0, -8, 0, -5, 0] } : { y: 0 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      >
        <svg viewBox="-12 -12 24 24" className="size-[70%]" aria-hidden>
          {/* A horse's head, as on the game's own badges. */}
          <path d="M-6 9 L-4 1 C-6 -1 -6 -6 -2 -8 L1 -11 L2 -7 C6 -6 8 -2 7 1 L4 2 L2 0 L1 9 Z" fill="#fff" />
        </svg>
      </motion.span>
    </motion.div>
  );
}

/**
 * Football Horserace, as a fairground derby: two lanes along the top, three holes along the bottom worth 1, 2 and 3.
 * From your own spots you take turns kicking at the holes; the one you score moves your runner on that many steps
 * (a kick off the rim moves nothing). First over the line celebrates, the other facepalms.
 */
function HorseraceProp({ api, running, reduced }: SceneProps) {
  const [steps, setSteps] = useState<Record<Side, number>>(() => (reduced ? { me: 5, rival: 3 } : { me: 0, rival: 0 }));
  const [hops, setHops] = useState<Record<Side, number>>({ me: 0, rival: 0 });
  const [scored, setScored] = useState<{ id: number; hole: number; side: Side } | null>(null);
  const [winner, setWinner] = useState<Side | null>(null);
  const race = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const r = RACES[race.current % RACES.length]!;
    const at = { me: 0, rival: 0 };
    setSteps({ ...at });
    setWinner(null);
    setScored(null);
    await a.wait(500);
    for (let i = 0; i < r.kicks.length; i += 1) {
      const side: Side = i % 2 === 0 ? r.first : other(r.first);
      const hole = r.kicks[i]!;
      if (hole == null) {
        await a.kick(side, MISS, { flightS: 0.6, arc: 0.45, shrink: 0.3, after: 'drop' });
        a.emote(side, '✕', 900);
        a.sulk(side, 800);
      } else {
        const h = HOLES[hole];
        await a.kick(side, { x: h.x, y: HOLE_Y }, { flightS: 0.6, arc: 0.45, shrink: 0.55 });
        setScored({ id: race.current * 100 + i, hole, side });
        at[side] += h.worth;
        setSteps({ ...at });
        setHops((p) => ({ ...p, [side]: p[side] + 1 }));
        if (h.worth === 3) a.emote(side, '!!', 800);
      }
      a.ball(side, 'feet');
      await a.wait(650);
      if (at[side] >= FINISH) {
        setWinner(side);
        a.emote(side, '★', 1300);
        void a.act(other(side), 'facepalm', { ms: 1400 });
        await a.celebrate(side);
        break;
      }
    }
    await a.wait(400);
    setSteps({ me: 0, rival: 0 });
    setWinner(null);
    await a.wait(500);
    race.current += 1;
  });

  return (
    <ScenePanel className="aspect-[4/3]">
      {/* The track: two lanes of turf, a chequered line at the end. */}
      <div className="absolute inset-x-[4%] top-[6%] h-[42%] overflow-hidden rounded-[min(2cqw,0.7rem)] bg-[linear-gradient(180deg,#2F8F3F,#26793A)] shadow-[inset_0_0_0_2px_rgba(255,255,255,0.12)]">
        <div className="absolute inset-0 opacity-30" style={{ background: 'repeating-linear-gradient(90deg, transparent 0 6%, rgba(255,255,255,0.2) 6% 12%)' }} />
        <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-white/50" />
        <div className="absolute inset-y-0 left-[86%] w-[3.5%]" style={{ background: 'repeating-conic-gradient(#fff 0 25%, #111 0 50%) 0 0 / 100% 14%' }} />
        {Array.from({ length: FINISH - 1 }, (_, k) => (
          <div key={k} className="absolute inset-y-[8%] w-px bg-white/25" style={{ left: `${((laneX(k + 1) - 4) / 92) * 100}%` }} />
        ))}
      </div>
      {SIDES.map((side) => (
        <Runner key={side} side={side} steps={steps[side]} hop={hops[side]} won={winner === side} />
      ))}

      {/* The holes, worth 1, 2 and 3. */}
      {HOLES.map((h, i) => {
        const hit = scored?.hole === i ? scored : null;
        return (
          <div key={h.worth} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${h.x * 100}%`, top: `${HOLE_Y * 100}%`, width: `${h.size * 100}%` }}>
            <div className="relative aspect-square rounded-full border-[3px] border-white/30 bg-[radial-gradient(circle,#02040A_45%,#141B2E)] shadow-[inset_0_6px_12px_rgba(0,0,0,0.8)]" />
            <span className="absolute left-1/2 top-[108%] -translate-x-1/2 font-poppins text-[min(4cqw,1.15rem)] font-black leading-none text-brand-yellow">{h.worth}</span>
            <AnimatePresence>
              {hit && (
                <motion.span
                  key={hit.id}
                  className="absolute inset-0 rounded-full border-[3px]"
                  style={{ borderColor: SIDE_COLOR[hit.side] }}
                  initial={{ scale: 1, opacity: 1 }}
                  animate={{ scale: 1.9, opacity: 0 }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </ScenePanel>
  );
}

export const horseraceScene: SearchScene = { Prop: HorseraceProp };

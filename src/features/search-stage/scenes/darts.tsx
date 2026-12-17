'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, other, useSceneLoop, type Side } from '../stageApi';

/** The numbers round a dartboard, clockwise from the top. */
const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const R = 100;
/** Board radius shares: bull, outer bull, treble band, double band. */
const RING = { bull: 0.07, outer: 0.15, trebleIn: 0.55, trebleOut: 0.63, doubleIn: 0.9, doubleOut: 1 };

type Hit = { n: number; ring: 'single' | 'treble' | 'double' | 'bull' | 'outer' };
const score = (h: Hit) => (h.ring === 'bull' ? 50 : h.ring === 'outer' ? 25 : h.n * (h.ring === 'treble' ? 3 : h.ring === 'double' ? 2 : 1));
const label = (h: Hit) => (h.ring === 'bull' ? 'BULL' : h.ring === 'outer' ? '25' : `${h.ring === 'treble' ? 'T' : h.ring === 'double' ? 'D' : ''}${h.n}`);

/** Where a hit lands, in board units (a little off the segment's middle, so marks don't stack). */
function hitPoint(h: Hit, wobble: number): { x: number; y: number } {
  if (h.ring === 'bull') return { x: 2 * wobble, y: -1 };
  const r = h.ring === 'outer' ? 0.11 : h.ring === 'treble' ? 0.59 : h.ring === 'double' ? 0.95 : 0.78;
  const angle = ((ORDER.indexOf(h.n) * 18 + 4 * wobble) * Math.PI) / 180;
  return { x: Math.sin(angle) * r * R, y: -Math.cos(angle) * r * R };
}

/** Turns, you first: a treble, a bull for him, then your bull to finish the round. */
const ROUNDS: Hit[][] = [
  [{ n: 20, ring: 'treble' }, { n: 19, ring: 'single' }, { n: 19, ring: 'treble' }, { n: 0, ring: 'bull' }, { n: 20, ring: 'single' }, { n: 18, ring: 'treble' }, { n: 0, ring: 'bull' }],
  [{ n: 18, ring: 'single' }, { n: 20, ring: 'treble' }, { n: 0, ring: 'outer' }, { n: 20, ring: 'treble' }, { n: 16, ring: 'double' }, { n: 0, ring: 'bull' }],
];

/** A board unit as a share of the prop (the view box runs −110…110). */
const toProp = (p: { x: number; y: number }) => ({ x: (p.x + 110) / 220, y: (p.y + 110) / 220 });

function wedge(r0: number, r1: number, a0: number, a1: number) {
  const pt = (r: number, a: number) => `${(Math.sin(a) * r * R).toFixed(2)} ${(-Math.cos(a) * r * R).toFixed(2)}`;
  return `M${pt(r0, a0)} L${pt(r1, a0)} A${r1 * R} ${r1 * R} 0 0 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0 * R} ${r0 * R} 0 0 0 ${pt(r0, a0)} Z`;
}

const SEGMENTS = ORDER.map((_, i) => {
  const a0 = ((i * 18 - 9) * Math.PI) / 180;
  const a1 = ((i * 18 + 9) * Math.PI) / 180;
  const dark = i % 2 === 0;
  return {
    i,
    single: [wedge(RING.outer, RING.trebleIn, a0, a1), wedge(RING.trebleOut, RING.doubleIn, a0, a1)],
    treble: wedge(RING.trebleIn, RING.trebleOut, a0, a1),
    double: wedge(RING.doubleIn, RING.doubleOut, a0, a1),
    fill: dark ? '#141B2E' : '#E9E2CC',
    ring: dark ? '#E0413F' : '#2E9E4F',
  };
});

interface Mark {
  id: number;
  side: Side;
  x: number;
  y: number;
  text: string;
}

/**
 * Football Darts 501: a big dartboard between you. Turn by turn each lines it up from his spot and strikes a ball at it;
 * where it lands a score pops (T20 is 60), your 501 counts down; a bullseye spins the board and the kicker dances.
 */
function DartsProp({ api, running }: SceneProps) {
  const [marks, setMarks] = useState<Mark[]>([]);
  const [left, setLeft] = useState<Record<Side, number>>({ me: 501, rival: 501 });
  const [spin, setSpin] = useState(0);
  const round = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const hits = ROUNDS[round.current % ROUNDS.length]!;
    setMarks([]);
    for (let i = 0; i < hits.length; i += 1) {
      const side: Side = i % 2 === 0 ? 'me' : 'rival';
      const hit = hits[i]!;
      const at = hitPoint(hit, ((i * 7) % 5) - 2);
      await a.wait(i === 0 ? 400 : 260);
      // Line it up from his own spot, then strike.
      await a.act(side, 'crouch', { ms: 520 });
      await a.kick(side, toProp(at), { shrink: 0.55 });
      setMarks((m) => [...m, { id: Date.now() + i, side, x: at.x, y: at.y, text: label(hit) }]);
      setLeft((l) => ({ ...l, [side]: l[side] - score(hit) <= 100 ? 501 : l[side] - score(hit) }));
      if (hit.ring === 'bull') {
        setSpin((s) => s + 360);
        a.emote(side, '★', 1500);
        a.sulk(other(side), 1200);
        await a.act(side, 'dance', { ms: 1600 });
      } else if (hit.ring === 'treble') {
        a.emote(side, '!!', 900);
      }
    }
    await a.wait(900);
    round.current += 1;
  });

  return (
    <div className="relative aspect-square w-full">
      <motion.svg viewBox="-110 -110 220 220" className="absolute inset-0 size-full overflow-visible" animate={{ rotate: spin }} transition={{ duration: 1.1, ease: [0.3, 0.8, 0.3, 1] }}>
        <circle r={108} fill="#0A0F1C" stroke="rgba(255,255,255,0.15)" strokeWidth={2} />
        {SEGMENTS.map((s) => (
          <g key={s.i}>
            {s.single.map((d) => <path key={d} d={d} fill={s.fill} />)}
            <path d={s.treble} fill={s.ring} />
            <path d={s.double} fill={s.ring} />
          </g>
        ))}
        <circle r={RING.outer * R} fill="#2E9E4F" />
        <circle r={RING.bull * R} fill="#E0413F" />
        {[RING.trebleIn, RING.trebleOut, RING.doubleIn, RING.doubleOut].map((r) => (
          <circle key={r} r={r * R} fill="none" stroke="#C9CED8" strokeWidth={0.6} opacity={0.7} />
        ))}
        {ORDER.map((n, i) => {
          const a = (i * 18 * Math.PI) / 180;
          return (
            <text key={n} x={Math.sin(a) * 104} y={-Math.cos(a) * 104 + 2.6} textAnchor="middle" fontSize={7} fontWeight={800} fill="rgba(255,255,255,0.75)" fontFamily="var(--font-poppins), sans-serif" transform={`rotate(${i * 18} ${Math.sin(a) * 104} ${-Math.cos(a) * 104})`}>
              {n}
            </text>
          );
        })}
        <AnimatePresence>
          {marks.map((m) => (
            <motion.g key={m.id} initial={{ scale: 0, opacity: 1 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transform={`translate(${m.x} ${m.y})`}>
              <circle r={5.5} fill={SIDE_COLOR[m.side]} stroke="#fff" strokeWidth={1.6} />
              <motion.circle r={6} fill="none" stroke={SIDE_COLOR[m.side]} strokeWidth={2} initial={{ scale: 1, opacity: 0.9 }} animate={{ scale: 3, opacity: 0 }} transition={{ duration: 0.6 }} />
            </motion.g>
          ))}
        </AnimatePresence>
      </motion.svg>
      {/* The score off the last hit, floating up from where it landed (outside the spinning board, so it reads). */}
      <AnimatePresence>
        {marks.slice(-1).map((m) => (
          <motion.span
            key={m.id}
            className="pointer-events-none absolute -translate-x-1/2 rounded-full px-2 py-0.5 font-poppins text-[min(3.4cqw,0.95rem)] font-black text-white shadow-lg"
            style={{ left: `${((m.x + 110) / 220) * 100}%`, top: `${((m.y + 110) / 220) * 100}%`, background: SIDE_COLOR[m.side] }}
            initial={{ opacity: 0, y: 0, scale: 0.6 }}
            animate={{ opacity: [0, 1, 1, 0], y: -34, scale: 1 }}
            transition={{ duration: 1.3, times: [0, 0.15, 0.7, 1] }}
          >
            {m.text}
          </motion.span>
        ))}
      </AnimatePresence>
      {(['me', 'rival'] as const).map((side) => (
        <div
          key={side}
          className={`absolute bottom-[-6%] ${side === 'me' ? 'left-[-4%]' : 'right-[-4%]'} rounded-xl border bg-black/70 px-2 py-0.5 font-poppins text-[min(4cqw,1.1rem)] font-black tabular-nums text-white`}
          style={{ borderColor: SIDE_COLOR[side] }}
        >
          <motion.span key={left[side]} initial={{ y: -6, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} className="inline-block">
            {left[side]}
          </motion.span>
        </div>
      ))}
    </div>
  );
}

export const dartsScene: SearchScene = { Prop: DartsProp };

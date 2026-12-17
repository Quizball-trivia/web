'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, SIDES, other, useSceneLoop, type Side } from '../stageApi';
import { ScenePanel } from './ScenePanel';

/** Rounds on a 0–100 dial: the real value, and each one's guess. You win, he wins, you win, he wins by one. */
const ROUNDS: { real: number; me: number; rival: number }[] = [
  { real: 60, me: 52, rival: 81 },
  { real: 30, me: 12, rival: 41 },
  { real: 74, me: 66, rival: 90 },
  { real: 45, me: 33, rival: 44 },
];

/** The dial in the 400 × 300 view box: 0 on the left, 100 on the right, round the top. */
const C = { x: 200, y: 232 };
const R = 150;
const angle = (v: number) => Math.PI * (1 - v / 100);
const onDial = (v: number, r = R) => ({ x: C.x + r * Math.cos(angle(v)), y: C.y - r * Math.sin(angle(v)) });
/** The same point as shares of the prop (where a kick lands). */
const kickPoint = (v: number) => {
  const p = onDial(v);
  return { x: p.x / 400, y: p.y / 300 };
};
/** An arc along the dial from `a` to `b` at radius `r`. */
const arc = (a: number, b: number, r: number) => {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const p = onDial(lo, r);
  const q = onDial(hi, r);
  return `M${p.x.toFixed(1)} ${p.y.toFixed(1)} A${r} ${r} 0 0 1 ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
};
const TRACK = arc(0, 100, R);
/** Each one's gap to the real value is measured just inside (you) and outside (him) the track. */
const GAP_R: Record<Side, number> = { me: R - 22, rival: R + 22 };

type Marks = Partial<Record<Side, number>>;

/**
 * Closest Wins: a 0–100 dial. From your own spots you each kick your ball onto the dial at your guess, where a pin in
 * your colour stays; the real value sweeps round in yellow, an arc in each colour measures how far off each guess is,
 * and the closer one celebrates while the other facepalms.
 */
function ClosestProp({ api, running, reduced }: SceneProps) {
  const [round, setRound] = useState(0);
  const [marks, setMarks] = useState<Marks>(() => (reduced ? { me: ROUNDS[0]!.me, rival: ROUNDS[0]!.rival } : {}));
  const [shown, setShown] = useState<number | null>(reduced ? ROUNDS[0]!.real : null);
  const [measured, setMeasured] = useState(reduced);
  const [winner, setWinner] = useState<Side | null>(null);
  const count = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const i = count.current % ROUNDS.length;
    const r = ROUNDS[i]!;
    setRound(i);
    setMarks({});
    setShown(null);
    setMeasured(false);
    setWinner(null);
    await a.wait(500);
    const first: Side = i % 2 ? 'rival' : 'me';
    for (const side of [first, other(first)]) {
      void a.act(side, 'think', { ms: 700 });
      await a.wait(750);
      await a.kick(side, kickPoint(r[side]), { flightS: 0.75, arc: 0.45, shrink: 0.45 });
      setMarks((m) => ({ ...m, [side]: r[side] }));
      a.emote(side, '!', 700);
      await a.wait(300);
    }
    await a.wait(350);
    // The real value counts up as its needle sweeps round.
    const steps = 18;
    for (let s = 1; s <= steps; s += 1) {
      setShown(Math.round((r.real * s) / steps));
      await a.wait(55);
    }
    await a.wait(350);
    setMeasured(true);
    const gap = (side: Side) => Math.abs(r[side] - r.real);
    const close = Math.abs(gap('me') - gap('rival')) <= 2;
    if (close) {
      a.emote('me', '?', 900);
      a.emote('rival', '?', 900);
    }
    await a.wait(close ? 1100 : 800);
    const best: Side = gap('me') < gap('rival') ? 'me' : 'rival';
    setWinner(best);
    void a.act(other(best), 'facepalm', { ms: 1400 });
    await a.celebrate(best);
    await a.wait(300);
    a.ball('me', 'feet');
    a.ball('rival', 'feet');
    setMarks({});
    setShown(null);
    setMeasured(false);
    setWinner(null);
    await a.wait(400);
    count.current += 1;
  });

  const r = ROUNDS[round]!;
  const realAt = shown ?? 0;
  const needle = onDial(realAt, R - 40);

  return (
    <ScenePanel className="aspect-[4/3]">
      <svg viewBox="0 0 400 300" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id="closest-track" x1="0" x2="1">
            <stop offset="0" stopColor={SIDE_COLOR.me} stopOpacity={0.35} />
            <stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.18} />
            <stop offset="1" stopColor={SIDE_COLOR.rival} stopOpacity={0.35} />
          </linearGradient>
        </defs>
        <path d={TRACK} fill="none" stroke="#0A0F1C" strokeWidth={30} strokeLinecap="round" />
        <path d={TRACK} fill="none" stroke="url(#closest-track)" strokeWidth={22} strokeLinecap="round" />
        {Array.from({ length: 21 }, (_, t) => {
          const v = t * 5;
          const p = onDial(v, R - 17);
          const q = onDial(v, R - (t % 2 ? 23 : 29));
          return <line key={t} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="rgba(255,255,255,0.35)" strokeWidth={t % 2 ? 1.5 : 2.5} strokeLinecap="round" />;
        })}
        {[0, 50, 100].map((v) => {
          const p = onDial(v, R - 44);
          return (
            <text key={v} x={p.x} y={p.y + 5} textAnchor="middle" fontSize={15} fontWeight={800} fill="rgba(255,255,255,0.45)" fontFamily="var(--font-poppins), sans-serif">
              {v}
            </text>
          );
        })}

        {/* How far off each guess is, in his colour, once the real value is in. */}
        {measured &&
          SIDES.map((side) =>
            marks[side] == null ? null : (
              <motion.path
                key={`gap-${side}`}
                d={arc(marks[side]!, r.real, GAP_R[side])}
                fill="none"
                stroke={SIDE_COLOR[side]}
                strokeWidth={7}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: winner && winner !== side ? 0.3 : 1 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
              />
            ),
          )}

        {/* The real value: a yellow needle sweeping round from 0. */}
        <AnimatePresence>
          {shown != null && (
            <motion.g key={`real-${round}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <line x1={C.x} y1={C.y} x2={needle.x} y2={needle.y} stroke="#FFE500" strokeWidth={6} strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 6px rgba(255,229,0,.7))' }} />
              <circle cx={onDial(realAt).x} cy={onDial(realAt).y} r={9} fill="#FFE500" stroke="#0A0F1C" strokeWidth={3} />
            </motion.g>
          )}
        </AnimatePresence>
        <circle cx={C.x} cy={C.y} r={14} fill="#141B2E" stroke="rgba(255,255,255,0.25)" strokeWidth={2} />

        {/* Each guess: a pin in his colour where his ball landed. */}
        {SIDES.map((side) => {
          const v = marks[side];
          if (v == null) return null;
          const p = onDial(v);
          const win = winner === side;
          return (
            <g key={`pin-${side}-${round}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
              <motion.circle r={22} fill="none" stroke={SIDE_COLOR[side]} strokeWidth={3} initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.5 }} />
              <motion.g
                initial={{ scale: 0 }}
                animate={{ scale: win ? [1, 1.35, 1.15] : 1, opacity: winner && !win ? 0.55 : 1 }}
                transition={win ? { duration: 0.45 } : { type: 'spring', stiffness: 460, damping: 15 }}
              >
                <circle r={13} fill={SIDE_COLOR[side]} stroke="#fff" strokeWidth={3} />
                <text y={-22} textAnchor="middle" fontSize={17} fontWeight={900} fill="#fff" fontFamily="var(--font-poppins), sans-serif" style={{ paintOrder: 'stroke', stroke: '#0A0F1C', strokeWidth: 4 }}>
                  {v}
                </text>
              </motion.g>
            </g>
          );
        })}
      </svg>

      {/* The real value in the middle: a "?" until it counts up. */}
      <div className="absolute inset-x-0 top-[48%] flex justify-center">
        <motion.span
          key={shown == null ? 'q' : 'n'}
          className="rounded-[min(1.6cqw,0.5rem)] border border-white/15 bg-stage-ink/80 px-[min(2.4cqw,0.7rem)] py-[min(0.6cqw,0.2rem)] font-poppins text-[min(7cqw,2rem)] font-black leading-none tabular-nums"
          style={{ color: shown == null ? 'rgba(255,255,255,0.55)' : '#FFE500' }}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        >
          {shown ?? '?'}
        </motion.span>
      </div>
    </ScenePanel>
  );
}

export const closestScene: SearchScene = { Prop: ClosestProp };

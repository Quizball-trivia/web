'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, SIDES, other, useSceneLoop, type Side } from '../stageApi';
import { ScenePanel } from './ScenePanel';

/**
 * Rounds: the minute the goal went in and each one's guess. `late`: the shadow dozes, then guesses last and is right
 * near full time; `close`: the two are a minute apart and both hold their breath.
 */
const ROUNDS: { goal: number; me: number; rival: number; gag?: 'late' | 'close' }[] = [
  { goal: 67, me: 63, rival: 78 },
  { goal: 23, me: 34, rival: 20 },
  { goal: 89, me: 58, rival: 87, gag: 'late' },
  { goal: 45, me: 44, rival: 47, gag: 'close' },
];

/** The match timeline in the 400 × 300 view box, kick-off on the left, full time on the right. */
const X0 = 36;
const X1 = 364;
const LINE_Y = 192;
const xOf = (minute: number) => X0 + (minute / 90) * (X1 - X0);
const kickPoint = (minute: number) => ({ x: xOf(minute) / 400, y: LINE_Y / 300 });
/** Your pin and gap sit above the line, his below, so two close guesses never cover each other. */
const LANE: Record<Side, -1 | 1> = { me: -1, rival: 1 };

type Marks = Partial<Record<Side, number>>;

/**
 * What Minute?: a goal went in, but when? A scorebug at the top shows GOAL at ?'. From your own spots you each kick
 * your ball onto the 0'–90' match timeline at your guess. Then the match clock runs: a yellow bar fills the timeline
 * and the scorebug counts up until the ball hits the net at the real minute. A bar in each colour shows how far off
 * each guess was; the closer one celebrates, the other facepalms.
 */
function MinuteProp({ api, running, reduced }: SceneProps) {
  const [round, setRound] = useState(0);
  const [marks, setMarks] = useState<Marks>(() => (reduced ? { me: ROUNDS[0]!.me, rival: ROUNDS[0]!.rival } : {}));
  const [clock, setClock] = useState<number | null>(reduced ? ROUNDS[0]!.goal : null);
  const [scored, setScored] = useState(reduced);
  const [winner, setWinner] = useState<Side | null>(null);
  const count = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const i = count.current % ROUNDS.length;
    const r = ROUNDS[i]!;
    setRound(i);
    setMarks({});
    setClock(null);
    setScored(false);
    setWinner(null);
    await a.wait(500);

    const order: Side[] = r.gag === 'late' ? ['me', 'rival'] : i % 2 ? ['rival', 'me'] : ['me', 'rival'];
    if (r.gag === 'late') a.emote('rival', '…', 1700);
    for (const side of order) {
      if (r.gag === 'late' && side === 'rival') {
        a.emote('me', '?!', 900);
        void a.act('me', 'point', { at: { x: 1.05, y: 0.75 }, ms: 900 });
        await a.wait(900);
        a.emote('rival', '!', 600);
      }
      void a.act(side, 'think', { ms: 700 });
      await a.wait(750);
      await a.kick(side, kickPoint(r[side]), { flightS: 0.75, arc: 0.45, shrink: 0.45 });
      setMarks((m) => ({ ...m, [side]: r[side] }));
      await a.wait(300);
    }
    await a.wait(350);

    // The match clock runs from kick-off to the goal.
    const steps = 22;
    for (let s = 1; s <= steps; s += 1) {
      setClock(Math.round((r.goal * s) / steps));
      await a.wait(55);
    }
    setScored(true);
    a.emote('me', '!', 700);
    a.emote('rival', '!', 700);
    await a.wait(700);

    const gap = (side: Side) => Math.abs(r[side] - r.goal);
    if (r.gag === 'close') {
      a.emote('me', '?', 1000);
      a.emote('rival', '?', 1000);
      void a.act('me', 'think', { ms: 1000 });
      await a.act('rival', 'think', { ms: 1000 });
    }
    const best: Side = gap('me') <= gap('rival') ? 'me' : 'rival';
    setWinner(best);
    void a.act(other(best), 'facepalm', { ms: 1400 });
    a.emote(best, '★', 1100);
    await a.celebrate(best);
    await a.wait(300);
    a.ball('me', 'feet');
    a.ball('rival', 'feet');
    setMarks({});
    setClock(null);
    setScored(false);
    setWinner(null);
    await a.wait(400);
    count.current += 1;
  });

  const r = ROUNDS[round]!;
  const now = clock ?? 0;

  return (
    <ScenePanel className="aspect-[4/3]">
      <svg viewBox="0 0 400 300" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        {/* The scorebug: GOAL, and the minute it went in. */}
        <g transform="translate(200 78)">
          <rect x={-128} y={-36} width={256} height={72} rx={14} fill="#0A0F1C" stroke="rgba(255,255,255,0.18)" strokeWidth={2} />
          <motion.rect
            x={-126}
            y={-34}
            width={150}
            height={68}
            rx={12}
            initial={false}
            animate={{ fill: scored ? '#FFE500' : 'rgba(255,255,255,0.07)' }}
            transition={{ duration: 0.25 }}
          />
          <motion.text
            x={-51}
            y={13}
            textAnchor="middle"
            fontSize={38}
            fontWeight={900}
            fontFamily="var(--font-poppins), sans-serif"
            initial={false}
            animate={{ fill: scored ? '#0A0F1C' : '#FFFFFF' }}
          >
            GOAL
          </motion.text>
          <text x={76} y={14} textAnchor="middle" fontSize={42} fontWeight={900} fontFamily="var(--font-poppins), sans-serif" fill={clock == null ? 'rgba(255,255,255,0.5)' : '#FFE500'} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {clock ?? '?'}&apos;
          </text>
        </g>

        {/* The match timeline: two halves split at HT. */}
        <rect x={X0 - 10} y={LINE_Y - 16} width={X1 - X0 + 20} height={32} rx={16} fill="#0A0F1C" />
        <rect x={X0} y={LINE_Y - 7} width={X1 - X0} height={14} rx={7} fill="rgba(255,255,255,0.12)" />
        <motion.rect
          x={X0}
          y={LINE_Y - 7}
          height={14}
          rx={7}
          fill="#FFE500"
          animate={{ width: Math.max(0, xOf(now) - X0) }}
          transition={{ duration: clock == null ? 0.2 : 0.06, ease: 'linear' }}
          style={{ filter: 'drop-shadow(0 0 6px rgba(255,229,0,.6))' }}
        />
        {[0, 15, 30, 45, 60, 75, 90].map((m) => (
          <line key={m} x1={xOf(m)} x2={xOf(m)} y1={LINE_Y - (m % 45 ? 5 : 12)} y2={LINE_Y + (m % 45 ? 5 : 12)} stroke="rgba(255,255,255,0.5)" strokeWidth={m % 45 ? 2 : 3.5} strokeLinecap="round" />
        ))}
        {([
          [0, "0'"],
          [45, 'HT'],
          [90, "90'"],
        ] as const).map(([m, label]) => (
          <text key={m} x={xOf(m)} y={LINE_Y + 92} textAnchor="middle" fontSize={22} fontWeight={800} fill="rgba(255,255,255,0.45)" fontFamily="var(--font-poppins), sans-serif">
            {label}
          </text>
        ))}

        {/* How far off each guess was, in his colour, once the goal is in. */}
        {scored &&
          SIDES.map((side) => {
            const v = marks[side];
            if (v == null) return null;
            const y = LINE_Y + LANE[side] * 26;
            return (
              <motion.line
                key={`gap-${side}-${round}`}
                x1={xOf(v)}
                x2={xOf(r.goal)}
                y1={y}
                y2={y}
                stroke={SIDE_COLOR[side]}
                strokeWidth={8}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.5 }}
                animate={{ pathLength: 1, opacity: winner && winner !== side ? 0.3 : 1 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
            );
          })}

        {/* The goal: a ball in the net at the real minute. */}
        <AnimatePresence>
          {scored && (
            <motion.g
              key={`goal-${round}`}
              transform={`translate(${xOf(r.goal).toFixed(1)} ${LINE_Y})`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.circle r={14} fill="none" stroke="#FFE500" strokeWidth={3} initial={{ scale: 0.4, opacity: 1 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ duration: 0.6 }} />
              <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 480, damping: 14 }}>
                <circle r={17} fill="#FFE500" stroke="#0A0F1C" strokeWidth={3.5} />
                <text y={7} textAnchor="middle" fontSize={19}>
                  ⚽
                </text>
              </motion.g>
            </motion.g>
          )}
        </AnimatePresence>

        {/* Each guess: a pin in his colour where his ball landed, its minute above (you) or below (him). */}
        {SIDES.map((side) => {
          const v = marks[side];
          if (v == null) return null;
          const win = winner === side;
          const up = LANE[side] < 0;
          return (
            <g key={`pin-${side}-${round}`} transform={`translate(${xOf(v).toFixed(1)} ${LINE_Y})`}>
              <motion.circle r={20} fill="none" stroke={SIDE_COLOR[side]} strokeWidth={3} initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.5 }} />
              <motion.g
                initial={{ scale: 0 }}
                animate={{ scale: win ? [1, 1.3, 1.12] : 1, opacity: winner && !win ? 0.55 : 1 }}
                transition={win ? { duration: 0.45 } : { type: 'spring', stiffness: 460, damping: 15 }}
              >
                <line y1={0} y2={up ? -30 : 30} stroke={SIDE_COLOR[side]} strokeWidth={3} />
                <circle r={11} fill={SIDE_COLOR[side]} stroke="#fff" strokeWidth={3} />
                <g transform={`translate(0 ${up ? -50 : 50})`}>
                  <rect x={-34} y={-18} width={68} height={36} rx={10} fill={SIDE_COLOR[side]} stroke="#fff" strokeWidth={2.5} />
                  <text y={9} textAnchor="middle" fontSize={25} fontWeight={900} fill="#fff" fontFamily="var(--font-poppins), sans-serif">
                    {v}&apos;
                  </text>
                </g>
              </motion.g>
            </g>
          );
        })}
      </svg>
    </ScenePanel>
  );
}

export const minuteScene: SearchScene = { Prop: MinuteProp };

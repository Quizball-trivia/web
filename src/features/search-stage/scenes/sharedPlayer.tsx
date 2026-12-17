'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, SIDES, other, useSceneLoop, type Side } from '../stageApi';

/** Each round: the made-up shirt number on the mystery card, and who works it out. */
const ROUNDS: { number: number; guesser: Side }[] = [
  { number: 9, guesser: 'me' },
  { number: 7, guesser: 'rival' },
  { number: 11, guesser: 'rival' },
  { number: 10, guesser: 'me' },
];

/** Crest middles in the 400 × 300 view box: the two shields overlap round x 200. */
const CREST_X: Record<Side, number> = { me: 145, rival: 255 };

/** A plain heater shield with a gently arched top. */
const shield = (cx: number) =>
  `M${cx - 85} 62 Q${cx} 44 ${cx + 85} 62 L${cx + 85} 140 C${cx + 85} 200 ${cx + 42} 238 ${cx} 262 C${cx - 42} 238 ${cx - 85} 200 ${cx - 85} 140 Z`;

/** Invented emblems: a sash and a star for you, three stripes and a ball for him. */
function Emblem({ side }: { side: Side }) {
  const cx = CREST_X[side];
  const c = SIDE_COLOR[side];
  if (side === 'me') {
    return (
      <g opacity={0.55}>
        <path d={`M${cx - 95} 70 L${cx - 60} 52 L${cx + 95} 230 L${cx + 60} 248 Z`} fill={c} />
        <path
          d="M0 -16 L4.7 -6.5 L15.2 -4.9 L7.6 2.5 L9.4 12.9 L0 8 L-9.4 12.9 L-7.6 2.5 L-15.2 -4.9 L-4.7 -6.5 Z"
          transform={`translate(${cx - 40} 96)`}
          fill="#fff"
        />
      </g>
    );
  }
  return (
    <g opacity={0.55}>
      {[-50, 0, 50].map((dx) => (
        <rect key={dx} x={cx + dx - 13} y={40} width={26} height={230} fill={c} />
      ))}
      <circle cx={cx + 38} cy={98} r={14} fill="#fff" />
      <circle cx={cx + 38} cy={98} r={5} fill={c} />
    </g>
  );
}

const SHIRT =
  'M-2.4 -6.5 L-4.4 -6.2 L-7.2 -3.4 L-5.4 -1.2 L-4.4 -2.2 L-4.4 6.5 L4.4 6.5 L4.4 -2.2 L5.4 -1.2 L7.2 -3.4 L4.4 -6.2 L2.4 -6.5 Q0 -4.4 -2.4 -6.5 Z';

/** A shirt in a side's colour, flying from his crest across to the other one. */
function FlyingShirt({ side }: { side: Side }) {
  const from = (CREST_X[side] / 400) * 100;
  const to = (CREST_X[other(side)] / 400) * 100;
  return (
    <motion.svg
      viewBox="-8 -8 16 16"
      className="pointer-events-none absolute top-0 w-[13%] -translate-x-1/2 -translate-y-1/2 overflow-visible"
      aria-hidden
      initial={{ left: `${from}%`, top: '40%', rotate: 0, opacity: 0 }}
      animate={{
        left: [`${from}%`, `${(from + to) / 2}%`, `${to}%`],
        top: side === 'me' ? ['40%', '-6%', '40%'] : ['40%', '6%', '40%'],
        rotate: side === 'me' ? 360 : -360,
        opacity: [0, 1, 1, 0],
      }}
      transition={{ duration: 0.8, ease: 'easeInOut', opacity: { duration: 0.8, times: [0, 0.12, 0.8, 1] } }}
    >
      <path d={SHIRT} fill={SIDE_COLOR[side]} stroke="#fff" strokeWidth={0.7} strokeLinejoin="round" />
    </motion.svg>
  );
}

interface Card {
  id: number;
  number: number;
  /** Who worked it out (the card turns to his number), or still a mystery. */
  by: Side | null;
}

/**
 * Played for Both: two invented crests, yours and his, overlapping in the middle. From your own spots you each knock
 * your ball into your own crest, the overlap lights up, you throw each other your shirts across it, and a mystery
 * player card pops up over the crests; one of you gets it and the card turns to his number.
 */
function SharedPlayerProp({ api, running, reduced }: SceneProps) {
  const [met, setMet] = useState(reduced);
  const [pulse, setPulse] = useState<Record<Side, number>>({ me: 0, rival: 0 });
  const [swap, setSwap] = useState(0);
  const [card, setCard] = useState<Card | null>(reduced ? { id: 0, number: 9, by: null } : null);
  const round = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const n = round.current;
    const r = ROUNDS[n % ROUNDS.length]!;
    setCard(null);
    await a.wait(450);
    const first = n % 2 ? 'rival' : 'me';
    for (const side of [first, other(first)] as const) {
      await a.kick(side, { x: CREST_X[side] / 400, y: 0.5 }, { flightS: 0.7, arc: 0.4, shrink: 0.4 });
      setPulse((p) => ({ ...p, [side]: p[side] + 1 }));
      a.emote(side, '!', 800);
      await a.wait(350);
    }
    setMet(true);
    await a.wait(500);
    setSwap((s) => s + 1);
    void a.act('me', 'clap', { ms: 900 });
    await a.act('rival', 'clap', { ms: 900 });
    setCard({ id: n, number: r.number, by: null });
    a.emote('me', '?', 1100);
    a.emote('rival', '?', 1100);
    void a.act(other(r.guesser), 'think', { ms: 1500 });
    await a.act(r.guesser, 'think', { ms: 900 });
    a.emote(r.guesser, '💡', 1100);
    await a.act(r.guesser, 'point', { at: { x: 0.5, y: -0.1 }, ms: 800 });
    setCard({ id: n, number: r.number, by: r.guesser });
    void a.act(other(r.guesser), 'facepalm', { ms: 1200 });
    await a.act(r.guesser, 'jump');
    await a.wait(700);
    setMet(false);
    setCard(null);
    a.ball('me', 'feet');
    a.ball('rival', 'feet');
    await a.wait(500);
    round.current += 1;
  });

  return (
    <div className="relative aspect-[4/3] w-full">
      <svg viewBox="0 0 400 300" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <defs>
          {SIDES.map((side) => (
            <clipPath key={side} id={`shared-crest-${side}`}>
              <path d={shield(CREST_X[side])} />
            </clipPath>
          ))}
          <radialGradient id="shared-overlap">
            <stop offset="0%" stopColor="#fff" />
            <stop offset="55%" stopColor="#FFE500" />
            <stop offset="100%" stopColor="#FFE500" stopOpacity={0.6} />
          </radialGradient>
        </defs>
        {SIDES.map((side) => (
          <motion.g
            key={side}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            initial={false}
            animate={{ scale: pulse[side] % 2 ? [1, 1.07, 1] : [1, 1.06, 1] }}
            transition={{ duration: 0.35 }}
          >
            <path d={shield(CREST_X[side])} fill="#141B2E" />
            <g clipPath={`url(#shared-crest-${side})`}>
              <path d={shield(CREST_X[side])} fill={SIDE_COLOR[side]} opacity={0.18} />
              <Emblem side={side} />
            </g>
            <path d={shield(CREST_X[side])} fill="none" stroke={SIDE_COLOR[side]} strokeWidth={6} strokeLinejoin="round" />
          </motion.g>
        ))}
        {/* Where the two clubs meet: lights up once both balls are in. */}
        <motion.g
          initial={false}
          animate={{ opacity: met ? 0.9 : 0.1 }}
          transition={{ duration: 0.4 }}
          style={{ filter: `drop-shadow(0 0 ${met ? 16 : 4}px #FFE500)` }}
        >
          <g clipPath="url(#shared-crest-me)">
            <path d={shield(CREST_X.rival)} fill="url(#shared-overlap)" />
          </g>
        </motion.g>
      </svg>
      {swap > 0 && (
        <div key={swap} className="pointer-events-none absolute inset-0">
          <FlyingShirt side="me" />
          <FlyingShirt side="rival" />
        </div>
      )}
      <AnimatePresence>
        {card && (
          <motion.div
            key={card.id}
            className="absolute left-[40%] top-[-30%] w-[20%]"
            initial={reduced ? false : { scale: 0, rotate: -18, y: '60%' }}
            animate={{ scale: 1, rotate: 0, y: '0%' }}
            exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 380, damping: 15 }}
          >
            {/* A burst of rays behind the card. */}
            {!reduced && (
              <motion.span
                className="absolute left-1/2 top-1/2 aspect-square w-[260%] -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{ background: 'repeating-conic-gradient(rgba(255,229,0,0.35) 0 10deg, transparent 10deg 30deg)', maskImage: 'radial-gradient(closest-side, #000 30%, transparent)' }}
                initial={{ opacity: 0, rotate: 0 }}
                animate={{ opacity: 1, rotate: 40 }}
                transition={{ duration: 1.6, ease: 'easeOut' }}
              />
            )}
            <motion.div
              className="relative aspect-[3/4] overflow-hidden rounded-[14%] border-2 bg-stage-ink shadow-[0_10px_30px_rgba(0,0,0,.55)]"
              initial={false}
              animate={{ rotateY: card.by ? [0, 90, 0] : 0, borderColor: card.by ? SIDE_COLOR[card.by] : '#FFE500' }}
              transition={{ duration: 0.4 }}
            >
              {/* Both clubs' colours across the top. */}
              <div className="flex h-[14%]">
                <div className="flex-1" style={{ background: SIDE_COLOR.me }} />
                <div className="flex-1" style={{ background: SIDE_COLOR.rival }} />
              </div>
              <svg viewBox="0 0 60 66" className="absolute inset-x-0 bottom-0 h-[80%] w-full" aria-hidden>
                <circle cx={30} cy={26} r={12} fill="rgba(255,255,255,0.22)" />
                <path d="M6 66 C6 48 16 40 30 40 C44 40 54 48 54 66 Z" fill="rgba(255,255,255,0.22)" />
              </svg>
              <span
                className="absolute inset-x-0 top-[26%] text-center font-poppins text-[min(5.4cqw,1.5rem)] font-black leading-none tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,.6)]"
                style={{ color: card.by ? SIDE_COLOR[card.by] : '#fff' }}
              >
                {card.by ? card.number : '?'}
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const sharedPlayerScene: SearchScene = { Prop: SharedPlayerProp };

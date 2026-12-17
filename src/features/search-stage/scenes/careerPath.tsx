'use client';

import { useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, other, useSceneLoop, type Side } from '../stageApi';

/** The stones' middles as shares of the prop (a 4:3 box), zig-zagging left to right. */
const STONES = [
  { x: 0.1, y: 0.8 },
  { x: 0.27, y: 0.57 },
  { x: 0.44, y: 0.8 },
  { x: 0.61, y: 0.57 },
  { x: 0.78, y: 0.8 },
];
const CARD = { x: 0.84, y: 0.29 };
/** Shirt numbers on the revealed silhouette, one a game. */
const NUMBERS = [9, 10, 7, 11];

/** Invented crests: a flat colour and a plain white device each, no letters. */
type Device = 'stripe' | 'chevron' | 'band' | 'half' | 'ball';
const CRESTS: { color: string; device: Device }[] = [
  { color: '#8B5CF6', device: 'stripe' },
  { color: '#F5A524', device: 'chevron' },
  { color: '#14B8A6', device: 'band' },
  { color: '#EC4899', device: 'half' },
  { color: '#F97316', device: 'ball' },
];
const SHIELD = 'M20 2 L37 8 V22 C37 33 29 40 20 44 C11 40 3 33 3 22 V8 Z';

function Crest({ color, device, clip }: { color: string; device: Device; clip: string }) {
  return (
    <svg viewBox="0 0 40 46" className="size-full overflow-visible" aria-hidden>
      <defs>
        <clipPath id={clip}>
          <path d={SHIELD} />
        </clipPath>
      </defs>
      <path d={SHIELD} fill={color} />
      <g clipPath={`url(#${clip})`} fill="#fff" opacity={0.9}>
        {device === 'stripe' && <rect x={15} y={0} width={10} height={46} />}
        {device === 'chevron' && <path d="M0 18 L20 30 L40 18 V26 L20 38 L0 26 Z" />}
        {device === 'band' && <path d="M0 8 L8 0 L40 32 L32 40 Z" />}
        {device === 'half' && <rect x={20} y={0} width={20} height={46} />}
        {device === 'ball' && <circle cx={20} cy={21} r={8} />}
      </g>
      <path d={SHIELD} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={2} />
    </svg>
  );
}

function Silhouette({ number }: { number: number }) {
  return (
    <svg viewBox="0 0 60 80" className="size-full" aria-hidden>
      <circle cx={30} cy={24} r={12} fill="#0A0F1C" />
      <path d="M6 80 C6 56 16 44 30 44 C44 44 54 56 54 80 Z" fill="#0A0F1C" />
      <text x={30} y={70} textAnchor="middle" fontSize={20} fontWeight={900} fill="#fff" fontFamily="var(--font-poppins), sans-serif">
        {number}
      </text>
    </svg>
  );
}

/**
 * Career Path: five club crests in a zig-zag, a "?" card at the end. From your own spots you take turns kicking your
 * ball at the next club, which lights up in your colour and joins the path. With every club lit you both think; one of
 * you works it out and kicks at the card, which flips to the player. Every other game you stop to show off and he gets
 * there first. The one who flips it celebrates.
 */
function CareerPathProp({ api, running, reduced }: SceneProps) {
  const [lit, setLit] = useState<Side[]>(reduced ? ['me', 'rival', 'me'] : []);
  const [flipped, setFlipped] = useState(false);
  const [winner, setWinner] = useState<Side | null>(null);
  const [game, setGame] = useState(0);
  const games = useRef(0);
  const id = useId().replace(/[^\w-]/g, '');

  useSceneLoop(api, running, async (a) => {
    const g = games.current;
    // Every other game you stop to show off and he gets there first.
    const showoff = g % 2 === 1;
    setGame(g);
    setLit([]);
    setFlipped(false);
    setWinner(null);
    await a.wait(400);
    for (let i = 0; i < STONES.length; i += 1) {
      const side: Side = i % 2 === 0 ? 'me' : 'rival';
      await a.kick(side, STONES[i]!, { flightS: 0.65, arc: 0.4, shrink: 0.45 });
      setLit((l) => [...l, side]);
      if (i === 2) a.emote(side, '!', 800);
      a.ball(side, 'feet');
      await a.wait(260);
    }
    a.emote('me', '?', 1100);
    a.emote('rival', '?', 1100);
    void a.act('rival', 'think', { ms: 1100 });
    await a.act('me', 'think', { ms: 1100 });
    let win: Side;
    if (showoff) {
      a.emote('me', '♪', 1300);
      void a.act('me', 'dance', { ms: 1500 });
      await a.wait(300);
      a.emote('rival', '💡', 900);
      await a.kick('rival', CARD, { flightS: 0.6, arc: 0.35, shrink: 0.5 });
      a.emote('me', '?!', 1100);
      win = 'rival';
    } else {
      a.emote('me', '💡', 900);
      await a.kick('me', CARD, { flightS: 0.6, arc: 0.35, shrink: 0.5 });
      win = 'me';
    }
    setWinner(win);
    setFlipped(true);
    a.emote(win, '★', 1200);
    void a.act(other(win), 'facepalm', { ms: 1500 });
    await a.celebrate(win);
    a.ball('me', 'feet');
    a.ball('rival', 'feet');
    await a.wait(250);
    setFlipped(false);
    setLit([]);
    await a.wait(350);
    games.current += 1;
  });

  const path = [...STONES, { x: CARD.x, y: CARD.y + 0.2 }].map((p) => `${p.x * 400} ${p.y * 300}`);
  const kicker = winner ?? (lit.length > 0 ? lit[lit.length - 1]! : 'me');
  return (
    <div className="relative aspect-[4/3] w-full">
      <svg viewBox="0 0 400 300" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <path d={`M${path.join(' L')}`} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
        {lit.slice(1).map((side, i) => (
          <motion.path
            key={`${game}-${i}`}
            d={`M${path[i]} L${path[i + 1]}`}
            fill="none"
            stroke={SIDE_COLOR[side]}
            strokeWidth={5}
            strokeLinecap="round"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        ))}
        {flipped && (
          <motion.path
            d={`M${path[STONES.length - 1]} L${path[STONES.length]}`}
            fill="none"
            stroke={SIDE_COLOR[kicker]}
            strokeWidth={5}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          />
        )}
      </svg>
      {/* Steps taken, top left. */}
      <span className="absolute left-[2%] top-[4%] rounded-full border border-white/15 bg-stage-ink px-[3%] py-[1%] font-poppins text-[min(3.4cqw,1rem)] font-black tabular-nums text-white">
        {lit.length}/{STONES.length}
      </span>
      {STONES.map((stone, i) => {
        const side = lit[i];
        return (
          <motion.div
            key={i}
            className="absolute aspect-square w-[16%] -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${stone.x * 100}%`, top: `${stone.y * 100}%` }}
            initial={false}
            animate={{ scale: side && !reduced ? [1, 1.22, 1] : 1 }}
            transition={{ duration: 0.4 }}
          >
            <div
              className="absolute inset-0 rounded-full border-[3px] bg-stage-panel transition-[border-color,box-shadow] duration-300"
              style={{
                borderColor: side ? SIDE_COLOR[side] : 'rgba(255,255,255,0.15)',
                boxShadow: side ? `0 0 14px ${SIDE_COLOR[side]}88` : '0 4px 10px rgba(0,0,0,.4)',
              }}
            />
            <div className={`absolute inset-[18%] transition-[opacity,filter] duration-300 ${side ? 'opacity-100' : 'opacity-35 grayscale'}`}>
              <Crest {...CRESTS[i]!} clip={`${id}-crest-${i}`} />
            </div>
            <AnimatePresence>
              {side && !reduced && (
                <motion.span
                  key={`${game}-ring`}
                  className="absolute inset-0 rounded-full border-2"
                  style={{ borderColor: SIDE_COLOR[side] }}
                  initial={{ scale: 1, opacity: 0.9 }}
                  animate={{ scale: 1.8, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.55, ease: 'easeOut' }}
                />
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
      <div
        className="absolute aspect-[3/4] w-[24%] -translate-x-1/2 -translate-y-1/2 [perspective:500px]"
        style={{ left: `${CARD.x * 100}%`, top: `${CARD.y * 100}%` }}
      >
        <motion.div
          className="absolute inset-0 [transform-style:preserve-3d]"
          initial={false}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        >
          <div className="absolute inset-0 grid place-items-center rounded-[14%] border-2 border-white/20 bg-stage-panel shadow-[0_8px_20px_rgba(0,0,0,.45)] [backface-visibility:hidden]">
            <motion.span
              className="font-poppins text-[min(9cqw,2.8rem)] font-black leading-none text-brand-yellow"
              animate={running ? { scale: [1, 1.12, 1] } : { scale: 1 }}
              transition={{ repeat: running ? Infinity : 0, duration: 1.2 }}
            >
              ?
            </motion.span>
          </div>
          <div
            className="absolute inset-0 overflow-hidden rounded-[14%] border-2 bg-[linear-gradient(180deg,#F4F6FB,#C9D1E0)] [backface-visibility:hidden] [transform:rotateY(180deg)]"
            style={{ borderColor: SIDE_COLOR[kicker], boxShadow: `0 0 18px ${SIDE_COLOR[kicker]}88` }}
          >
            <Silhouette number={NUMBERS[game % NUMBERS.length]!} />
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export const careerPathScene: SearchScene = { Prop: CareerPathProp };

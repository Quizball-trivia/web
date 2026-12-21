'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, SIDES, other, useSceneLoop, type Side } from '../stageApi';

/** Three cups on the table: the middle of each slot, and where the cups stand (shares of the prop). */
const SLOT_X = [0.2, 0.5, 0.8];
const BASE_Y = 0.8;
const CUP_W = 0.22;
const CUP_H = 0.34;
const cupPoint = (slot: number) => ({ x: SLOT_X[slot]!, y: BASE_Y - CUP_H * 0.5 });

/**
 * Each pass: the slot the gold ball starts under, the swaps (slot pairs), who finds it, and whether the shadow sneaks
 * onto the table to peek during the shuffle (you catch him, but he still finds it).
 */
const PASSES: { start: number; swaps: [number, number][]; right: Record<Side, boolean>; peek?: boolean }[] = [
  { start: 1, swaps: [[0, 1], [1, 2], [0, 2], [0, 1], [1, 2]], right: { me: true, rival: false } },
  { start: 0, swaps: [[0, 2], [1, 2], [0, 1], [0, 2], [1, 2]], right: { me: false, rival: true }, peek: true },
  { start: 2, swaps: [[1, 2], [0, 1], [0, 2], [1, 2], [0, 1], [0, 2]], right: { me: false, rival: false } },
  { start: 1, swaps: [[0, 1], [0, 2], [1, 2], [0, 1], [0, 2]], right: { me: false, rival: true } },
];

const SILVER = 'linear-gradient(90deg,#5E6780 0%,#C9D0DD 36%,#A7AFC0 60%,#5E6780 100%)';

interface Shell {
  /** The slot each cup stands in. */
  order: number[];
  /** The cup hiding the gold ball. */
  gold: number;
  lifted: number[];
  /** The two cups in the air during a swap: the first goes over, the second under. */
  flying: [number, number] | null;
  picks: Partial<Record<Side, number>>;
}

const fresh = (start: number): Shell => ({ order: [0, 1, 2], gold: start, lifted: [], flying: null, picks: {} });

function Cup({ shell, cup, reduced }: { shell: Shell; cup: number; reduced: boolean }) {
  const slot = shell.order[cup]!;
  const up = shell.lifted.includes(cup);
  const gold = shell.gold === cup;
  const pickers = SIDES.filter((side) => shell.picks[side] === slot);
  const over = shell.flying?.[0] === cup;
  const under = shell.flying?.[1] === cup;
  return (
    <motion.div
      className="absolute"
      style={{ width: `${CUP_W * 100}%`, height: `${CUP_H * 100}%`, top: `${(BASE_Y - CUP_H) * 100}%`, zIndex: over ? 2 : 1 }}
      initial={false}
      animate={{ left: `${(SLOT_X[slot]! - CUP_W / 2) * 100}%`, y: over ? '-30%' : under ? '6%' : '0%', scale: under ? 0.94 : 1 }}
      transition={{ left: { duration: 0.3, ease: 'easeInOut' }, y: { duration: 0.15 }, scale: { duration: 0.15 } }}
    >
      <div className="absolute inset-x-[-8%] bottom-[-6%] h-[12%] rounded-[50%] bg-black/35 blur-[1px]" />
      {gold && (
        <motion.div
          className="absolute bottom-[1%] left-1/2 aspect-square w-[42%] -translate-x-1/2 rounded-full"
          style={{ background: 'radial-gradient(circle at 35% 30%, #FFF6C2, #FFD43B 45%, #B07A06)', boxShadow: up ? '0 0 16px rgba(255,229,0,.7)' : undefined }}
        />
      )}
      <motion.div
        className="absolute inset-0"
        initial={false}
        animate={{ y: up ? '-62%' : '0%', rotate: up ? (slot === 2 ? 8 : -8) : 0 }}
        transition={up ? { type: 'spring', stiffness: 300, damping: 16 } : { duration: 0.2, ease: 'easeIn' }}
      >
        <div className="absolute inset-0 [clip-path:polygon(18%_0,82%_0,100%_100%,0_100%)]" style={{ background: SILVER }}>
          <div className="absolute inset-x-0 top-[24%] h-[10%] bg-stage-panel/70" />
          <div className="absolute inset-x-0 bottom-0 h-[13%] bg-white/30" />
        </div>
      </motion.div>
      {/* Who picked this cup: a pointer in his colour (two, if both did). */}
      <AnimatePresence>
        {pickers.length > 0 && !up && (
          <motion.div
            key="picked"
            className="absolute left-1/2 top-[-26%] flex -translate-x-1/2 gap-[min(0.8cqw,0.2rem)]"
            initial={reduced ? false : { y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 16 }}
          >
            {pickers.map((side) => (
              <svg key={side} viewBox="0 0 12 10" className="w-[min(3.4cqw,0.95rem)]" aria-hidden>
                <path d="M0 0 L12 0 L6 10 Z" fill={SIDE_COLOR[side]} stroke="#fff" strokeWidth={1} strokeLinejoin="round" />
              </svg>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      {/* Lifted: ✓ over the gold ball, ✕ over an empty cup, ringed in the picker's colour. */}
      <AnimatePresence>
        {up && pickers.length > 0 && (
          <motion.span
            key="mark"
            className="absolute left-1/2 top-[-58%] grid size-[min(6cqw,1.8rem)] -translate-x-1/2 place-items-center rounded-full border-2 font-poppins text-[min(3.6cqw,1rem)] font-black leading-none text-white"
            style={
              gold
                ? { background: SIDE_COLOR[pickers[0]!], borderColor: '#FFE500', boxShadow: '0 0 14px rgba(255,229,0,.6)' }
                : { background: '#0A0F1C', borderColor: SIDE_COLOR[pickers[0]!] }
            }
            initial={reduced ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0, opacity: 0, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 15, delay: 0.15 }}
          >
            {gold ? '✓' : '✕'}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/**
 * Odd One Out as a shell game: three cups, a gold ball goes under one and they shuffle. You both point at a cup from
 * your own spots; the cups lift on ✓ or ✕ and you react. Once a while the shadow crouches to sneak a look mid-shuffle,
 * gets caught, and still wins.
 */
function OddOneOutProp({ api, running, reduced }: SceneProps) {
  const [shell, setShell] = useState<Shell>(() =>
    reduced ? { ...fresh(1), lifted: [1], picks: { me: 1, rival: 2 } } : fresh(PASSES[0]!.start),
  );
  const pass = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const plan = PASSES[pass.current % PASSES.length]!;
    const gold = plan.start;
    setShell(fresh(gold));
    await a.wait(350);
    // The ball goes under: the gold cup lifts and drops.
    setShell((s) => ({ ...s, lifted: [gold] }));
    a.emote('me', '!', 700);
    await a.wait(650);
    setShell((s) => ({ ...s, lifted: [] }));
    await a.wait(300);

    let order = [0, 1, 2];
    const shuffle = (async () => {
      for (const [p, q] of plan.swaps) {
        const flying: [number, number] = [order.indexOf(p), order.indexOf(q)];
        order = order.map((n) => (n === p ? q : n === q ? p : n));
        const next = order;
        setShell((s) => ({ ...s, order: next, flying }));
        await a.wait(320);
        setShell((s) => ({ ...s, flying: null }));
        await a.wait(60);
      }
    })();
    shuffle.catch(() => {});
    if (plan.peek) {
      // The shadow leans in from his own spot to sneak a look and gets caught.
      a.ball('rival', 'hidden');
      void a.act('me', 'think', { ms: 900 });
      await a.act('rival', 'crouch', { ms: 700 });
      a.emote('rival', '…', 800);
      a.emote('me', '!', 900);
      void a.act('me', 'point', { at: { x: 1.05, y: 0.75 }, ms: 900 });
      a.emote('rival', '?!', 900);
      await a.act('rival', 'facepalm', { ms: 700 });
    } else {
      void a.act('me', 'think', { ms: 1700 });
      void a.act('rival', 'look', { ms: 1700 });
    }
    await shuffle;

    const slot = order[gold]!;
    const cupIn = (n: number) => order.indexOf(n);
    const wrong = [0, 1, 2].filter((n) => n !== slot);
    const pick: Record<Side, number> = {
      me: plan.right.me ? slot : wrong[0]!,
      rival: plan.right.rival ? slot : wrong[plan.right.me ? 0 : 1]!,
    };
    a.ball('me', 'hidden');
    a.ball('rival', 'hidden');
    for (const side of ['me', 'rival'] as const) {
      void a.act(side, 'point', { at: cupPoint(pick[side]), ms: 1000 });
      await a.wait(250);
      setShell((s) => ({ ...s, picks: { ...s.picks, [side]: pick[side] } }));
      await a.wait(350);
    }
    // Their own cups first, then the one with the ball if nobody found it.
    for (const side of ['me', 'rival'] as const) {
      setShell((s) => ({ ...s, lifted: [...s.lifted, cupIn(pick[side])] }));
      a.emote(side, plan.right[side] ? '✓' : '✕', 1100);
      await a.wait(450);
    }
    if (!plan.right.me && !plan.right.rival) {
      await a.wait(200);
      setShell((s) => ({ ...s, lifted: [...s.lifted, cupIn(slot)] }));
      a.emote('me', '?!', 1100);
      a.emote('rival', '?!', 1100);
      void a.act('me', 'facepalm', { ms: 1200 });
      await a.act('rival', 'facepalm', { ms: 1200 });
    } else {
      const top: Side = plan.right.me ? 'me' : 'rival';
      if (plan.peek) a.emote('me', '?!', 1200);
      void a.act(other(top), 'facepalm', { ms: 1300 });
      a.cheer(top, 1300);
      await a.act(top, 'jump');
      await a.wait(450);
    }
    a.ball('me', 'feet');
    a.ball('rival', 'feet');
    setShell((s) => ({ ...s, lifted: [], picks: {} }));
    await a.wait(450);
    pass.current += 1;
  });

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[7%] border border-white/15 bg-[linear-gradient(180deg,#141B2E,#0A0F1C)]">
      <div className="absolute inset-x-[-10%] bottom-[-26%] h-[62%] rounded-[50%] bg-[linear-gradient(180deg,#36A048,#2F8F3F)]">
        <div className="absolute inset-0 rounded-[50%] opacity-25" style={{ background: 'repeating-linear-gradient(90deg, transparent 0 8%, rgba(255,255,255,0.22) 8% 16%)' }} />
        <div className="absolute inset-x-[12%] top-[16%] h-[2px] rounded-full bg-white/40" />
      </div>
      {[0, 1, 2].map((cup) => (
        <Cup key={cup} shell={shell} cup={cup} reduced={reduced} />
      ))}
    </div>
  );
}

export const oddOneOutScene: SearchScene = { Prop: OddOneOutProp };

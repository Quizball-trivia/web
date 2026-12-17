'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, other, useSceneLoop, type Side } from '../stageApi';

/** Five clue pins round the card, as shares of the prop (4:3). */
const PINS = [
  { x: 0.13, y: 0.74 },
  { x: 0.15, y: 0.36 },
  { x: 0.5, y: 0.11 },
  { x: 0.85, y: 0.36 },
  { x: 0.87, y: 0.74 },
];
const CARD = { x: 0.5, y: 0.57, w: 0.34, h: 0.6 };
const PIN_W = 0.13;

interface Opened {
  side: Side;
  n: number;
}

function Pin({ at, opened }: { at: number; opened: Opened | undefined }) {
  const p = PINS[at]!;
  return (
    <div
      className="absolute aspect-square -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: `${PIN_W * 100}%` }}
    >
      <motion.div
        key={opened ? 'open' : 'shut'}
        className="absolute inset-0 grid place-items-center rounded-full border-2 font-poppins text-[min(3.8cqw,1.05rem)] font-black leading-none text-white"
        style={
          opened
            ? { background: SIDE_COLOR[opened.side], borderColor: '#fff', boxShadow: `0 0 12px ${SIDE_COLOR[opened.side]}aa` }
            : { background: '#141B2E', borderColor: 'rgba(255,255,255,0.2)' }
        }
        initial={opened ? { scale: 0.3, rotateY: 90 } : { scale: 0.85 }}
        animate={{ scale: 1, rotateY: 0 }}
        transition={{ type: 'spring', stiffness: 460, damping: 15 }}
      >
        {opened ? opened.n : <span className="size-[26%] rounded-full bg-white/30" />}
      </motion.div>
      {opened && (
        <motion.span
          className="absolute bottom-[92%] left-1/2 -translate-x-1/2 font-poppins text-[min(4.6cqw,1.3rem)] font-black leading-none text-brand-yellow drop-shadow-[0_0_8px_rgba(255,229,0,.6)]"
          initial={{ opacity: 0, y: 8, scale: 0.4 }}
          animate={{ opacity: [0, 1, 1, 0], y: -6, scale: 1 }}
          transition={{ duration: 1, times: [0, 0.2, 0.7, 1] }}
        >
          !
        </motion.span>
      )}
      {opened && (
        <motion.span
          className="absolute inset-0 rounded-full border-2"
          style={{ borderColor: SIDE_COLOR[opened.side] }}
          initial={{ scale: 1, opacity: 0.9 }}
          animate={{ scale: 2.2, opacity: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        />
      )}
    </div>
  );
}

/** The answer side: a generic silhouette under a big question mark, glowing. */
function Face() {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[12%/9%] border-2 border-brand-yellow bg-[radial-gradient(circle_at_50%_38%,#3B3410,#141B2E_70%)] shadow-[0_0_22px_rgba(255,229,0,.55)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
      <svg viewBox="0 0 60 80" className="absolute inset-x-0 bottom-0 w-full" aria-hidden>
        <circle cx={30} cy={40} r={11} fill="#0A0F1C" />
        <path d="M6 80 C6 62 16 55 30 55 C44 55 54 62 54 80 Z" fill="#0A0F1C" />
      </svg>
      <span className="absolute inset-x-0 top-[6%] text-center font-poppins text-[min(13cqw,4rem)] font-black leading-none text-brand-yellow drop-shadow-[0_0_10px_rgba(255,229,0,.7)]">
        ?
      </span>
    </div>
  );
}

function Back() {
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-[12%/9%] border-2 border-white/20 [backface-visibility:hidden]"
      style={{ background: 'repeating-linear-gradient(45deg, #1A2238 0 8%, #141B2E 8% 16%)' }}
    >
      <div className="absolute inset-[9%] rounded-[10%/7%] border border-white/15" />
      <svg viewBox="-20 -24 40 48" className="absolute left-1/2 top-1/2 w-[46%] -translate-x-1/2 -translate-y-1/2" aria-hidden>
        <path d="M0 -20 L16 -14 V2 C16 12 8 18 0 22 C-8 18 -16 12 -16 2 V-14 Z" fill="#0A0F1C" stroke="rgba(255,255,255,0.35)" strokeWidth={2.5} />
        <path d="M0 -12 L0 14" stroke="rgba(255,255,255,0.2)" strokeWidth={2} />
      </svg>
    </div>
  );
}

/**
 * Pistas, a detective game: from your own spots you both look round for clues and take turns kicking at the pins,
 * each popping open in the kicker's colour with a "!" (the card rustles as each clue is tied to it). A 💡, a kick at
 * the card, and it flips to the glowing mystery face: you take it one time, he does the next.
 */
function CluesProp({ api, running, reduced }: SceneProps) {
  const [opened, setOpened] = useState<Record<number, Opened>>(reduced ? { 1: { side: 'me', n: 1 }, 3: { side: 'rival', n: 2 } } : {});
  const [solved, setSolved] = useState<Side | null>(null);
  // The card rustles each time a clue is tied to it.
  const [rustle, setRustle] = useState(0);
  const round = useRef(0);

  useSceneLoop(api, running, async (a) => {
    let clues = 0;
    const clue = async (pin: number, side: Side) => {
      await a.kick(side, PINS[pin]!, { flightS: 0.6, arc: 0.4, shrink: 0.45 });
      clues += 1;
      const n = clues;
      setOpened((o) => ({ ...o, [pin]: { side, n } }));
      setRustle((r) => r + 1);
      a.emote(side, '!', 900);
      a.ball(side, 'feet');
      await a.wait(300);
    };
    setOpened({});
    setSolved(null);
    await a.wait(400);
    const solver: Side = round.current % 2 === 0 ? 'me' : 'rival';
    const loser = other(solver);
    void a.act('rival', 'think', { ms: 1200 });
    await a.act('me', 'look', { ms: 1400 });
    await clue(1, 'me');
    await clue(3, 'rival');
    void a.act(solver, 'look', { ms: 900 });
    await clue(round.current % 2 === 0 ? 0 : 4, loser);
    await clue(2, solver);
    a.emote(solver, '💡', 1300);
    a.emote(loser, '?', 1000);
    void a.act(loser, 'think', { ms: 1300 });
    await a.act(solver, 'think', { ms: 900 });
    await a.kick(solver, { x: CARD.x, y: CARD.y }, { shrink: 0.4 });
    setSolved(solver);
    a.emote(loser, '?!', 1100);
    void a.act(loser, 'facepalm', { ms: 1400 });
    await a.celebrate(solver);
    a.ball('me', 'feet');
    a.ball('rival', 'feet');
    await a.wait(300);
    setSolved(null);
    await a.wait(500);
    setOpened({});
    await a.wait(300);
    round.current += 1;
  });

  return (
    <div className="relative aspect-[4/3] w-full">
      {/* Threads from each pin to the card: a clue is tied to the answer. */}
      <svg viewBox="0 0 400 300" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        {PINS.map((p, i) => {
          const o = opened[i];
          return (
            <line
              key={i}
              x1={p.x * 400}
              y1={p.y * 300}
              x2={CARD.x * 400 + Math.sign(p.x - CARD.x) * CARD.w * 200 * 0.8}
              y2={p.y < 0.2 ? (CARD.y - CARD.h / 2) * 300 : p.y * 300}
              stroke={o ? SIDE_COLOR[o.side] : 'rgba(255,255,255,0.16)'}
              strokeWidth={o ? 3 : 2}
              strokeDasharray={o ? undefined : '3 7'}
              strokeLinecap="round"
              className="transition-[stroke] duration-300"
            />
          );
        })}
      </svg>
      <AnimatePresence>
        {solved && (
          <motion.div
            key="glow"
            className="pointer-events-none absolute left-1/2 top-[57%] aspect-square w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: 'radial-gradient(closest-side, rgba(255,229,0,.45), rgba(255,229,0,.1) 55%, transparent)' }}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>
      <div
        className="absolute [perspective:600px]"
        style={{ left: `${(CARD.x - CARD.w / 2) * 100}%`, top: `${(CARD.y - CARD.h / 2) * 100}%`, width: `${CARD.w * 100}%`, height: `${CARD.h * 100}%` }}
      >
        <motion.div
          key={rustle}
          className="absolute inset-0"
          style={{ transformOrigin: '50% 100%' }}
          initial={false}
          animate={rustle > 0 ? { rotate: [0, -4, 3, -2, 0] } : { rotate: 0 }}
          transition={{ duration: 0.45 }}
        >
          <motion.div
            className="absolute inset-0 [transform-style:preserve-3d]"
            initial={false}
            animate={{ rotateY: solved ? 180 : 0, scale: solved ? 1.08 : 1 }}
            transition={{ type: 'spring', stiffness: 170, damping: 17 }}
          >
            <Back />
            <Face />
          </motion.div>
        </motion.div>
        {/* Whose call it was: a ring in the solver's colour round the flipped card. */}
        <AnimatePresence>
          {solved && (
            <motion.span
              key={solved}
              className="pointer-events-none absolute inset-[-6%] rounded-[14%/10%] border-[3px]"
              style={{ borderColor: SIDE_COLOR[solved], boxShadow: `0 0 16px ${SIDE_COLOR[solved]}99` }}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.25 } }}
              transition={{ delay: 0.3, type: 'spring', stiffness: 380, damping: 18 }}
            />
          )}
        </AnimatePresence>
        {solved && (
          <div className="pointer-events-none absolute left-1/2 top-1/2">
            {Array.from({ length: 10 }, (_, k) => (
              <span key={k} className="absolute left-0 top-0" style={{ transform: `rotate(${k * 36}deg)` }}>
                <motion.span
                  className="absolute h-[min(3.4cqw,1.1rem)] w-[min(0.9cqw,0.3rem)] -translate-x-1/2 rounded-full bg-brand-yellow"
                  initial={{ y: '-500%', opacity: 1, scaleY: 0.4 }}
                  animate={{ y: '-900%', opacity: 0, scaleY: 1 }}
                  transition={{ duration: 0.6, ease: 'easeOut', delay: 0.2 }}
                />
              </span>
            ))}
          </div>
        )}
      </div>
      {PINS.map((_, i) => (
        <Pin key={i} at={i} opened={opened[i]} />
      ))}
    </div>
  );
}

export const cluesScene: SearchScene = { Prop: CluesProp };

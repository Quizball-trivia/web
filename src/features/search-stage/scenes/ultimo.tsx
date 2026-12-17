'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, other, useSceneLoop, type Side } from '../stageApi';

const SECONDS = 10;
const CENTRE = { x: 0.5, y: 0.5 };
const R = 84;
/** The clock drains to this share over the rally's planned length; the panic at the end runs it out. */
const PANIC_FROM = 0.12;
const PANIC_MS = 900;
/** A poke pass: the boot meets the ball at 0.33 s, then the flight. */
const POKE_MS = 333;

/** A pass: how long the holder keeps it first (ms), and whether he dummies (a stepover) before letting it go. */
type Pass = { hold: number; fake?: boolean; flightS: number };
/** Rallies, the starter first; each pass a little quicker. Whoever holds it when the clock runs out is blown over. */
const GAMES: { starter: Side; passes: Pass[] }[] = [
  {
    starter: 'me',
    passes: [
      { hold: 420, flightS: 0.4 },
      { hold: 380, flightS: 0.38 },
      { hold: 260, fake: true, flightS: 0.36 },
      { hold: 280, flightS: 0.34 },
      { hold: 200, flightS: 0.3 },
      { hold: 160, flightS: 0.28 },
      { hold: 120, flightS: 0.26 },
    ],
  },
  {
    starter: 'rival',
    passes: [
      { hold: 400, flightS: 0.4 },
      { hold: 340, flightS: 0.37 },
      { hold: 300, flightS: 0.35 },
      { hold: 240, fake: true, flightS: 0.33 },
      { hold: 200, flightS: 0.3 },
      { hold: 150, flightS: 0.28 },
      { hold: 120, flightS: 0.26 },
    ],
  },
];
const FAKE_MS = 650;
const rallyMs = (passes: Pass[]) => passes.reduce((ms, p) => ms + p.hold + (p.fake ? FAKE_MS : 0) + POKE_MS + p.flightS * 1000, 0);

/**
 * Último, hot potato: one ball, a clock ring between you. One of you boots his ball into the clock to start it; the
 * other pokes the live one across, and back it comes, quicker and quicker while the ring drains in the holder's colour
 * (with a cheeky dummy on the way). Whoever has it when it hits zero holds his head; the other dances.
 */
function UltimoProp({ api, running, reduced }: SceneProps) {
  const [turn, setTurn] = useState<Side>('me');
  const [out, setOut] = useState<Side | null>(null);
  const [saved, setSaved] = useState<{ n: number; side: Side }>({ n: 0, side: 'me' });
  const left = useMotionValue(reduced ? 0.55 : 1);
  const clock = useRef<AnimationPlaybackControls | null>(null);
  const game = useRef(0);

  const seconds = useTransform(left, (v) => String(Math.max(0, Math.ceil(v * SECONDS - 0.05))));
  const numberColor = useTransform(left, (v) => (v < 0.3 ? '#FF4B4B' : '#FFFFFF'));
  const arcOpacity = useTransform(left, (v) => (v < 0.005 ? 0 : 1));

  const runClock = (to: number, ms: number | null) => {
    clock.current?.stop();
    clock.current = ms === null ? animate(left, to, { type: 'spring', stiffness: 170, damping: 22 }) : animate(left, to, { duration: ms / 1000, ease: 'linear' });
  };

  useEffect(() => {
    if (!running) clock.current?.stop();
  }, [running]);

  useSceneLoop(api, running, async (a) => {
    const { starter, passes } = GAMES[game.current % GAMES.length]!;
    const opener = other(starter);
    setOut(null);
    setTurn(starter);
    runClock(1, null);
    await a.wait(400);
    // The kick-off: his ball goes into the clock (and stays there), so only the starter's ball is in play.
    await a.kick(opener, CENTRE, { flightS: 0.36, shrink: 0.5 });
    a.ball(opener, 'hidden');
    setSaved((s) => ({ n: s.n + 1, side: opener }));
    runClock(PANIC_FROM, rallyMs(passes));
    let holder = starter;
    for (const pass of passes) {
      await a.wait(pass.hold);
      if (pass.fake) {
        a.emote(other(holder), '…', 900);
        await a.act(holder, 'stepover', { ms: FAKE_MS });
      }
      await a.kick(holder, other(holder), { style: 'poke', flightS: pass.flightS, arc: 0.22, shrink: 0 });
      // The ball changes hands: no fresh one pops at the passer's feet.
      a.ball(holder, 'hidden');
      a.ball(other(holder), 'feet');
      holder = other(holder);
      setTurn(holder);
    }
    // Stuck with it: he fumbles, and the clock runs out under him.
    a.emote(holder, '!!', PANIC_MS);
    runClock(0, PANIC_MS);
    void a.act(holder, 'stepover', { ms: PANIC_MS });
    await a.wait(PANIC_MS);
    setOut(holder);
    a.ball(holder, 'hidden');
    a.emote(holder, '💥', 1300);
    void a.act(holder, 'facepalm', { ms: 1500 });
    await a.wait(350);
    a.emote(other(holder), '♪', 1300);
    await a.act(other(holder), 'dance', { ms: 1500 });
    await a.wait(300);
    a.ball('me', 'feet');
    a.ball('rival', 'feet');
    await a.wait(350);
    game.current += 1;
  });

  const color = SIDE_COLOR[turn];
  return (
    <motion.div
      className="relative aspect-square w-full"
      animate={out ? { x: [0, -7, 7, -5, 4, -2, 0] } : { x: 0 }}
      transition={{ duration: 0.5 }}
    >
      <svg viewBox="-110 -110 220 220" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <circle r={106} fill="#0A0F1C" stroke="rgba(255,255,255,0.15)" strokeWidth={2} />
        <circle r={R} fill="none" stroke="#141B2E" strokeWidth={20} />
        {Array.from({ length: SECONDS }, (_, i) => {
          const angle = (i / SECONDS) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={Math.sin(angle) * 97}
              y1={-Math.cos(angle) * 97}
              x2={Math.sin(angle) * 102}
              y2={-Math.cos(angle) * 102}
              stroke="rgba(255,255,255,0.35)"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          );
        })}
        <motion.circle
          r={R}
          fill="none"
          strokeWidth={20}
          strokeLinecap="round"
          transform="rotate(-90)"
          initial={false}
          animate={{ stroke: color }}
          transition={{ duration: 0.3 }}
          style={{ pathLength: left, opacity: arcOpacity, filter: `drop-shadow(0 0 6px ${color}99)` }}
        />
        <circle r={66} fill="#141B2E" stroke="rgba(255,255,255,0.1)" strokeWidth={1.5} />
        {/* A ball arriving in time: a ring in the kicker's colour bursts off the middle. */}
        <AnimatePresence>
          {saved.n > 0 && !out && (
            <motion.circle
              key={saved.n}
              r={40}
              fill="none"
              stroke={SIDE_COLOR[saved.side]}
              strokeWidth={6}
              initial={{ scale: 0.6, opacity: 0.9 }}
              animate={{ scale: 1.9, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
            />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {out && (
            <motion.g key="out" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
              <motion.circle
                r={R}
                fill="none"
                stroke="#FF4B4B"
                strokeWidth={20}
                initial={{ opacity: 1 }}
                animate={{ opacity: [1, 0.25, 1, 0.25, 0.8] }}
                transition={{ duration: 0.9 }}
              />
              <motion.circle
                r={R}
                fill="none"
                stroke="#FF4B4B"
                strokeWidth={8}
                initial={{ scale: 1, opacity: 0.8 }}
                animate={{ scale: 1.3, opacity: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            </motion.g>
          )}
        </AnimatePresence>
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <AnimatePresence mode="popLayout" initial={false}>
          {out ? (
            <motion.span
              key="x"
              className="font-poppins text-[min(11cqw,3.4rem)] font-black leading-none text-brand-red-soft drop-shadow-[0_0_14px_rgba(255,75,75,.6)]"
              initial={{ scale: 0.3, opacity: 0, rotate: -30 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 16 }}
            >
              ✕
            </motion.span>
          ) : (
            <motion.span
              key="n"
              className="font-poppins text-[min(10cqw,3rem)] font-black leading-none tabular-nums"
              style={{ color: numberColor }}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
            >
              {seconds}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {/* Whose clock it is: a dot under the number. */}
      <motion.span
        className="absolute left-1/2 top-[67%] size-[5%] -translate-x-1/2 rounded-full"
        animate={{ backgroundColor: color, scale: out ? 0 : 1 }}
        transition={{ duration: 0.3 }}
      />
    </motion.div>
  );
}

export const ultimoScene: SearchScene = { Prop: UltimoProp };

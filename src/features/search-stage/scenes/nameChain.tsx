'use client';

import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, other, useSceneLoop, type Side } from '../stageApi';
import { ScenePanel } from './ScenePanel';

/** The chain grows along an arc, like the ball's own flight between you (view box 400 × 300). */
const ARC = { cx: 200, cy: 262, r: 168 };
const SLOTS = Array.from({ length: 6 }, (_, i) => {
  const deg = 160 - i * 28;
  const t = (deg * Math.PI) / 180;
  return { x: ARC.cx + ARC.r * Math.cos(t), y: ARC.cy - ARC.r * Math.sin(t), tilt: 90 - deg };
});
const GUIDE = `M${SLOTS[0]!.x} ${SLOTS[0]!.y} A${ARC.r} ${ARC.r} 0 0 1 ${SLOTS[5]!.x} ${SLOTS[5]!.y}`;

/**
 * A rally's touches, in order: who plays it and how. juggle = keepy-uppy at his feet; header = a flick up and a header
 * to the other's head (`fromHead` when it came to his head); volley = off his feet. `to` is where it goes: the other's
 * head or his feet. Each touch adds one arbitrary letter; the last move of a rally is the miss.
 */
type Touch = { side: Side; how: 'juggle' | 'header' | 'volley'; to?: 'head' | 'feet'; fromHead?: boolean };
interface Rally {
  letters: string[];
  touches: Touch[];
  /** The one who drops it, and the miss's target (a prop point): the other leaps for it in vain. */
  misser: Side;
  miss: { x: number; y: number };
}
const RALLIES: Rally[] = [
  {
    letters: ['K', 'A', 'R', 'O', 'T', 'E'],
    touches: [
      { side: 'me', how: 'juggle' },
      { side: 'me', how: 'header', to: 'head' },
      { side: 'rival', how: 'header', to: 'head', fromHead: true },
      { side: 'me', how: 'header', to: 'feet', fromHead: true },
      { side: 'rival', how: 'juggle' },
      { side: 'rival', how: 'volley', to: 'head' },
    ],
    misser: 'me',
    miss: { x: 0.86, y: -0.45 },
  },
  {
    letters: ['S', 'U', 'L', 'I', 'N'],
    touches: [
      { side: 'rival', how: 'juggle' },
      { side: 'rival', how: 'volley', to: 'head' },
      { side: 'me', how: 'header', to: 'head', fromHead: true },
      { side: 'rival', how: 'header', to: 'head', fromHead: true },
      { side: 'me', how: 'header', to: 'feet', fromHead: true },
    ],
    misser: 'rival',
    miss: { x: -0.3, y: -0.55 },
  },
];

/** Where each link flies when the chain breaks. */
const SCATTER = SLOTS.map((_, i) => ({ x: (i - 2.5) * 16, y: 150 + (i % 3) * 20, rotate: (i % 2 === 0 ? -1 : 1) * (35 + i * 14) }));

type Phase = 'play' | 'flash' | 'broken';

function Link({ i, letter, side, phase }: { i: number; letter: string; side: Side; phase: Phase }) {
  const s = SLOTS[i]!;
  const color = SIDE_COLOR[side];
  return (
    <g transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`}>
      <motion.g
        initial={false}
        animate={phase === 'broken' ? { ...SCATTER[i]!, opacity: 0 } : { x: 0, y: 0, rotate: 0, opacity: 1 }}
        transition={phase === 'broken' ? { duration: 0.85, delay: i * 0.05, ease: [0.5, 0, 0.9, 0.6] } : { duration: 0 }}
      >
        <g transform={`rotate(${s.tilt.toFixed(1)})`}>
          <motion.ellipse
            rx={47}
            ry={21}
            fill="none"
            stroke={color}
            strokeWidth={8}
            initial={{ pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
          <ellipse rx={47} ry={21} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={2} />
        </g>
        <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 14, delay: 0.08 }}>
          <rect x={-27} y={-27} width={54} height={54} rx={13} fill={color} stroke="#fff" strokeWidth={3} />
          <text y={12} textAnchor="middle" fontSize={34} fontWeight={900} fill="#fff" fontFamily="var(--font-poppins), sans-serif">
            {letter}
          </text>
          <motion.rect
            x={-27}
            y={-27}
            width={54}
            height={54}
            rx={13}
            fill="#fff"
            initial={false}
            animate={{ opacity: phase === 'flash' ? [0, 0.9, 0.1, 0.9, 0] : 0 }}
            transition={{ duration: 0.38 }}
          />
        </motion.g>
      </motion.g>
    </g>
  );
}

/**
 * Name chain: keepy-uppy and a header rally between you, one ball in play. Every touch hooks a link with a letter tile
 * in the toucher's colour onto the arc; then one of you mistimes it, the other leaps for it in vain, the chain
 * flashes and falls apart, the misser facepalms and the other laughs.
 */
function NameChainProp({ api, running, reduced }: SceneProps) {
  const [play, setPlay] = useState<{ rally: number; links: number; phase: Phase }>({ rally: 0, links: reduced ? 4 : 0, phase: 'play' });
  const rally = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const r = rally.current % RALLIES.length;
    const { touches, misser, miss } = RALLIES[r]!;
    const link = (n: number) => setPlay((p) => ({ ...p, links: n }));
    setPlay({ rally: r, links: 0, phase: 'play' });
    const starter = touches[0]!.side;
    await a.wait(400);
    // One ball in the rally: the other rolls his over to start it and keeps none (no fresh ball pops at his feet).
    await a.kick(other(starter), starter, { style: 'poke', flightS: 0.4, arc: 0.15, shrink: 0 });
    a.ball(other(starter), 'hidden');
    for (let i = 0; i < touches.length; i += 1) {
      const t = touches[i]!;
      if (t.how === 'juggle') {
        a.ball(t.side, 'feet');
        void a.act(t.side, 'juggle', { ms: 1150 });
        await a.wait(500);
        link(i + 1);
        if (i > 0) a.emote(t.side, '♪', 900);
        await a.wait(650);
        continue;
      }
      const target = t.to === 'feet' ? other(t.side) : { head: other(t.side) };
      await a.kick(t.side, target, {
        style: t.how === 'volley' ? 'shot' : 'header',
        fromHead: t.fromHead,
        flightS: 0.6,
        arc: t.to === 'feet' ? 0.3 : 0.5,
        shrink: 0,
      });
      a.ball(t.side, 'hidden');
      a.ball(other(t.side), t.to === 'feet' ? 'feet' : 'hidden');
      link(i + 1);
      if (i === 3) a.emote(t.side, '!', 800);
      await a.wait(60);
    }
    // The miss: mistimed, off it goes, and the other lunges after it.
    const saver = other(misser);
    const last = touches[touches.length - 1]!;
    const shot = a.kick(misser, miss, {
      style: last.to === 'feet' ? 'shot' : 'header',
      fromHead: last.to !== 'feet',
      flightS: 0.75,
      arc: 0.8,
      shrink: 0.1,
      after: 'drop',
    });
    await a.wait(last.to === 'feet' ? 820 : 380);
    void a.act(saver, 'jump', { ms: 800 });
    await shot;
    setPlay((p) => ({ ...p, phase: 'flash' }));
    a.emote(saver, '?!', 900);
    await a.wait(380);
    setPlay((p) => ({ ...p, phase: 'broken' }));
    a.emote(misser, '✕', 1200);
    await a.act(misser, 'facepalm', { ms: 1300 });
    a.emote(saver, '♪', 1100);
    await a.act(saver, 'dance', { ms: 1200 });
    a.ball('me', 'feet');
    a.ball('rival', 'feet');
    await a.wait(450);
    rally.current += 1;
  });

  const { letters, touches } = RALLIES[play.rally]!;
  return (
    <ScenePanel className="aspect-[4/3]">
      <motion.svg
        viewBox="0 0 400 300"
        className="absolute inset-0 size-full overflow-visible"
        aria-hidden
        animate={play.phase === 'flash' ? { x: [0, -6, 6, -4, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.38 }}
      >
        {/* The chain's track: a rail along the arc, with a socket for each link. */}
        <path d={GUIDE} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={16} strokeLinecap="round" />
        <path d={GUIDE} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth={10} strokeLinecap="round" />
        <path d={GUIDE} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={2} strokeDasharray="2 10" strokeLinecap="round" />
        {SLOTS.map((s, i) => (
          <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`}>
            <circle r={13} fill="#0A0F1C" stroke="rgba(255,255,255,0.18)" strokeWidth={2} />
            <circle r={4} fill={i < play.links ? '#FFE500' : 'rgba(255,255,255,0.16)'} />
          </g>
        ))}
        {/* The counter's plate. */}
        <rect x={150} y={196} width={100} height={70} rx={18} fill="rgba(10,15,28,0.85)" stroke="rgba(255,255,255,0.14)" strokeWidth={2} />
        {Array.from({ length: play.links }, (_, i) => (
          <Link key={`${play.rally}-${i}`} i={i} letter={letters[i]!} side={touches[i]!.side} phase={play.phase} />
        ))}
        <motion.text
          key={`${play.rally}-${play.links}-${play.phase === 'play'}`}
          x={200}
          y={248}
          textAnchor="middle"
          fontSize={58}
          fontWeight={900}
          fontFamily="var(--font-poppins), sans-serif"
          fill={play.phase === 'play' ? '#FFE500' : 'rgba(255,255,255,0.45)'}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          initial={{ scale: play.links > 0 ? 1.45 : 1, opacity: play.links > 0 ? 0.5 : 1 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 16 }}
        >
          {play.links}
        </motion.text>
      </motion.svg>
    </ScenePanel>
  );
}

export const nameChainScene: SearchScene = { Prop: NameChainProp };

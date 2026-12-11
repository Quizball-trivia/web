'use client';

/**
 * Showdown design C, tunnel walk-out. The two players come out of the players' tunnel toward the camera, both grounds
 * bright at the tunnel's end, by day (yours left, theirs right). Each player's frame panel (all their info in their
 * frame) stands at the tunnel mouth on their side. Phone: the tunnel recedes to the top, the opponent further up
 * (smaller), you near the camera (bigger), the compact panels at the sides. The walls are flat, a little see-through:
 * the app background shows through them.
 *
 * Entrance: the figures walk out from the light, the panels slide up, VS lands; reduced motion fades.
 */

import type { CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { FramePanel, type PanelOrient, type PanelSize } from './framePanel';
import { Fig, Grass, StadiumPanorama, VsDisc, px, useKind, useU, type DesignProps, type Side } from './parts';

const T = { walk: 0.1, board: 0.7, vs: 0.9, sign: 0.5 };
const EASE = [0.2, 0.8, 0.2, 1] as const;

/** The mouth (the bright end) as fractions of the box. */
interface Mouth { x0: number; x1: number; y0: number; y1: number }

/** Ceiling, walls and floor converging on the mouth: flat concrete, the walkway carpet, ceiling lights, wall ribs. */
function Tunnel({ m, w, h }: { m: Mouth; w: number; h: number }) {
  const X = (f: number) => f * w;
  const Y = (f: number) => f * h;
  const pt = (x: number, y: number) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`;
  const at = (t: number) => ({ xl: m.x0 * t, xr: 1 - (1 - m.x1) * t, yt: m.y0 * t, yb: 1 - (1 - m.y1) * t });
  // Depth steps (0 at the camera, 1 at the mouth), closer together toward the mouth.
  const steps = [0.35, 0.58, 0.74, 0.85, 0.93];
  return (
    <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden>
      <polygon points={`${pt(0, 0)} ${pt(1, 0)} ${pt(m.x1, m.y0)} ${pt(m.x0, m.y0)}`} fill="#151E2E" fillOpacity="0.93" />
      <polygon points={`${pt(0, 0)} ${pt(m.x0, m.y0)} ${pt(m.x0, m.y1)} ${pt(0, 1)}`} fill="#1E2A3F" fillOpacity="0.9" />
      <polygon points={`${pt(1, 0)} ${pt(m.x1, m.y0)} ${pt(m.x1, m.y1)} ${pt(1, 1)}`} fill="#1A2538" fillOpacity="0.9" />
      <polygon points={`${pt(0, 1)} ${pt(m.x0, m.y1)} ${pt(m.x1, m.y1)} ${pt(1, 1)}`} fill="#283244" fillOpacity="0.95" />
      {/* The walkway carpet. */}
      <polygon points={`${pt(0.5 - (0.5 - m.x0) * 0.62, m.y1)} ${pt(0.5 + (m.x1 - 0.5) * 0.62, m.y1)} ${pt(0.86, 1)} ${pt(0.14, 1)}`} fill="#1C5A35" />
      <polygon points={`${pt(0.5 - (0.5 - m.x0) * 0.62, m.y1)} ${pt(0.5 + (m.x1 - 0.5) * 0.62, m.y1)} ${pt(0.86, 1)} ${pt(0.14, 1)}`} fill="none" stroke="#F4F1EA" strokeOpacity="0.35" strokeWidth="2" />
      {steps.map((t) => {
        const a = at(t);
        const lw = 2 + (1 - t) * 4;
        return (
          <g key={t}>
            <line x1={X(a.xl)} y1={Y(a.yt)} x2={X(a.xl)} y2={Y(a.yb)} stroke="#0D1420" strokeOpacity="0.55" strokeWidth={lw} />
            <line x1={X(a.xr)} y1={Y(a.yt)} x2={X(a.xr)} y2={Y(a.yb)} stroke="#0D1420" strokeOpacity="0.55" strokeWidth={lw} />
            <line x1={X(a.xl)} y1={Y(a.yt)} x2={X(a.xr)} y2={Y(a.yt)} stroke="#0D1420" strokeOpacity="0.5" strokeWidth={lw} />
            {/* A ceiling light bar: flat, pale. */}
            <rect x={X(0.5) - (a.xr - a.xl) * w * 0.12} y={Y(a.yt) + (1 - t) * h * 0.02} width={(a.xr - a.xl) * w * 0.24} height={2 + (1 - t) * 6} rx={2} fill="#F7F2DD" fillOpacity="0.85" />
          </g>
        );
      })}
      <rect x={X(m.x0)} y={Y(m.y0)} width={X(m.x1 - m.x0)} height={Y(m.y1 - m.y0)} fill="none" stroke="#0D1420" strokeWidth={4} />
    </svg>
  );
}

/** The bright end: both grounds by day, side by side (yours left, theirs right), the pitch in front of them. */
function MouthScene({ you, them, m, w, h }: { you: Side; them: Side; m: Mouth; w: number; h: number }) {
  const mh = (m.y1 - m.y0) * h;
  const halfW = ((m.x1 - m.x0) * w) / 2;
  const sh = Math.min(mh * 0.95, halfW * 1.02 * 0.6);
  const half = (s: Side, cls: string) => (
    <div className={cn('absolute inset-y-0 w-1/2 overflow-hidden', cls)} data-showdown-scene={s.stadium}>
      <StadiumPanorama id={s.stadium} night={false} h={`${sh.toFixed(0)}px`} bottom={`${(mh * 0.16).toFixed(0)}px`} tints={[s.palette.base, s.palette.base]} />
    </div>
  );
  return (
    <div className="absolute overflow-hidden" style={{ left: m.x0 * w, top: m.y0 * h, width: (m.x1 - m.x0) * w, height: mh }}>
      {half(you, 'left-0')}
      {half(them, 'right-0')}
      <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#0D1420]" style={{ bottom: mh * 0.2 }} aria-hidden />
      <Grass night={false} style={{ height: mh * 0.2 }} />
    </div>
  );
}

/** A figure walking out of the light toward the camera (feet at `bottom`, centred on `x`). */
function WalkOut({ s, x, bottom, h, from }: { s: Side; x: number; bottom: number; h: number; from: { dx: number; dy: number } }) {
  const reduce = !!useReducedMotion();
  return (
    <div className="absolute" style={{ left: x, bottom, height: h, transform: 'translateX(-50%)' }}>
      <motion.div initial={reduce ? { opacity: 0 } : { x: from.dx, y: from.dy, scale: 0.28, opacity: 0 }} animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
        transition={{ delay: T.walk + (s.side === 'opponent' ? 0.12 : 0), duration: 0.95, ease: [0.3, 0.7, 0.3, 1] }} className="relative h-full" style={{ transformOrigin: '50% 100%' }}>
        <div className="absolute inset-x-[16%] -bottom-[1%] h-[3%] rounded-[50%] bg-black/35" aria-hidden />
        <Fig s={s} mirror={s.side === 'opponent'} className="h-full" />
      </motion.div>
    </div>
  );
}

function Board({ s, pair, w, size, orient, pingLabel, style }: { s: Side; pair?: Side; w: number; size: PanelSize; orient: PanelOrient; pingLabel: string; style?: CSSProperties }) {
  const reduce = !!useReducedMotion();
  return (
    <motion.div initial={reduce ? { opacity: 0 } : { y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: T.board, duration: 0.4, ease: EASE }}
      className="absolute" style={style} data-showdown-side={s.side} data-showdown-board>
      <FramePanel s={s} pair={pair} w={w} size={size} orient={orient} pingLabel={pingLabel} end={s.side === 'opponent'} delay={T.board + 0.1} reduce={reduce} />
    </motion.div>
  );
}

function Sign({ gameMode, ranked, size }: { gameMode?: string; ranked: boolean; size: number }) {
  const reduce = !!useReducedMotion();
  const { kind, kickoff } = useKind(ranked, gameMode);
  return (
    <motion.div initial={reduce ? { opacity: 0 } : { y: -size, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: T.sign, duration: 0.4, ease: EASE }}
      className="flex max-w-full flex-col items-center rounded-[8px] bg-[#0B1220] text-center text-white" style={{ padding: `${size * 0.22}px ${size * 0.5}px`, gap: size * 0.14, boxShadow: '0 0 0 2px rgba(255,255,255,0.14)' }} data-showdown-bug>
      {gameMode && <span className="max-w-full truncate font-semibold uppercase leading-none" style={{ fontSize: size * 0.42 }} data-showdown-mode>{gameMode}</span>}
      <span className="max-w-full truncate font-semibold uppercase leading-none tracking-[0.14em] text-white/65" style={{ fontSize: Math.max(11, size * 0.27) }} data-showdown-kind><span className="min-w-0 truncate">{kind} · {kickoff}</span></span>
    </motion.div>
  );
}

export function DesignC({ you, them, layout, gameMode, ranked, pingLabel, w, h }: DesignProps) {
  const u = useU();
  const reduce = !!useReducedMotion();
  const vs = { initial: reduce ? { opacity: 0 } : { scale: 0.5, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { delay: T.vs, type: 'spring' as const, stiffness: 220, damping: 15 } };

  if (layout === 'vertical') {
    const m: Mouth = { x0: 0.3, x1: 0.7, y0: 0.085, y1: 0.25 };
    const oppH = h * 0.27;
    const youH = h * 0.38;
    const mouthC = { x: 0.5 * w, y: m.y1 * h };
    const oppX = w * 0.27;
    const youX = w * 0.74;
    const oppFeet = h * 0.53;
    const youFeet = h * 0.985;
    return (
      <div className="relative h-full w-full overflow-hidden" data-design="c">
        <MouthScene you={you} them={them} m={m} w={w} h={h} />
        <Tunnel m={m} w={w} h={h} />
        <div className="absolute inset-x-0 flex justify-center px-6" style={{ top: px(u, 8) }}><Sign gameMode={gameMode} ranked={ranked} size={px(u, 34)} /></div>
        <WalkOut s={them} x={oppX} bottom={h - oppFeet} h={oppH} from={{ dx: mouthC.x - oppX, dy: mouthC.y - oppFeet }} />
        <WalkOut s={you} x={youX} bottom={h - youFeet} h={youH} from={{ dx: mouthC.x - youX, dy: mouthC.y - youFeet }} />
        <Board s={them} w={w * 0.52} size="sm" orient="tall" pingLabel={pingLabel} style={{ right: w * 0.03, top: h * 0.245 }} />
        <Board s={you} w={w * 0.52} size="sm" orient="tall" pingLabel={pingLabel} style={{ left: w * 0.03, bottom: h * 0.02 }} />
        <div className="absolute" style={{ left: w * 0.38 - px(u, 23), top: h * 0.6 }}>
          <motion.div {...vs} data-showdown-vs><VsDisc size={px(u, 46)} /></motion.div>
        </div>
      </div>
    );
  }

  const m: Mouth = { x0: 0.355, x1: 0.645, y0: 0.15, y1: 0.47 };
  const figH = h * 0.6;
  const feet = h * 0.965;
  const mouthC = { x: 0.5 * w, y: m.y1 * h };
  const youX = w * 0.385;
  const themX = w * 0.615;
  const pw = Math.min(w * 0.28, px(u, 420));
  return (
    <div className="relative h-full w-full overflow-hidden" data-design="c">
      <MouthScene you={you} them={them} m={m} w={w} h={h} />
      <Tunnel m={m} w={w} h={h} />
      <div className="absolute inset-x-0 flex justify-center" style={{ top: h * 0.04 }}><Sign gameMode={gameMode} ranked={ranked} size={px(u, 50)} /></div>
      <WalkOut s={you} x={youX} bottom={h - feet} h={figH} from={{ dx: mouthC.x - youX, dy: mouthC.y - feet }} />
      <WalkOut s={them} x={themX} bottom={h - feet} h={figH} from={{ dx: mouthC.x - themX, dy: mouthC.y - feet }} />
      <Board s={you} pair={them} w={pw} size="lg" orient="tall" pingLabel={pingLabel} style={{ left: w * 0.025, bottom: h * 0.03 }} />
      <Board s={them} pair={you} w={pw} size="lg" orient="tall" pingLabel={pingLabel} style={{ right: w * 0.025, bottom: h * 0.03 }} />
      <div className="absolute" style={{ left: w * 0.5 - px(u, 44), top: feet - figH * 0.62 }}>
        <motion.div {...vs} data-showdown-vs><VsDisc size={px(u, 88)} ring={0.07} /></motion.div>
      </div>
    </div>
  );
}

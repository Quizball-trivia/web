'use client';

/**
 * The kick-off coin toss, on the centre circle of a floodlit pitch: your captain on the left, theirs on the right, the
 * gold coin between them. Tap Flip (or wait for the ring) and the coin goes up, spins, lands with a bounce and a puff of
 * dust, then stands up to show its face; the winner's side lights up and "<name> kicks off".
 *
 * Each seat owns one side of the coin — the home seat (seat 0) heads (the ball), the away seat tails (the cup). A
 * free call never reached the server, so two screens used to land on different faces; with fixed sides the coin lands
 * on the side of whoever the match says kicks off (`kickoff`), and both screens show the same face.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls, type MotionValue } from 'motion/react';
import { cn } from '@/lib/utils';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import { AvatarFullBody } from './AvatarFullBody';
import type { RevealSeat } from './ZoneMatchCards';
import { fill } from './zoneMatch.copy';
import { FULL_H, FULL_W } from './zoneMatch.fullBody';
import { useZoneCopy } from './useZoneCopy';
import { COIN_CALL_MS, LINEUP_MS } from './zoneMatch.machine';
import { useLocale } from '@/contexts/LocaleContext';
import type { HomeStadiumId } from '@/features/stadiums/catalog';
import { stadiumName } from '@/features/stadiums/stadiumNames';
import { useHomeGround } from './useHomeGround';

export type CoinFace = 'heads' | 'tails';

const other = (face: CoinFace): CoinFace => (face === 'heads' ? 'tails' : 'heads');
const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;

/** The stage is the call, the flip and the result: the result keeps at least this long before kick-off. */
const RESULT_MS = 1200;
/** From the thumb to lying still on the grass (then the coin stands up to show its face); touchdown, then a hop. */
const FLIP_MS = Math.min(1600, LINEUP_MS - COIN_CALL_MS - RESULT_MS);
const HOP_MS = 250;
const LAND_MS = FLIP_MS - HOP_MS - 150;
const TURNS = 5;
/** Tilt of a coin lying on the grass, seen from the stand. */
const LIE = 65;
/** Ribs around the rim. */
const RIM = 36;
/* Coin materials: shade over the face, rim edge, landing dust, floodlight lamp. */
const COIN_SHADE = '#3a2400';
const COIN_EDGE = '#9c6a00';
const COIN_DUST = '#dccfa8';
const LAMP = '#fffbea';

/** Where everything sits for a stage of this size (px). */
function stageLayout(w: number, h: number) {
  // Full screen (owner 2026-12-21): everything grows with the screen, up to a big desktop.
  const coin = Math.round(Math.min(190, Math.max(96, w * 0.15, w >= 640 ? h * 0.17 : 0)));
  const capH = Math.round(Math.min(h * 0.4, (w * 0.33 * FULL_H) / FULL_W, 440));
  const capW = (capH * FULL_W) / FULL_H;
  const horizon = Math.round(h * (w < 640 ? 0.37 : 0.33));
  const groundY = Math.round(h * 0.73);
  const rx = Math.round(Math.min(w * 0.36, 420));
  const ry = Math.round(rx * 0.3);
  // Each captain stands on the centre circle's rim, however wide the screen.
  const offset = Math.min(w / 2 - capW / 2 - 8, rx, Math.max(w * 0.26, coin * 0.6 + capW / 2 + 40));
  const hoverY = groundY - Math.max(coin * 1.1, h * 0.16);
  return {
    w, h, coin, capH, capW, horizon, groundY, rx, ry, offset, hoverY,
    feetY: groundY + ry * 0.35,
    /** Flight height above the hover point. */
    rise: Math.max(60, Math.min(h * 0.26, hoverY - coin / 2 - 150)),
    /** The coin's centre lying on the grass, and standing up to show its face (offsets from the hover point). */
    restY: groundY - hoverY - coin * 0.12,
    showY: groundY - hoverY - coin * 0.75,
  };
}
type Layout = ReturnType<typeof stageLayout>;

function useStageSize(): [(el: HTMLDivElement | null) => void, { w: number; h: number }] {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    observer.current = new ResizeObserver(([entry]) => setSize({ w: Math.round(entry.contentRect.width), h: Math.round(entry.contentRect.height) }));
    observer.current.observe(el);
  }, []);
  return [ref, size];
}

// ── The coin ─────────────────────────────────────────────────────────────────

/** A shape struck into the gold: a dark lower-right edge, a bright upper-left edge, the raised face between. */
function Emboss({ children, raised, depth = 1.6 }: { children: (paint: { fill: string; stroke: string }) => ReactNode; raised: string; depth?: number }) {
  return (
    <>
      <g transform={`translate(${depth} ${depth})`} opacity={0.75}>{children({ fill: '#7A4E00', stroke: '#7A4E00' })}</g>
      <g transform={`translate(${-depth * 0.6} ${-depth * 0.6})`} opacity={0.9}>{children({ fill: '#FFF7CF', stroke: '#FFF7CF' })}</g>
      {children({ fill: `url(#${raised})`, stroke: '#E9B21E' })}
    </>
  );
}

const PENTAGON = Array.from({ length: 5 }, (_, i) => {
  const a = ((-90 + i * 72) * Math.PI) / 180;
  return [100 + 15 * Math.cos(a), 100 + 15 * Math.sin(a)] as const;
});
const polar = (r: number, deg: number) => [100 + r * Math.cos((deg * Math.PI) / 180), 100 + r * Math.sin((deg * Math.PI) / 180)] as const;

function BallMark({ raised }: { raised: string }) {
  return (
    <Emboss raised={raised}>
      {({ fill: f, stroke }) => (
        <g>
          <circle cx={100} cy={100} r={41} fill="none" stroke={stroke} strokeWidth={5} />
          <polygon points={PENTAGON.map((p) => p.join(',')).join(' ')} fill={f} />
          {PENTAGON.map((_, i) => {
            const deg = -90 + i * 72;
            const [x0, y0] = polar(15, deg);
            const [x1, y1] = polar(27, deg);
            const [xa, ya] = polar(39, deg - 22);
            const [xb, yb] = polar(39, deg + 22);
            const patch = [polar(41, deg + 36 - 15), polar(31, deg + 36 - 11), polar(29, deg + 36), polar(31, deg + 36 + 11), polar(41, deg + 36 + 15)];
            return (
              <g key={i}>
                <path d={`M${x0} ${y0}L${x1} ${y1}M${xa} ${ya}L${x1} ${y1}L${xb} ${yb}`} fill="none" stroke={stroke} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
                <polygon points={patch.map((p) => p.join(',')).join(' ')} fill={f} />
              </g>
            );
          })}
        </g>
      )}
    </Emboss>
  );
}

function CupMark({ raised }: { raised: string }) {
  return (
    <Emboss raised={raised}>
      {({ fill: f, stroke }) => (
        <g>
          <path d="M71 58H129V74C129 98 117 112 100 114C83 112 71 98 71 74Z" fill={f} />
          <path d="M72 64C55 64 54 90 77 96M128 64C145 64 146 90 123 96" fill="none" stroke={stroke} strokeWidth={6} strokeLinecap="round" />
          <rect x={95} y={113} width={10} height={14} fill={f} />
          <rect x={86} y={125} width={28} height={7} rx={2} fill={f} />
          <path d="M79 135H121L125 147H75Z" fill={f} />
          <path d="M100 70l3.2 6.6 7.2 1-5.2 5 1.3 7.2-6.5-3.4-6.5 3.4 1.3-7.2-5.2-5 7.2-1z" fill="#B98300" opacity={0.55} />
        </g>
      )}
    </Emboss>
  );
}

/** One face of the coin, flat (badges use it as is; the 3D coin puts one on each side). */
export function CoinArt({ face, className, style }: { face: CoinFace; className?: string; style?: CSSProperties }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (name: string) => `zm-coin-${name}-${uid}`;
  const rimText = id('rim-text');
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden>
      <defs>
        <radialGradient id={id('base')} cx="38%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#FFF0A6" />
          <stop offset="35%" stopColor="#FFCF3A" />
          <stop offset="72%" stopColor="#E5A20C" />
          <stop offset="100%" stopColor="#A86D00" />
        </radialGradient>
        <linearGradient id={id('raised')} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#FFE98A" />
          <stop offset="100%" stopColor="#E3A514" />
        </linearGradient>
        <linearGradient id={id('rim')} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#FFF3B8" />
          <stop offset="50%" stopColor="#F2BA22" />
          <stop offset="100%" stopColor="#B07600" />
        </linearGradient>
        <path id={rimText} d="M100 100m-71 0a71 71 0 1 1 142 0" />
      </defs>
      <circle cx={100} cy={100} r={99} fill={`url(#${id('rim')})`} />
      <circle cx={100} cy={100} r={86} fill={`url(#${id('base')})`} />
      {/* The raised rim's inner wall: shadow below-right, light above-left. */}
      <circle cx={100} cy={100} r={86} fill="none" stroke="#8C5A00" strokeWidth={2.4} transform="translate(0.9 0.9)" opacity={0.7} />
      <circle cx={100} cy={100} r={86} fill="none" stroke="#FFF4C2" strokeWidth={1.2} transform="translate(-0.6 -0.6)" opacity={0.8} />
      {Array.from({ length: 60 }, (_, i) => {
        const [x, y] = polar(93, i * 6);
        return <circle key={i} cx={x} cy={y} r={1.5} fill="#B47C00" opacity={0.55} />;
      })}
      {face === 'heads' ? (
        <>
          <text fontSize={15} fontWeight={800} letterSpacing={5} fill="#9A6400" opacity={0.85} style={{ fontFamily: "'Poppins', sans-serif" }}>
            <textPath href={`#${rimText}`} startOffset="50%" textAnchor="middle">QUIZBALL</textPath>
          </text>
          <BallMark raised={id('raised')} />
        </>
      ) : (
        <>
          {[-150, -120, -90, -60, -30].map((deg) => {
            const [x, y] = polar(72, deg);
            return <path key={deg} transform={`translate(${x - 100} ${y - 100})`} d="M100 94l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#9A6400" opacity={0.8} />;
          })}
          <CupMark raised={id('raised')} />
        </>
      )}
    </svg>
  );
}

/** Light on a face from its angle: the floodlights are above and in front (rot in degrees, 0 = heads to camera). */
function faceLight(rot: number, back: boolean) {
  const a = (rot * Math.PI) / 180;
  const lit = ((Math.sin(a) + 0.6 * Math.cos(a)) / 1.166) * (back ? -1 : 1);
  return { shade: Math.min(0.5, Math.max(0, (0.55 - lit) * 0.6)), glint: Math.min(0.6, Math.max(0, (lit - 0.72) * 2.2)) };
}

function CoinSide({ face, back, size, edge, rot }: { face: CoinFace; back: boolean; size: number; edge: number; rot: MotionValue<number> }) {
  const shade = useTransform(rot, (r) => faceLight(r, back).shade);
  const glint = useTransform(rot, (r) => faceLight(r, back).glint);
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-full"
      style={{ transform: `${back ? 'rotateX(180deg) ' : ''}translateZ(${edge / 2}px)`, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
    >
      <CoinArt face={face} style={{ width: size, height: size, display: 'block' }} />
      <motion.div className="absolute inset-0 rounded-full" style={{ opacity: shade, backgroundColor: COIN_SHADE }} />
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ opacity: glint, background: 'linear-gradient(155deg, transparent 22%, rgba(255,255,240,0.95) 44%, rgba(255,255,255,0.25) 54%, transparent 66%)' }}
      />
    </div>
  );
}

/** A gold coin with thickness: a ribbed rim of strips around a core, a face on each side. */
function Coin3D({ size, rot }: { size: number; rot: MotionValue<number> }) {
  const edge = Math.max(8, Math.round(size * 0.085));
  const r = size / 2;
  const strip = Math.ceil((2 * Math.PI * r) / RIM) + 1;
  return (
    <div className="relative" style={{ width: size, height: size, transformStyle: 'preserve-3d' }}>
      {[-1, 1].map((z) => (
        <div key={z} className="absolute inset-[1px] rounded-full" style={{ transform: `translateZ(${(z * edge) / 2 - z}px)`, backgroundColor: COIN_EDGE }} />
      ))}
      {Array.from({ length: RIM }, (_, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            width: strip,
            height: edge,
            left: r - strip / 2,
            top: r - edge / 2,
            transform: `rotateZ(${(i * 360) / RIM}deg) translateY(${r - 0.6}px) rotateX(90deg)`,
            background: `repeating-linear-gradient(90deg, #A56F00 0 1.5px, ${i % 2 ? '#E8B530' : '#F2C443'} 1.5px 3.5px)`,
          }}
        />
      ))}
      <CoinSide face="heads" back={false} size={size} edge={edge} rot={rot} />
      <CoinSide face="tails" back size={size} edge={edge} rot={rot} />
    </div>
  );
}

/** Touchdown: dust kicked up along the grass, a ring in the turf, sparks off the gold. */
function LandingBurst({ coin }: { coin: number }) {
  return (
    <div className="pointer-events-none absolute left-0 top-0" aria-hidden>
      <motion.div
        className="absolute rounded-[50%] border-2 border-white/50"
        style={{ width: coin * 1.2, height: coin * 0.36, left: -coin * 0.6, top: -coin * 0.18 }}
        initial={{ scale: 0.4, opacity: 0.9 }}
        animate={{ scale: 2.2, opacity: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2 + 0.3;
        const d = coin * (0.75 + (i % 3) * 0.18);
        const s = coin * (0.22 + (i % 2) * 0.1);
        return (
          <motion.div
            key={`d${i}`}
            className="absolute rounded-full"
            style={{ width: s, height: s, left: -s / 2, top: -s / 2, filter: 'blur(3px)', backgroundColor: COIN_DUST }}
            initial={{ x: 0, y: 0, scale: 0.3, opacity: 0.9 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.3 - coin * 0.12, scale: 1.4, opacity: 0 }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
          />
        );
      })}
      {Array.from({ length: 10 }, (_, i) => {
        const dir = i % 2 ? 1 : -1;
        const spread = coin * (0.35 + (i % 5) * 0.14);
        return (
          <motion.div
            key={`s${i}`}
            className="absolute size-[5px] rounded-full bg-brand-yellow shadow-[0_0_8px_2px_rgba(255,229,0,0.75)]"
            initial={{ x: 0, y: 0, opacity: 1 }}
            animate={{ x: dir * spread, y: [0, -coin * (0.45 + (i % 3) * 0.2), coin * 0.05], opacity: [1, 1, 0] }}
            transition={{ duration: 0.7, ease: 'easeOut', times: [0, 0.45, 1] }}
          />
        );
      })}
    </div>
  );
}

// ── The setting ──────────────────────────────────────────────────────────────

const FLASHES = [
  [0.06, 0.48], [0.13, 0.7], [0.21, 0.52], [0.29, 0.78], [0.36, 0.6], [0.44, 0.83], [0.53, 0.56],
  [0.61, 0.74], [0.68, 0.5], [0.76, 0.8], [0.83, 0.62], [0.9, 0.72], [0.95, 0.5], [0.4, 0.45],
] as const;

/** The stand behind the far touchline: crowd, a few phone flashes, the LED boards; floodlights above. */
function Stands({ L, still }: { L: Layout; still: boolean }) {
  const top = Math.round(L.h * 0.07);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: L.horizon }} aria-hidden>
      <div
        className="absolute inset-x-0 bottom-[10px]"
        style={{
          top,
          background: 'linear-gradient(180deg, rgba(14,20,40,0) 0%, #121A33 35%, #172243 100%)',
          clipPath: 'polygon(0 22%, 50% 0, 100% 22%, 100% 100%, 0 100%)',
        }}
      >
        <motion.div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(190,205,255,0.22) 0 1.3px, transparent 1.8px), radial-gradient(circle, rgba(255,120,120,0.14) 0 1.2px, transparent 1.7px)',
            backgroundSize: '9px 8px, 13px 11px',
            backgroundPosition: '0 0, 4px 3px',
            maskImage: 'linear-gradient(180deg, transparent 5%, black 45%)',
            WebkitMaskImage: 'linear-gradient(180deg, transparent 5%, black 45%)',
          }}
          animate={still ? undefined : { opacity: [0.75, 1, 0.8, 1, 0.75] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        />
        {!still &&
          FLASHES.map(([x, y], i) => (
            <motion.div
              key={i}
              className="absolute size-[3px] rounded-full bg-white shadow-[0_0_6px_2px_rgba(255,255,255,0.8)]"
              style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.25, repeat: Infinity, repeatDelay: 1.6 + ((i * 7) % 11) * 0.37, delay: (i * 0.53) % 3 }}
            />
          ))}
      </div>
      {/* LED boards along the far touchline. */}
      <div className="absolute inset-x-0 bottom-0 h-[10px] bg-gradient-to-r from-brand-blue/70 via-brand-cyan/60 to-brand-blue/70 shadow-[0_0_18px_rgba(28,176,246,0.45)]" />
      {/* Floodlights. */}
      {[0.06, 0.94].map((x) => (
        <div key={x} className="absolute" style={{ left: `${x * 100}%`, top: top * 0.35 }}>
          <div className="absolute -left-[60px] -top-[60px] size-[120px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,252,230,0.55), rgba(255,252,230,0.08) 45%, transparent 70%)' }} />
          <div className="absolute -left-[12px] -top-[5px] h-[10px] w-[24px] rounded-[3px] shadow-[0_0_24px_8px_rgba(255,250,220,0.7)]" style={{ backgroundColor: LAMP }} />
        </div>
      ))}
    </div>
  );
}

/** The pitch in perspective: mowing stripes, the halfway line and centre circle, the pool of light on the spot. */
function Pitch({ L, ringMs, ringOn }: { L: Layout; ringMs: number; ringOn: boolean }) {
  const { w, h, horizon, groundY: gy, rx, ry } = L;
  const cx = w / 2;
  const vy = horizon - h * 0.9;
  const sw = Math.max(56, w / 7);
  const at = (xb: number) => cx + ((xb - cx) * (horizon - vy)) / (h - vy);
  const stripes = [];
  for (let i = -14; i < 14; i += 2) {
    const a = cx + (i - 0.5) * sw;
    const b = a + sw;
    stripes.push(`${at(a)},${horizon} ${at(b)},${horizon} ${b},${h} ${a},${h}`);
  }
  const lightX = [w * 0.06, w * 0.94];
  const ring = `M${cx} ${gy + ry}A${rx} ${ry} 0 1 1 ${cx} ${gy - ry}A${rx} ${ry} 0 1 1 ${cx} ${gy + ry}`;
  return (
    <svg className="pointer-events-none absolute inset-0" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs>
        <linearGradient id="zm-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0A2617" />
          <stop offset="45%" stopColor="#0F3B22" />
          <stop offset="100%" stopColor="#0B2E1B" />
        </linearGradient>
        <radialGradient id="zm-pool" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(190,255,190,0.34)" />
          <stop offset="60%" stopColor="rgba(150,230,160,0.12)" />
          <stop offset="100%" stopColor="rgba(150,230,160,0)" />
        </radialGradient>
        <linearGradient id="zm-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,252,225,0.16)" />
          <stop offset="100%" stopColor="rgba(255,252,225,0)" />
        </linearGradient>
      </defs>
      <rect x={0} y={horizon} width={w} height={h - horizon} fill="url(#zm-grass)" />
      {stripes.map((points) => (
        <polygon key={points} points={points} fill="rgba(255,255,255,0.035)" />
      ))}
      <ellipse cx={cx} cy={gy} rx={rx * 1.9} ry={ry * 2.4} fill="url(#zm-pool)" />
      <line x1={0} y1={gy} x2={w} y2={gy} stroke="rgba(255,255,255,0.55)" strokeWidth={2.5} />
      <ellipse cx={cx} cy={gy} rx={rx} ry={ry} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2.5} />
      <ellipse cx={cx} cy={gy} rx={5} ry={2} fill="rgba(255,255,255,0.8)" />
      {ringOn && (
        <motion.path
          d={ring}
          fill="none"
          stroke="hsl(var(--brand-yellow))"
          strokeWidth={4}
          strokeLinecap="round"
          style={{ filter: 'drop-shadow(0 0 6px rgba(255,229,0,0.6))' }}
          initial={{ pathLength: 1 }}
          animate={{ pathLength: 0 }}
          transition={{ duration: ringMs / 1000, ease: 'linear' }}
        />
      )}
      {lightX.map((x) => (
        <polygon key={x} points={`${x - 6},${h * 0.03} ${x + 6},${h * 0.03} ${cx + (x < cx ? rx * 0.35 : rx * 1.1)},${gy} ${cx - (x < cx ? rx * 1.1 : rx * 0.35)},${gy}`} fill="url(#zm-beam)" />
      ))}
      <rect x={0} y={0} width={w} height={h} fill="url(#zm-vignette)" />
      <defs>
        <radialGradient id="zm-vignette" cx="50%" cy="60%" r="75%">
          <stop offset="60%" stopColor="rgba(4,8,18,0)" />
          <stop offset="100%" stopColor="rgba(4,8,18,0.7)" />
        </radialGradient>
      </defs>
    </svg>
  );
}

type Outcome = 'won' | 'lost' | null;

function Captain({ seat, side, face, L, outcome }: { seat: RevealSeat; side: DuelSide; face: CoinFace; L: Layout; outcome: Outcome }) {
  const { c } = useZoneCopy();
  const x = L.w / 2 + (side === 'player' ? -L.offset : L.offset);
  const tone = side === 'player' ? 'hsl(var(--brand-blue))' : 'hsl(var(--brand-red-soft))';
  const plateW = Math.min(200, L.w / 2 - 16);
  return (
    <>
      {/* The winner's spotlight and the glow at their feet. */}
      <motion.div
        className="pointer-events-none absolute"
        style={{
          left: x - L.capW * 0.9,
          width: L.capW * 1.8,
          top: 0,
          height: L.feetY + L.ry * 0.4,
          background: 'linear-gradient(180deg, rgba(255,250,225,0) 0%, rgba(255,250,225,0.10) 55%, rgba(255,250,225,0.22) 100%)',
          clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)',
          maskImage: 'linear-gradient(180deg, black 75%, transparent)',
          WebkitMaskImage: 'linear-gradient(180deg, black 75%, transparent)',
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: outcome === 'won' ? 1 : 0 }}
        transition={{ duration: 0.5 }}
        aria-hidden
      />
      <motion.div
        className="pointer-events-none absolute rounded-[50%]"
        style={{ left: x - L.capW * 0.7, width: L.capW * 1.4, top: L.feetY - L.capW * 0.16, height: L.capW * 0.32, background: `radial-gradient(closest-side, ${tone}, transparent)` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: outcome === 'won' ? 0.9 : 0 }}
        transition={{ duration: 0.5 }}
        aria-hidden
      />
      <div className="pointer-events-none absolute rounded-[50%] bg-black/55 blur-[6px]" style={{ left: x - L.capW * 0.4, width: L.capW * 0.8, top: L.feetY - 8, height: 14 }} aria-hidden />
      <motion.div
        className="absolute"
        style={{ left: x - L.capW / 2, top: L.feetY - L.capH, width: L.capW, height: L.capH }}
        initial={false}
        animate={{ opacity: outcome === 'lost' ? 0.5 : 1, filter: outcome === 'lost' ? 'saturate(0.5) brightness(0.75)' : 'saturate(1) brightness(1)', y: outcome === 'won' ? -6 : 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className={cn('size-full', side === 'opponent' && '-scale-x-100')}>
          <AvatarFullBody customization={seat.avatarCustomization} seed={side === 'player' ? 1 : 2} style={{ width: L.capW }} />
        </div>
      </motion.div>
      {/* Name plate: who, and their side of the coin. */}
      <div className="absolute flex justify-center" style={{ left: Math.max(8, Math.min(L.w - plateW - 8, x - plateW / 2)), width: plateW, top: L.feetY + 10 }}>
        <motion.div
          className="flex max-w-full items-center gap-2 rounded-full py-1 pl-1 pr-3 ring-1"
          initial={false}
          animate={{
            backgroundColor: outcome === 'won' ? tone : 'rgba(6,10,22,0.72)',
            opacity: outcome === 'lost' ? 0.6 : 1,
          }}
          style={{ ['--tw-ring-color' as string]: tone }}
          transition={{ duration: 0.4 }}
        >
          <CoinArt face={face} className="size-7 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]" />
          <div className="min-w-0 text-left leading-tight">
            <div className="truncate text-[13px] uppercase text-white sm:text-sm" style={poppins}>
              {side === 'player' ? c.common.you : seat.name}
            </div>
            <div className={cn('text-[10px] font-black uppercase tracking-wider', outcome === 'won' ? 'text-white/85' : 'text-brand-yellow/90')}>{c.coin[face]}</div>
          </div>
        </motion.div>
      </div>
    </>
  );
}

/** A small countdown ring with the seconds in it. */
function RingCount({ seconds, total, size = 30, className }: { seconds: number; total: number; size?: number; className?: string }) {
  const r = size / 2 - 3;
  const len = 2 * Math.PI * r;
  return (
    <span className={cn('relative grid shrink-0 place-items-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.22} strokeWidth={3} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - Math.max(0, Math.min(1, seconds / total)))}
          style={{ transition: 'stroke-dashoffset 0.25s linear' }}
        />
      </svg>
      <span className="relative text-[13px] leading-none" style={poppins}>{Math.max(0, Math.ceil(seconds))}</span>
    </span>
  );
}

// ── The toss ─────────────────────────────────────────────────────────────────

export function CoinToss({
  kickoff,
  seats,
  timeLeft,
  msLeft,
  yourFace = 'heads',
}: {
  kickoff: DuelSide;
  seats: Record<DuelSide, RevealSeat>;
  timeLeft: number | null;
  /** The exact time left to the server's deadline (wins over the whole seconds of `timeLeft`). */
  msLeft?: number | null;
  /** This seat's side of the coin: heads for the home seat (seat 0), tails for the away seat. */
  yourFace?: CoinFace;
}) {
  const { c } = useZoneCopy();
  const reduce = useReducedMotion() ?? false;
  const kit = useHomeGround();
  const { locale } = useLocale();
  const [stageRef, size] = useStageSize();
  const L = stageLayout(size.w || 390, size.h || 720);
  // The animations read the latest layout and result without restarting on a resize.
  const layout = useRef(L);

  // Placed by the server's deadline when this screen opens: the call window shrinks when it came in late, so the coin
  // still lands with time to show the result; too late even for the flip (a reconnect in the last moments), the coin
  // is already lying on the winning face.
  const [left] = useState(() => msLeft ?? (timeLeft === null ? null : timeLeft * 1000));
  const [late, setLate] = useState(() => left !== null && left < FLIP_MS + RESULT_MS);
  const [windowMs] = useState(() => (left === null ? COIN_CALL_MS : Math.max(0, Math.min(COIN_CALL_MS, left - FLIP_MS - RESULT_MS))));
  const [mountedAt] = useState(() => Date.now());
  const [now, setNow] = useState(mountedAt);
  const [flipped, setFlipped] = useState(late);
  const [landed, setLanded] = useState(late);
  const [settled, setSettled] = useState(late);
  const flip = useCallback(() => setFlipped(true), []);
  // The latest time left by the server's clock: a tab that slept through the call window wakes too late to flip.
  const msLeftRef = useRef(msLeft ?? null);
  useLayoutEffect(() => { msLeftRef.current = msLeft ?? null; });
  const tooLate = useCallback(() => {
    const ms = msLeftRef.current;
    if (ms === null || ms >= FLIP_MS + RESULT_MS) return false;
    setLate(true);
    setFlipped(true);
    setLanded(true);
    setSettled(true);
    return true;
  }, []);

  useEffect(() => {
    if (flipped) return;
    const auto = window.setTimeout(() => { if (!tooLate()) flip(); }, windowMs);
    const tick = window.setInterval(() => { setNow(Date.now()); tooLate(); }, 200);
    return () => {
      window.clearTimeout(auto);
      window.clearInterval(tick);
    };
  }, [flipped, flip, windowMs, tooLate]);

  const youStart = kickoff === 'player';
  const face: CoinFace = youStart ? yourFace : other(yourFace);
  const faceRef = useRef(face);
  useLayoutEffect(() => {
    layout.current = L;
    faceRef.current = face;
  });

  const y = useMotionValue(0);
  const rot = useMotionValue(12);
  const scale = useMotionValue(1);
  const shadowScale = useTransform(y, (v) => {
    const { rise, restY } = layout.current;
    return 0.35 + 0.65 * Math.max(0, Math.min(1, (v + rise) / (restY + rise)));
  });
  const shadowOpacity = useTransform(shadowScale, (s) => 0.15 + 0.6 * s);

  // Waiting: the coin hangs over the spot, turning a little in the light.
  useEffect(() => {
    if (flipped || reduce) return;
    const controls = [
      animate(rot, [12, 26, 12], { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }),
      animate(y, [0, -7, 0], { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }),
    ];
    return () => controls.forEach((ctl) => ctl.stop());
  }, [flipped, reduce, rot, y]);

  // The flip: a dip, up and over and over, down, a hop, still — lying on the face that won.
  useEffect(() => {
    if (!flipped) return;
    const { rise, restY } = layout.current;
    const lie = 360 * TURNS + LIE + (faceRef.current === 'tails' ? 180 : 0);
    let controls: AnimationPlaybackControls[] = [];
    if (reduce || late) {
      rot.set(lie);
      y.set(restY);
    } else {
      const t = LAND_MS / 1000;
      const total = t + HOP_MS / 1000;
      const land = t / total;
      const hop = (t + HOP_MS / 2000) / total;
      controls = [
        animate(y, [y.get(), 10, -rise, restY, restY - layout.current.coin * 0.16, restY], {
          duration: total,
          times: [0, 0.06, land * 0.5, land, hop, 1],
          ease: ['easeOut', 'easeOut', 'easeIn', 'easeOut', 'easeIn'],
        }),
        animate(rot, [rot.get(), rot.get() - 8, lie, lie + 12, lie], {
          duration: total,
          times: [0, 0.06, land, hop, 1],
          ease: ['easeOut', 'linear', 'easeOut', 'easeInOut'],
        }),
        animate(scale, [1, 1.08, 1], { duration: t, times: [0, 0.5, 1] }),
      ];
    }
    const ids = late ? [] : [window.setTimeout(() => setLanded(true), reduce ? 0 : LAND_MS), window.setTimeout(() => setSettled(true), reduce ? 300 : FLIP_MS)];
    return () => {
      controls.forEach((ctl) => ctl.stop());
      ids.forEach(window.clearTimeout);
    };
  }, [flipped, reduce, late, rot, y, scale]);

  // The reveal: the coin stands up off the grass to show its face.
  useEffect(() => {
    if (!settled) return;
    const { showY } = layout.current;
    const upright = 360 * TURNS + (faceRef.current === 'tails' ? 180 : 0);
    if (reduce || late) {
      rot.set(upright);
      y.set(showY);
      if (!reduce) scale.set(1.12);
      return;
    }
    const controls = [
      animate(y, showY, { type: 'spring', stiffness: 220, damping: 16 }),
      animate(rot, upright, { type: 'spring', stiffness: 170, damping: 14 }),
      animate(scale, 1.12, { type: 'spring', stiffness: 220, damping: 15 }),
    ];
    return () => controls.forEach((ctl) => ctl.stop());
  }, [settled, reduce, late, rot, y, scale, L.showY]);

  const outcome = (side: DuelSide): Outcome => (!settled ? null : (side === 'player') === youStart ? 'won' : 'lost');
  const flying = flipped && !landed;
  const callLeft = Math.max(0, (windowMs - (now - mountedAt)) / 1000);
  const theirName = seats.opponent.name;

  return (
    <div
      ref={stageRef}
      className="relative h-dvh min-h-[520px] w-full select-none overflow-hidden bg-game-stadium-tunnel text-center text-white"
      data-zm-coin-toss
      data-zm-coin-face={flipped ? face : undefined}
    >
      {size.w > 0 && (
        <>
          <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 60% at 50% 0%, #16204A 0%, #0A1024 55%, #070B16 100%)' }} />
          {kit === undefined ? null : kit ? (
            <>
              <kit.Backdrop kit={kit} horizon={0.46} on={msLeft !== 0} />
              <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(4,8,18,.86) 0%, rgba(4,8,18,.66) 24%, transparent 42%)' }} />
            </>
          ) : (
            <>
              <Stands L={L} still={reduce} />
              <Pitch L={L} ringMs={windowMs} ringOn={!flipped && !reduce} />
            </>
          )}
          <Captain seat={seats.player} side="player" face={yourFace} L={L} outcome={outcome('player')} />
          <Captain seat={seats.opponent} side="opponent" face={other(yourFace)} L={L} outcome={outcome('opponent')} />

          {/* The coin's shadow on the grass: small and faint while the coin is high. */}
          <motion.div
            className="pointer-events-none absolute rounded-[50%] bg-black/70 blur-[5px]"
            style={{ left: L.w / 2 - L.coin * 0.45, width: L.coin * 0.9, top: L.groundY - L.coin * 0.11, height: L.coin * 0.22, scale: shadowScale, opacity: shadowOpacity }}
            aria-hidden
          />
          {landed && !reduce && (
            <div className="absolute" style={{ left: L.w / 2, top: L.groundY }}>
              <LandingBurst coin={L.coin} />
            </div>
          )}

          {/* The coin. */}
          <div className="absolute" style={{ left: L.w / 2 - L.coin / 2, top: L.hoverY - L.coin / 2, width: L.coin, height: L.coin, perspective: 900 }}>
            <motion.div
              className="pointer-events-none absolute -inset-x-[6%] -inset-y-[30%] rounded-[50%]"
              style={{ y, background: 'radial-gradient(closest-side, rgba(255,214,70,0.55), rgba(255,214,70,0))', filter: 'blur(6px)' }}
              initial={false}
              animate={{ opacity: flying ? 0.9 : 0, scaleY: flying ? 1.5 : 1 }}
              transition={{ duration: 0.2 }}
              aria-hidden
            />
            <motion.div
              className="pointer-events-none absolute -inset-[35%] rounded-full"
              style={{ y, background: 'radial-gradient(closest-side, rgba(255,229,0,0.5), rgba(255,229,0,0))' }}
              initial={false}
              animate={{ opacity: settled ? 1 : 0, scale: settled ? 1 : 0.6 }}
              transition={{ duration: 0.5 }}
              aria-hidden
            />
            <motion.div style={{ y, rotateX: rot, scale, transformStyle: 'preserve-3d' }}>
              <Coin3D size={L.coin} rot={rot} />
            </motion.div>
          </div>

          {/* Headline. */}
          <div className="absolute inset-x-0 top-0 flex flex-col items-center px-4 pt-6 sm:pt-8" aria-live="polite">
            <div className="text-[11px] font-black uppercase tracking-[0.28em] text-brand-yellow sm:text-xs">{c.coin.title}</div>
            {settled ? (
              <motion.div
                key="banner"
                className={cn('mt-2 max-w-full rounded-2xl px-5 py-2 text-2xl uppercase leading-tight text-white shadow-[0_8px_30px_rgba(0,0,0,0.35)] sm:text-4xl', youStart ? 'bg-brand-blue' : 'bg-brand-red-soft')}
                style={poppins}
                initial={reduce ? false : { scale: 0.6, opacity: 0, y: -10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              >
                {youStart ? c.coin.youKickOff : fill(c.coin.themKickOff, { name: theirName })}
              </motion.div>
            ) : (
              <h1 className="mt-1 text-[26px] uppercase leading-tight sm:text-4xl" style={poppins}>
                {flipped ? c.coin.flipping : fill(c.coin.yourSide, { face: c.coin[yourFace] })}
              </h1>
            )}
            <p className="mt-2 max-w-md text-[13px] text-white/70 sm:text-sm">
              {settled
                ? youStart
                  ? fill(c.coin.youFirst, { face: c.coin[face] })
                  : fill(c.coin.themFirst, { face: c.coin[face], name: theirName })
                : c.coin.sideRule}
            </p>
            {kit && <p className="mt-2 max-w-full text-[15px] font-bold sm:text-lg">{stadiumName(kit.ground.id as HomeStadiumId, locale)}</p>}
          </div>

          {/* Controls: flip, then the count to kick-off. */}
          <div className="absolute inset-x-0 bottom-0 flex h-[84px] items-center justify-center pb-4">
            {!flipped ? (
              <button
                type="button"
                onClick={() => { if (!tooLate()) flip(); }}
                data-zm-coin-flip
                className="flex items-center gap-2.5 rounded-full bg-brand-yellow py-2 pl-2 pr-6 text-base uppercase text-black transition-colors hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#070B16]"
                style={poppins}
              >
                <RingCount seconds={callLeft} total={Math.max(1, windowMs / 1000)} size={34} />
                {c.coin.flip}
              </button>
            ) : settled && timeLeft !== null && timeLeft <= 3 ? (
              <motion.div key={timeLeft} initial={reduce ? false : { scale: 1.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-brand-yellow">
                <RingCount seconds={Math.max(1, timeLeft)} total={3} size={56} className="[&>span]:text-2xl" />
              </motion.div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

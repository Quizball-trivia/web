'use client';

/**
 * Season 3 completion rewards v5 (owner direction 8 Dec, COMPLETION-REWARDS-V5.md): rare balls, boots, a stance, a
 * celebration, a tifo, a title animation, a card animation and a victory moment. Flat colour, no glows; our own pose
 * names; every animation has a still for reduced motion. Figures use the zone-match pose engine (496 × 840 art units).
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AvatarPreview } from '@/components/AvatarPreview';
import { GOAT_GAMES, type GoatGame } from '@/features/awards/catalog';
import { PIVOT, THREE_TOUCHES, threeTouchesMove } from '@/features/card-animations/moves';
import { BALL_R, STANCE_BY_ID, stancePose, type Stance } from '@/features/showdown/stances';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { ARMS_REST, FULL_H, FULL_W, STAND, mixArms, mixPose, reachArm, type ArmPose, type FullBodyColors, type FullBodyPose } from '@/features/zone-match/zoneMatch.fullBody';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { CREAM, INK } from '../completion/shared';
import { HoloSticker } from '../completion';
import { MarkGlyph } from './marks';

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const bell = (t: number, t0: number, t1: number) => Math.sin(Math.PI * clamp01((t - t0) / (t1 - t0))) ** 2;
const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
const GROUND = 830;
const CLARET = '#7A1E2A';
const GOLD = '#E4B43C';
const GOLD_DEEP = '#A8791A';

/* ── All Ten: a gold ball of ten panels, one game mark on each ─────────── */

/** The ball in a 100 × 100 box (a `<g>`, for use inside other SVG). `reveal`: the panels stitch on one by one. */
export function AllTenBallArt({ reveal }: { reveal?: number }) {
  const ring = GOAT_GAMES.slice(0, 9);
  const centre = GOAT_GAMES[9]!;
  const panel = (i: number, n: number, r: number): string => {
    const a0 = ((i - 0.5) / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
    const p = (a: number, rr: number) => `${(50 + Math.cos(a) * rr).toFixed(2)} ${(50 + Math.sin(a) * rr).toFixed(2)}`;
    return `M${p(a0, r)} L${p(a0, 46)} A46 46 0 0 1 ${p(a1, 46)} L${p(a1, r)} A${r} ${r} 0 0 0 ${p(a0, r)} Z`;
  };
  const show = (i: number) => (reveal === undefined ? {} : { initial: { opacity: 0, scale: 0.4 }, animate: { opacity: 1, scale: 1 }, transition: { delay: reveal + i * 0.17, duration: 0.2 }, style: { transformBox: 'fill-box' as const, transformOrigin: 'center' } });
  return (
    <g data-all-ten-ball>
      <circle cx="50" cy="50" r="46" fill={GOLD} />
      {ring.map((g, i) => (
        <path key={g.id} d={panel(i, 9, 19)} fill={i % 2 ? GOLD : '#D9A52F'} stroke={GOLD_DEEP} strokeWidth="1.3" strokeLinejoin="round" />
      ))}
      <circle cx="50" cy="50" r="19" fill="#F0C75A" stroke={GOLD_DEEP} strokeWidth="1.3" />
      {ring.map((g, i) => {
        const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
        return (
          <motion.g key={g.id} {...show(i)}>
            <MarkGlyph game={g.id} x={50 + Math.cos(a) * 32.5 - 7} y={50 + Math.sin(a) * 32.5 - 7} s={14 / 24} color={INK} />
          </motion.g>
        );
      })}
      <motion.g {...show(9)}>
        <MarkGlyph game={centre.id} x={50 - 11} y={50 - 11} s={22 / 24} color={INK} />
      </motion.g>
      <path d="M50 4 A46 46 0 0 1 50 96 A40 46 0 0 0 50 4 Z" fill={INK} opacity="0.1" />
      <circle cx="50" cy="50" r="46" fill="none" stroke={INK} strokeWidth="3" />
    </g>
  );
}

export function AllTenBall({ reveal, className }: { reveal?: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="All Ten ball" data-all-ten>
      <AllTenBallArt reveal={reveal} />
    </svg>
  );
}

/* ── Finish Line: a checker-stripe ball with a big "50"; it paints a finish line as it rolls in ── */

export function FinishLineBallArt() {
  const id = useId();
  return (
    <g data-finish-line-ball>
      <defs>
        <clipPath id={id}>
          <circle cx="50" cy="50" r="46" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="46" fill={CREAM} />
      <g clipPath={`url(#${id})`}>
        <g transform="rotate(-18 50 50)">
          {Array.from({ length: 2 }, (_, r) => Array.from({ length: 10 }, (_, c) => <rect key={`${r}${c}`} x={-12 + c * 13} y={62 + r * 13} width="13" height="13" fill={(r + c) % 2 ? CREAM : INK} />))}
          <text x="50" y="56" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="44" letterSpacing="-2" fill={CLARET}>50</text>
        </g>
        <path d="M50 4 A46 46 0 0 1 50 96 A40 46 0 0 0 50 4 Z" fill={INK} opacity="0.1" />
      </g>
      <circle cx="50" cy="50" r="46" fill="none" stroke={INK} strokeWidth="3" />
    </g>
  );
}

export function FinishLineBall({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="Finish Line ball" data-finish-line-ball>
      <FinishLineBallArt />
    </svg>
  );
}

/** The ball rolls in from the left over a strip of turf, painting the checker line behind it (a still: rolled in). */
export function FinishLineRoll({ delay = 0.2, className }: { delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  const roll = { delay, duration: 1.3, ease: [0.2, 0.7, 0.3, 1] as const };
  return (
    <svg viewBox="0 0 300 120" className={className} role="img" aria-label="Finish Line ball rolling in" data-finish-line-roll>
      <rect x="0" y="80" width="300" height="40" rx="6" fill="#3F9A4E" />
      <motion.g initial={reduce ? false : { clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={roll}>
        <g transform="translate(14 94) skewX(-30)">
          {Array.from({ length: 2 }, (_, r) => Array.from({ length: 26 }, (_, c) => <rect key={`${r}${c}`} x={c * 10} y={r * 8} width="10" height="8" fill={(r + c) % 2 ? CREAM : INK} />))}
        </g>
      </motion.g>
      <motion.g initial={reduce ? false : { x: -230, rotate: -620 }} animate={{ x: 0, rotate: 0 }} transition={roll} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
        <svg x="196" y="6" width="84" height="84" viewBox="0 0 100 100">
          <FinishLineBallArt />
        </svg>
      </motion.g>
    </svg>
  );
}

/* ── under the figure ── */

/** Under the figure (full-body art units): a checker line painted left to right beneath the ball. */
export function FinishLinePaint({ delay = 0.3 }: { delay?: number }) {
  const reduce = useReducedMotion();
  const y = GROUND - 6;
  return (
    <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className="absolute inset-0 size-full overflow-visible" aria-hidden data-finish-line>
      <motion.g initial={reduce ? false : { clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ delay, duration: 0.9, ease: 'easeOut' }}>
        <g transform={`translate(20 ${y}) skewX(-30)`}>
          {Array.from({ length: 2 }, (_, r) => Array.from({ length: 24 }, (_, c) => <rect key={`${r}${c}`} x={c * 19} y={r * 11} width="19" height="11" fill={(r + c) % 2 ? CREAM : INK} />))}
        </g>
      </motion.g>
    </svg>
  );
}

/* ── Stud Check: cream boots with claret soles, two short-lived stud prints in the walkout ── */

export const STUD_BOOTS: Partial<FullBodyColors> = { boots: '#F1E6CF', bootShade: '#D9C9A6', bootTrim: CLARET, sole: CLARET, laces: CLARET };

function Print({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  const studs: [number, number][] = [[-38, -7], [-38, 7], [-6, -12], [-6, 12], [26, -11], [26, 11], [48, 0]];
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 0.42)`}>
      <path d="M-58 0 Q-58 -20 -30 -20 L30 -22 Q66 -20 66 0 Q66 20 30 22 L-30 20 Q-58 20 -58 0 Z" fill="#0B2210" opacity="0.6" />
      {studs.map(([dx, dy], i) => <circle key={i} cx={dx} cy={dy} r="7" fill={CLARET} />)}
    </g>
  );
}

/** Two stud prints on the turf, one after the other, fading after a moment (a still: both, faint). */
export function StudPrints({ delay = 0.25 }: { delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className="absolute inset-0 size-full overflow-visible" aria-hidden data-stud-prints>
      {[{ x: -40, y: GROUND + 2 }, { x: 70, y: GROUND + 16 }].map((p, i) => (
        <motion.g key={i} initial={reduce ? { opacity: 0.6 } : { opacity: 0 }} animate={reduce ? { opacity: 0.6 } : { opacity: [0, 1, 1, 0] }} transition={reduce ? { duration: 0 } : { delay: delay + i * 0.35, duration: 3.4, times: [0, 0.05, 0.65, 1] }}>
          <Print {...p} />
        </motion.g>
      ))}
    </svg>
  );
}

/* ── Clock In: tap the wrist twice, roll the shoulders, settle with a foot on the ball ── */

export const CLOCK_IN: Stance = { ...STANCE_BY_ID.thumbs, name: 'Clock In' };
const WATCH: ArmPose = { L: reachArm('L', 252, 418, 92, 'fist'), R: reachArm('R', 296, 400, -104, 'point') };
const TAP: ArmPose = { L: WATCH.L, R: reachArm('R', 272, 408, -100, 'point') };
const SIDES = (roll: number): ArmPose => ({
  L: { upper: -10 + 9 * Math.sin(roll), fore: -6, hand: -4, shape: 'open' },
  R: { upper: 10 - 9 * Math.sin(roll + Math.PI / 2), fore: 6, hand: 4, shape: 'open' },
});
export const CLOCK_IN_LENGTH = 2.6;

/** Clock In's idle beat at `t` seconds (0 … CLOCK_IN_LENGTH): ends on the stance's own pose. */
export function clockInPose(t: number): FullBodyPose {
  const settled = stancePose(CLOCK_IN, 1);
  let arms: ArmPose;
  let body: FullBodyPose = STAND;
  if (t < 0.35) arms = mixArms(ARMS_REST, WATCH, smooth(t / 0.35));
  else if (t < 1.15) {
    const k = Math.abs(Math.sin(((t - 0.35) / 0.4) * Math.PI));
    arms = mixArms(WATCH, TAP, k);
  } else if (t < 1.35) arms = mixArms(WATCH, SIDES(0), smooth((t - 1.15) / 0.2));
  else if (t < 2.0) {
    const roll = ((t - 1.35) / 0.65) * Math.PI * 4;
    arms = SIDES(roll);
    body = { ...STAND, bodyY: STAND.bodyY - 5 * Math.abs(Math.sin(roll / 2)), lean: 2.5 * Math.sin(roll / 2) };
  } else {
    const k = smooth((t - 2.0) / 0.6);
    arms = mixArms(SIDES(0), ARMS_REST, k);
    body = mixPose(STAND, settled, k);
  }
  return { ...body, arms };
}

/* ── A posed figure with its own ball, driven by a frame function ─────── */

export interface RigShot {
  body: FullBodyPose;
  /** Art units in the figure's box (not moved by lift, shift or tilt); `behind`: drawn behind the figure. */
  ball: { x: number; y: number; rot: number; behind?: boolean } | null;
  /** Degrees, clockwise, about the hips (PIVOT). */
  tilt: number;
  /** Art units up / towards +x. */
  lift?: number;
  shift?: number;
}

const ORIGIN = `${pct(PIVOT[0], FULL_W)} ${pct(PIVOT[1], FULL_H)}`;
const figTransform = (s: RigShot) => `translate(${pct(s.shift ?? 0, FULL_W)}, ${pct(-(s.lift ?? 0), FULL_H)}) rotate(${s.tilt.toFixed(1)}deg)`;

/**
 * Plays `shot(t)` once over `length` seconds (key it to replay). Reduced motion: the still at `still` seconds.
 * `ball`: the ball's art (fills its square).
 */
export function RigPlayer({ look, shot, length, still, ball, kit, bootColors, onTime, className }: {
  look: AvatarCustomization;
  shot: (t: number) => RigShot;
  length: number;
  still: number;
  ball: ReactNode;
  kit?: Partial<FullBodyColors>;
  bootColors?: Partial<FullBodyColors>;
  /** Called about every frame with the time played (cheap callers only). */
  onTime?: (t: number) => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [els, setEls] = useState<FullBodyEls | null>(null);
  const onEls = useCallback((e: FullBodyEls) => setEls(e), []);
  const fig = useRef<HTMLDivElement>(null);
  const ballEl = useRef<HTMLDivElement>(null);
  const timeRef = useRef(onTime);
  useEffect(() => void (timeRef.current = onTime));
  const boots = useMemo(() => (bootColors ? { L: bootColors, R: bootColors } : undefined), [bootColors]);
  useEffect(() => {
    if (!els) return;
    const put = (s: RigShot) => {
      applyFullBodyPose(els, s.body);
      if (fig.current) fig.current.style.transform = figTransform(s);
      if (ballEl.current) {
        ballEl.current.style.opacity = s.ball ? '1' : '0';
        if (s.ball) {
          ballEl.current.style.zIndex = s.ball.behind ? '0' : '2';
          ballEl.current.style.left = pct(s.ball.x - BALL_R, FULL_W);
          ballEl.current.style.top = pct(s.ball.y - BALL_R, FULL_H);
          ballEl.current.style.transform = `rotate(${s.ball.rot.toFixed(0)}deg)`;
        }
      }
    };
    if (reduce) {
      put(shot(still));
      timeRef.current?.(length);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(length, (now - t0) / 1000);
      put(shot(t));
      timeRef.current?.(t);
      if (t < length) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [els, reduce, shot, length, still]);
  return (
    <div className={cn('relative', className)} style={{ aspectRatio: `${FULL_W} / ${FULL_H}` }}>
      <div ref={fig} className="absolute inset-0 z-[1]" style={{ transformOrigin: ORIGIN }}>
        <AvatarFullBody customization={look} onEls={onEls} movingArms kit={kit} bootColors={boots} className="w-full" />
      </div>
      <div ref={ballEl} className="absolute" style={{ width: pct(2 * BALL_R, FULL_W), aspectRatio: '1', opacity: 0 }}>
        {ball}
      </div>
    </div>
  );
}

/** A plain match ball (fills its box). */
export function PlainBall({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn('block size-full', className)} aria-hidden>
      <circle cx="50" cy="50" r="46" fill="#F7F4EC" stroke={INK} strokeWidth="5" />
      <circle cx="50" cy="50" r="16" fill={INK} />
    </svg>
  );
}

/* ── Three Touches: left knee, right knee, the ball on the neck; a pennant snaps open on each ── */

export const TOUCHES = [THREE_TOUCHES.l, THREE_TOUCHES.r, THREE_TOUCHES.neck] as const;
export const THREE_TOUCHES_LENGTH = THREE_TOUCHES.end;

/** Three Touches at `t` seconds (the card-animation juggle engine: real contacts on the thighs and the neck). */
export function threeTouchesShot(t: number): RigShot {
  const f = threeTouchesMove().frame(t);
  return { body: f.body, lift: f.lift, shift: f.shift, tilt: f.tilt, ball: { x: f.ball.x, y: f.ball.y, rot: f.ball.rot, behind: f.ball.behind } };
}

/** One GOAT game's pennant, snapping open (rotating out from its pole). */
function Pennant({ game, color, open }: { game: GoatGame; color: string; open: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative h-[64px] w-[74px]" data-touch-pennant={game} data-open={open || undefined}>
      <span className="absolute left-0 top-0 h-full w-[4px] rounded-full bg-[#F1E6CF]" />
      <motion.svg viewBox="0 0 70 44" className="absolute left-[4px] top-[2px] w-[66px]" style={{ transformOrigin: '0% 50%' }} initial={false} animate={{ scaleX: open ? 1 : 0, rotate: open ? 0 : -25 }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 16 }}>
        <path d="M0 0 H70 L0 44 Z" fill={color} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <MarkGlyph game={game} x={6} y={4} s={0.85} color="#F1E6CF" />
      </motion.svg>
    </div>
  );
}

/** Three Touches with its pennants (key it to replay). */
export function ThreeTouches({ look, games, colors, ball, kit, bootColors, className }: {
  look: AvatarCustomization;
  games: readonly [GoatGame, GoatGame, GoatGame];
  colors: readonly [string, string, string];
  ball?: ReactNode;
  kit?: Partial<FullBodyColors>;
  bootColors?: Partial<FullBodyColors>;
  className?: string;
}) {
  const [open, setOpen] = useState(0);
  const onTime = useCallback((t: number) => setOpen((o) => Math.max(o, TOUCHES.filter((x) => t >= x).length)), []);
  return (
    <div className={cn('relative flex items-end justify-center', className)} data-three-touches={open}>
      <div className="absolute left-0 top-0 z-[3] flex flex-col gap-1.5">
        {games.map((g, i) => <Pennant key={g} game={g} color={colors[i]!} open={open > i} />)}
      </div>
      <RigPlayer look={look} shot={threeTouchesShot} length={THREE_TOUCHES_LENGTH} still={TOUCHES[2] + 0.3} ball={ball ?? <PlainBall />} kit={kit} bootColors={bootColors} onTime={onTime} className="h-[76%] -translate-x-[6%]" />
    </div>
  );
}

/* ── Take a Bow: trap the ball, bow; the home stand flips its placards into your portrait ── */

export const TAKE_A_BOW_LENGTH = 2.8;
const ON_BALL = stancePose(STANCE_BY_ID.thumbs, 1);
const BALL_AT = STANCE_BY_ID.thumbs.ball;

/** Take a Bow at `t` seconds. */
export function takeABowShot(t: number): RigShot {
  const trap = smooth(t / 0.55);
  const bow = bell(t, 0.9, 2.5);
  const body: FullBodyPose = { ...mixPose(STAND, ON_BALL, trap), bodyY: ON_BALL.bodyY + 12 * bow, lean: ON_BALL.lean + 36 * bow };
  const sweep: ArmPose = { L: { upper: -95, fore: -100, hand: -95, shape: 'flat' }, R: reachArm('R', 238, 470, -90, 'flat') };
  const arms = mixArms(mixArms(ARMS_REST, { L: { upper: -40, fore: -30, hand: -20, shape: 'open' }, R: { upper: 40, fore: 30, hand: 20, shape: 'open' } }, smooth(t / 0.3)), sweep, smooth((t - 0.8) / 0.35) * (1 - smooth((t - 2.3) / 0.4)));
  const drop = t < 0.55 ? lerp(BALL_AT.y - 420, BALL_AT.y, (t / 0.55) ** 2) : BALL_AT.y;
  return { body: { ...body, arms }, ball: { x: BALL_AT.x, y: drop, rot: t < 0.55 ? t * 500 : 275 }, tilt: 0 };
}

/** The home stand: placards flip, one column after another, from crowd colours into your flat portrait. */
export function PlacardPortrait({ look, name, delay = 0.9, className }: { look: AvatarCustomization; name: string; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  const cols = 16;
  const rows = 7;
  const crowd = ['#2E3B66', '#F1E6CF', '#7A1E2A', '#1B2B55', '#D9C9A6', '#3A4C80'];
  return (
    <div className={cn('relative overflow-hidden rounded-[6px] bg-[#7A1E2A]', className)} style={{ aspectRatio: `${cols} / ${rows}`, containerType: 'inline-size' }} data-placard-portrait>
      <div className="absolute inset-0 flex items-center gap-[4%] px-[5%]">
        <div className="relative aspect-square h-[88%] shrink-0 overflow-hidden rounded-[8%] bg-[#F1E6CF]">
          <div className="absolute inset-x-[4%] top-[6%]">
            <AvatarPreview customization={look} width="100%" />
          </div>
        </div>
        <div className="min-w-0 flex-1 text-left font-poppins uppercase leading-none text-[#F1E6CF]">
          <p className="truncate text-[11cqw] font-black tracking-[-0.02em]">{name}</p>
          <p className="mt-[0.5em] text-[4.6cqw] font-extrabold tracking-[0.06em]">Perfect Season</p>
          <p className="mt-[0.3em] text-[4.6cqw] font-extrabold tracking-[0.06em] text-[#E4B43C]">· S3 ·</p>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
        {Array.from({ length: cols * rows }, (_, i) => {
          const c = i % cols;
          const r = Math.floor(i / cols);
          return (
            <div key={i} className="relative border-[0.5px] border-black/15">
              <motion.div className="absolute inset-0" style={{ backgroundColor: crowd[(c * 7 + r * 3) % crowd.length], transformOrigin: '50% 50%' }} initial={reduce ? false : { scaleY: 1 }} animate={{ scaleY: 0 }} transition={reduce ? { duration: 0 } : { delay: delay + c * 0.06 + r * 0.025, duration: 0.16, ease: 'easeIn' }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── No. 00 (v5 card animation): you lean out of your sticker and slip back as foil bands sweep ── */

export function NoZeroZeroMove({ look, name, delay = 0.6, className }: { look: AvatarCustomization; name: string; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={cn('relative w-40', className)} style={{ containerType: 'inline-size' }} data-no-00-move>
      <HoloSticker look={look} name={name} tilt={-0.25} className="!w-full" />
      <span className="pointer-events-none absolute bottom-[19%] right-[4%] font-poppins text-[34cqw] font-black leading-none tracking-[-0.04em] text-white" style={{ WebkitTextStroke: '1.6cqw #111' }} aria-hidden>
        00
      </span>
      {/* Reduced motion: both end where they start (hidden), so the still is the plain sticker. */}
      <motion.div className="pointer-events-none absolute inset-x-[14%] top-[6%]" initial={{ y: '0%', scale: 1, opacity: 0 }} animate={reduce ? { opacity: 0 } : { y: ['0%', '-20%', '-20%', '0%'], scale: [1, 1.12, 1.12, 1], opacity: [0, 1, 1, 0] }} transition={{ delay, duration: 1.7, times: [0, 0.25, 0.7, 1] }}>
        <AvatarPreview customization={look} width="100%" />
      </motion.div>
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[6%]">
        <motion.div className="absolute inset-y-0 w-[70%] opacity-45" style={{ background: 'repeating-linear-gradient(115deg, #7FE3F0 0 9%, #B79CFF 9% 18%, #FF9EC7 18% 27%, #FFE27A 27% 36%)' }} initial={{ x: '-110%' }} animate={{ x: reduce ? '-110%' : '160%' }} transition={{ delay: delay + 0.9, duration: 0.9, ease: 'easeInOut' }} />
      </div>
    </div>
  );
}

/* ── The Badge End (v5 tifo): the stand lifts 3 scarves with your pinned badges ── */

/** The three scarves (a scene's 400 × 240 box), rising behind the lowest tier as you step onto the ball. */
export function BadgeScarves({ pins = ['#E4B43C', '#0E9A97', '#D7262E'], xs = [160, 200, 240], delay = 1.0, base = 206, size = 1 }: {
  pins?: readonly string[];
  /** Each scarf's scale about its foot. */
  size?: number;
  /** Each scarf's centre (scene units). */
  xs?: readonly number[];
  delay?: number;
  base?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 400 240" className="absolute inset-0 size-full overflow-visible" aria-hidden data-badge-scarves>
      {pins.map((c, i) => {
        const x = xs[i] ?? 200;
        return (
          <g key={c} transform={`translate(${x} ${base}) scale(${size}) translate(${-x} ${-base})`}>
            <motion.g initial={reduce ? false : { y: 46, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: delay + i * 0.16, type: 'spring', stiffness: 230, damping: 16 }}>
              <path d={`M${x - 10} ${base - 52} H${x + 10} V${base - 4} H${x - 10} Z`} fill="#13234F" stroke={CREAM} strokeWidth="0.8" />
              <path d={`M${x - 10} ${base - 46} H${x + 10} M${x - 10} ${base - 10} H${x + 10}`} stroke={c} strokeWidth="3" />
              {Array.from({ length: 5 }, (_, k) => <path key={k} d={`M${x - 8 + k * 4} ${base - 52} v-5`} stroke={CREAM} strokeWidth="1.2" />)}
              <circle cx={x} cy={base - 28} r="8.5" fill={c} stroke={CREAM} strokeWidth="1.6" />
              <circle cx={x} cy={base - 28} r="2.4" fill={CREAM} />
            </motion.g>
          </g>
        );
      })}
    </svg>
  );
}

/* ── Roll Call (v5 title animation): a split-flap sign flips through the season's titles, lands on yours ── */

export function SplitFlapTitle({ titles, final, step = 0.16, delay = 0.4, className }: { titles: readonly string[]; final: string; step?: number; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  const list = useMemo(() => [...titles.filter((t) => t !== final), final], [titles, final]);
  const [i, setI] = useState(0);
  useEffect(() => {
    // Reduced motion: straight to the title you wear (after hydration, so the server's first title matches).
    if (reduce) {
      const id = window.setTimeout(() => setI(list.length - 1), 0);
      return () => window.clearTimeout(id);
    }
    const ids = list.slice(1).map((_, k) => window.setTimeout(() => setI(k + 1), (delay + k * step) * 1000));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [list, reduce, step, delay]);
  const text = list[Math.min(i, list.length - 1)]!;
  return (
    <span className={cn('relative inline-flex items-center overflow-hidden rounded-[0.25em] bg-[#13234F] px-[0.6em] py-[0.25em] font-poppins font-extrabold uppercase leading-none tracking-[0.06em] text-[#F1E6CF] [perspective:300px]', className)} data-split-flap={text}>
      <motion.span key={text} className="block whitespace-nowrap" initial={reduce || i === 0 ? false : { rotateX: -90, opacity: 0.4 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ duration: Math.min(0.14, step * 0.85) }} style={{ transformOrigin: '50% 0%' }}>
        {text}
      </motion.span>
      <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/45" aria-hidden />
    </span>
  );
}

/** Invented season titles the sign flips through. */
export const FLAP_TITLES = ['Night Owl', 'Derby Day', 'Late Winner', 'Box-to-Box', 'Super Sub', 'Cool Head', 'Shot Stopper'] as const;

/* ── A still figure in the v5 wear: stance, boots, ball ───────────────── */

export function V5Figure({ look, ball, boots, stance = STANCE_BY_ID.thumbs, ground, className }: {
  look: AvatarCustomization;
  ball?: ReactNode;
  boots?: Partial<FullBodyColors>;
  stance?: Stance;
  /** Drawn on the turf under the figure (full-body art units). */
  ground?: ReactNode;
  className?: string;
}) {
  const pose = useMemo(() => stancePose(stance, 1), [stance]);
  const bootColors = useMemo(() => (boots ? { L: boots, R: boots } : undefined), [boots]);
  return (
    <div className={cn('relative', className)} style={{ aspectRatio: `${FULL_W} / ${FULL_H}` }} data-v5-figure>
      {ground && <div className="pointer-events-none absolute inset-0">{ground}</div>}
      <AvatarFullBody customization={look} pose={pose} bootColors={bootColors} movingArms="auto" className="w-full" />
      <div className="absolute" style={{ width: pct(2 * BALL_R, FULL_W), aspectRatio: '1', left: pct(stance.ball.x - BALL_R, FULL_W), top: pct(stance.ball.y - BALL_R, FULL_H) }}>
        {ball ?? <PlainBall />}
      </div>
    </div>
  );
}

/** Clock In's beat on a figure (key it to replay). */
export function ClockInFigure({ look, ball, boots, className }: { look: AvatarCustomization; ball?: ReactNode; boots?: Partial<FullBodyColors>; className?: string }) {
  const shot = useCallback((t: number): RigShot => ({ body: clockInPose(t), ball: { ...CLOCK_IN.ball, rot: 0 }, tilt: 0 }), []);
  return <RigPlayer look={look} shot={shot} length={CLOCK_IN_LENGTH} still={CLOCK_IN_LENGTH} ball={ball ?? <PlainBall />} bootColors={boots} className={className} />;
}

/** Take a Bow on its own: the figure bowing in front of the placard stand (key it to replay). */
export function TakeABow({ look, name, ball, boots, className }: { look: AvatarCustomization; name: string; ball?: ReactNode; boots?: Partial<FullBodyColors>; className?: string }) {
  return (
    <div className={cn('relative', className)} style={{ containerType: 'inline-size' }} data-take-a-bow>
      <PlacardPortrait look={look} name={name} className="w-full" />
      <div className="relative -mt-[14%] flex justify-center">
        <RigPlayer look={look} shot={takeABowShot} length={TAKE_A_BOW_LENGTH} still={1.7} ball={ball ?? <PlainBall />} bootColors={boots} className="w-[46%]" />
      </div>
    </div>
  );
}

/** One frame of a shot, still (no clock): the figure, its ball, its tilt. */
export function ShotStill({ look, shot, ball, boots, className }: { look: AvatarCustomization; shot: RigShot; ball?: ReactNode; boots?: Partial<FullBodyColors>; className?: string }) {
  const bootColors = useMemo(() => (boots ? { L: boots, R: boots } : undefined), [boots]);
  return (
    <div className={cn('relative', className)} style={{ aspectRatio: `${FULL_W} / ${FULL_H}` }}>
      <div className="absolute inset-0 z-[1]" style={{ transform: figTransform(shot), transformOrigin: ORIGIN }}>
        <AvatarFullBody customization={look} pose={shot.body} movingArms bootColors={bootColors} className="w-full" />
      </div>
      {shot.ball && (
        <div className="absolute" style={{ width: pct(2 * BALL_R, FULL_W), aspectRatio: '1', left: pct(shot.ball.x - BALL_R, FULL_W), top: pct(shot.ball.y - BALL_R, FULL_H), zIndex: shot.ball.behind ? 0 : 2 }}>
          {ball ?? <PlainBall />}
        </div>
      )}
    </div>
  );
}

/** Three Touches' last touch, still, with its three pennants open. */
export function ThreeTouchesStill({ look, games, colors, className }: { look: AvatarCustomization; games: readonly [GoatGame, GoatGame, GoatGame]; colors: readonly [string, string, string]; className?: string }) {
  const shot = useMemo(() => threeTouchesShot(TOUCHES[2] + 0.3), []);
  return (
    <div className={cn('relative flex items-end justify-center', className)} data-three-touches-still>
      <div className="absolute left-0 top-[8%] flex origin-top-left scale-[0.7] flex-col gap-1.5">
        {games.map((g, i) => <Pennant key={g} game={g} color={colors[i]!} open />)}
      </div>
      <ShotStill look={look} shot={shot} className="h-full" />
    </div>
  );
}

/** Stud Check's boot, side on: cream upper, claret sole and studs (120 × 70). */
export function StudBoot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 70" className={className} role="img" aria-label="Stud Check boot" data-stud-boot>
      <path d="M14 14 Q16 6 30 6 L50 6 Q56 6 58 14 L62 26 Q92 28 106 38 Q114 44 110 50 L12 50 Q6 50 7 40 Z" fill="#F1E6CF" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M58 14 L62 26 Q92 28 106 38" fill="none" stroke="#D9C9A6" strokeWidth="5" />
      <path d="M66 28 l4 -8 M76 29 l4 -8 M86 31 l4 -8" stroke={CLARET} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M8 50 H112 Q112 57 104 57 H14 Q8 57 8 50 Z" fill={CLARET} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {[20, 40, 74, 94].map((x) => <path key={x} d={`M${x - 4} 57 h8 l-1.5 7 h-5 Z`} fill={CLARET} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />)}
    </svg>
  );
}

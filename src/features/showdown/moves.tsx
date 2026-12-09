'use client';

/**
 * The showdown figure: the full body (AvatarFullBody) in the player's stance, settled into once on entrance, with
 * their ball skin at their feet. Parked (docs/season3/PARKED-AVATAR-BALL-MOVES.md, off by default): an idle ball move
 * looping after the entrance (keepy-ups, a sole-to-sole shuffle, toe taps) and a celebration once when VS lands.
 * Reduced motion: the stance straight away.
 *
 * The gear matches HonourFigure (gold kit, metal boots, armband, gloves, held trophy, day band); the held trophy's
 * chest grip is copied from art/HoldingTrophy (not exported). Art units: 496 × 840, ground at 830.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { TROPHIES, type TrophyId } from '@/features/awards/art/trophies';
import type { HeldTrophy } from '@/features/awards/card/HonourCard';
import { GOLD } from '@/features/awards/ceremony/art';
import { HeldWear, METAL_BOOTS } from '@/features/awards/ceremony/figure';
import { Armband } from '@/features/awards/profile/art';
import { DaySleeve } from '@/features/awards/profile/completion';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { CELEBRATION_LIST } from '@/features/zone-match/zoneMatch.celebrations';
import { ballImage } from '@/features/zone-match/zoneMatch.ballSkin';
import { FOOT, FULL_H, FULL_W, STAND, footAt, reachArm, type FullBodyColors, type FullBodyPose } from '@/features/zone-match/zoneMatch.fullBody';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import type { ShowdownLoadout } from './loadout';
import { BALL_R, STANCE_BY_ID, stancePose } from './stances';

export type BallMove = 'none' | 'keepy' | 'shuffle' | 'taps';
export const BALL_MOVES: { id: BallMove; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'keepy', label: 'Keepy-ups' },
  { id: 'shuffle', label: 'Ball shuffle' },
  { id: 'taps', label: 'Toe taps' },
];

const R = BALL_R;
const GROUND = 830;
const ANKLE = 793;
const REST = { x: FOOT.R + 70, y: GROUND - R };

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

interface Frame {
  pose: FullBodyPose;
  ball: { x: number; y: number; rot: number };
}

/** Both boots planted, the hips bobbing `bob` units and swaying `sway`. */
function base(bob: number, sway: number): FullBodyPose {
  return { ...STAND, bodyY: STAND.bodyY + bob, bodyX: sway };
}

/** `side`'s ankle at (x, y) on top of the base pose (the other boot stays planted). */
function lift(p: FullBodyPose, side: 'L' | 'R', x: number, y: number): FullBodyPose {
  const f = footAt(side, x, y, p.bodyX, p.bodyY);
  const planted = footAt(side === 'L' ? 'R' : 'L', side === 'L' ? FOOT.R : FOOT.L, ANKLE, p.bodyX, p.bodyY);
  return side === 'L'
    ? { ...p, hipL: f.hip, kneeL: f.knee, ankleL: f.ankle - 14, hipR: planted.hip, kneeR: planted.knee, ankleR: planted.ankle }
    : { ...p, hipR: f.hip, kneeR: f.knee, ankleR: f.ankle - 14, hipL: planted.hip, kneeL: planted.knee, ankleL: planted.ankle };
}

/** Keepy-ups: the ball goes up off one instep, drops onto the other, a touch every 0.66 s. */
const KEEPY = { beat: 0.66, rise: 300, contact: { L: { x: FOOT.L + 78, y: 690 }, R: { x: FOOT.R + 70, y: 690 } } };
function keepy(t: number): Frame {
  const n = Math.floor(t / KEEPY.beat);
  const u = t / KEEPY.beat - n;
  const from = n % 2 === 0 ? 'R' : 'L';
  const to = from === 'R' ? 'L' : 'R';
  const a = KEEPY.contact[from];
  const b = KEEPY.contact[to];
  // The ball in flight between the two insteps: a parabola peaking at the chest.
  const x = lerp(a.x, b.x, u);
  const y = lerp(a.y, b.y, u) - KEEPY.rise * 4 * u * (1 - u) - R;
  // Each foot comes up to meet the ball as it lands and drops away after the touch.
  const near = (side: 'L' | 'R') => {
    if (side === to) return smooth((u - 0.62) / 0.38);
    if (side === from) return 1 - smooth(u / 0.3);
    return 0;
  };
  const bob = 4 * Math.sin(u * Math.PI);
  let p = base(bob, 0);
  for (const side of ['L', 'R'] as const) {
    const k = near(side);
    if (k > 0.01) {
      const c = KEEPY.contact[side];
      p = lift(p, side, lerp(FOOT[side], c.x - 56, k), lerp(ANKLE, c.y - 6, k));
    }
  }
  return { pose: p, ball: { x, y, rot: t * 260 } };
}

/** Ball shuffle: the sole rolls the ball across, the other sole stops it and rolls it back. */
const SHUFFLE = { period: 1.3, mid: 262, span: 46, top: GROUND - 2 * R };
function shuffle(t: number): Frame {
  const w = (t / SHUFFLE.period) * Math.PI * 2;
  const bx = SHUFFLE.mid + SHUFFLE.span * Math.cos(w);
  const half = ((t / SHUFFLE.period) * 2) % 2;
  const side: 'L' | 'R' = half < 1 ? 'R' : 'L';
  const frac = half % 1;
  const on = Math.sin(Math.PI * frac) ** 0.7;
  const p0 = base(3 * Math.sin(w * 2), 4 * Math.cos(w));
  const atBall = side === 'R' ? bx - 4 : bx - 40;
  const p = lift(p0, side, lerp(FOOT[side], atBall, on), lerp(ANKLE, SHUFFLE.top - 30, on));
  return { pose: p, ball: { x: bx, y: GROUND - R, rot: (-bx / R) * (180 / Math.PI) } };
}

/** Toe taps: the ball still, the soles tapping its top in turn, the body bouncing. */
const TAPS = { beat: 0.34, bx: 270, top: GROUND - 2 * R };
function taps(t: number): Frame {
  const n = Math.floor(t / TAPS.beat);
  const u = t / TAPS.beat - n;
  const side: 'L' | 'R' = n % 2 === 0 ? 'L' : 'R';
  const up = Math.sin(Math.PI * u);
  const p0 = base(5 * Math.abs(Math.sin(Math.PI * u)), 0);
  const target = side === 'L' ? TAPS.bx - 58 : TAPS.bx - 30;
  const p = lift(p0, side, lerp(FOOT[side], target, up), lerp(ANKLE, TAPS.top - 36, up));
  // A touch on the ball's crown nudges it.
  const nudge = up > 0.92 ? 2 : 0;
  return { pose: p, ball: { x: TAPS.bx, y: GROUND - R + nudge, rot: 0 } };
}

const MOVE: Record<Exclude<BallMove, 'none'>, (t: number) => Frame> = { keepy, shuffle, taps };
/** Each move's loop length, so the two sides can start half a loop apart. */
export const MOVE_LOOP: Record<Exclude<BallMove, 'none'>, number> = { keepy: KEEPY.beat * 2, shuffle: SHUFFLE.period, taps: TAPS.beat * 2 };

const STILL: Frame = { pose: STAND, ball: { x: REST.x, y: REST.y, rot: 0 } };

/* ── the held trophy's chest grip (art/HoldingTrophy, chest mode) ────── */

const STD = { w: 100, plinthTop: 99, plinthHalf: 24 };
const HOLD: Record<TrophyId, { w: number; plinthTop: number; plinthHalf: number; k: number }> = {
  'golden-ball': { w: 100, plinthTop: 92, plinthHalf: 30, k: 1.6 },
  'season-cup': { ...STD, plinthHalf: 26, k: 1.8 },
  'challenger-cup': { ...STD, plinthHalf: 22, k: 1.7 },
  'nations-globe': { ...STD, k: 1.7 },
  boot: { ...STD, k: 1.7 },
  glove: { ...STD, k: 1.7 },
  playmaker: { ...STD, k: 1.7 },
  'the-wall': { ...STD, k: 1.7 },
  breakthrough: { ...STD, k: 1.7 },
  'team-of-season': { ...STD, k: 1.7 },
  'super-golden-ball': { w: 120, plinthTop: 140, plinthHalf: 44, k: 1.2 },
};
function holdOf(id: TrophyId) {
  const s = HOLD[id];
  const spread = (s.plinthHalf + 4) * s.k;
  const handY = 410;
  return {
    left: 248 - (s.w / 2) * s.k,
    top: handY - (s.plinthTop + 3.5) * s.k,
    width: s.w * s.k,
    arms: { L: reachArm('L', 248 - spread, handY, 180, 'flat'), R: reachArm('R', 248 + spread, handY, -180, 'flat') },
  };
}

const GOLD_BOOT: Partial<FullBodyColors> = { boots: GOLD.base, bootShade: GOLD.dark, bootTrim: GOLD.light, sole: GOLD.ink, laces: GOLD.pale };
const GOLD_KIT: Partial<FullBodyColors> = { shorts: GOLD.base, shortsShade: GOLD.dark, socks: GOLD.base, sockShade: GOLD.dark, sockBand: GOLD.light, ...GOLD_BOOT };

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

/**
 * The player in their gear with their ball. `phase`: seconds the idle loop is offset (the two sides out of step).
 * `celebrateAt`: seconds after mount the celebration starts (when VS lands). The box is the figure's (496 × 840);
 * the ball may leave it.
 */
export function MovingFigure({ look, loadout, phase = 0, celebrateAt = 1, settleAt = 0.5, mirror = false, className }: {
  look: AvatarCustomization;
  loadout: ShowdownLoadout;
  phase?: number;
  celebrateAt?: number;
  /** Seconds after mount the stance settles in. */
  settleAt?: number;
  mirror?: boolean;
  className?: string;
}) {
  const reduce = !!useReducedMotion();
  const { hold, boots, gloves, armband, kit, dayBand } = loadout;
  const move: BallMove = loadout.move ?? 'none';
  const celebration = useMemo(() => CELEBRATION_LIST.find((c) => c.id === loadout.celebration) ?? null, [loadout.celebration]);
  const [els, setEls] = useState<FullBodyEls | null>(null);
  const onEls = useCallback((e: FullBodyEls) => setEls(e), []);
  const body = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const spin = useRef<HTMLDivElement>(null);
  const extras = useRef<HTMLDivElement>(null);
  const grip = useMemo(() => (hold ? holdOf(hold.trophy) : null), [hold]);
  const stance = loadout.stanceArt?.stance ?? STANCE_BY_ID[loadout.stance ?? 'thumbs'] ?? STANCE_BY_ID.thumbs;

  useEffect(() => {
    if (!els) return;
    const put = (f: Frame, k: number, cel: ReturnType<NonNullable<typeof celebration>['frame']> | null) => {
      const pose = grip ? { ...f.pose, arms: grip.arms } : f.pose;
      applyFullBodyPose(els, pose);
      if (ball.current && spin.current) {
        ball.current.style.left = pct(f.ball.x - R, FULL_W);
        ball.current.style.top = pct(f.ball.y - R, FULL_H);
        spin.current.style.transform = `rotate(${f.ball.rot.toFixed(0)}deg)`;
      }
      if (body.current) {
        body.current.style.transform = cel && k > 0
          ? `translate(${(cel.shift * k).toFixed(1)}%, ${(-cel.lift * k).toFixed(1)}%) rotate(${(cel.tilt * k).toFixed(1)}deg) rotateY(${(cel.spin * k).toFixed(0)}deg)`
          : '';
      }
      if (extras.current) extras.current.style.opacity = cel && !grip && k > 0.05 ? '0' : '1';
    };
    const still = (k: number): Frame => ({ pose: stancePose(stance, k, grip?.arms), ball: { ...stance.ball, rot: 0 } });
    if (reduce) {
      put(still(1), 0, null);
      return;
    }
    const beat = loadout.stanceArt?.beat;
    if (move === 'none' && !celebration && beat) {
      // The stance's own idle beat, once, from the settle; it ends on the stance.
      let raf = 0;
      const t0 = performance.now();
      const play = (now: number) => {
        const t = (now - t0) / 1000 - settleAt;
        if (t < 0) put(still(0), 0, null);
        else if (t < beat.length) put({ pose: beat.pose(t), ball: { ...stance.ball, rot: 0 } }, 0, null);
        else return put(still(1), 0, null);
        raf = requestAnimationFrame(play);
      };
      raf = requestAnimationFrame(play);
      return () => cancelAnimationFrame(raf);
    }
    if (move === 'none' && !celebration) {
      // Into the stance once, a short settle after the entrance; nothing loops.
      let raf = 0;
      const t0 = performance.now();
      const settle = (now: number) => {
        const k = smooth(((now - t0) / 1000 - settleAt) / 0.4);
        put(still(k), 0, null);
        if (k < 1) raf = requestAnimationFrame(settle);
      };
      raf = requestAnimationFrame(settle);
      return () => cancelAnimationFrame(raf);
    }
    const idle = move === 'none' ? () => STILL : MOVE[move];
    let raf = 0;
    const t0 = performance.now();
    let last: Frame = STILL;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const t = (now - t0) / 1000;
      const ct = t - celebrateAt;
      if (celebration && ct >= 0 && ct < celebration.length) {
        const c = celebration.frame(ct);
        // Into and out of the celebration over 0.2 s; the ball drops to rest beside the boot.
        const k = smooth(Math.min(ct, celebration.length - ct) / 0.2);
        const pose = grip ? { ...c.body, arms: grip.arms } : c.body;
        const settle = smooth(ct / 0.35);
        put({ pose, ball: { x: lerp(last.ball.x, REST.x, settle), y: lerp(last.ball.y, REST.y, settle), rot: last.ball.rot } }, k, c);
        return;
      }
      const after = celebration && ct >= celebration.length ? ct - celebration.length : null;
      // Before the entrance settles: standing. Then the idle loop, starting `phase` into it.
      const f = t < 0.5 ? STILL : idle((after ?? t - 0.5) + phase);
      if (!celebration || ct < 0) last = f;
      put(f, 0, null);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      applyFullBodyPose(els, grip ? { ...STAND, arms: grip.arms } : STAND);
    };
  }, [els, reduce, move, celebration, celebrateAt, phase, grip, stance, settleAt, loadout.stanceArt?.beat]);

  const kitJersey = loadout.kitArt?.jersey;
  const customization = useMemo(
    () => (kit ? { ...look, jersey: hold ? 'jersey_gold_champion' : 'jersey_yellow' } : kitJersey ? { ...look, jersey: kitJersey } : look),
    [look, kit, hold, kitJersey],
  );
  const bootArt = loadout.bootArt;
  const ownBoots = useMemo(() => (bootArt ? { L: bootArt, R: bootArt } : undefined), [bootArt]);
  const bootColors = boots ? METAL_BOOTS[boots] : kit ? METAL_BOOTS.gold : hold?.trophy === 'boot' ? METAL_BOOTS[hold.metal ?? 'gold'] : ownBoots;
  const staticPose = useMemo(() => stancePose(stance, reduce ? 1 : 0, grip?.arms), [stance, reduce, grip]);
  const overlay = (
    <div ref={extras}>
      <Wear hold={hold ?? null} grip={grip} gloves={!!gloves} armband={!!armband} />
      {dayBand && <div className="pointer-events-none absolute inset-x-0 top-0" style={{ aspectRatio: `${FULL_W} / ${FULL_H}` }}><DaySleeve held={!!hold} /></div>}
      {loadout.kitArt?.overlay}
      {loadout.armbandArt}
    </div>
  );

  return (
    <div className={cn('relative', className)} style={{ aspectRatio: `${FULL_W} / ${FULL_H}` }} data-showdown-move={reduce ? 'still' : move} data-showdown-stance={stance.id}>
      <div className={cn('absolute inset-0', mirror && '-scale-x-100')}>
        {loadout.groundArt && <div className="pointer-events-none absolute inset-0" data-showdown-ground-art>{loadout.groundArt}</div>}
        <div ref={body} className="absolute inset-0" style={{ transformOrigin: '50% 98%' }}>
          <AvatarFullBody customization={customization} pose={staticPose} onEls={onEls} movingArms={grip ? true : 'auto'}
            bootColors={bootColors} kit={kit && !hold ? GOLD_KIT : loadout.kitArt?.lower} gloves={!!gloves && !hold} upperOverlay={overlay} className="w-full" />
        </div>
        <div ref={ball} className="absolute" style={{ width: pct(2 * R, FULL_W), aspectRatio: '1', left: pct(stance.ball.x - R, FULL_W), top: pct(stance.ball.y - R, FULL_H) }}>
          <div ref={spin} className="size-full">
            {loadout.ballSkin ?? (
              // eslint-disable-next-line @next/next/no-img-element -- the ball skin's own 2D picture
              <img src={ballImage(loadout.ball ?? 'classic')} alt="" draggable={false} className="block size-full" data-showdown-ball={loadout.ball ?? 'classic'} />
            )}
          </div>
        </div>
        {loadout.stanceArt?.overlay && (
          <motion.div initial={{ opacity: reduce ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : settleAt + 0.35, duration: 0.2 }} className="pointer-events-none absolute inset-x-0 top-0" style={{ aspectRatio: '496 / 543' }} data-showdown-stance-art>
            {loadout.stanceArt.overlay}
          </motion.div>
        )}
      </div>
    </div>
  );
}

/** The held trophy at the chest and what is worn over the upper body (upper-body units, 496 × 543). */
function Wear({ hold, grip, gloves, armband }: { hold: HeldTrophy | null; grip: ReturnType<typeof holdOf> | null; gloves: boolean; armband: boolean }): ReactNode {
  if (!hold || !grip) return armband ? <Armband /> : null;
  const { Component, metals } = TROPHIES[hold.trophy];
  return (
    <>
      {armband && <Armband held />}
      {(gloves || hold.trophy === 'glove') && <HeldWear trophy={hold.trophy} mode="chest" gloves />}
      {hold.trophy === 'nations-globe' && <HeldWear trophy={hold.trophy} mode="chest" captain />}
      <div className="pointer-events-none absolute" style={{ left: pct(grip.left, 496), top: pct(grip.top, 543), width: pct(grip.width, 496) }} aria-hidden>
        <Component metal={hold.metal ?? metals[0]} plate={hold.plate} spot={hold.spot} className="block w-full" />
      </div>
    </>
  );
}

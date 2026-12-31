'use client';

/**
 * The app's avatar, full body: the real, unchanged upper body (AvatarPreview — skin, jersey, hair, accessories) on top
 * of a drawn lower body in the same flat style (no outlines, flat fills, one darker shade panel): legs in the avatar's
 * skin tone, loose shorts and mid-calf socks that go with its jersey, chunky football boots. The jersey is trimmed to a
 * straight hem over the shorts' waistband.
 *
 * Hips, knees and ankles are SVG groups posed by rotation (`applyFullBodyPose`, poses in zoneMatch.fullBody), and the
 * upper body leans / shifts with one CSS transform — animation never touches layout.
 */

import { Fragment, memo, useId, useLayoutEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { AvatarPreview } from '@/components/AvatarPreview';
import { resolveAvatarCustomization } from '@/lib/avatars';
import { getAvatarPart, getSkinPart } from '@/lib/avatars/parts';
import type { AvatarCustomization } from '@/types/game';
import {
  ANKLE_Y,
  ARM,
  FULL_H,
  FULL_W,
  HIP_X,
  HIP_Y,
  KNEE_Y,
  STAND,
  armJoints,
  fullBodyColors,
  mixHex,
  shade,
  type FullBodyColors,
  type ArmPose,
  type FullBodyPose,
  type HandShape,
} from './zoneMatch.fullBody';

const MUD = '#5B3A1D';
/** Boots caked in mud (Muddy Pitch). */
const MUD_BOOTS: Partial<FullBodyColors> = { boots: '#5B3A1D', bootShade: '#46290F', bootTrim: '#8A6236', sole: '#3B2511', laces: '#A9845A' };

const UPPER_H = 543;
/** The jersey's middle (it spans 140–350). */
const MID_X = 245;
/** Inside the jersey's rounded bottom corners, so no sliver shows beside the hem. */
const SHORTS_HALF = 102;
const SHORTS_TOP = 450;
const SHORTS_HEM = 596;
const SOCK_TOP = KNEE_Y + 34;
/** Where the shorts' legs part. */
const CROTCH_Y = HIP_Y + 46;
/**
 * The app's jerseys end in a V (they are cut for a waist-up crop): the full body trims them to a straight, slightly
 * curved hem so they sit over the shorts like a shirt. Art units of the 496 × 543 upper canvas; the WL retro shirts'
 * V starts higher.
 */
const HEM: [number, number][] = [[100, 486], [70, 486], [60, 489], [50, 491], [40, 489], [30, 486], [0, 486]];
const HEM_LIFT: Record<string, number> = { jersey_wl_retro_home: 26, jersey_wl_retro_away: 26, jersey_wl_retro_training: 33 };

/** Where the jersey art sits on the upper canvas (its AvatarPreview placement), and its pixel scale. */
const JERSEY_X = 64.4;
const JERSEY_Y = 238.9;
const JERSEY_W = 346.7;
const JERSEY_K = JERSEY_W / 354;
const jerseyAt = ([x, y]: Pt): Pt => [JERSEY_X + x * JERSEY_K, JERSEY_Y + y * JERSEY_K];
/**
 * Where moving arms cut the art's sleeves off the shirt, in the jersey art's pixels (measured on its mask: the torso
 * runs from x 77 to 291, the sleeves stick out past it): from the outer shoulder down to the armpit.
 */
const SLEEVE_CUT: Record<'L' | 'R', [Pt, Pt]> = { L: [[95, 28], [77, 148]], R: [[273, 28], [291, 148]] };

function hemClip(jersey: string | undefined, armsOff = false): string {
  const lift = (jersey && HEM_LIFT[jersey]) || 0;
  const y = (v: number) => `${(((v - lift) / UPPER_H) * 100).toFixed(2)}%`;
  if (!armsOff) return `polygon(-50% -60%, 150% -60%, 150% ${y(HEM[0][1])}, ${HEM.map(([x, v]) => `${x}% ${y(v)}`).join(', ')}, -50% ${y(HEM[0][1])})`;
  // Moving arms: the art's own raised arms and the sleeves are cut away from the outer shoulder to the armpit — the
  // head, the neck and the body stay (the moving arms wear sleeves of their own).
  const px = (x: number) => `${((x / 496) * 100).toFixed(2)}%`;
  const py = (v: number) => `${((v / UPPER_H) * 100).toFixed(2)}%`;
  const [rTop, rPit] = SLEEVE_CUT.R.map(jerseyAt);
  const [lTop, lPit] = SLEEVE_CUT.L.map(jerseyAt);
  const right: Pt[] = [[800, -300], [800, 108], [405, 108], [405, 246], [rTop[0], 246], rTop, rPit];
  const left: Pt[] = [lPit, lTop, [lTop[0], 246], [95, 246], [95, 88], [-300, 88]];
  const hemY = (xPct: number) => {
    for (let i = 0; i < HEM.length - 1; i += 1) {
      const [x0, y0] = HEM[i];
      const [x1, y1] = HEM[i + 1];
      if (xPct <= x0 && xPct >= x1) return y0 + ((y1 - y0) * (xPct - x0)) / (x1 - x0);
    }
    return HEM[0][1];
  };
  const rx = (rPit[0] / 496) * 100;
  const lx = (lPit[0] / 496) * 100;
  const hem = HEM.filter(([x]) => x < rx && x > lx).map(([x, v]) => `${x}% ${y(v)}`);
  const pts = (list: Pt[]) => list.map(([x, v]) => `${px(x)} ${py(v)}`).join(', ');
  return `polygon(${pts([[-300, -300], ...right])}, ${px(rPit[0])} ${y(hemY(rx))}, ${hem.join(', ')}, ${px(lPit[0])} ${y(hemY(lx))}, ${pts(left)})`;
}

type Joint = 'hipL' | 'kneeL' | 'ankleL' | 'hipR' | 'kneeR' | 'ankleR';
export interface FullBodyEls {
  upper: HTMLDivElement | null;
  legs: SVGGElement | null;
  joints: Partial<Record<Joint, SVGGElement | null>>;
  shorts: SVGPathElement | null;
  folds: SVGPathElement | null;
  /** Moving arms (celebrations): each arm's upper arm, forearm and hand, and the hand's shapes. */
  arms: Partial<Record<'L' | 'R', { upper: SVGGElement | null; fore: SVGGElement | null; hand: SVGGElement | null; shapes: Partial<Record<HandShape, SVGGElement | null>>; sleeve?: SVGPathElement | null; cuff?: SVGPathElement | null; front?: SVGGElement | null; frontArm?: SVGPathElement | null; frontCuff?: SVGPathElement | null }>>;
  /** movingArms 'auto': the art (clipped with or without its own arms) and the moving arms' layers, switched per pose. */
  art?: HTMLDivElement | null;
  armLayers?: (SVGSVGElement | null)[];
  /** The arms last posed, so a sleeve drawn later (its cuff once the colours are known) starts in place. */
  lastArms?: ArmPose;
}

const FALLBACK: AvatarCustomization = { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' };

type Pt = [number, number];
const fmt = ([x, y]: Pt) => `${x.toFixed(1)} ${y.toFixed(1)}`;
/** `p` turned by `deg` about (cx, cy), clockwise on screen (as SVG and CSS rotate). */
function turn([px, py]: Pt, deg: number, cx: number, cy: number): Pt {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [cx + (px - cx) * c - (py - cy) * s, cy + (px - cx) * s + (py - cy) * c];
}

/** The convex hull of a few points (monotone chain). */
function hull(points: Pt[]): Pt[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Pt[]) => {
    const out: Pt[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** A closed outline, always wound the same way: overlapping pieces then fill as one (nonzero), never cancel out. */
function ring(points: Pt[]): string {
  let area = 0;
  for (let i = 0; i < points.length; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[(i + 1) % points.length];
    area += x0 * y1 - x1 * y0;
  }
  const ordered = area < 0 ? [...points].reverse() : points;
  return `M${ordered.map(fmt).join(' L')} Z`;
}

/**
 * The shorts, three overlapping pieces of one colour: a leg on each thigh (turning with it about the hip) and the
 * seat between them, whose waist rides with the jersey (its lean) and whose sides hold on to the thighs at the hip.
 * Each piece is convex, so however the legs swing or cross, no outline folds over itself, and the overlaps don't show.
 */
export function shortsPaths(pose: FullBodyPose): { body: string; folds: string } {
  const waist = (p: Pt) => turn(p, pose.lean, FULL_W / 2, HIP_Y);
  const leg = (side: 'L' | 'R', dx: number, y: number) => {
    const x = HIP_X[side];
    const o = side === 'L' ? -1 : 1;
    return turn([x + o * dx, y], side === 'L' ? -pose.hipL : -pose.hipR, x, HIP_Y);
  };
  const panel = (side: 'L' | 'R') =>
    ring([
      leg(side, -50, HIP_Y - 16),
      leg(side, 51, HIP_Y - 16),
      leg(side, 56, SHORTS_HEM - 10),
      leg(side, 55, SHORTS_HEM - 3),
      leg(side, 48, SHORTS_HEM),
      leg(side, -40, SHORTS_HEM + 4),
      leg(side, -50, CROTCH_Y),
    ]);
  // The seat is the outline around its corners: convex however far the thighs turn.
  const seat = ring(hull([
    waist([MID_X - SHORTS_HALF, SHORTS_TOP]),
    waist([MID_X + SHORTS_HALF, SHORTS_TOP]),
    leg('R', 51, HIP_Y - 16),
    waist([MID_X, CROTCH_Y]),
    leg('L', 51, HIP_Y - 16),
    // The inner edge of each leg near the crotch: a leg swung far out (a slide, a high kick) pulls the seat with it
    // instead of opening a gap between them.
    leg('L', -48, CROTCH_Y + 6),
    leg('R', -48, CROTCH_Y + 6),
    leg('L', -44, CROTCH_Y + 22),
    leg('R', -44, CROTCH_Y + 22),
  ]));
  const fold = (side: 'L' | 'R') => ring([leg(side, -50, CROTCH_Y), leg(side, -40, SHORTS_HEM + 4), leg(side, -32, SHORTS_HEM + 3)]);
  return { body: `${panel('L')} ${seat} ${panel('R')}`, folds: `${fold('L')} ${fold('R')}` };
}

/** Pose the figure (cheap: one CSS transform, a few SVG transforms and the shorts' outline). */
export function applyFullBodyPose(els: FullBodyEls, pose: FullBodyPose) {
  // 'auto' moving arms: the art's own raised arms while the pose has none, the moving arms (art arms cut away) when it does.
  // (Checked against the elements themselves: a re-render resets their inline styles.)
  const shown = !!pose.arms;
  if (els.art) {
    const clip = (shown ? els.art.dataset.clipArms : els.art.dataset.clipArt) ?? '';
    if (els.art.style.clipPath !== clip) els.art.style.clipPath = clip;
    for (const layer of els.armLayers ?? []) if (layer && (layer.style.display === 'none') === shown) layer.style.display = shown ? '' : 'none';
  }
  if (pose.arms) {
    els.lastArms = pose.arms;
    for (const side of ['L', 'R'] as const) {
      const a = pose.arms[side];
      const g = els.arms[side];
      if (!g) continue;
      const [sx, sy] = ARM.shoulder[side];
      const { elbow, wrist } = armJoints(side, a);
      g.upper?.setAttribute('transform', `translate(${sx} ${sy}) rotate(${(-a.upper).toFixed(1)})`);
      if (g.sleeve || g.cuff || g.front) {
        const { sleeve, cuff, arm } = sleeveShape(side, a.upper);
        g.sleeve?.setAttribute('d', sleeve);
        g.cuff?.setAttribute('d', cuff);
        g.frontArm?.setAttribute('d', arm);
        g.frontCuff?.setAttribute('d', cuff);
        const front = Math.abs(a.upper) <= FRONT_UPPER_MAX ? 'inline' : 'none';
        if (g.front && g.front.getAttribute('display') !== front) g.front.setAttribute('display', front);
      }
      g.fore?.setAttribute('transform', `translate(${elbow[0].toFixed(1)} ${elbow[1].toFixed(1)}) rotate(${(-a.fore).toFixed(1)})`);
      // (The hand art is drawn small: scaled up to the art's chunky hands.)
      g.hand?.setAttribute('transform', `translate(${wrist[0].toFixed(1)} ${wrist[1].toFixed(1)}) rotate(${(-a.hand).toFixed(1)}) scale(${side === 'R' ? -1.35 : 1.35} 1.35)`);
      for (const [shape, el] of Object.entries(g.shapes)) {
        const display = shape === a.shape ? 'inline' : 'none';
        if (el && el.getAttribute('display') !== display) el.setAttribute('display', display);
      }
    }
  }
  if (els.upper) {
    els.upper.style.transform = `translate(${((pose.bodyX / FULL_W) * 100).toFixed(2)}%, ${((pose.bodyY / UPPER_H) * 100).toFixed(2)}%) rotate(${pose.lean.toFixed(1)}deg)`;
  }
  els.legs?.setAttribute('transform', `translate(${pose.bodyX.toFixed(1)} ${pose.bodyY.toFixed(1)})`);
  const set = (joint: Joint, deg: number, x: number, y: number) => els.joints[joint]?.setAttribute('transform', `rotate(${deg.toFixed(1)} ${x} ${y})`);
  // SVG rotates clockwise: a leg swinging forward (+x) turns counter-clockwise about the hip.
  set('hipL', -pose.hipL, HIP_X.L, HIP_Y);
  set('kneeL', pose.kneeL, HIP_X.L, KNEE_Y);
  set('ankleL', -pose.ankleL, HIP_X.L, ANKLE_Y);
  set('hipR', -pose.hipR, HIP_X.R, HIP_Y);
  set('kneeR', pose.kneeR, HIP_X.R, KNEE_Y);
  set('ankleR', -pose.ankleR, HIP_X.R, ANKLE_Y);
  if (els.shorts || els.folds) {
    const { body, folds } = shortsPaths(pose);
    els.shorts?.setAttribute('d', body);
    els.folds?.setAttribute('d', folds);
  }
}

function Boot({ x, c, tone }: { x: number; c: FullBodyColors; tone: (hex: string) => string }) {
  const a = ANKLE_Y;
  const g = a + 37;
  const fade = `boot${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <>
      {c.bootFade && (
        <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1={x - 39} y1={0} x2={x + 79} y2={0}>
          <stop offset="0" stopColor={tone(c.boots)} /><stop offset="1" stopColor={tone(c.bootFade)} />
        </linearGradient>
      )}
      {/* Side view, toe forward: the leg drops into a padded collar over the heel, the instep slopes to a rounded toe. */}
      <path
        d={`M${x - 34} ${a - 14} Q${x - 2} ${a - 23} ${x + 30} ${a - 18} Q${x + 40} ${a - 4} ${x + 54} ${a + 2} Q${x + 76} ${a + 8} ${x + 78} ${a + 20} Q${x + 79} ${a + 27} ${x + 70} ${a + 27} H${x - 30} Q${x - 39} ${a + 27} ${x - 39} ${a + 16} L${x - 37} ${a - 4} Q${x - 37} ${a - 12} ${x - 34} ${a - 14} Z`}
        fill={c.bootFade ? `url(#${fade})` : tone(c.boots)}
      />
      <path d={`M${x - 34} ${a - 14} Q${x - 2} ${a - 23} ${x + 30} ${a - 18} L${x + 32} ${a - 11} Q${x - 2} ${a - 16} ${x - 36} ${a - 6} Z`} fill={tone(c.bootCollar ?? c.bootShade)} />
      {c.bootHeel && <path d={`M${x - 36} ${a - 6} Q${x - 27} ${a - 9} ${x - 18} ${a - 11} Q${x - 13} ${a + 8} ${x - 14} ${a + 27} H${x - 30} Q${x - 39} ${a + 27} ${x - 39} ${a + 16} Z`} fill={tone(c.bootHeel)} />}
      {c.bootToe && <path d={`M${x + 53} ${a + 2} Q${x + 76} ${a + 8} ${x + 78} ${a + 20} Q${x + 79} ${a + 27} ${x + 70} ${a + 27} H${x + 50} Q${x + 47} ${a + 14} ${x + 53} ${a + 2} Z`} fill={tone(c.bootToe)} />}
      {c.tongue && <path d={`M${x + 12} ${a - 20} Q${x + 24} ${a - 22} ${x + 31} ${a - 17} Q${x + 38} ${a - 5} ${x + 50} ${a} Q${x + 42} ${a + 9} ${x + 32} ${a + 5} Q${x + 18} ${a - 4} ${x + 12} ${a - 20} Z`} fill={tone(c.tongue)} />}
      {!c.plainBoots && [0, 17].map((dx) => (
        <path key={dx} d={`M${x - 12 + dx} ${a + 21} L${x + 2 + dx} ${a + 3} H${x + 11 + dx} L${x - 3 + dx} ${a + 21} Z`} fill={tone(c.bootTrim)} />
      ))}
      {c.laces && [[31, -7], [40, -2], [49, 2]].map(([dx, dy]) => (
        <path key={dx} d={`M${x + dx - 3} ${a + dy + 4} L${x + dx + 3} ${a + dy - 4}`} stroke={tone(c.laces!)} strokeWidth={4.5} strokeLinecap="round" />
      ))}
      <rect x={x - 39} y={a + 23} width={118} height={9} rx={4.5} fill={tone(c.sole)} />
      {[-30, -10, 28, 46, 64].map((dx) => (
        <rect key={dx} x={x + dx} y={a + 30} width={10} height={g - a - 30} rx={2} fill={tone(c.sole)} />
      ))}
    </>
  );
}

// Memoised (and the upper art below): a parent re-rendering on a clock (a match room's, 10× a second) skips the legs.
const Leg = memo(function Leg({ x, c, side, els, pad = false }: { x: number; c: FullBodyColors; side: 'L' | 'R'; els: FullBodyEls; pad?: boolean }) {
  const back = side === 'L';
  /** Outward, away from the other leg. */
  const o = back ? -1 : 1;
  const X = (dx: number) => x + o * dx;
  const tone = (hex: string) => (back ? shade(hex, 0.07) : hex);
  const sockStripe = c.sockBand.toLowerCase() !== c.socks.toLowerCase();
  return (
    <g ref={(el) => keepJoint(els, `hip${side}`, el)}>
      {/* Thigh, under loose shorts. */}
      <rect x={x - 27} y={HIP_Y - 20} width={54} height={KNEE_Y - HIP_Y + 40} rx={27} fill={tone(c.skin)} />
      <g ref={(el) => keepJoint(els, `knee${side}`, el)}>
        {/* Shin, then a sock to mid-calf with a turned-down cuff. */}
        <rect x={x - 25} y={KNEE_Y - 16} width={50} height={ANKLE_Y - KNEE_Y + 20} rx={25} fill={tone(c.skin)} />
        <rect x={back ? x + 13 : x - 23} y={KNEE_Y + 4} width={10} height={SOCK_TOP - KNEE_Y - 4} rx={5} fill={tone(c.skinShade)} />
        <path d={`M${x - 30} ${SOCK_TOP} H${x + 30} L${x + 27} ${ANKLE_Y - 2} H${x - 27} Z`} fill={tone(c.socks)} />
        <path d={`M${X(-30)} ${SOCK_TOP} H${X(-16)} L${X(-14)} ${ANKLE_Y - 2} H${X(-27)} Z`} fill={tone(c.sockShade)} />
        <rect x={x - 32} y={SOCK_TOP - 4} width={64} height={20} rx={6} fill={tone(c.socks)} />
        {sockStripe && <rect x={x - 32} y={SOCK_TOP + 3} width={64} height={6} fill={tone(c.sockBand)} />}
        <rect x={x - 31} y={SOCK_TOP + 14} width={62} height={4} rx={2} fill={tone(c.sockShade)} />
        {pad && (
          // Shin Pads: on the front of the shin (the toe side), from below the knee over the sock's cuff.
          <g transform={`translate(${x + 6} ${KNEE_Y + 62})`} opacity={back ? 0.92 : 1}>
            <path d="M-20 -48 Q0 -56 20 -48 L22 30 Q0 52 -22 30 Z" fill={tone('#F4F6F8')} stroke={tone('#1645FF')} strokeWidth={4.5} strokeLinejoin="round" />
            <path d="M-14 -40 Q0 -46 14 -40 L15 -32 Q0 -38 -15 -32 Z" fill={tone('#C9D6FF')} />
            <path d="M-9 -12 h18 v12 q0 12 -9 16 q-9 -4 -9 -16 Z" fill={tone('#58CC02')} stroke="#14213D" strokeWidth={2} />
          </g>
        )}
        <g ref={(el) => keepJoint(els, `ankle${side}`, el)}>
          {/* The sock's end turns with the foot (a round joint under the boot's collar): no sock edge pokes out of the
              boot at any ankle angle. Both boots point the way the face looks (the cut-out mirrors as a whole). */}
          <circle cx={x} cy={ANKLE_Y - 2} r={27} fill={tone(c.socks)} />
          <Boot x={x} c={c} tone={tone} />
        </g>
      </g>
    </g>
  );
});

function keepJoint(els: FullBodyEls, joint: Joint, el: SVGGElement | null) {
  els.joints[joint] = el;
}
function keepShorts(els: FullBodyEls, el: SVGPathElement | null, part: 'shorts' | 'folds') {
  els[part] = el;
}
function keepUpper(els: FullBodyEls, el: HTMLDivElement | null) {
  els.upper = el;
}
function keepArt(els: FullBodyEls, el: HTMLDivElement | null) {
  els.art = el;
}
function keepLegs(els: FullBodyEls, el: SVGGElement | null) {
  els.legs = el;
}

/**
 * The gloves are the hands' own outline (the skin art, a touch bigger), so they fit any skin: each hand's box, the
 * fingers (lime) and the wrist strap (white), in upper-body art units — measured on the skin art.
 */
export const GLOVE_HANDS = {
  R: { box: [410, 110, 496, 232], fingers: [413, 143, 472, 214], strap: [436, 208, 490, 224], centre: [452, 172] },
  L: { box: [8, 86, 102, 222], fingers: [48, 122, 102, 200], strap: [14, 198, 66, 214], centre: [58, 150] },
} as const;

/** % of the upper body's box, from its art units. */
const pctX = (x: number) => `${((x / 496) * 100).toFixed(2)}%`;
const pctY = (y: number) => `${((y / 543) * 100).toFixed(2)}%`;

/**
 * A keeper glove on one hand: the hand's own outline from the skin art (so it fits whatever the skin), a touch bigger
 * — blue, lime over the fingers, a white wrist strap.
 */
function Glove({ hand, skinUrl }: { hand: 'L' | 'R'; skinUrl: string }) {
  const g = GLOVE_HANDS[hand];
  const [x0, y0, x1, y1] = g.box;
  const rect = (r: readonly number[]) => ({ left: pctX(r[0]), top: pctY(r[1]), width: pctX(r[2] - r[0]), height: pctY(r[3] - r[1]) });
  return (
    <div
      className="absolute inset-x-0 top-0"
      style={{
        aspectRatio: '496 / 543',
        WebkitMaskImage: `url(${skinUrl})`,
        maskImage: `url(${skinUrl})`,
        WebkitMaskSize: '100% 100%',
        maskSize: '100% 100%',
        clipPath: `inset(${pctY(y0)} ${pctX(496 - x1)} ${pctY(543 - y1)} ${pctX(x0)})`,
        transform: 'scale(1.07)',
        transformOrigin: `${pctX(g.centre[0])} ${pctY(g.centre[1])}`,
      }}
    >
      <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, #3B74FF, #1645FF 45%, #0E2FB0)' }} />
      <div className="absolute rounded-[30%]" style={{ ...rect(g.fingers), background: 'linear-gradient(170deg, #8EE53F, #58CC02 60%, #3E9A00)' }} />
      <div className="absolute" style={{ ...rect(g.strap), background: '#F4F6F8', boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.18)' }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(40% 30% at 45% 30%, rgba(255,255,255,0.35), transparent 70%)' }} />
    </div>
  );
}

/** Goalkeeper gloves on both hands of this avatar (fitted to its skin art), for an upper-body overlay. */
export function KeeperGloves({ customization }: { customization: AvatarCustomization | null }) {
  const skinUrl = useMemo(() => getSkinPart(resolveAvatarCustomization(customization ?? FALLBACK).skin).asset, [customization]);
  return (
    <>
      <Glove hand="L" skinUrl={skinUrl} />
      <Glove hand="R" skinUrl={skinUrl} />
    </>
  );
}

const HAND_SHAPES: HandShape[] = [
  'open',
  'relaxed',
  'curl',
  'flat',
  'fist',
  'point',
  'thumb',
  'shaka',
  'heart',
  'ok',
  'glove',
  'grip',
  'flag',
  'cornerflag',
  'phone',
];

/** The keeper gloves' colours (as Glove): blue backhand, lime finger pads, white wrist strap. */
const GLOVE_BLUE = '#1645FF';
const GLOVE_BLUE_DARK = '#0E2FB0';
const GLOVE_LIME = '#58CC02';
const GLOVE_LIME_DARK = '#3E9A00';
const GLOVE_STRAP = '#F4F6F8';

/**
 * A hand, wrist at (0, 0), the fingers towards +y, the thumb on the +x side (the right hand is drawn mirrored):
 * a palm, four chunky rounded fingers (out, relaxed, curled, or closed to a fist) and a thumb, posed per shape.
 * Flat fills like the avatar's own art, with subtle skinShade creases.
 */
function HandShapeArt({ shape, skin, skinShade }: { shape: HandShape; skin: string; skinShade: string }) {
  // Note: SVG `rotate(deg)` is clockwise (+deg tips +y towards −x); `rotate(-angle)` tips +y towards +x (thumb side).
  const finger = (x: number, y0: number, len: number, key: string, tilt = 0, w = 11.2, bend = 0) => (
    <g key={key} transform={`translate(${x} ${y0}) rotate(${tilt})`}>
      <path d={`M0 0 Q${bend} ${(len * 0.55).toFixed(1)} ${(bend * 0.65).toFixed(1)} ${len}`} stroke={skin} strokeWidth={w} strokeLinecap="round" fill="none" />
    </g>
  );
  const thumb = (angle: number, len: number, y = 7, w = 12.8, bend = -2.2) => (
    <g transform={`translate(12 ${y}) rotate(${-angle})`}>
      <path d={`M-2 -3 Q${bend} ${(len * 0.52).toFixed(1)} ${(bend * 0.55).toFixed(1)} ${len}`} stroke={skin} strokeWidth={w} strokeLinecap="round" fill="none" />
    </g>
  );
  // Gently flared palm: matches the forearm's wrist cap at y=0 and widens softly to the sloped knuckle line.
  const palm = (
    <path
      d="M-12.5 -4 Q-12.5 -11 0 -11 Q12.5 -11 12.5 -4 Q17 4 18 15 Q18 22 10 23 L-10 21 Q-18 20 -18 13 Q-17 3 -12.5 -4 Z"
      fill={skin}
    />
  );
  const palmCrease = <path d="M-8.5 11.5 Q1 16.5 10.5 11" stroke={skinShade} strokeWidth={2.5} fill="none" strokeLinecap="round" />;
  const fistCore = (
    <>
      <path d="M-13 -4 Q-13 -10 0 -10 Q13 -10 13 -4 Q18 4 18.5 16 Q18.5 24 11 25 L-11 24 Q-18.5 23 -18.5 15 Q-18 3 -13 -4 Z" fill={skin} />
      {[
        [-12.6, 20.5, 14],
        [-4.2, 22, 15.5],
        [4.2, 22.5, 16],
        [12.6, 21, 14.5],
      ].map(([x, cy, h], i) => (
        <rect key={`k${i}`} x={x - 5.2} y={cy - h / 2} width={10.4} height={h} rx={5.2} fill={skin} />
      ))}
      {[-8.4, 0, 8.4].map((x, i) => (
        <path key={`c${i}`} d={`M${x} 14.5 V26.5`} stroke={skinShade} strokeWidth={2.3} strokeLinecap="round" />
      ))}
    </>
  );
  const tuckedThumb = (
    <>
      <path d="M13 15.5 Q3 19.5 -7 17" stroke={skinShade} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      {thumb(-84, 19, 9.5, 12.2, 2.2)}
      <path d="M9 5.5 Q1 6.5 -5 8.5" stroke={skinShade} strokeWidth={2.1} fill="none" strokeLinecap="round" />
    </>
  );
  switch (shape) {
    case 'open': {
      // Natural length order (middle longest, ring/index next, pinky shortest & lower), chunky tips with a gentle bend.
      const specs: [number, number, number, number, number, number][] = [
        [-14.8, 15, 20.5, 20, 10.4, 1.8],
        [-5.4, 19, 27.5, 7, 10.8, 1.2],
        [4.6, 20.5, 30.5, -4, 11, -0.8],
        [13.8, 19, 27.5, -15, 10.8, -1.8],
      ];
      return (
        <>
          {thumb(50, 25, 8, 12.6, -2.8)}
          {palm}
          {specs.map(([x, y0, len, tilt, w, bend], i) => finger(x, y0, len, `f${i}`, tilt, w, bend))}
          {palmCrease}
          <path d="M11 4.5 Q6.5 9.5 8.5 15" stroke={skinShade} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </>
      );
    }
    case 'relaxed': {
      // Loose everyday resting hand: fingers gathered & gently curled, thumb resting comfortably alongside.
      const specs: [number, number, number, number, number, number][] = [
        [-13, 14.5, 15, 5, 10.4, 2.2],
        [-4.6, 18.2, 20.5, 1, 10.8, 1.8],
        [4, 19.4, 23, -2, 11, 1.4],
        [12.2, 18, 20.5, -5, 10.8, 1],
      ];
      return (
        <>
          {thumb(31, 21.5, 8.5, 12.2, -3)}
          {palm}
          {specs.map(([x, y0, len, tilt, w, bend], i) => finger(x, y0, len, `f${i}`, tilt, w, bend))}
          {[-8.8, -0.3, 8.2].map((x, i) => (
            <path key={`g${i}`} d={`M${x} 21 Q${x + 0.8} 29 ${x + 1} ${[33, 38, 36][i]}`} stroke={skinShade} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          ))}
          <path d="M12.5 9.5 Q9.5 15 11.5 20.5" stroke={skinShade} strokeWidth={2.1} fill="none" strokeLinecap="round" />
          <path d="M-7.5 13 Q1.5 17.5 10 13" stroke={skinShade} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        </>
      );
    }
    case 'curl': {
      // Half-curled / hooking fingers (beckon pull-in, cupped ear): visibly hooked forward over the knuckles with a bold crease.
      const pads: [number, number, number, number, number, number][] = [
        [-13.8, 14.5, 14.5, 9, 10.4, 2.6],
        [-5, 18, 18.5, 3, 10.8, 1.6],
        [4.2, 19, 20, -3, 11, -1.2],
        [13, 18, 18.5, -9, 10.8, -2.6],
      ];
      return (
        <>
          {thumb(38, 20, 8.5, 12.2, -5.2)}
          {palm}
          {pads.map(([x, y0, len, tilt, w, bend], i) => finger(x, y0, len, `c${i}`, tilt, w, bend))}
          <path d="M-13 24 Q1 30.5 14 23.5" stroke={skinShade} strokeWidth={3} fill="none" strokeLinecap="round" />
          {[-9, -0.4, 8.6].map((x, i) => (
            <path key={`g${i}`} d={`M${x} 21.5 V${[33, 38, 35][i]}`} stroke={skinShade} strokeWidth={2.3} strokeLinecap="round" />
          ))}
        </>
      );
    }
    case 'flat': {
      // Four chunky rounded fingers pressed neatly together, preserving staggered scalloped tips.
      const specs: [number, number, number, number][] = [
        [-12.8, 15, 19.5, 10.4],
        [-4.4, 18, 25.5, 11],
        [4.2, 19.2, 28, 11.2],
        [12.4, 18, 25.5, 11],
      ];
      return (
        <>
          {thumb(17, 21.5, 9, 12, -2.4)}
          {palm}
          {specs.map(([x, y0, len, w], i) => finger(x, y0, len, `f${i}`, [2, 0, 0, -2][i], w, [1, 0.4, -0.4, -1][i]))}
          {[-8.6, -0.1, 8.3].map((x, i) => (
            <path key={`g${i}`} d={`M${x} 21 V${[37, 45, 42][i]}`} stroke={skinShade} strokeWidth={2.2} strokeLinecap="round" />
          ))}
          <path d="M13 10 Q11 18 14 26" stroke={skinShade} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </>
      );
    }
    case 'fist':
      return (
        <>
          {fistCore}
          {tuckedThumb}
        </>
      );
    case 'point':
      return (
        <>
          <path d="M-13 -4 Q-13 -10 0 -10 Q13 -10 13 -4 Q18 4 18.5 16 Q18.5 24 10 24 L-11 23.5 Q-18.5 22.5 -18.5 15 Q-18 3 -13 -4 Z" fill={skin} />
          {[
            [-12.6, 20.5, 13.5],
            [-4.6, 21.8, 15],
            [3.4, 21.5, 15],
          ].map(([x, cy, h], i) => (
            <rect key={`k${i}`} x={x - 5} y={cy - h / 2} width={10} height={h} rx={5} fill={skin} />
          ))}
          {[-8.6, -0.6].map((x, i) => (
            <path key={`c${i}`} d={`M${x} 14.5 V26`} stroke={skinShade} strokeWidth={2.3} strokeLinecap="round" />
          ))}
          {finger(12.2, 18.5, 38, 'i', -2.5, 12.6, -1.1)}
          {tuckedThumb}
        </>
      );
    case 'thumb':
      // Modeled on the avatar's own raised thumbs-up art: smooth outer palm rising into a chunky upright thumb,
      // with four plump curled fingers stacked neatly along the inner (−x) edge.
      return (
        <>
          <path d="M-12 -6 Q-12 -11 0 -11 Q12 -11 14 -3 Q18 8 18 22 Q18 30 8 31 L-12 31 Q-18 30 -18 20 Q-17 6 -12 -6 Z" fill={skin} />
          {thumb(14, 34, 18, 13.6, -2.2)}
          {[
            [4.5, 23, 9.2],
            [12.5, 26.5, 9.6],
            [20.5, 27.5, 9.8],
            [28.5, 25, 9.6],
          ].map(([cy, w, h], i) => (
            <rect key={`f${i}`} x={-25 + (27.5 - w) * 0.35} y={cy - h / 2} width={w} height={h} rx={h / 2} fill={skin} />
          ))}
          {[8.5, 16.5, 24.5].map((y, i) => (
            <path key={`c${i}`} d={`M-23 ${y} Q-13 ${y + 1.4} -5 ${y}`} stroke={skinShade} strokeWidth={2.3} fill="none" strokeLinecap="round" />
          ))}
          <path d="M5 18 Q1 24 3 30" stroke={skinShade} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </>
      );
    case 'shaka':
      // Hang loose: chunky curved thumb and pinky flaring out-and-up to opposite sides, compact curled middle fingers.
      return (
        <>
          {finger(-12.5, 16, 27, 'p', 62, 11.4, -3)}
          {thumb(62, 30, 8.5, 12.8, -3.2)}
          <path d="M-13 -4 Q-13 -10 0 -10 Q13 -10 13 -4 Q17.5 4 17.5 16 Q17.5 23 10 24 L-10 23.5 Q-17.5 22.5 -17.5 15 Q-17 3 -13 -4 Z" fill={skin} />
          {[
            [-6, 20.5, 14],
            [1.8, 22, 15.5],
            [9.6, 20.5, 14],
          ].map(([x, cy, h], i) => (
            <rect key={`k${i}`} x={x - 5} y={cy - h / 2} width={10} height={h} rx={5} fill={skin} />
          ))}
          {[-2.1, 5.7].map((x, i) => (
            <path key={`c${i}`} d={`M${x} 14.5 V26`} stroke={skinShade} strokeWidth={2.3} strokeLinecap="round" />
          ))}
          <path d="M-8 14 Q2 17 11 13.5" stroke={skinShade} strokeWidth={2.3} fill="none" strokeLinecap="round" />
        </>
      );
    case 'heart':
      // Half a heart, on the side towards the other hand (−x): the fingers rise and curl over into the top of the
      // heart, the thumb points down and in to its tip — two hands side by side make the whole heart.
      return (
        <>
          <path d="M-13 -6 Q-13 -11 0 -11 Q13 -11 15 -2 Q18 10 16.5 24 Q14.5 32 4 32 L-14 31 Q-19 28 -18 14 Q-17 2 -13 -6 Z" fill={skin} />
          <path d="M-5 21 C-3 66 -26 84 -35 52" stroke={skin} strokeWidth={19} fill="none" strokeLinecap="round" />
          <path d="M-14 2 Q-27 -8 -35 -24" stroke={skin} strokeWidth={14.5} fill="none" strokeLinecap="round" />
          <path d="M-11 26 Q-12 46 -22 52" stroke={skinShade} strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <path d="M-11 8 Q-4 13 -3 22" stroke={skinShade} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </>
      );
    case 'ok': {
      // Three chunky raised fingers in natural length order + a generous open loop formed by curved index & thumb.
      const raised: [number, number, number, number, number, number][] = [
        [-14.8, 15, 20.5, 22, 10.5, 1.8],
        [-6.2, 19, 27, 9, 10.8, 1.2],
        [2.8, 20, 28.5, -3, 11, -0.6],
      ];
      return (
        <>
          {palm}
          {raised.map(([x, y0, len, tilt, w, bend], i) => finger(x, y0, len, `f${i}`, tilt, w, bend))}
          <path d="M10.5 19 C10.5 38.5 30 40 30 26 C30 13.5 19 10 12.5 8" stroke={skin} strokeWidth={8.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M25.5 26.5 Q28 28 30.2 26" stroke={skinShade} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <path d="M-8 12 Q0 16 7 12" stroke={skinShade} strokeWidth={2.3} fill="none" strokeLinecap="round" />
        </>
      );
    }
    case 'glove': {
      // A keeper's glove, open and spread: thick padded fingers in natural length order, lime pads over blue backhand.
      const gFingers: [number, number, number, number, number][] = [
        [-17.8, 22, 20.5, 16, 13],
        [-6.2, 25, 26.5, 5.5, 13.4],
        [6.2, 26, 28, -5.5, 13.4],
        [17.4, 24.5, 25, -15, 13.2],
      ];
      // Worn, not held: a blue cuff runs back over the wrist and the end of the forearm under a white strap, and the
      // whole glove is only a little bigger than the bare hand.
      return (
        <g transform="scale(0.86)">
          <path d="M-17 -30 L17 -30 L21 2 L-21 2 Z" fill={GLOVE_BLUE_DARK} />
          <g transform="translate(16 10) rotate(-48)">
            <path d="M-2 -2 Q-3 13 -1 25" stroke={GLOVE_LIME} strokeWidth={15.2} strokeLinecap="round" fill="none" />
          </g>
          <rect x={-23} y={-6} width={46} height={42} rx={15} fill={GLOVE_BLUE} />
          {gFingers.map(([x, y0, len, tilt, w], i) => (
            <g key={`gf${i}`} transform={`translate(${x} ${y0}) rotate(${tilt})`}>
              <path d={`M0 0 Q${i < 2 ? 1.2 : -1.2} ${(len * 0.55).toFixed(1)} 0 ${len}`} stroke={GLOVE_LIME} strokeWidth={w} strokeLinecap="round" fill="none" />
            </g>
          ))}
          <rect x={-21} y={-16} width={42} height={10} rx={4} fill={GLOVE_STRAP} />
          <path d="M-13 16 Q0 22 13 16" stroke={GLOVE_BLUE_DARK} strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      );
    }
    case 'flag':
      // A fist round the offside flag's pole: the pole runs on past the knuckles, the checked flag at its end.
      return (
        <>
          <rect x={-5} y={-40} width={10} height={280} rx={5} fill="#1F2733" />
          <g transform="translate(5 150)">
            {[0, 1, 2, 3].map((col) =>
              [0, 1, 2].map((row) => <rect key={`${col}${row}`} x={col * 32} y={row * 28} width={32} height={28} fill={(col + row) % 2 ? '#FFE500' : '#FF3B3B'} />),
            )}
          </g>
          {fistCore}
          {tuckedThumb}
        </>
      );
    case 'phone':
      // Phone sign: wide chunky thumb (to the ear) and pinky (to the mouth) curving subtly inward like a handset.
      return (
        <>
          {finger(-12, 16.5, 27.5, 'p', 76, 11.4, 4.4)}
          {thumb(82, 31, 8, 12.8, -4.4)}
          <path d="M-13 -4 Q-13 -10 0 -10 Q13 -10 13 -4 Q17.5 4 17.5 16 Q17.5 23 10 24 L-10 23.5 Q-17.5 22.5 -17.5 15 Q-17 3 -13 -4 Z" fill={skin} />
          {[
            [-6, 20.5, 14],
            [1.8, 22, 15.5],
            [9.6, 20.5, 14],
          ].map(([x, cy, h], i) => (
            <rect key={`k${i}`} x={x - 5} y={cy - h / 2} width={10} height={h} rx={5} fill={skin} />
          ))}
          {[-2.1, 5.7].map((x, i) => (
            <path key={`c${i}`} d={`M${x} 14.5 V26`} stroke={skinShade} strokeWidth={2.3} strokeLinecap="round" />
          ))}
          <path d="M-8 14 Q2 17 11 13.5" stroke={skinShade} strokeWidth={2.3} fill="none" strokeLinecap="round" />
        </>
      );
    case 'cornerflag':
      // A fist round a short corner flag: a white pole with red bands, a plain yellow flag at its top.
      return (
        <>
          <rect x={-5} y={-20} width={10} height={160} rx={5} fill="#F4F6F8" />
          {[0, 1].map((i) => <rect key={i} x={-5} y={34 + i * 40} width={10} height={16} fill="#E5484D" />)}
          <path d="M5 92 L70 108 L5 140Z" fill="#FFD400" stroke="#C99A00" strokeWidth={3} strokeLinejoin="round" />
          {fistCore}
          {tuckedThumb}
        </>
      );
    case 'grip':
      // The glove closed round the ball: thick lime fingers curled over its top with subtle finger creases.
      return (
        <>
          <rect x={-23} y={-6} width={46} height={42} rx={15} fill={GLOVE_BLUE} />
          <path d="M-19 31 Q0 57 19 31" stroke={GLOVE_LIME} strokeWidth={19} fill="none" strokeLinecap="round" />
          {[-9, 0, 9].map((x, i) => (
            <path key={`gc${i}`} d={`M${x} 33 V${i === 1 ? 45 : 43}`} stroke={GLOVE_LIME_DARK} strokeWidth={2.4} strokeLinecap="round" />
          ))}
          <g transform="translate(17 9) rotate(-74)">
            <path d="M-2 -2 Q2 10 1 22" stroke={GLOVE_LIME} strokeWidth={15} strokeLinecap="round" fill="none" />
          </g>
          <rect x={-23} y={-10} width={46} height={11} rx={4} fill={GLOVE_STRAP} />
        </>
      );
  }
}

/** A jersey's sleeve colour and its cuff band (if it has one), sampled from the art along the sleeve to the cuff. */
type SleeveColors = { main: string; trim: string | null };
const sleeveColors = new Map<string, SleeveColors | 'loading'>();
const sleeveListeners = new Set<() => void>();

function sampleSleeve(url: string) {
  if (sleeveColors.has(url) || typeof window === 'undefined') return;
  sleeveColors.set(url, 'loading');
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);
    // From inside the left sleeve out to its cuff: the main colour part-way, the last opaque colour is the cuff.
    // (Measured on the 354 px wide jerseys; the collection's are drawn at 2×.)
    if (!img.naturalWidth) return;
    const k = img.naturalWidth / 354;
    const hex = (d: Uint8ClampedArray) => `#${[d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    const opaque: Uint8ClampedArray[] = [];
    for (let i = 0; i <= 20; i += 1) {
      const d = ctx.getImageData(Math.round((60 - 2.6 * i) * k), Math.round((60 + 4 * i) * k), 1, 1).data;
      if (d[3] > 200) opaque.push(d);
    }
    if (!opaque.length) return;
    const main = opaque[Math.min(opaque.length - 1, 8)];
    const end = opaque[opaque.length - 1];
    const differs = Math.abs(main[0] - end[0]) + Math.abs(main[1] - end[1]) + Math.abs(main[2] - end[2]) > 90;
    sleeveColors.set(url, { main: hex(main), trim: differs ? hex(end) : null });
    sleeveListeners.forEach((l) => l());
  };
  img.src = url;
}

function useSleeveColors(url: string | null): SleeveColors | null {
  return useSyncExternalStore(
    (listener) => {
      sleeveListeners.add(listener);
      if (url) sampleSleeve(url);
      return () => sleeveListeners.delete(listener);
    },
    () => {
      const c = url ? sleeveColors.get(url) : undefined;
      return c && c !== 'loading' ? c : null;
    },
    () => null,
  );
}

/** Upper-arm thickness (round at the elbow) and tapered wrist radius so bent wrists stay clean. */
const ARM_W = 46;
const WRIST_R = 17;
/**
 * The sleeve is cloth, not a part: its top stays sewn to the shirt's armhole (where the art's own sleeve is cut away, from
 * the shoulder seam to the armpit) and only its hem goes with the arm, so it stretches and folds as the arm moves. It is
 * drawn behind the shirt, so the armhole's edge is the seam it comes out of and the shirt's pattern is never covered.
 */
const SLEEVE = { hem: 66, half: 30, cuff: 11, lift: 8 };
/**
 * Below this (the arm under shoulder height) the upper arm out of the sleeve and the cuff are drawn again in front of the
 * shirt, so a hanging arm sits over the shirt's side instead of half behind it; raised higher, they stay behind (the arms
 * go up behind the head). At this angle the arm is clear of the shirt and the head, so the switch never shows.
 */
const FRONT_UPPER_MAX = 120;
/** The shirt's shoulder line as it reaches the armhole, heading out from the neck (slightly down). */
const SHOULDER_SLOPE = { L: [-0.91, 0.42] as Pt, R: [0.91, 0.42] as Pt };
const SEAM = {
  L: { top: jerseyAt(SLEEVE_CUT.L[0]), pit: jerseyAt(SLEEVE_CUT.L[1]) },
  R: { top: jerseyAt(SLEEVE_CUT.R[0]), pit: jerseyAt(SLEEVE_CUT.R[1]) },
};

/** Where the lines a + t·da and b − k·db meet, if ahead of both points (t, k > 0). */
function meet(a: Pt, da: Pt, b: Pt, db: Pt): Pt | null {
  const det = da[0] * db[1] - da[1] * db[0];
  if (Math.abs(det) < 1e-3) return null;
  const t = ((b[0] - a[0]) * db[1] - (b[1] - a[1]) * db[0]) / det;
  const k = ((b[0] - a[0]) * da[1] - (b[1] - a[1]) * da[0]) / det;
  return t > 0 && k > 0 ? [a[0] + da[0] * t, a[1] + da[1] * t] : null;
}

/** The upper arm from just inside the sleeve's hem to the elbow, its end rounded like the forearm's top. */
function upperArmBelow(c: Pt, u: Pt, n: Pt, elbow: Pt): string {
  const h = ARM_W / 2;
  const at = (p: Pt, k: number, back = 0): Pt => [p[0] + n[0] * k - u[0] * back, p[1] + n[1] * k - u[1] * back];
  const a = at(c, h, 4);
  const b = at(c, -h, 4);
  const ea = at(elbow, h);
  const eb = at(elbow, -h);
  const flip = n[0] * u[1] - n[1] * u[0] > 0 ? 1 : 0;
  return `M${fmt(a)} L${fmt(ea)} A${h} ${h} 0 0 ${flip} ${fmt(eb)} L${fmt(b)} Z`;
}

/** The sleeve and its cuff band for an upper arm pointing `upper` degrees (see armJoints), in the upper body's units. */
export function sleeveShape(side: 'L' | 'R', upper: number): { sleeve: string; cuff: string; arm: string } {
  const [jx, jy] = ARM.shoulder[side];
  const r = (upper * Math.PI) / 180;
  const u: Pt = [Math.sin(r), Math.cos(r)];
  const n: Pt = [Math.cos(r), -Math.sin(r)];
  // Raised overhead, a short sleeve rides up and bunches at the shoulder instead of stretching into a tube.
  const reach = SLEEVE.hem - 24 * Math.min(1, Math.max(0, (Math.abs(upper) - 110) / 70));
  const c: Pt = [jx + u[0] * reach, jy + u[1] * reach];
  const p1: Pt = [c[0] + n[0] * SLEEVE.half, c[1] + n[1] * SLEEVE.half];
  const p2: Pt = [c[0] - n[0] * SLEEVE.half, c[1] - n[1] * SLEEVE.half];
  // A little above the seam's top: behind the shirt it is hidden, and it meets the shirt's own shoulder line.
  const top: Pt = [SEAM[side].top[0], SEAM[side].top[1] - SLEEVE.lift];
  const { pit } = SEAM[side];
  const inward = side === 'L' ? 1 : -1;
  // The same hem corner always joins the shoulder seam (the arm's top side: outward when it hangs, upward when it is out,
  // toward the head when it is up), so the cloth never flips over mid-swing.
  const [pa, pb] = side === 'R' ? [p1, p2] : [p2, p1];
  // Over the shoulder the cloth leaves along the shirt's shoulder line and turns down (or up) the arm; when those never
  // meet ahead (the arm across the body), it runs straight.
  // Where the arm runs almost along the shoulder line (about 65° out) the two lines meet far away: the bend is kept
  // within the sleeve's own length, so the cloth never shoots out into a spike.
  const slope = SHOULDER_SLOPE[side];
  const span = Math.hypot(pa[0] - top[0], pa[1] - top[1]);
  const corner = meet(top, slope, pa, u) ?? meet(top, slope, pa, [-u[0], -u[1]]);
  const along = corner ? (corner[0] - top[0]) * slope[0] + (corner[1] - top[1]) * slope[1] : span * 0.5;
  const reachOut = Math.min(Math.max(along, 0), span * 0.6);
  const round: Pt = [top[0] + slope[0] * reachOut, top[1] + slope[1] * reachOut];
  const under: Pt = [(pb[0] + pit[0]) / 2 + (jx - (pb[0] + pit[0]) / 2) * 0.12, (pb[1] + pit[1]) / 2 + (jy - (pb[1] + pit[1]) / 2) * 0.12];
  const hem: Pt = [c[0] + u[0] * 6, c[1] + u[1] * 6];
  const band = (q: Pt): Pt => [q[0] - u[0] * SLEEVE.cuff, q[1] - u[1] * SLEEVE.cuff];
  const qa = band(pa);
  const qb = band(pb);
  const bandMid: Pt = [c[0] - u[0] * (SLEEVE.cuff - 6), c[1] - u[1] * (SLEEVE.cuff - 6)];
  return {
    // Closed a little inside the armhole, under the shirt, so its edge never shows the background through.
    sleeve: `M${fmt(top)} Q${fmt(round)} ${fmt(pa)} Q${fmt(hem)} ${fmt(pb)} Q${fmt(under)} ${fmt(pit)} L${fmt([pit[0] + inward * 10, pit[1]])} L${fmt([top[0] + inward * 10, top[1] + SLEEVE.lift])} Z`,
    cuff: `M${fmt(qa)} L${fmt(pa)} Q${fmt(hem)} ${fmt(pb)} L${fmt(qb)} Q${fmt(bandMid)} ${fmt(qa)} Z`,
    arm: upperArmBelow(c, u, n, [jx + u[0] * ARM.upper, jy + u[1] * ARM.upper]),
  };
}

const FOREARM_PATH = `M-${ARM_W / 2} 0.9 A${ARM_W / 2} ${ARM_W / 2} 0 1 1 ${ARM_W / 2} 0.9 L${WRIST_R} ${(ARM.fore + 0.7).toFixed(1)} A${WRIST_R} ${WRIST_R} 0 0 1 -${WRIST_R} ${(ARM.fore + 0.7).toFixed(1)} Z`;

type ArmLayerProps = { colors: FullBodyColors; els: FullBodyEls; jerseyUrl: string | null; auto?: boolean };
const armSlot = (els: FullBodyEls, side: 'L' | 'R') => (els.arms[side] ??= { upper: null, fore: null, hand: null, shapes: {} });
const ARM_SVG_CLASS = 'pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible';

/**
 * Behind the shirt: each upper arm and its sleeve (the jersey's sleeve colour and cuff band, sampled from its art),
 * reshaped every frame by applyFullBodyPose.
 */
export const MovingArmsBack = memo(function MovingArmsBack({ colors, els, jerseyUrl, auto = false }: ArmLayerProps) {
  const sleeve = useSleeveColors(jerseyUrl);
  const cloth = sleeve?.main ?? colors.shorts;
  return (
    <svg
      ref={(el) => {
        if (auto) (els.armLayers ??= [])[0] = el;
      }}
      className={ARM_SVG_CLASS}
      style={{ aspectRatio: '496 / 543', display: auto ? 'none' : undefined }}
      viewBox="0 0 496 543"
      aria-hidden
    >
      {(['L', 'R'] as const).map((side) => (
        <g key={side}>
          <g ref={(el) => void (armSlot(els, side).upper = el)}>
            <rect x={-ARM_W / 2} y={0} width={ARM_W} height={ARM.upper + ARM_W / 2} rx={ARM_W / 2} fill={colors.skin} />
          </g>
          <path ref={(el) => void (armSlot(els, side).sleeve = el)} d={sleeveShape(side, els.lastArms?.[side].upper ?? 0).sleeve} fill={cloth} />
          {sleeve?.trim && <path ref={(el) => void (armSlot(els, side).cuff = el)} d={sleeveShape(side, els.lastArms?.[side].upper ?? 0).cuff} fill={sleeve.trim} />}
        </g>
      ))}
    </svg>
  );
});

/** In front of the shirt: the forearms and hands, so a hand can come across the body (and, arm lowered, the upper arm out of the sleeve). */
// Memoised: dozens of hand shapes, and a parent (a card in a search screen) can re-render several times a second.
export const MovingArmsFront = memo(function MovingArmsFront({ colors, els, jerseyUrl, auto = false }: ArmLayerProps) {
  const sleeve = useSleeveColors(jerseyUrl);
  return (
    <svg
      ref={(el) => {
        if (auto) (els.armLayers ??= [])[1] = el;
      }}
      className={ARM_SVG_CLASS}
      style={{ aspectRatio: '496 / 543', display: auto ? 'none' : undefined }}
      viewBox="0 0 496 543"
      aria-hidden
    >
      {(['L', 'R'] as const).map((side) => (
        <g key={side}>
          <g ref={(el) => void (armSlot(els, side).front = el)} display={Math.abs(els.lastArms?.[side].upper ?? 0) <= FRONT_UPPER_MAX ? 'inline' : 'none'}>
            <path ref={(el) => void (armSlot(els, side).frontArm = el)} d={sleeveShape(side, els.lastArms?.[side].upper ?? 0).arm} fill={colors.skin} />
            {/* The hem band (trim, or the sleeve's own colour when it has none), so the arm leaves the sleeve over the shirt. */}
            <path ref={(el) => void (armSlot(els, side).frontCuff = el)} d={sleeveShape(side, els.lastArms?.[side].upper ?? 0).cuff} fill={sleeve?.trim ?? sleeve?.main ?? colors.shorts} />
          </g>
          <g ref={(el) => void (armSlot(els, side).fore = el)}>
            <path d={FOREARM_PATH} fill={colors.skin} />
          </g>
          <g ref={(el) => void (armSlot(els, side).hand = el)}>
            {HAND_SHAPES.map((shape) => (
              <g key={shape} display="none" ref={(el) => void (armSlot(els, side).shapes[shape] = el)}>
                <HandShapeArt shape={shape} skin={colors.skin} skinShade={colors.skinShade} />
              </g>
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
});

const UpperArt = memo(function UpperArt({ customization }: { customization: AvatarCustomization }) {
  return <AvatarPreview customization={customization} width="100%" />;
});

export function AvatarFullBody({
  customization,
  seed = 0,
  pose = STAND,
  onEls,
  className,
  style,
  upperOverlay,
  bootColors,
  muddy = false,
  upperUnderlay,
  shinPads = false,
  gloves = false,
  movingArms = false,
  kit,
}: {
  customization: AvatarCustomization | null;
  /** Picks the boots. */
  seed?: number;
  /** A static pose (animated callers pose the figure through `onEls` instead). */
  pose?: FullBodyPose;
  /** The figure's posable parts, for per-frame animation. */
  onEls?: (els: FullBodyEls) => void;
  className?: string;
  style?: CSSProperties;
  /** Drawn over the upper body and moving with it (card glows on the arms and hands). */
  upperOverlay?: ReactNode;
  /** A boot in other colours (Golden Boot: the golden boot on his left foot). */
  bootColors?: Partial<Record<'L' | 'R', Partial<FullBodyColors>>>;
  /** Muddy Pitch: mud-brown boots and mud on the socks. */
  muddy?: boolean;
  /** Shin Pads: a pad strapped on the front of each shin. */
  shinPads?: boolean;
  /** Goalkeeper gloves on both hands. */
  gloves?: boolean;
  /** Arms that move (posed through the pose's `arms`) instead of the art's raised ones; 'auto': only while the pose has
   * arms (the art's own arms the rest of the time). */
  movingArms?: boolean | 'auto';
  /** Drawn behind the upper body and moving with it (a card held in the hand, gripped by the fingers). */
  upperUnderlay?: ReactNode;
  /** The lower body's colours from elsewhere (a profile card's equipped shorts, socks and boots); keep it memoised. */
  kit?: Partial<FullBodyColors>;
}) {
  // By value: callers often rebuild the same look every render, and the colours, legs and art below key on it.
  // An explicitly empty slot (`hair: undefined`) is not the same look as a missing one (the default): kept in the key.
  const lookKey = customization ? JSON.stringify(customization, (_, v: unknown) => (v === undefined ? '\u0000undefined' : v)) : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const look = useMemo(() => customization ?? FALLBACK, [lookKey]);
  // The same defaults AvatarPreview fills in (e.g. the default jersey), so the shorts match what is drawn.
  const resolved = useMemo(() => resolveAvatarCustomization(look), [look]);
  const jerseyUrl = getAvatarPart(resolved.jersey)?.asset ?? null;
  const colors = useMemo(() => {
    const base = { ...fullBodyColors(resolved, seed), ...kit };
    if (!muddy) return base;
    return {
      ...base,
      ...MUD_BOOTS,
      laces: base.laces && MUD_BOOTS.laces!,
      bootFade: undefined,
      bootCollar: undefined,
      bootHeel: base.bootHeel && MUD,
      bootToe: base.bootToe && MUD,
      tongue: base.tongue && MUD,
      socks: mixHex(base.socks, MUD, 0.45),
      sockShade: mixHex(base.sockShade, MUD, 0.55),
      sockBand: mixHex(base.sockBand, MUD, 0.35),
    };
  }, [resolved, seed, muddy, kit]);
  const colorsL = useMemo(() => ({ ...colors, ...bootColors?.L }), [colors, bootColors?.L]);
  const colorsR = useMemo(() => ({ ...colors, ...bootColors?.R }), [colors, bootColors?.R]);
  const [els] = useState<FullBodyEls>(() => ({ upper: null, legs: null, joints: {}, shorts: null, folds: null, arms: {} }));
  useLayoutEffect(() => {
    applyFullBodyPose(els, pose);
  }, [els, pose]);
  useLayoutEffect(() => {
    onEls?.(els);
  }, [els, onEls]);

  return (
    <div className={className} style={{ position: 'relative', aspectRatio: `${FULL_W} / ${FULL_H}`, ...style }}>
      <svg className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${FULL_W} ${FULL_H}`} aria-hidden>
        <g ref={(el) => keepLegs(els, el)}>
          <Leg x={HIP_X.L} c={colorsL} side="L" els={els} pad={shinPads} />
          <Leg x={HIP_X.R} c={colorsR} side="R" els={els} pad={shinPads} />
          <path ref={(el) => keepShorts(els, el, 'shorts')} fill={colors.shorts} />
          <path ref={(el) => keepShorts(els, el, 'folds')} fill={colors.shortsShade} />
        </g>
      </svg>
      <div
        ref={(el) => keepUpper(els, el)}
        className="absolute inset-x-0 top-0"
        style={{ transformOrigin: `50% ${((HIP_Y / UPPER_H) * 100).toFixed(1)}%` }}
      >
        {upperUnderlay}
        {movingArms && <MovingArmsBack colors={colors} els={els} jerseyUrl={jerseyUrl} auto={movingArms === 'auto'} />}
        <div
          ref={(el) => {
            if (movingArms === 'auto') keepArt(els, el);
          }}
          className="relative"
          style={{ clipPath: hemClip(resolved.jersey, movingArms === true) }}
          data-clip-art={hemClip(resolved.jersey, false)}
          data-clip-arms={hemClip(resolved.jersey, true)}
        >
          <UpperArt customization={look} />
        </div>
        {movingArms && <MovingArmsFront colors={colors} els={els} jerseyUrl={jerseyUrl} auto={movingArms === 'auto'} />}
        {gloves && (
          <div className="pointer-events-none absolute inset-x-0 top-0" style={{ aspectRatio: '496 / 543' }}>
            <KeeperGloves customization={customization} />
          </div>
        )}
        {upperOverlay}
      </div>
    </div>
  );
}

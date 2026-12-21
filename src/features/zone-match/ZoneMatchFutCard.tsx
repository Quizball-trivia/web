'use client';

/**
 * A FIFA Ultimate Team–style player card for a seat, on its tier's own card design (the rank frame art the match HUD
 * and the profile use, coloured by the tier's accent) with a soft sheen and a 3D tilt that follow the pointer (a
 * gentle sway on touch), the seat's RP and tier,
 * the player's own avatar art as a paper cut-out (AvatarPreview), and the three PlayStyle slots down the
 * side, FUT-style. Picking a playstyle lands it on its slot with a burst; the card answers with a shine sweep, a
 * little spin and a reaction from the player.
 */

import { BALL_R, PORTRAIT_POSE } from '@/features/card-animations/moves';
import { ballImage, portraitBall } from './zoneMatch.ballSkin';
import { SEASON_3_ENABLED } from '@/lib/config';
import { FormPills, type FormResult } from '@/features/flair/FormPills';
import { BadgeMedal } from '@/features/flair/BadgeMedal';
import { MATCH_FOOTER } from '@/features/flair/playerLayout';
import { FlairFrame } from '@/features/flair/FlairFrame';
import { PlayerTitle } from '@/features/flair/PlayerTitle';
import { useFlairCopy } from '@/features/flair/copy';
import { badgeView, titleView } from '@/features/flair/display';
import { useFrameResolver } from '@/features/flair/useCardFrame';
import type { Flair } from '@/features/flair/api';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { AvatarFullBody, KeeperGloves, applyFullBodyPose, type FullBodyEls } from './AvatarFullBody';
import { celebratePose, crouchPose, divePose, idlePose, keeperSetPose, mixPose, stepOverPose, strikePose } from './zoneMatch.fullBody';
import type { AvatarCustomization } from '@/types/game';
import { tierFromRp } from '@/utils/rankedTier';
import { getTierAccent, getTierFrameSrc, getTierVisual } from '@/utils/tierVisuals';
import { cn } from '@/lib/utils';
import { DECK_SIZE, type CardId, type CardType } from './zoneMatch.cards';
import { CARD_TYPE_THEME, PlaystyleBadge } from './ZoneMatchCardFace';
import {
  ARMBAND,
  ArmbandArt,
  BallArt,
  CARD_REACTION_S,
  CardReactionFx,
  DISCARD_S,
  BUS,
  BusArt,
  FLAG,
  FlagShape,
  GOLD_BOOTS,
  MATES,
  ScarfArt,
  ShinPadShape,
  HeldYellowCard,
  PUDDLE,
  REACTION_BALL_R,
  SECOND_BALL_REST,
  YELLOW,
  YellowCardShape,
  cardMotion,
  discardBody,
  discardSprite,
  seatedPose,
  type Discard,
  type ReactionBall,
  type ReactionFrame,
} from './ZoneMatchFutReactions';
import { CardArt } from './ZoneMatchCardFace';
import { FULL_H, FULL_W } from './zoneMatch.fullBody';
import { DUET_MOVE_S, duetMoveFrame, type DuetMove } from './zoneMatch.duetMoves';
import { fill } from './zoneMatch.copy';
import { useLocale } from '@/contexts/LocaleContext';
import { getClub } from '@/lib/clubs';
import { useZoneCopy } from './useZoneCopy';
import type { Celebration } from './zoneMatch.celebrations';


const poppins = { fontFamily: "'Poppins', sans-serif" } as const;

const HEX = 'polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0% 50%)';

/** The tier frame art's proportions (public/assets/ranks/*_frame.png, 200×321). */
export const FRAME_ASPECT = 321 / 200;
export const hasCardStats = (seat: FutSeat) => seat.rankPoints != null || !!seat.form?.length;
export const cardStatsHeight = (width: number) => Math.round(width * 0.25);

// Keep the crest inside the shoulder of every shield.
const CORNER_X = 0.205;
const CORNER_Y = 0.153;
/** Light text on every tier frame: the frames run from pale cream to near black, so a soft dark shadow carries it. */
const CARD_TEXT = '#FFFFFF';
const CARD_TEXT_SHADOW = '0 1px 2px rgba(0,0,0,0.55), 0 0 6px rgba(0,0,0,0.25)';

/** The seat's tier card: its frame art (the same design as the match HUD and the profile) and its accent colour. */
function tierLook(rankPoints: number | null) {
  const tier = tierFromRp(rankPoints ?? 0);
  return { tier, frame: getTierFrameSrc(tier), accent: getTierAccent(tier) };
}

export { FormPills, type FormResult } from '@/features/flair/FormPills';

export interface FutSeat {
  name: string;
  avatarCustomization: AvatarCustomization | null;
  rankPoints: number | null;
  /** The last Quiz Match results, oldest first (up to 3). */
  form?: FormResult[];
  /** The favourite club: its crest goes top right on the card. */
  clubId?: string | null;
  /** Season 3: frame + stamp, earned title, pin 1 (undefined: this surface has none). */
  flair?: Flair | null;
  ballId?: string | null;
}

/** A landing burst on a slot. */
export interface SlotBurst {
  slot: number;
  key: number;
  type: CardType;
}

/**
 * What the card does when a playstyle lands: that card's own reaction (ZoneMatchFutReactions), then — when it was
 * the last one — a jump-spin with confetti for the full loadout. Without a card, the type's general move.
 */
export interface FutReaction {
  kind: CardType | 'complete';
  key: number;
  /** Which way a dive goes. */
  seed: number;
  card?: CardId;
  /** The loadout is full: the celebration follows the card's reaction. */
  complete?: boolean;
  /** A showdown duet's move instead of a card reaction (zoneMatch.duetMoves). */
  move?: DuetMove;
  /** The card reaction's ball only from / until these times (s): a duet's prop carries it outside them. */
  ballFrom?: number;
  ballUntil?: number;
  ball2From?: number;
  /** The duet move's ball is the golden one. */
  goldBall?: boolean;
  /** Played in a duet: the real opponent is on the other card, so no see-through one on this. */
  duet?: boolean;
  /** A goal celebration instead (the full-time winner's: zoneMatch.celebrations). */
  celebration?: Celebration;
}

export function reactionFor(type: CardType | 'complete', key: number, seed = 0, card?: CardId, complete = false): FutReaction {
  return { kind: type, key, seed, card, complete };
}

/** When the full-loadout celebration starts, and how long a reaction lasts in all (s). */
const celebrationAt = (r: FutReaction) => (r.card ? CARD_REACTION_S[r.card] : 0);
const reactionLength = (r: FutReaction) => (r.celebration ? r.celebration.length : r.move ? DUET_MOVE_S[r.move] : r.card ? CARD_REACTION_S[r.card] + (r.complete ? REACTION_S.complete : 0) : REACTION_S[r.kind]);

const CELEBRATION_LIFT = 0.35;

const CONFETTI_COLORS = ['#FFE500', '#1CB0F6', '#FF4B4B', '#58CC02', '#FFFFFF', '#FF9600'];
/** How long each reaction plays (s). */
const REACTION_S: Record<FutReaction['kind'], number> = { boost: 1.5, defense: 1.6, tactical: 1.4, sabotage: 1.3, complete: 1.7 };

/**
 * One frame of a card reaction: the legs' pose and the whole figure's lift / tilt / spin (lift in % of the figure's
 * height, kept small enough that the head never leaves the card).
 */
function reactionFrame(reaction: FutReaction | null, t: number, now: number): ReactionFrame {
  const still = { lift: 0, tilt: 0, spin: 0, shift: 0, blur: 0, fade: 1 };
  if (!reaction || t >= reactionLength(reaction)) return { body: idlePose(now), ...still };
  if (reaction.celebration) {
    // Made for the open pitch: the jumps scaled down so the head stays on the card.
    const f = reaction.celebration.frame(t);
    return { ...still, body: f.body, lift: f.lift * CELEBRATION_LIFT, tilt: f.tilt, spin: f.spin, shift: f.shift };
  }
  if (reaction.move) {
    const f = duetMoveFrame(reaction.move, t, now);
    return reaction.goldBall && f.ball ? { ...f, ball: { ...f.ball, gold: true } } : f;
  }
  if (reaction.card) {
    if (t < celebrationAt(reaction)) {
      const f = cardMotion(reaction.card, t, now, reaction.seed, reaction.duet);
      const hidden = (reaction.ballFrom !== undefined && t < reaction.ballFrom) || (reaction.ballUntil !== undefined && t >= reaction.ballUntil);
      const hidden2 = reaction.ball2From !== undefined && t < reaction.ball2From;
      return { ...f, ball: hidden ? undefined : f.ball, ball2: hidden2 ? undefined : f.ball2, ghost: reaction.duet ? undefined : f.ghost };
    }
    return { ...reactionFrame({ ...reaction, card: undefined, kind: 'complete' }, t - celebrationAt(reaction), now) };
  }
  const fade = 1 - Math.max(0, (t - REACTION_S[reaction.kind] + 0.25) / 0.25);
  switch (reaction.kind) {
    case 'boost':
      // Plant, wind up, kick through, follow through.
      return { body: strikePose(t * 1.1), ...still, shift: 2 * Math.sin(Math.min(1, t) * Math.PI) };
    case 'defense': {
      // Crouch, then a full-stretch dive to one side, and back up.
      const dir = reaction.seed % 2 ? -1 : 1;
      const k = Math.min(1, t / 0.7);
      const back = Math.max(0, (t - 1.1) / 0.45);
      const out = Math.min(1, k) * (1 - Math.min(1, back));
      return { body: t < 0.25 ? keeperSetPose(now) : divePose(k), lift: 7 * Math.sin(Math.PI * Math.min(1, t / 0.8)) * (1 - Math.min(1, back)), tilt: 62 * dir * out, spin: 0, shift: 12 * dir * out, blur: 0, fade: 1 };
    }
    case 'tactical':
      // Two step-overs.
      return { body: stepOverPose((t * 1.45) % 1), ...still, shift: 3 * Math.sin(t * Math.PI * 2.9) * fade };
    case 'sabotage': {
      const k = Math.sin(Math.PI * Math.min(1, t / 1.2));
      return { body: crouchPose(k), ...still, tilt: 4 * Math.sin(t * 22) * k };
    }
    case 'complete': {
      // Two jumps with the knees up, a spin on the first.
      const c = (t % 0.85) / 0.85;
      return { body: celebratePose(t), lift: 9 * Math.sin(Math.PI * Math.min(1, Math.max(0, (c - 0.25) / 0.55))), tilt: 0, spin: t < 0.85 ? 360 * Math.min(1, t / 0.85) : 0, shift: 0, blur: 0, fade: 1 };
    }
  }
}

/**
 * The avatar on the card, full body: idling (weight shifting), and reacting with its legs when a playstyle lands.
 * Posed in a requestAnimationFrame loop with SVG / CSS transforms only, ~30 fps, nothing while off screen.
 */
/** Gear the loadout puts on the player: the golden boot (left foot) and the captain's armband. */
interface Gear {
  goldBoot: boolean;
  armband: boolean;
  /** Second Ball: the two balls resting on the floor at his feet. */
  balls: boolean;
  /** Muddy Pitch: muddy boots and socks, a puddle under him. */
  mud: boolean;
  /** Fog: a low mist round his feet. */
  fog: boolean;
  /** Yellow Card: held up in his hand. */
  yellowCard: boolean;
  /** Offside Trap: the linesman's flag in his hand. */
  flag: boolean;
  /** Goalkeeper Gloves: on both hands. */
  gloves: boolean;
  /** Park the Bus: the bus parked behind him, him sat on its roof. */
  bus: boolean;
  /** Home Advantage: the club scarf round his neck. */
  scarf: boolean;
  /** Shin Pads: strapped on his shins. */
  shinPads: boolean;
}

/**
 * The figure's art box inside the card's cut-out area (the figure box is 88 % of the area's height, bottom-aligned,
 * the art centred in it at 496 : 840): % across / down the area, from art units.
 */
const ART_IN_AREA = { left: 12.07, width: 75.85, top: 12, height: 88 };
const areaX = (x: number) => ART_IN_AREA.left + (x / 496) * ART_IN_AREA.width;
const areaY = (y: number) => ART_IN_AREA.top + (y / 840) * ART_IN_AREA.height;
/** Where the grass is in the art (the ghost's feet go there whatever his size). */
const GROUND_IN_ART = 830;
/** The see-through opponent's kit. */
const GHOST_KIT = { skin: 'skin_male_white', jersey: 'jersey_red', hair: 'hair_boy_basic' } as AvatarCustomization;

/** Gear that, taken off the loadout, gets thrown away (and the item it throws). */
const THROWN: [keyof Gear, Discard][] = [
  ['yellowCard', 'yellow-card'],
  ['flag', 'offside-trap'],
  ['goldBoot', 'golden-boot'],
  ['shinPads', 'shin-pads'],
];

/** Places a ball element (figure art units → % of the figure's box). */
function placeBall(el: HTMLElement, spin: HTMLElement | null, b: ReactionBall) {
  el.style.left = `${(((b.x - REACTION_BALL_R) / FULL_W) * 100).toFixed(2)}%`;
  el.style.top = `${(((b.y - REACTION_BALL_R) / FULL_H) * 100).toFixed(2)}%`;
  el.style.opacity = b.opacity.toFixed(2);
  if (spin) spin.style.transform = `rotate(${b.rot.toFixed(0)}deg)`;
}
const GOLD_LEFT = { L: GOLD_BOOTS };

/** A player not known yet (the search's mystery card): a dark shape with a cool rim light. */
const SILHOUETTE = 'brightness(0.18) saturate(0.4) drop-shadow(0 0 1.5px rgba(120,210,255,0.95)) drop-shadow(0 0 7px rgba(28,176,246,0.6))';

function CardCutout({ ballId, customization, reaction, mirror, seed, gear, silhouette = false }: { customization: AvatarCustomization | null; reaction: FutReaction | null; mirror: boolean; seed: number; gear: Gear; silhouette?: boolean; ballId?: string | null }) {
  const [els, setEls] = useState<FullBodyEls | null>(null);
  const figure = useRef<HTMLDivElement>(null);
  const ballArt = SEASON_3_ENABLED ? (
    // eslint-disable-next-line @next/next/no-img-element -- small, locally bundled ball sprite
    <img src={ballImage(portraitBall(ballId))} alt="" draggable={false} className="size-full" />
  ) : <BallArt />;
  const ball = useRef<HTMLDivElement>(null);
  const ballSpin = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLDivElement>(null);
  const armband = useRef<SVGGElement>(null);
  const ball2 = useRef<HTMLDivElement>(null);
  const ball2Spin = useRef<HTMLDivElement>(null);
  const restBalls = useRef<HTMLDivElement>(null);
  const puddle = useRef<HTMLDivElement>(null);
  const held = useRef<SVGGElement>(null);
  const flag = useRef<SVGGElement>(null);
  const gloves = useRef<HTMLDivElement>(null);
  const scarf = useRef<SVGGElement>(null);
  const mates = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const ghostFig = useRef<HTMLDivElement>(null);
  const [ghostEls, setGhostEls] = useState<FullBodyEls | null>(null);
  const mateEls = useRef<(FullBodyEls | null)[]>([null, null]);
  const setMateA = useCallback((e: FullBodyEls) => {
    mateEls.current[0] = e;
  }, []);
  const setMateB = useCallback((e: FullBodyEls) => {
    mateEls.current[1] = e;
  }, []);
  const bus = useRef<HTMLDivElement>(null);
  const busWheelNow = useRef(0);
  const [busWheel, setBusWheel] = useState(0);
  // How far he's sat on the bus (eased, so he hops down for another card's reaction and back up after it).
  const seated = useRef(0);
  // Taking a card off: what was worn gets thrown away (started here, drawn by the loop).
  const gearSeen = useRef<Gear | null>(null);
  const discards = useRef<{ item: Discard; at: number }[]>([]);
  const discardEls = useRef<Partial<Record<Discard, HTMLDivElement | null>>>({});
  const [muddy, setMuddy] = useState(false);
  const [pads, setPads] = useState(false);
  const padsNow = useRef(false);
  const muddyNow = useRef(false);
  // Golden Boot: the boots turn gold for a while (a re-render only when that changes).
  const [goldBoots, setGoldBoots] = useState(false);
  const goldNow = useRef(false);
  const started = useRef<{ key: number; at: number }>({ key: -1, at: 0 });
  useEffect(() => {
    if (!els) return;
    let raf = 0;
    let last = 0;
    let visible = true;
    const node = figure.current;
    const observer = typeof IntersectionObserver !== 'undefined' && node ? new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)) : null;
    if (observer && node) observer.observe(node);
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || ms - last < 30) return;
      last = ms;
      const now = ms / 1000;
      if (reaction && started.current.key !== reaction.key) started.current = { key: reaction.key, at: now };
      const t = reaction ? now - started.current.at : Infinity;
      let f = reactionFrame(reaction, t, now);
      if (SEASON_3_ENABLED && !silhouette && !gear.bus && !gear.balls && (!reaction || t >= reactionLength(reaction))) {
        f = { ...f, body: PORTRAIT_POSE.body, ball: { ...PORTRAIT_POSE.ball, scale: BALL_R / REACTION_BALL_R, ring: 0 } };
      }
      // Gear taken off since the last frame: throw it away.
      const before = gearSeen.current;
      if (before) for (const [key, item] of THROWN) if (before[key] && !gear[key]) discards.current.push({ item, at: now });
      gearSeen.current = gear;
      discards.current = discards.current.filter((d) => now - d.at < DISCARD_S);
      const throwing = discards.current[discards.current.length - 1];
      // The throw moves him only when no card's own reaction is playing.
      if (throwing && (!reaction || t >= reactionLength(reaction))) f = { ...f, body: discardBody(throwing.item, now - throwing.at, now) };
      for (const [, item] of THROWN) {
        const el = discardEls.current[item];
        if (!el) continue;
        const d = discards.current.find((x) => x.item === item);
        el.style.display = d ? '' : 'none';
        if (!d) continue;
        const sprite = discardSprite(item, now - d.at);
        el.style.left = `${((sprite.x / FULL_W) * 100).toFixed(2)}%`;
        el.style.top = `${((sprite.y / FULL_H) * 100).toFixed(2)}%`;
        el.style.opacity = sprite.opacity.toFixed(2);
        el.style.transform = `translate(-50%, -50%) rotate(${sprite.rot.toFixed(0)}deg)`;
      }
      // Park the Bus: parked behind him while it's in the loadout, him sat on the roof — off it while another card
      // reacts (he hops down and back up).
      {
        const own = f.bus;
        const want = own ? own.seat : gear.bus && !(reaction && t < reactionLength(reaction)) ? 1 : 0;
        if (!own) seated.current += Math.max(-1, Math.min(1, (want - seated.current) * 6)) * 0.033;
        const sit = own ? own.seat : seated.current;
        if (!own && sit > 0.001) {
          f = {
            ...f,
            body: mixPose(f.body, seatedPose(now), sit),
            lift: f.lift * (1 - sit) + sit * BUS.sitLift + 10 * Math.sin(Math.PI * sit) * (sit < 0.999 ? 1 : 0),
            shift: f.shift * (1 - sit) + sit * BUS.sitShift,
          };
        }
        if (bus.current) {
          const busX = own ? own.x : 0;
          bus.current.style.display = own || gear.bus ? '' : 'none';
          bus.current.style.transform = `translateX(${((busX / 496) * 100).toFixed(2)}%)`;
          const turn = own && busX < -1 ? Math.round(busX * 0.9) : 0;
          if (Math.abs(turn - busWheelNow.current) > 15) {
            busWheelNow.current = turn;
            setBusWheel(turn);
          }
        }
      }
      applyFullBodyPose(els, f.body);
      // Coming on from the side: behind the ratings column (raised above him), clipped at the card's edge.
      if (root.current) {
        root.current.style.clipPath = f.clipEdge ? (mirror ? 'inset(-100% -34% -100% -100%)' : 'inset(-100% -100% -100% -34%)') : '';
      }
      if (figure.current) {
        // The figure inside is mirrored on the opponent's card; a directional move's turn and travel are mirrored too.
        const m = mirror && f.directional ? -1 : 1;
        figure.current.style.transform = `translate(${(m * f.shift).toFixed(1)}%, ${(-f.lift).toFixed(1)}%) rotate(${(m * f.tilt).toFixed(1)}deg) rotateY(${(m * f.spin).toFixed(0)}deg) scale(${(f.scale ?? 1).toFixed(3)})`;
        figure.current.style.filter = f.blur > 0.05 ? `blur(${f.blur.toFixed(1)}px)` : '';
        figure.current.style.opacity = f.fade < 0.999 ? f.fade.toFixed(2) : '';
      }
      // A ball the move plays with, in the figure's own frame (so it sits exactly on the boot).
      if (ball.current && ballSpin.current && ring.current) {
        const b = f.ball;
        ball.current.style.display = b ? '' : 'none';
        if (b) {
          ball.current.style.left = `${(((b.x - REACTION_BALL_R) / FULL_W) * 100).toFixed(2)}%`;
          ball.current.style.top = `${(((b.y - REACTION_BALL_R) / FULL_H) * 100).toFixed(2)}%`;
          ball.current.style.opacity = b.opacity.toFixed(2);
          ballSpin.current.style.transform = `rotate(${b.rot.toFixed(0)}deg)`;
          ball.current.style.transform = b.scale && b.scale !== 1 ? `scale(${b.scale.toFixed(3)})` : '';
          ball.current.style.zIndex = b.behind ? '-1' : '';
          ring.current.style.opacity = b.ring > 0 ? (1 - b.ring).toFixed(2) : '0';
          ring.current.style.transform = `scale(${(1 + b.ring * 1.6).toFixed(2)})`;
          ballSpin.current.style.filter = b.gold ? 'sepia(1) saturate(6) hue-rotate(-12deg) brightness(1.15) drop-shadow(0 0 6px #FFC107)' : '';
        }
        if (trail.current) {
          const dots = Array.from(trail.current.children) as HTMLElement[];
          dots.forEach((dot, i) => {
            const at = b?.trail?.[i];
            dot.style.display = at && b ? '' : 'none';
            if (at && b) {
              dot.style.left = `${(((at[0] - REACTION_BALL_R) / FULL_W) * 100).toFixed(2)}%`;
              dot.style.top = `${(((at[1] - REACTION_BALL_R) / FULL_H) * 100).toFixed(2)}%`;
              dot.style.opacity = (b.opacity * (1 - i * 0.11)).toFixed(2);
            }
          });
        }
      }
      if (ball2.current) {
        ball2.current.style.display = f.ball2 ? '' : 'none';
        if (f.ball2) placeBall(ball2.current, ball2Spin.current, f.ball2);
      }
      // Second Ball's pair lies on the floor while it's in the loadout (its own reaction moves them).
      if (restBalls.current) restBalls.current.style.display = gear.balls && !f.hideRestBalls ? '' : 'none';
      // Muddy Pitch: the puddle spreads in its reaction and stays while it's in the loadout; so does the mud on the kit.
      if (puddle.current) {
        const size = f.puddle ?? (gear.mud ? 1 : 0);
        puddle.current.style.opacity = size > 0 ? '1' : '0';
        puddle.current.style.transform = `scale(${size.toFixed(3)})`;
      }
      const padsOn = f.shinPads ? f.shinPads.on : gear.shinPads;
      if (padsOn !== padsNow.current) {
        padsNow.current = padsOn;
        setPads(padsOn);
      }
      const mud = f.muddy ?? gear.mud;
      if (mud !== muddyNow.current) {
        muddyNow.current = mud;
        setMuddy(mud);
      }
      // Yellow Card: held up in his hand while it's in the loadout (in its reaction, once it's caught).
      if (held.current) {
        const y = f.yellowCard;
        held.current.style.opacity = (y ? y.held : gear.yellowCard) ? '1' : '0';
        const scale = y ? 1 + 0.45 * y.pop * y.pop : 1;
        held.current.setAttribute('transform', `translate(${YELLOW.x} ${YELLOW.y}) scale(${scale.toFixed(3)}) translate(${-YELLOW.x} ${-YELLOW.y})`);
      }
      // Home Advantage: the scarf round his neck while it's in the loadout.
      if (scarf.current) {
        const sc = f.scarf;
        scarf.current.style.opacity = (sc ? sc.on : gear.scarf) ? '1' : '0';
        const k = sc ? 1 + 0.35 * sc.pop * sc.pop : 1;
        scarf.current.setAttribute('transform', `translate(235 245) scale(${k.toFixed(3)}) translate(-235 -245)`);
      }
      // A see-through opponent (solo reactions only): placed on the grass outside his own moves, mirrored with the card.
      if (ghost.current && ghostFig.current) {
        const g = f.ghost;
        ghost.current.style.display = g && g.opacity > 0.01 ? '' : 'none';
        if (g) {
          // Kept inside the card's edge whatever the move asks (art x ≈ 600 is the rim on the far side).
          const inside = Math.min(g.x, 600 - (g.scale * FULL_W) / 2);
          const x = mirror ? FULL_W - inside : inside;
          const facing = mirror ? -g.facing : g.facing;
          const w = g.scale * FULL_W;
          ghost.current.style.left = `${areaX(x - w / 2).toFixed(2)}%`;
          ghost.current.style.top = `${areaY(GROUND_IN_ART * (1 - g.scale)).toFixed(2)}%`;
          ghost.current.style.width = `${((w / FULL_W) * ART_IN_AREA.width).toFixed(2)}%`;
          ghost.current.style.opacity = ((g.front ? 0.8 : 0.62) * g.opacity).toFixed(2);
          ghost.current.style.zIndex = g.front ? '2' : '';
          ghost.current.style.filter = g.front ? 'saturate(0.9) brightness(0.95) drop-shadow(0 0 3px #FF4B4B)' : 'saturate(0.6) brightness(1.2) drop-shadow(0 0 3px #FF4B4B)';
          ghostFig.current.style.transform = `translateY(${(-(g.lift ?? 0)).toFixed(1)}%) rotate(${((g.tilt ?? 0) * facing).toFixed(1)}deg) rotateY(${(g.spin ?? 0).toFixed(0)}deg) scaleX(${facing})`;
          if (ghostEls) applyFullBodyPose(ghostEls, g.pose);
        }
      }
      // Tiki-Taka: the team-mates.
      if (mates.current) {
        const m = f.mates;
        mates.current.style.display = m && m.shown > 0.001 ? '' : 'none';
        if (m) {
          mates.current.style.opacity = (0.6 * m.shown).toFixed(2);
          m.poses.forEach((pose, i) => {
            const el = mateEls.current[i];
            if (el) applyFullBodyPose(el, pose);
          });
        }
      }
      // Goalkeeper Gloves: on his hands while they're in the loadout (in their reaction, from the moment they go on).
      if (gloves.current) {
        const gl = f.gloves;
        gloves.current.style.opacity = (gl ? gl.on : gear.gloves) ? '1' : '0';
        gloves.current.style.transform = gl && gl.pop > 0 ? `scale(${(1 + 0.08 * gl.pop).toFixed(3)})` : '';
      }
      // Offside Trap: the flag in his hand while it's in the loadout, waved in its reaction, swaying gently otherwise.
      if (flag.current) {
        const fl = f.flag;
        flag.current.style.opacity = (fl ? fl.held : gear.flag) ? '1' : '0';
        const scale = fl ? 1 + 0.4 * fl.pop * fl.pop : 1;
        const wave = fl ? fl.wave : 3 * Math.sin(now * 2.2);
        flag.current.setAttribute('transform', `translate(${FLAG.gripX} ${FLAG.gripY}) rotate(${wave.toFixed(1)}) scale(${scale.toFixed(3)})`);
      }
      // Captain's Armband: worn while it's in the loadout; during its reaction, from the moment it's put on.
      if (armband.current) {
        const a = f.armband;
        armband.current.style.opacity = (a ? a.fitted : gear.armband) ? '1' : '0';
        const scale = a ? 1 + 0.5 * a.pop * a.pop : 1;
        armband.current.setAttribute('transform', `translate(${ARMBAND.x} ${ARMBAND.y}) scale(${scale.toFixed(3)}) translate(${-ARMBAND.x} ${-ARMBAND.y})`);
      }
      // The golden boot: worn while it's in the loadout; during its reaction, from the moment it lands on his foot.
      const gold = f.goldBoots ?? gear.goldBoot;
      if (gold !== goldNow.current) {
        goldNow.current = gold;
        setGoldBoots(gold);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [els, reaction, gear, mirror, ghostEls, silhouette]);
  return (
    <div ref={root} className="absolute inset-0">
      {/* Park the Bus: the bus behind him (it doesn't move with him). */}
      <div
        ref={bus}
        className="pointer-events-none absolute"
        style={{
          display: 'none',
          left: `${areaX(BUS.x)}%`,
          top: `${areaY(BUS.y)}%`,
          width: `${(BUS.w / 496) * ART_IN_AREA.width}%`,
          height: `${(BUS.h / 840) * ART_IN_AREA.height}%`,
          transform: mirror ? 'scaleX(-1)' : undefined,
        }}
      >
        <BusArt wheelTurn={busWheel} />
      </div>
      {/* A see-through opponent, behind him (a solo reaction's defender or attacker). */}
      <div ref={ghost} className="pointer-events-none absolute" style={{ display: 'none', filter: 'saturate(0.6) brightness(1.2) drop-shadow(0 0 3px #FF4B4B)' }}>
        <div ref={ghostFig} style={{ transformOrigin: '50% 98%' }}>
          <AvatarFullBody customization={GHOST_KIT} seed={7} onEls={setGhostEls} style={{ width: '100%' }} movingArms="auto" />
        </div>
      </div>
      <div ref={figure} className="absolute inset-x-0 bottom-0 flex h-[88%] justify-center" style={{ transformOrigin: '50% 98%' }}>
        <div className="relative" style={{ height: '100%', transform: mirror ? 'scaleX(-1)' : undefined, isolation: 'isolate' }}>
          {/* Tiki-Taka's team-mates, further back (behind him): see-through copies, the right one facing him. */}
          <div ref={mates} className="pointer-events-none absolute inset-0" style={{ display: 'none', filter: 'saturate(0.55) brightness(1.25) drop-shadow(0 0 3px #1CB0F6)' }}>
            {(['a', 'b'] as const).map((key) => (
              <div
                key={key}
                className="absolute"
                style={{ left: `${(MATES[key].left / 496) * 100}%`, top: `${(MATES[key].top / 840) * 100}%`, width: `${MATES.scale * 100}%`, transform: key === 'b' ? 'scaleX(-1)' : undefined }}
              >
                <AvatarFullBody customization={customization} seed={seed} onEls={key === 'a' ? setMateA : setMateB} style={{ width: '100%' }} />
              </div>
            ))}
          </div>
          {/* Muddy Pitch's puddle, under his feet. */}
          <div
            ref={puddle}
            className="absolute rounded-[50%]"
            style={{
              opacity: 0,
              left: `${((PUDDLE.x - PUDDLE.w / 2) / FULL_W) * 100}%`,
              top: `${((PUDDLE.y - PUDDLE.h / 2) / FULL_H) * 100}%`,
              width: `${(PUDDLE.w / FULL_W) * 100}%`,
              height: `${(PUDDLE.h / FULL_H) * 100}%`,
              background: 'radial-gradient(ellipse at 40% 35%, rgba(170,120,70,0.95), #5B3A1D 55%, #3B2511 100%)',
              boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.25), inset 8px 4px 0 rgba(255,255,255,0.12)',
              transformOrigin: '50% 50%',
            }}
          />
          <AvatarFullBody
            customization={customization}
            seed={seed}
            onEls={setEls}
            style={{ height: '100%', filter: silhouette ? SILHOUETTE : undefined }}
            // The art's own raised arms, except in a move that poses them (the bicycle kick's arms out to break the fall).
            movingArms="auto"
            bootColors={goldBoots ? GOLD_LEFT : undefined}
            muddy={muddy}
            shinPads={pads}
            upperUnderlay={
              // Held in his raised hand, behind the fingers (CardCutout's loop shows it).
              <svg className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible" style={{ aspectRatio: '496 / 543' }} viewBox="0 0 496 543" aria-hidden>
                <g ref={held} style={{ opacity: 0 }}>
                  <HeldYellowCard />
                </g>
                <g ref={flag} style={{ opacity: 0 }}>
                  <FlagShape />
                </g>
              </svg>
            }
            upperOverlay={
              <>
                <div ref={gloves} className="pointer-events-none absolute inset-x-0 top-0" style={{ opacity: 0, aspectRatio: '496 / 543', transformOrigin: '50% 30%' }}>
                  <KeeperGloves customization={customization} />
                </div>
                <svg className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible" style={{ aspectRatio: '496 / 543' }} viewBox="0 0 496 543" aria-hidden>
                  <g ref={scarf} style={{ opacity: 0 }}>
                    <ScarfArt />
                  </g>
                </svg>
                {/* Worn on the arm, moving with the upper body (CardCutout's loop shows it). */}
                <svg className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible" style={{ aspectRatio: '496 / 543' }} viewBox="0 0 496 543" aria-hidden>
                <g ref={armband} style={{ opacity: 0 }}>
                  <ArmbandArt />
                </g>
              </svg>
              </>
            }
          />
          {/* A struck ball's glowing trail. */}
          <div ref={trail} className="pointer-events-none absolute inset-0">
            {/* Hot at the ball, cooling to orange-red down the tail: a flame, not a dotted line. */}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <span
                key={i}
                className="absolute block rounded-full"
                style={{ display: 'none', width: `${((2 * REACTION_BALL_R) / FULL_W) * 100 * (1 - i * 0.1)}%`, aspectRatio: '1', background: i < 3 ? 'radial-gradient(closest-side, rgba(255,236,120,0.95), rgba(255,170,0,0.45) 70%, transparent)' : 'radial-gradient(closest-side, rgba(255,140,40,0.85), rgba(230,60,20,0.35) 70%, transparent)' }}
              />
            ))}
          </div>
          {/* Fog: a low mist drifting round his feet. */}
          {gear.fog && (
            <div className="pointer-events-none absolute inset-x-[-10%] bottom-[-2%] h-[16%]">
              {[0, 1].map((i) => (
                <motion.span
                  key={i}
                  className="absolute block h-full w-[70%] rounded-full bg-white/70 blur-md"
                  style={{ left: i ? '35%' : '0%' }}
                  animate={{ x: i ? ['0%', '-18%', '0%'] : ['0%', '18%', '0%'], opacity: [0.55, 0.85, 0.55] }}
                  transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut' }}
                />
              ))}
            </div>
          )}
          {/* Gear thrown away as its card comes off (figure art units; the loop flies it). */}
          {THROWN.map(([, item]) => (
            <div
              key={item}
              ref={(el) => {
                discardEls.current[item] = el;
              }}
              className="pointer-events-none absolute"
              style={{ display: 'none', width: `${((item === 'golden-boot' ? 120 : item === 'offside-trap' ? 110 : item === 'shin-pads' ? 110 : 64) / FULL_W) * 100}%`, aspectRatio: item === 'offside-trap' ? '0.75' : item === 'golden-boot' || item === 'shin-pads' ? '1' : '0.7' }}
            >
              {item === 'golden-boot' ? (
                <CardArt id="golden-boot" />
              ) : item === 'shin-pads' ? (
                <svg viewBox="-60 -60 120 120" className="size-full overflow-visible" aria-hidden>
                  <g transform="translate(-24 0) rotate(-12)">
                    <ShinPadShape />
                  </g>
                  <g transform="translate(24 4) rotate(10)">
                    <ShinPadShape />
                  </g>
                </svg>
              ) : (
                <svg viewBox={item === 'offside-trap' ? '-40 -180 120 220' : '-32 -46 64 92'} className="size-full overflow-visible" aria-hidden>
                  {item === 'offside-trap' ? <FlagShape /> : <YellowCardShape />}
                </svg>
              )}
            </div>
          ))}
          <div ref={restBalls} className="pointer-events-none absolute inset-0" style={{ display: 'none' }}>
            {SECOND_BALL_REST.map(([x, y]) => (
              <div key={x} className="absolute" style={{ left: `${((x - REACTION_BALL_R) / FULL_W) * 100}%`, top: `${((y - REACTION_BALL_R) / FULL_H) * 100}%`, width: `${((2 * REACTION_BALL_R) / FULL_W) * 100}%`, aspectRatio: '1' }}>
                {ballArt}
              </div>
            ))}
          </div>
          <div ref={ball2} className="absolute" style={{ display: 'none', width: `${((2 * REACTION_BALL_R) / FULL_W) * 100}%`, aspectRatio: '1' }}>
            <div ref={ball2Spin} className="size-full">
              {ballArt}
            </div>
          </div>
          <div ref={ball} className="absolute" style={{ display: 'none', width: `${((2 * REACTION_BALL_R) / FULL_W) * 100}%`, aspectRatio: '1' }}>
            {/* The touch killing the ball's pace: a soft ring. */}
            <div ref={ring} className="absolute inset-[-30%] rounded-full border-2 border-white/90 shadow-[0_0_10px_rgba(255,255,255,0.8)]" style={{ opacity: 0 }} />
            <div ref={ballSpin} className="size-full">
              {ballArt}
            </div>
          </div>
        </div>
      </div>
      {(reaction?.kind === 'complete' || reaction?.complete) && (
        <div key={`confetti-${reaction.key}`} className="pointer-events-none absolute inset-0">
          {Array.from({ length: 16 }, (_, i) => {
            const angle = -Math.PI / 2 + (i / 15 - 0.5) * 2.6;
            return (
              <motion.span
                key={i}
                className="absolute block"
                style={{ left: '50%', top: '30%', width: 6, height: 10, borderRadius: 2, background: CONFETTI_COLORS[i % CONFETTI_COLORS.length] }}
                initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
                animate={{ x: Math.cos(angle) * 80, y: [0, Math.sin(angle) * 70, Math.sin(angle) * 40 + 90], opacity: [1, 1, 0], rotate: 540 }}
                transition={{ duration: 1.6, ease: 'easeOut', delay: reaction.card ? CARD_REACTION_S[reaction.card] : 0 }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Slot geometry, as fractions of the card width (left/size) and height (top). */
export function slotLayout(index: number) {
  return { left: 0.105, top: 0.36 + index * 0.092, size: 0.14 };
}

// Memoised: the search screen re-renders every second (its clock) and the cards' figures are heavy.
/** Bare figures: the name sits just under the feet, readable over any part of the stadium. */
const BARE_FOOTER = 0.665;
const BARE_TEXT_SHADOW = '0 2px 0 rgba(0,0,0,0.6), 0 0 12px rgba(0,0,0,0.85)';

export const FutCard = memo(function FutCard({
  seat,
  width,
  slots,
  slotRef,
  onSlotClick,
  blockedSlots,
  emptyClosed = false,
  bursts = [],
  shineKey = 0,
  reaction = null,
  reactionArt = null,
  mirror = false,
  mystery = false,
  bare = false,
  footer,
  className,
}: {
  /** The figure alone (the search, Season 3): no frame, glow, sheen, crest or tilt; a shadow at the feet, the name under it. */
  bare?: boolean;
  /** Not known yet (the search's mystery player): his figure a silhouette, no RP. */
  mystery?: boolean;
  /** A picture for the reaction's sticker instead of the playstyle's own. */
  reactionArt?: string | null;
  seat: FutSeat;
  width: number;
  /** What each of the 3 slots shows (null: empty, or a playstyle still flying in). */
  slots: (CardId | null)[];
  /** Registers each slot's element, for the fly-in / fly-out animation. */
  slotRef?: (index: number, element: HTMLDivElement | null) => void;
  onSlotClick?: (index: number) => void;
  /** Slots that can't be clicked right now (mid-swap, where the newcomer doesn't fit): greyed. */
  blockedSlots?: boolean[];
  /** The loadout budget is spent: empty slots can't be filled, so they grey out. */
  emptyClosed?: boolean;
  bursts?: SlotBurst[];
  /** Bump to sweep a shine across the card with a little spin. */
  shineKey?: number;
  reaction?: FutReaction | null;
  /** The opponent's card faces the other way. */
  mirror?: boolean;
  footer?: ReactNode;
  className?: string;
}) {
  const { c } = useZoneCopy();
  const height = Math.round(width * FRAME_ASPECT);
  const hasGoldBoot = slots.includes('golden-boot');
  const hasArmband = slots.includes('captains-armband');
  const hasBalls = slots.includes('second-ball');
  const hasMud = slots.includes('muddy-pitch');
  const hasFog = slots.includes('fog');
  const hasYellow = slots.includes('yellow-card');
  const hasFlag = slots.includes('offside-trap');
  const hasGloves = slots.includes('goalkeeper-gloves');
  const hasBus = slots.includes('park-the-bus');
  const hasScarf = slots.includes('home-advantage');
  const hasPads = slots.includes('shin-pads');
  const gear = useMemo(
    () => ({ goldBoot: hasGoldBoot, armband: hasArmband, balls: hasBalls, mud: hasMud, fog: hasFog, yellowCard: hasYellow, flag: hasFlag, gloves: hasGloves, bus: hasBus, scarf: hasScarf, shinPads: hasPads }),
    [hasGoldBoot, hasArmband, hasBalls, hasMud, hasFog, hasYellow, hasFlag, hasGloves, hasBus, hasScarf, hasPads],
  );
  const { t } = useLocale();
  const { tier, frame, accent } = tierLook(seat.rankPoints);
  const { Icon: RankIcon } = getTierVisual(tier);
  const tierName = t(`tiers.${tier}`);
  // Season 3: the seat's frame (store, or earned with its stamp) instead of the tier art; text and figure make room.
  const frameOf = useFrameResolver();
  const { copy: flairCopy, locale: flairLocale } = useFlairCopy();
  const flairFrame = mystery || !SEASON_3_ENABLED ? null : frameOf(seat.avatarCustomization, seat.flair, tier);
  const drawn = flairFrame && flairFrame.kind !== 'tier' ? flairFrame : null;
  const title = SEASON_3_ENABLED && !mystery && seat.flair?.title ? titleView(seat.flair.title, flairCopy, flairLocale) : null;
  const pin = SEASON_3_ENABLED && !mystery && seat.flair?.pins[0] ? badgeView(seat.flair.pins[0], flairCopy, flairLocale) : null;
  // The sheen and the shine sweep are cut to the frame art's own outline, and only lighten it (never recolour it).
  const frameMask = { WebkitMaskImage: `url(${frame})`, maskImage: `url(${frame})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' };

  // Pointer tilt + sheen; an idle sway when nothing points at the card (touch screens).
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spin = useMotionValue(0);
  const tiltY = useSpring(useTransform(px, [0, 1], [-15, 15]), { stiffness: 160, damping: 18 });
  const rotateX = useSpring(useTransform(py, [0, 1], [11, -11]), { stiffness: 160, damping: 18 });
  const rotateY = useTransform(() => tiltY.get() + spin.get() + (mirror ? -4 : 4));
  const sheenPos = useTransform(() => `${px.get() * 100}% ${py.get() * 100}%`);
  const glarePos = useTransform(() => `${(1 - px.get()) * 100}% ${(1 - py.get()) * 100}%`);
  const hovering = useRef(false);
  // Idle sway (restarted from wherever the pointer left it).
  const [idleKey, setIdleKey] = useState(0);
  useEffect(() => {
    const a = animate(px, [px.get(), 0.3, 0.7], { duration: 3.4, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' });
    const b = animate(py, [py.get(), 0.4, 0.6], { duration: 4.6, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' });
    return () => {
      a.stop();
      b.stop();
    };
  }, [idleKey, px, py]);

  // A landing: shine + a little spin.
  useEffect(() => {
    if (shineKey === 0) return;
    const a = animate(spin, [0, -24, 12, 0], { duration: 0.8, ease: 'easeOut' });
    return () => a.stop();
  }, [shineKey, spin]);

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    if (!hovering.current) {
      hovering.current = true;
      px.stop();
      py.stop();
    }
    const rect = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - rect.left) / rect.width);
    py.set((event.clientY - rect.top) / rect.height);
  };
  const onPointerLeave = () => {
    if (!hovering.current) return;
    hovering.current = false;
    setIdleKey((k) => k + 1);
  };

  const showStats = !mystery && hasCardStats(seat);
  const club = getClub(seat.clubId);
  const s = (fraction: number) => Math.round(width * fraction);
  // Bare figures are drawn much bigger than a card: their name and RP stay at a card's reading size.
  const label = (fraction: number) => Math.round(Math.min(width, bare ? 190 : width) * fraction);
  const statsChip = showStats ? (
    <div className="flex items-center justify-center rounded-full bg-surface-card-deeper/90 font-black leading-none text-white shadow-sm [&>span]:mt-0"
      style={{ ...poppins, gap: label(0.048), padding: label(0.031), fontSize: label(0.081), textShadow: 'none' }}>
      {seat.rankPoints != null && (
        <span data-fut-rank title={tierName} className="flex items-center whitespace-nowrap tabular-nums" style={{ gap: label(0.02) }}>
          <RankIcon weight="fill" color={accent} size={label(0.108)} aria-label={tierName} />
          {seat.rankPoints} RP
        </span>
      )}
      {!!seat.form?.length && <FormPills form={seat.form} size={label(0.115)} />}
    </div>
  ) : null;

  return (
    <div className={className} style={{ width }}>
      <div
        style={{ width, height, perspective: 900 }}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        aria-label={fill(c.loadout.playerCard, { name: seat.name })}
      >
        <motion.div className="relative size-full" style={bare ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}>
          {bare && (
            <div className="absolute rounded-[50%]" style={{ left: '50%', top: s(0.065) + Math.round(height * 0.6) - s(0.05), width: s(0.62), height: s(0.1), translate: '-50% 0', background: 'radial-gradient(closest-side, rgba(0,0,0,0.55), transparent)' }} />
          )}
          {!bare && <>
          {/* Glow behind the card, in the tier's accent. */}
          <div className="absolute inset-[4%] rounded-[30%] blur-2xl" style={{ background: accent, opacity: 0.4 }} />
          {/* The tier's own card design. */}
          {drawn ? (
            <div className="absolute inset-0" data-fut-frame={drawn.kind}><FlairFrame playerCard frame={drawn} words labelled /></div>
          ) : (
            <div className="absolute inset-0" style={{ backgroundImage: `url(${frame})`, backgroundSize: '100% 100%' }} data-fut-frame={frame} />
          )}
          {/* A soft sheen and glare that follow the tilt, on the frame's outline. */}
          <div className="absolute inset-0 overflow-hidden" style={frameMask}>
            <motion.div
              className="absolute inset-0 mix-blend-soft-light"
              style={{
                opacity: 0.55,
                backgroundImage: 'linear-gradient(115deg, transparent 25%, rgba(255,255,255,0.75) 45%, rgba(255,255,255,0.35) 55%, transparent 75%)',
                backgroundSize: '260% 260%',
                backgroundPosition: sheenPos,
              }}
            />
            <motion.div
              className="absolute inset-0 mix-blend-soft-light"
              style={{ backgroundImage: 'radial-gradient(40% 30% at center, rgba(255,255,255,0.6), transparent 70%)', backgroundSize: '200% 200%', backgroundPosition: glarePos }}
            />
            {/* The shine sweep when a playstyle lands. */}
            {shineKey > 0 && (
              <motion.div
                key={shineKey}
                className="absolute inset-y-[-20%] w-[45%]"
                style={{ background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.7), transparent)', rotate: 18 }}
                initial={{ left: '-60%' }}
                animate={{ left: '130%' }}
                transition={{ duration: 0.75, ease: 'easeInOut' }}
              />
            )}
          </div>
          </>}

          {/* The player: their own avatar art, as a paper cut-out that reacts to each landing. */}
          {/* Full body centred in the shield, feet on the name plate; jumps stay inside the card. */}
          <div className="absolute" style={{ left: '50%', top: s(0.065), width: s(0.66), height: Math.round(height * 0.6), translate: '-50% 0', transform: 'translateZ(14px)' }}>
            <CardCutout ballId={seat.flair?.ball ?? seat.ballId} customization={seat.avatarCustomization} reaction={reaction} mirror={mirror} seed={mirror ? 3 : 0} gear={gear} silhouette={mystery} />
          </div>
          {/* The landing card's own effect on the card. */}
          {reaction?.card && <CardReactionFx key={reaction.key} card={reaction.card} customization={seat.avatarCustomization} frameMask={frameMask} mirror={mirror} duet={!!reaction.duet} art={reactionArt} />}

          {!bare && !mystery && club && (
            <div
              className="absolute grid place-items-center rounded-full bg-white shadow-md"
              style={{ right: width * CORNER_X, top: height * CORNER_Y, transform: 'translate(50%, -50%) translateZ(22px)', width: s(0.18), height: s(0.18), padding: s(0.015) }}
              data-fut-club={seat.clubId}
              title={club.label}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={club.logo} alt={club.label} className="size-full object-contain" />
            </div>
          )}

          {/* PlayStyle slots down the side. */}
          {Array.from({ length: DECK_SIZE }, (_, index) => {
            const layout = slotLayout(index);
            const id = slots[index] ?? null;
            if (!id && !slotRef && !onSlotClick && !bursts.some((burst) => burst.slot === index)) return null;
            const size = s(layout.size);
            const burst = bursts.filter((b) => b.slot === index);
            return (
              <div
                key={index}
                ref={(el) => slotRef?.(index, el)}
                className="absolute"
                style={{ left: s(layout.left), top: Math.round(height * layout.top), width: size, height: size * 0.9, transform: 'translateZ(24px)' }}
              >
                {id ? (
                  <button
                    type="button"
                    onClick={() => onSlotClick?.(index)}
                    aria-label={fill(c.loadout.remove, { card: c.cards[id].name })}
                    disabled={!onSlotClick || blockedSlots?.[index] === true}
                    className={cn(blockedSlots?.[index] === true && 'opacity-35')}
                  >
                    <PlaystyleBadge id={id} size={size} showName={false} showCost />
                  </button>
                ) : (
                  <div className={cn('size-full transition-opacity', emptyClosed && 'opacity-30')} style={{ clipPath: HEX, background: accent }}>
                    <div className="absolute grid place-items-center" style={{ inset: 2, clipPath: HEX, background: 'rgba(8,14,22,0.55)', color: 'rgba(255,255,255,0.7)', fontSize: size * 0.32, ...poppins, fontWeight: 800 }}>
                      {emptyClosed ? '–' : index + 1}
                    </div>
                  </div>
                )}
                {burst.map((b) => (
                  <SlotBurstFx key={b.key} color={CARD_TYPE_THEME[b.type].color} size={size} />
                ))}
              </div>
            );
          })}

          {/* Name plate. */}
          <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: Math.round(height * (bare ? BARE_FOOTER : MATCH_FOOTER)), color: bare ? '#ffffff' : CARD_TEXT, textShadow: bare ? BARE_TEXT_SHADOW : CARD_TEXT_SHADOW, ...poppins }}>
            {/* A single name line leaves the same space for the title and ribbon on every frame. */}
            <span title={seat.name} className="max-w-[80%] truncate text-center font-black uppercase leading-[1.05]" style={{ fontSize: bare ? label(0.13) : s(Math.max(0.056, Math.min(0.085, 0.85 / Math.max(10, seat.name.length)))) }}>
              {seat.name}
            </span>
            {!bare && <span className="my-px h-px w-[62%] rounded-full" style={{ background: accent, boxShadow: '0 1px 2px rgba(0,0,0,0.4)' }} />}
            {/* With a title the tier stays in the RP block only: the line under the name is the title (and pin 1). */}
            {bare ? (
              statsChip && <div data-fut-stats className="mt-1">{statsChip}</div>
            ) : title || pin ? (
              <span className="flex max-w-[76%] items-center justify-center gap-0.5 rounded-full px-1 py-[2px]" style={{ background: 'rgba(0,0,0,0.55)', textShadow: 'none' }} data-fut-title>
                {pin && <span data-fut-badge={pin.ref}><BadgeMedal art={pin.art} grade={pin.grade} size={s(0.085)} tiny label={pin.name} /></span>}
                {title && <PlayerTitle title={title} fontSize={Math.max(8, s(0.046))} />}
              </span>
            ) : seat.rankPoints != null && !mystery ? (
              <span className="rounded-full px-2 py-px font-extrabold uppercase tracking-wide" style={{ fontSize: s(0.042), background: 'rgba(0,0,0,0.32)' }}>
                {tierName}
              </span>
            ) : null}
            {footer && <div className="mt-1" style={{ fontSize: s(0.042) }}>{footer}</div>}
          </div>
        </motion.div>
      </div>
      {showStats && !bare && (
        <div data-fut-stats className="flex items-end justify-center" style={{ height: cardStatsHeight(width) }}>
          {statsChip}
        </div>
      )}
    </div>
  );
});

/** A ring and a spray of sparks in the playstyle's type colour. */
function SlotBurstFx({ color, size }: { color: string; size: number }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      <motion.div
        className="absolute inset-0"
        style={{ clipPath: HEX, background: color }}
        initial={{ scale: 1, opacity: 0.9 }}
        animate={{ scale: 2.4, opacity: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
      {Array.from({ length: 10 }, (_, i) => {
        const angle = (i / 10) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 block rounded-full"
            style={{ width: size * 0.12, height: size * 0.12, marginLeft: -size * 0.06, marginTop: -size * 0.06, background: i % 2 ? color : '#ffffff' }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(angle) * size * 1.3, y: Math.sin(angle) * size * 1.3, opacity: 0, scale: 0.3 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
          />
        );
      })}
    </div>
  );
}

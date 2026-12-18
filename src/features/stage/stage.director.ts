/**
 * The match stage's director, for any game: the seats' figures stand on the pitch in the part of the screen the game's
 * 2D UI leaves open (a band on a phone, the wings beside a centred column on a wide screen) and act out the game's
 * cues (stageCue): the walk-on, a hop for a right answer, a groan, a strike with the seat's ball, the winner's
 * catalogue celebration in front of their tifo, a team lining up. Plain state the scene reads every frame; no React.
 */

import * as THREE from 'three';
import { clipPose, blankPose, CUTOUT_H, type CutoutPose } from '@/features/zone-match/zoneMatch3d.director';
import { celebrationOf } from '@/features/locker-games/items';
import type { StandTeams } from '@/features/stadium/Stadium3D';
import { StageCrowd, type CrowdHalf } from './stageCrowd';
import { KICKS, kickPose, kickReach, pickKick, type KickKind } from './kicks';
import type { StageEvent } from './stageCue';
import { KICK_LAND_MS, QUICK_SHOT_LAND_MS, STREET_KICK_LAND_MS } from './stageTiming';
import { frameDistance, type StageSetLayout } from './set/stageSet';
import { ALL_TRICKS, STREET, STREET_BALL_R, pickStreet, streetBall, streetLength, streetPose, streetRelease, streetShift, type StreetTrick } from './streetKicks';

export const STAGE_FOV = 36;
/** The line the figures stand on (the near half of the pitch, the far stand behind them). */
const LINE_Z = 6;
const RUN_SPEED = 8;
const STRIKE_S = 1.45;
const CONTACT_S = 0.72;
const FLIGHT_S = 0.95;
const HOP_S = 0.85;
/** A seat's tifo after a right answer: how long it stays up, and the least time before the next one. */
const CHEER_S = 3.2;
const CHEER_GAP_S = 6;
export { KICK_LAND_MS, stageCelebrationMs } from './stageTiming';
const LINEUP_WALK_S = 1.6;

export interface StageSeatItems {
  celebration: string;
  tifo: string | null;
  /** Claim tricks from the seat's bought card animations (none: the default match kicks). */
  tricks?: readonly StreetTrick[];
}

/** Where the open area is (px, the canvas's own box) and how much of its middle a centred UI column covers. */
export interface StageLayout {
  width: number;
  height: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** Half-width (px) kept clear around the open area's centre (wings mode); 0 = a band the figures share. */
  clear: number;
}

interface Segment {
  t0: number;
  t1: number;
  from?: { x: number; z: number };
  to?: { x: number; z: number };
  clip: string;
  face?: 1 | -1;
}

interface Actor {
  x: number;
  z: number;
  face: 1 | -1;
  segments: Segment[];
  pose: CutoutPose;
  phase: number;
}

interface Spot {
  x: number;
  z: number;
  face: 1 | -1;
}

type Shot = { kind: 'game' } | { kind: 'stand' } | { kind: 'celebrate'; seat: number };

export interface BallState {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  r: number;
  spin: number;
  /** Covered by the near leg or the body (a street trick): drawn under the figure. */
  behind?: boolean;
}

const ease = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

/** A board lying on the pitch: its width in world units (centred on the centre spot) and its own height ÷ width. */
export interface StageGround {
  w: number;
  ratio: number;
}

/**
 * The board is drawn tilted less than the pitch under it, so its words stay readable: its far edge this much of the
 * near edge's width, its height this share of its width × ratio (about a 28° tilt, whatever the camera).
 */
export const GROUND_FAR = 0.86;
export const GROUND_HEIGHT = 0.88;

export const halfOf = (seat: number): CrowdHalf => (seat === 0 ? 'you' : 'them');

/**
 * The ground camera: looking down at the board from the near side, steeper on a tall view, as close as the board and
 * the players standing at its near edge allow (binary search on the distance).
 */
/**
 * Where a kick is struck. A tall screen (players waiting below the board): in front of the near edge, far enough that
 * the upright figure doesn't stand over the near row, below the square's column (`x`). A wide screen (players waiting
 * beside the board, its near edge close to the game's controls): beside the board on the kicker's side, level with the
 * square's row, so the kicker never covers squares or runs down into the controls.
 */
const KICK_FRONT_Z = 2.6;
const KICK_SIDE_X = 2;
function kickSpot(gf: { d: number; near: number; wide: boolean }, boardW: number, side: -1 | 1, to: { x: number; z: number }, x: number): { x: number; z: number } {
  // In front of the players' waiting line too: the kicker is never behind the other player or their nameplate.
  if (!gf.wide) return { x, z: Math.max(gf.d / 2 + KICK_FRONT_Z, gf.near + 0.4) };
  return { x: side * (boardW / 2 + KICK_SIDE_X), z: THREE.MathUtils.clamp(to.z + 0.35, -gf.d / 2 + 0.6, gf.d / 2 - 0.2) };
}

export function fitGround(layout: StageLayout, n: number, g: StageGround) {
  const openW = Math.max(120, layout.width - layout.left - layout.right);
  const openH = Math.max(90, layout.height - layout.top - layout.bottom);
  const aspect = openW / openH;
  // Low enough that the far stand, its crowd and the floodlights stay in the frame above the board.
  const elev = aspect < 0.8 ? 0.8 : 0.58;
  const centre = aspect < 0.8 ? -0.3 : -0.3;
  // The top of the frame is the stadium's: the board and players stay below this (NDC).
  const ceiling = aspect < 0.8 ? 0.42 : 0.38;
  // The pitch depth the drawn board covers: its drawn height seen from this angle.
  const d = (g.w * g.ratio * GROUND_HEIGHT) / Math.sin(elev);
  // The players stand clear of the board: in front of its near edge on a tall view (an upright figure there would
  // cover the near row), beside it on a wide one (so the board, not the players, fills the height).
  const wide = aspect >= 1;
  const near = wide ? d / 2 - 0.6 : d / 2 + 4.4;
  const xs = Array.from({ length: n }, (_, i) => {
    if (wide) return (i % 2 === 0 ? -1 : 1) * (g.w / 2 + 2.6 + Math.floor(i / 2) * 2.4);
    return n === 1 ? 0 : ((i + 0.5) / n - 0.5) * g.w * 0.75;
  });
  const points: [number, number, number][] = [
    [-g.w / 2, 0, -d / 2],
    [g.w / 2, 0, -d / 2],
    [-g.w / 2, 0, d / 2],
    [g.w / 2, 0, d / 2],
    ...xs.flatMap((x): [number, number, number][] => [
      [x, 0, near + 0.4],
      [x, CUTOUT_H + 0.5, near],
    ]),
  ];
  const box = new THREE.Box3();
  for (const [x, , z] of points) box.expandByPoint(new THREE.Vector3(x, 0, z));
  const target = box.getCenter(new THREE.Vector3()).setY(0);
  const cam = new THREE.PerspectiveCamera(STAGE_FOV, aspect, 0.1, 400);
  const dir = new THREE.Vector3(0, Math.sin(elev), Math.cos(elev));
  const p = new THREE.Vector3();
  const place = (d: number) => {
    cam.position.copy(target).addScaledVector(dir, d);
    cam.lookAt(target);
    cam.updateMatrixWorld();
  };
  const fits = (d: number) => {
    place(d);
    return points.every(([x, y, z]) => {
      p.set(x, y, z).project(cam);
      return Math.abs(p.x) <= 0.96 && p.y <= ceiling && p.y >= -0.97 && p.z < 1;
    });
  };
  const search = () => {
    let lo = 4;
    let hi = 200;
    for (let i = 0; i < 24; i += 1) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid;
      else lo = mid;
    }
    return hi;
  };
  let hi = search();
  // The width usually binds first: re-centre the content vertically (slide the view along the pitch) and fit again.
  for (let pass = 0; pass < 3; pass += 1) {
    place(hi);
    let top = -Infinity;
    let bottom = Infinity;
    for (const [x, y, z] of points) {
      p.set(x, y, z).project(cam);
      top = Math.max(top, p.y);
      bottom = Math.min(bottom, p.y);
    }
    // The content sits low in the frame, the stadium above it.
    const mid = (top + bottom) / 2 - centre;
    if (Math.abs(mid) < 0.01) break;
    target.z -= (mid * hi * Math.tan(THREE.MathUtils.degToRad(STAGE_FOV / 2))) / Math.sin(elev);
    hi = search();
  }
  return { target, pos: target.clone().addScaledVector(dir, hi * 1.02), xs, near, wide, d, openW, openH };
}

/** Each seat's spot and the camera for a layout (pure: tested on its own). */
export function fitStage(layout: StageLayout, n: number) {
  const openW = Math.max(120, layout.width - layout.left - layout.right);
  const openH = Math.max(90, layout.height - layout.top - layout.bottom);
  const wings = layout.clear > 0;
  // How tall a figure is on screen: most of a band; under half of a tall open area (they stand, not tower).
  const preferred = wings ? Math.min(openH * 0.46, 360) : openH * 0.7;
  // Reserve a full slot for each player. Clamping individual positions at the
  // screen edge stacks the outer players when three share a narrow wing.
  const strip = Math.min(openW, openH * 5) * 0.94;
  const slot = wings ? (openW / 2 - layout.clear) / Math.ceil(n / 2) : strip / n;
  const figPx = n > 2 ? Math.min(preferred, Math.max(1, slot) / 0.68) : preferred;
  const tan = Math.tan(THREE.MathUtils.degToRad(STAGE_FOV / 2));
  const dist = (CUTOUT_H * openH) / (2 * tan * figPx);
  const ppu = figPx / CUTOUT_H;
  const xs: number[] = [];
  for (let i = 0; i < n; i += 1) {
    let px: number;
    if (wings) {
      // You on the left, the others alternate outwards on either side of the column.
      const side = i % 2 === 0 ? -1 : 1;
      const k = Math.floor(i / 2);
      const edge = openW / 2 - figPx * 0.32;
      px = side * (n > 2
        ? layout.clear + (k + 0.5) * Math.min(slot, figPx * 0.85)
        : Math.min(edge, layout.clear + figPx * 0.26 + 20));
    } else {
      // A very wide band keeps the seats together in its middle (they are one scene, not the screen's corners).
      const spread = n > 2 ? strip : Math.min(openW, openH * 5) * 0.5;
      px = ((i + 0.5) / n - 0.5) * spread;
    }
    xs.push(px / ppu);
  }
  const lookY = CUTOUT_H * 0.5 + (wings ? CUTOUT_H * 0.34 : CUTOUT_H * 0.06);
  return { openW, openH, wings, figPx, dist, ppu, xs, lookY };
}

export class StageDirector {
  readonly crowd: StageCrowd;
  reduced = false;
  /** The low tier: fewer kinds of kick. */
  lite = false;
  items: StageSeatItems[] = [];
  private lastKick: (KickKind | null)[] = [];
  private lastCheer: number[] = [];
  /** Which claims a ground board gets: the match kicks, or street tricks (`?moves=street`). */
  private kickSet: 'match' | 'street' = 'match';
  setKickSet(set: 'match' | 'street') {
    this.kickSet = set;
  }
  private lastStreet: (StreetTrick | null)[] = [];
  private actors: Actor[] = [];
  private home: Spot[] = [];
  private layoutKey = '';
  private fit = fitStage({ width: 390, height: 844, top: 0, bottom: 0, left: 0, right: 0, clear: 0 }, 2);
  private lastEvent = 0;
  private lastSeen = Infinity;
  private busyUntil = 0;
  private shots: { at: number; shot: Shot }[] = [];
  private active: number | null = null;
  private focus = 0;
  private balls: ({ t0: number; t1: number; from: THREE.Vector3; to: THREE.Vector3; arc?: number; r?: number; before?: 'feet' | 'toss' | 'flick'; shown?: number; foot?: THREE.Vector3; trick?: { kind: StreetTrick; t0: number; x: number; z: number; face: 1 | -1 }; off?: boolean } | null)[] = [];
  private lineups: (number | null)[] = [];
  readonly camPos = new THREE.Vector3(0, 3, 20);
  readonly camLook = new THREE.Vector3(0, 2, 0);
  private goalPos = new THREE.Vector3();
  private goalLook = new THREE.Vector3();
  private placed = false;
  private ground: StageGround | null = null;
  /** Screen px (the canvas's box) → the point on the pitch under it (the scene's camera). */
  private screenToGround: ((x: number, y: number) => THREE.Vector3 | null) | null = null;
  setScreenToGround(fn: ((x: number, y: number) => THREE.Vector3 | null) | null) {
    this.screenToGround = fn;
  }
  private groundFit: ReturnType<typeof fitGround> | null = null;
  /** The game's own set (its spots and camera), when it has one on the stage. */
  private set: StageSetLayout | null = null;
  private setAspect = 1;

  constructor(teams: StandTeams, seats: number) {
    this.crowd = new StageCrowd(teams);
    this.setSeats(seats);
  }

  get seats() {
    return this.actors.length;
  }

  /** A different number of seats (a gallery switching games keeps the one stage). */
  setSeats(n: number) {
    if (n === this.actors.length) return;
    this.actors = Array.from({ length: n }, (_, i) => this.actors[i] ?? { x: 0, z: LINE_Z, face: i % 2 ? -1 : 1, segments: [], pose: blankPose(), phase: (i * 0.37) % 1 });
    this.balls = Array.from({ length: n }, () => null);
    this.lastKick = Array.from({ length: n }, () => null);
    this.lastCheer = [];
    this.lineups = Array.from({ length: n }, () => null);
    this.layoutKey = '';
    this.placed = false;
  }

  setTeams(teams: StandTeams) {
    this.crowd.teams = teams;
  }

  sync(reduced: boolean, items: StageSeatItems[], lite = false) {
    this.reduced = reduced;
    this.lite = lite;
    this.items = items;
  }

  /** Recomputes the spots and camera when the open area changes. */
  setLayout(layout: StageLayout, now: number, ground: StageGround | null = null, set: StageSetLayout | null = null) {
    const key = `${layout.width}x${layout.height}:${layout.top},${layout.bottom},${layout.left},${layout.right},${layout.clear}:${this.actors.length}:${ground ? `${ground.w}x${ground.ratio.toFixed(3)}` : '-'}:${set ? JSON.stringify(set) : '-'}`;
    if (key === this.layoutKey) return;
    this.layoutKey = key;
    this.fit = fitStage(layout, this.actors.length);
    this.ground = ground;
    this.groundFit = ground ? fitGround(layout, this.actors.length, ground) : null;
    this.set = set;
    this.setAspect = Math.max(120, layout.width - layout.left - layout.right) / Math.max(90, layout.height - layout.top - layout.bottom);
    const spots = set ? this.actors.map((_, i) => set.spots[i] ?? set.spots[set.spots.length - 1]) : null;
    this.home = spots
      ? spots.map((s) => ({ x: s.x, z: s.z, face: s.x <= 0 ? 1 : -1 }))
      : this.groundFit
      ? this.groundFit.xs.map((x) => ({ x, z: this.groundFit!.near, face: x <= 0 ? 1 : -1 }))
      : this.fit.xs.map((x) => ({ x, z: LINE_Z, face: x <= 0 ? 1 : -1 }));
    if (!ground) this.balls = this.balls.map((b) => (b && b.shown !== undefined ? null : b));
    // Idle figures snap to their new spots; a figure mid-move finishes it and walks to its new spot after.
    this.actors.forEach((a, i) => {
      if (!a.segments.length) {
        a.x = this.home[i].x;
        a.z = this.home[i].z;
        a.face = this.home[i].face;
      } else this.run(i, this.freeAt(i, now), this.home[i]);
    });
    this.placed = false;
    this.keepBusy(now + 0.2);
  }

  busy(now: number) {
    return now < this.busyUntil;
  }
  keepBusy(until: number) {
    this.busyUntil = Math.max(this.busyUntil, until);
  }

  /** The cue's state as it is (a remounted scene): whose turn, without replaying old moments. */
  init(events: readonly StageEvent[], active: number | null) {
    this.lastEvent = events.reduce((m, e) => Math.max(m, e.id), 0);
    this.active = active;
    this.shots = [{ at: -100, shot: { kind: 'game' } }];
  }

  /** New cues. A backlog (the tab was hidden and the loop stopped) is skipped, not replayed. */
  consume(events: readonly StageEvent[], now: number) {
    const stale = now - this.lastSeen > 1;
    this.lastSeen = now;
    for (const e of events) {
      if (e.id <= this.lastEvent) continue;
      this.lastEvent = e.id;
      if (e.kind === 'turn') this.active = e.seat;
      if (stale) {
        // A backlog is not replayed, but a new board still clears the old one.
        if (e.kind === 'reset') this.reset(now);
        continue;
      }
      const s = e.seat;
      const valid = s !== null && s >= 0 && s < this.actors.length;
      if (e.kind === 'intro') this.intro(now);
      else if (e.kind === 'turn') this.turn(now);
      else if (e.kind === 'correct' && valid) this.correct(s, now);
      else if (e.kind === 'miss' && valid) this.miss(s, now);
      else if (e.kind === 'score' && valid) this.score(s, now);
      // Timed from when the game sent it (the 2D board shows the claim KICK_LAND_MS after that).
      else if (e.kind === 'kick' && valid && e.target) this.kick(s, e.target, Math.max(now - 0.5, Math.min(now, e.at / 1000)), !!e.finisher);
      else if (e.kind === 'shoot' && valid && e.point) this.shoot(s, e.point, Math.max(now - 0.5, Math.min(now, e.at / 1000)), e);
      else if (e.kind === 'win' && valid) this.win(s, now);
      else if (e.kind === 'draw') this.draw(now);
      else if (e.kind === 'celebrate' && valid) this.preview(s, now);
      else if (e.kind === 'lineup' && valid) this.lineup(s, now);
      else if (e.kind === 'reset') this.reset(now);
    }
  }

  /* ── cues ───────────────────────────────────────────────────────────── */

  private shot(at: number, shot: Shot) {
    this.shots = this.shots.filter((s) => s.at < at);
    this.shots.push({ at, shot });
  }

  private intro(now: number) {
    const r = this.reduced;
    const edge = this.set ? this.set.frame.w / 2 + 3 : (this.fit.openW / 2 + this.fit.figPx) / this.fit.ppu;
    this.actors.forEach((a, i) => {
      a.segments = [];
      if (r) return;
      a.x = this.home[i].x <= 0 ? -edge : edge;
      a.z = this.home[i].z;
      this.run(i, now + 0.9 + i * 0.25, this.home[i], 0.9);
    });
    this.lineups = this.lineups.map(() => null);
    const tifo = this.items[0]?.tifo;
    const raised = tifo ? this.crowd.raiseTifo('you', tifo, now, 6) : false;
    this.shots = [];
    this.shot(-100, { kind: raised && !r && !this.ground && !this.set ? 'stand' : 'game' });
    if (!r) this.shot(now + 1.8, { kind: 'game' });
    this.keepBusy(now + 4);
    this.placed = r;
  }

  /** A seat's answer goes in: their own tifo goes up in their half for a moment (not again while one is still up). */
  private cheer(seat: number, at: number) {
    const tifo = this.items[seat]?.tifo;
    if (this.reduced || !tifo || at - (this.lastCheer[seat] ?? -100) < CHEER_GAP_S) return;
    // A walk-on mosaic still up (or coming) keeps the stands: no cheer replaces it.
    if (this.crowd.raiseTifo(halfOf(seat), tifo, at, CHEER_S, true)) this.lastCheer[seat] = at;
  }

  private turn(now: number) {
    this.keepBusy(now + 1.2);
  }

  /** Moments arriving faster than a figure can act them out keep only the crowd's reaction. */
  private backedUp(seat: number, now: number) {
    return this.freeAt(seat, now) - now > 1;
  }

  private correct(seat: number, now: number) {
    this.crowd.react(halfOf(seat), 'applause', now, 2.2);
    this.cheer(seat, now);
    if (!this.reduced && !this.backedUp(seat, now)) this.act(seat, Math.max(now, this.freeAt(seat, now)), HOP_S, 'celebrate');
    this.keepBusy(now + 1.2);
  }

  private miss(seat: number, now: number) {
    this.crowd.react(halfOf(seat), 'ooh', now, 2.2);
    if (!this.reduced && !this.backedUp(seat, now)) this.act(seat, Math.max(now, this.freeAt(seat, now)), 1.3, 'groan');
    this.keepBusy(now + 1.5);
  }

  private score(seat: number, now: number) {
    if (this.backedUp(seat, now)) {
      this.crowd.react(halfOf(seat), 'erupt', now, 2.6);
      this.cheer(seat, now);
      return;
    }
    const start = Math.max(now, this.freeAt(seat, now));
    const a = this.actors[seat];
    const contact = start + (this.reduced ? 0 : CONTACT_S);
    if (!this.reduced) this.act(seat, start, STRIKE_S, 'strike', this.home[seat].x <= 0 ? 1 : -1);
    const from = new THREE.Vector3(this.home[seat].x + (a.face > 0 ? 0.5 : -0.5), 0.34, this.home[seat].z - 0.2);
    const to = new THREE.Vector3(this.home[seat].x * 0.3, 9, -34);
    this.balls[seat] = this.reduced ? null : { t0: contact, t1: contact + FLIGHT_S, from, to };
    this.crowd.react(halfOf(seat), 'erupt', contact, 2.6);
    this.cheer(seat, contact + FLIGHT_S);
    this.keepBusy(contact + FLIGHT_S + 0.3);
  }

  /** Onto the ground board: run to below the target, one of the kicks, the ball flies into it (lands KICK_LAND_MS after the cue). */
  private kick(seat: number, target: { x: number; y: number }, now: number, finisher: boolean) {
    const g = this.ground;
    const gf = this.groundFit;
    const hit = this.screenToGround?.(target.x, target.y) ?? null;
    if (!g || !gf || !hit) {
      this.correct(seat, now);
      return;
    }
    const to = hit.setY(0.3);
    const tricks = this.kickSet === 'street' ? ALL_TRICKS : this.items[seat]?.tricks ?? [];
    // A street trick lands later than a match kick (the game waits for the same time: STREET_KICK_LAND_MS).
    const land = now + (tricks.length ? STREET_KICK_LAND_MS : KICK_LAND_MS) / 1000;
    // The scorer's end of the stands goes up as it lands.
    this.crowd.react(halfOf(seat), finisher ? 'erupt' : 'applause', land, 2.4);
    if (this.reduced) {
      this.keepBusy(now + 0.4);
      return;
    }
    if (tricks.length) {
      this.streetKick(seat, to, now, finisher, tricks);
      return;
    }
    const kind = pickKick({ finisher, last: this.lastKick[seat] ?? null, lite: this.lite, rand: Math.random });
    this.lastKick[seat] = kind;
    const k = KICKS[kind];
    const a = this.actors[seat];
    a.segments = a.segments.filter((s) => s.t1 <= now);
    const side = this.home[seat].x <= 0 ? -1 : 1;
    // A backheel is struck facing away, from the far side of the ball.
    const stand = k.away ? -side : side;
    const spot = kickSpot(gf, g.w, side, to, THREE.MathUtils.clamp(to.x + stand * 0.7, -g.w / 2 - 1, g.w / 2 + 1));
    const runS = Math.max(0.3, KICK_LAND_MS / 1000 - k.contact - k.flight);
    a.segments.push({ t0: now, t1: now + runS, from: this.endPoint(a), to: spot, clip: 'run' });
    const towards: 1 | -1 = to.x >= spot.x ? 1 : -1;
    const face: 1 | -1 = k.away ? (-towards as 1 | -1) : towards;
    const end = this.act(seat, now + runS, k.length, `kick_${kind}`, face);
    const contact = now + runS + k.contact;
    const from = new THREE.Vector3(spot.x + (k.reach === undefined ? -stand * 0.45 : face * k.reach), k.strikeY, spot.z - 0.2);
    this.balls[seat] = { t0: contact, t1: contact + k.flight, from, to, arc: k.arc, r: 0.5, before: k.before, shown: now + runS, foot: new THREE.Vector3(spot.x - stand * 0.45, 0.5, spot.z - 0.2) };
    const back = this.run(seat, end, this.home[seat]);
    this.keepBusy(Math.max(land + 0.5, back + 0.1));
  }

  /** At the game's set: a run-up and one of the kicks (or a short strike), the ball flying to the point and, if it is off, back out. */
  private shoot(seat: number, point: { x: number; y: number; z: number }, now: number, o: { off?: boolean; quick?: boolean; finisher?: boolean; kick?: KickKind }) {
    const land = now + (o.quick ? QUICK_SHOT_LAND_MS : KICK_LAND_MS) / 1000;
    this.crowd.react(halfOf(seat), o.off ? 'ooh' : o.finisher ? 'erupt' : 'applause', land, 2.4);
    if (!o.off) this.cheer(seat, land);
    if (this.reduced) {
      this.keepBusy(now + 0.4);
      return;
    }
    const to = new THREE.Vector3(point.x, point.y, point.z);
    const a = this.actors[seat];
    const h = this.home[seat];
    a.segments = a.segments.filter((s) => s.t1 <= now);
    if (o.quick) {
      const contact = land - 0.58;
      // Struck from wherever the figure is (a celebration or run back it was in is cut short), then home.
      const at = this.endPoint(a);
      const right = point.x >= at.x;
      const strikeEnd = this.act(seat, contact - CONTACT_S, STRIKE_S, 'strike', right ? 1 : -1);
      const foot = new THREE.Vector3(at.x + (right ? 0.5 : -0.5), 0.36, at.z + 0.1);
      this.balls[seat] = { t0: contact, t1: land, from: foot, to, arc: 0.7, r: 0.42, shown: now, off: o.off };
      const back = this.run(seat, strikeEnd, h);
      this.keepBusy(Math.max(land + 1.2, back + 0.1));
      return;
    }
    const kind = o.kick ?? pickKick({ finisher: !!o.finisher, last: this.lastKick[seat] ?? null, lite: this.lite, rand: Math.random });
    this.lastKick[seat] = kind;
    const k = KICKS[kind];
    const side = h.x <= 0 ? -1 : 1;
    const stand = k.away ? -side : side;
    // Struck from between the seat's own spot and below the target, so the ball always has somewhere to go; pulled in
    // as far as the kick throws the figure (and the ball it meets) outwards, the way it will really face.
    const raw = this.set?.kickFrom === 'side' ? { x: h.x * 0.9, z: h.z + 1.2 } : { x: h.x * 0.45 + point.x * 0.3, z: h.z + 0.5 };
    const rawTowards: 1 | -1 = point.x >= raw.x ? 1 : -1;
    const rawFace: 1 | -1 = k.away ? (-rawTowards as 1 | -1) : rawTowards;
    const touch = k.reach !== undefined && rawFace === side ? Math.abs(k.reach) + 0.5 : 0;
    const margin = Math.max(2, 0.8 + kickReach(kind, rawFace, side), touch);
    const spot = { x: this.inView(raw.x, raw.z, margin), z: raw.z };
    const runS = Math.max(0.3, KICK_LAND_MS / 1000 - k.contact - k.flight);
    a.segments.push({ t0: now, t1: now + runS, from: this.endPoint(a), to: spot, clip: 'run' });
    const towards: 1 | -1 = point.x >= spot.x ? 1 : -1;
    const face: 1 | -1 = k.away ? (-towards as 1 | -1) : towards;
    const end = this.act(seat, now + runS, k.length, `kick_${kind}`, face);
    const contact = now + runS + k.contact;
    const from = new THREE.Vector3(spot.x + (k.reach === undefined ? -stand * 0.45 : face * k.reach), k.strikeY, spot.z - 0.2);
    this.balls[seat] = { t0: contact, t1: contact + k.flight, from, to, arc: Math.min(0.8, k.arc), r: 0.42, before: k.before, shown: now + runS, foot: new THREE.Vector3(spot.x - stand * 0.45, 0.5, spot.z - 0.2), off: o.off };
    // A big one that goes in: the seat's own celebration back on its own spot, off the board the player still reads
    // (struck from in front of it, it would stand over a row's clue; a winner's comes with the win).
    let back = this.run(seat, end, h);
    if (!o.off && !o.finisher) {
      const celebration = celebrationOf(this.items[seat]?.celebration ?? 'classic');
      back = this.act(seat, Math.max(back, land + 0.1), celebration.length + 0.2, `celebrate_${celebration.id}`, h.x <= 0 ? 1 : -1);
    }
    this.keepBusy(Math.max(land + 1.2, back + 0.1));
  }

  /** A street trick on the spot below the square; the ball leaves for it at the trick's last touch. */
  private streetKick(seat: number, to: THREE.Vector3, now: number, finisher: boolean, pool: readonly StreetTrick[]) {
    const g = this.ground!;
    const gf = this.groundFit!;
    const trick = pickStreet({ finisher, last: this.lastStreet[seat] ?? null, lite: this.lite, rand: Math.random, pool });
    this.lastStreet[seat] = trick;
    const d = STREET[trick];
    const release = streetRelease(trick);
    const a = this.actors[seat];
    a.segments = a.segments.filter((s) => s.t1 <= now);
    const side = this.home[seat].x <= 0 ? -1 : 1;
    const spot = kickSpot(gf, g.w, side as -1 | 1, to, THREE.MathUtils.clamp(to.x + side * 1.1, -g.w / 2 - 1.5, g.w / 2 + 1.5));
    // A long trick (the header juggle) flies faster, so every trick lands at STREET_KICK_LAND_MS.
    const flight = Math.max(0.35, Math.min(d.flight, STREET_KICK_LAND_MS / 1000 - 0.3 - release));
    const runS = Math.max(0.3, STREET_KICK_LAND_MS / 1000 - release - flight);
    a.segments.push({ t0: now, t1: now + runS, from: this.endPoint(a), to: spot, clip: 'run' });
    const face: 1 | -1 = to.x >= spot.x ? 1 : -1;
    const t0 = now + runS;
    const end = this.act(seat, t0, streetLength(trick), `street_${trick}`, face);
    const contact = t0 + release;
    const rel = streetBall(trick, release, face);
    const from = new THREE.Vector3(spot.x + rel.dx + streetShift(trick, release) * face, rel.y, spot.z - 0.05);
    this.balls[seat] = { t0: contact, t1: contact + flight, from, to, arc: d.arc, r: STREET_BALL_R * 1.3, shown: t0, trick: { kind: trick, t0, x: spot.x, z: spot.z - 0.05, face } };
    const back = this.run(seat, end, this.home[seat]);
    this.keepBusy(Math.max(contact + flight + 0.5, back + 0.1));
  }

  private win(seat: number, now: number) {
    const winner = halfOf(seat);
    if (this.actors.length > 1) this.crowd.lower(winner === 'you' ? 'them' : 'you');
    const tifo = this.items[seat]?.tifo;
    // Rivals share a half: another rival's tifo there comes down too, so only the winner's flies.
    if (tifo && this.actors.some((_, i) => i !== seat && halfOf(i) === winner)) this.crowd.lower(winner);
    if (tifo) this.crowd.raiseTifo(winner, tifo, now + 0.1, 7);
    this.crowd.react(winner, 'erupt', now, 7);
    if (this.actors.length > 1) this.crowd.react(winner === 'you' ? 'them' : 'you', 'despair', now, 5);
    if (this.reduced) {
      this.keepBusy(now + 0.5);
      return;
    }
    this.actors.forEach((_, i) => {
      if (i !== seat) this.groanNow(i, now, 0, 2.2);
    });
    this.celebrate(seat, now);
  }

  /**
   * x pulled in so a figure there (`margin`: how far its pose reaches sideways) stays in the picture: a spot nearer the
   * camera than the set sees less width, and on a narrow phone the set already fills it.
   */
  private inView(x: number, z: number, margin: number): number {
    if (!this.set) return x;
    const fr = this.set.frame;
    const d = frameDistance(fr, this.setAspect, STAGE_FOV);
    const half = Math.tan((STAGE_FOV * Math.PI) / 360) * this.setAspect * Math.max(1, d - (z - fr.z)) - margin;
    return half > 0 ? THREE.MathUtils.clamp(x, fr.x - half, fr.x + half) : fr.x;
  }

  /** Where a celebration plays: out front in the middle of a band; in a wing, a step forward on the spot. */
  private celebrateSpot(seat: number): { x: number; z: number } {
    const h = this.home[seat];
    if (this.set) return { x: this.inView(h.x * (this.set.kickFrom === 'side' ? 0.95 : 0.55), h.z + 1.2, 1.4), z: h.z + 1.2 };
    if (this.groundFit) return this.groundFit.wide ? { x: h.x, z: h.z + 1.6 } : { x: h.x * 0.3, z: h.z + 0.4 };
    return this.fit.wings ? { x: h.x, z: h.z + 1.2 } : { x: h.x * 0.25, z: h.z + 1.4 };
  }

  private celebrate(seat: number, now: number) {
    const a = this.actors[seat];
    // Already celebrating the shot that won it (a big hit's own celebration): keep it, give it the camera.
    const going = a.segments.find((s) => s.clip.startsWith('celebrate_') && s.t1 > now);
    if (going) {
      if (!this.fit.wings && !this.ground) {
        this.shot(Math.max(now, going.t0 - 0.4), { kind: 'celebrate', seat });
        this.shot(going.t1 + 0.4, { kind: 'game' });
      }
      this.keepBusy(going.t1 + 2.2);
      return;
    }
    a.segments = a.segments.filter((s) => s.t1 <= now);
    const there = this.run(seat, now, this.celebrateSpot(seat));
    const celebration = celebrationOf(this.items[seat]?.celebration ?? 'classic');
    const face: 1 | -1 = this.home[seat].x <= 0 ? 1 : -1;
    const end = this.act(seat, there + 0.05, celebration.length + 0.4, `celebrate_${celebration.id}`, face);
    // The board lying on the pitch follows the camera: it holds still (a close-up would swing the board away).
    if (!this.fit.wings && !this.ground) {
      this.shot(Math.max(now, there - 0.4), { kind: 'celebrate', seat });
      this.shot(end + 0.4, { kind: 'game' });
    }
    this.run(seat, end + 0.6, this.home[seat], 0.8);
    this.keepBusy(end + 2.2);
  }

  private draw(now: number) {
    this.crowd.react('you', 'applause', now + 0.5, 2.6);
    this.crowd.react('them', 'applause', now + 0.5, 2.6);
    if (!this.reduced) this.actors.forEach((_, i) => this.groanNow(i, now, 0.4, 1.8));
    this.keepBusy(now + 3);
  }

  /** It's over and this seat didn't win it: a celebration still queued from its last shot gives way to the groan. */
  private groanNow(seat: number, now: number, delay: number, length: number) {
    const a = this.actors[seat];
    const cut = a.segments.findIndex((s) => s.clip.startsWith('celebrate') && s.t1 > now);
    if (cut >= 0) a.segments = a.segments.slice(0, cut);
    const end = this.act(seat, Math.max(now + delay, this.freeAt(seat, now)), length, 'groan');
    if (cut >= 0) this.run(seat, end, this.home[seat]);
  }

  private preview(seat: number, now: number) {
    const half = halfOf(seat);
    const tifo = this.items[seat]?.tifo;
    if (tifo) this.crowd.raiseTifo(half, tifo, now + 0.3, 6);
    this.crowd.react(half, 'erupt', now + 0.3, 4);
    if (!this.reduced) this.celebrate(seat, now);
  }

  private lineup(seat: number, now: number) {
    this.lineups[seat] = this.reduced ? now - LINEUP_WALK_S : now;
    this.crowd.react(halfOf(seat), 'applause', now + 0.6, 2.4);
    this.keepBusy(now + LINEUP_WALK_S + 0.3);
  }

  private reset(now: number) {
    this.crowd.calm();
    this.lastCheer = [];
    this.lineups = this.lineups.map(() => null);
    this.balls = this.balls.map(() => null);
    this.active = null;
    this.actors.forEach((a, i) => {
      a.segments = a.segments.filter((s) => s.t1 <= now);
      if (this.reduced) {
        a.x = this.home[i].x;
        a.z = this.home[i].z;
      } else this.run(i, now, this.home[i]);
    });
    this.shots = [{ at: -100, shot: { kind: 'game' } }];
    this.keepBusy(now + 1.4);
  }

  private run(seat: number, t0: number, to: { x: number; z: number }, slow = 1): number {
    const a = this.actors[seat];
    const from = this.endPoint(a);
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    if (dist < 0.05) return t0;
    const t1 = t0 + Math.max(0.3, dist / (RUN_SPEED * slow));
    a.segments.push({ t0, t1, from, to, clip: 'run' });
    return t1;
  }

  private act(seat: number, t0: number, length: number, clip: string, face?: 1 | -1): number {
    this.actors[seat].segments.push({ t0, t1: t0 + length, clip, face });
    return t0 + length;
  }

  private endPoint(a: Actor): { x: number; z: number } {
    for (let i = a.segments.length - 1; i >= 0; i -= 1) {
      const to = a.segments[i].to;
      if (to) return to;
    }
    return { x: a.x, z: a.z };
  }

  private freeAt(seat: number, now: number) {
    return this.actors[seat].segments.reduce((m, s) => Math.max(m, s.t1), now);
  }

  /* ── every frame ────────────────────────────────────────────────────── */

  update(now: number, dt: number) {
    for (let i = 0; i < this.actors.length; i += 1) this.poseActor(i, now);
    this.aim(now, dt);
  }

  /** The pitch depth under the board (0 without one). */
  get groundDepth(): number {
    return this.groundFit?.d ?? 0;
  }

  idle(seat: number): boolean {
    return this.actors[seat]?.segments.length === 0;
  }

  pose(seat: number): CutoutPose {
    return this.actors[seat].pose;
  }

  get turnSeat(): number | null {
    return this.active !== null && this.active >= 0 && this.active < this.actors.length ? this.active : null;
  }

  private poseActor(seat: number, now: number) {
    const a = this.actors[seat];
    while (a.segments.length && a.segments[0].t1 <= now) {
      const done = a.segments.shift()!;
      if (done.to) {
        a.x = done.to.x;
        a.z = done.to.z;
      }
      if (done.face) a.face = done.face;
    }
    const seg = a.segments.find((s) => s.t0 <= now);
    const p = a.pose;
    const yaw = () => (a.face > 0 ? Math.PI / 2 : -Math.PI / 2);
    if (seg?.from && seg.to) {
      const k = ease((now - seg.t0) / (seg.t1 - seg.t0));
      const dx = seg.to.x - seg.from.x;
      const dz = seg.to.z - seg.from.z;
      const speed = Math.hypot(dx, dz) / Math.max(0.1, seg.t1 - seg.t0);
      if (Math.abs(dx) > 0.3) a.face = dx > 0 ? 1 : -1;
      clipPose(p, 'run', now - seg.t0, yaw(), now, a.phase, speed);
      p.x = seg.from.x + dx * k;
      p.z = seg.from.z + dz * k;
      a.x = p.x;
      a.z = p.z;
      return;
    }
    if (seg?.clip.startsWith('kick_')) {
      if (seg.face) a.face = seg.face;
      kickPose(p, seg.clip.slice(5) as KickKind, now - seg.t0, a.face);
    } else if (seg?.clip.startsWith('street_')) {
      if (seg.face) a.face = seg.face;
      const trick = seg.clip.slice(7) as StreetTrick;
      streetPose(p, trick, now - seg.t0, a.face);
      p.x = a.x + streetShift(trick, now - seg.t0) * a.face;
      p.z = a.z;
      return;
    } else if (seg) {
      if (seg.face) a.face = seg.face;
      clipPose(p, seg.clip, now - seg.t0, yaw(), now, a.phase);
    } else {
      const h = this.home[seat];
      if (h && Math.abs(a.x - h.x) < 0.5 && Math.abs(a.z - h.z) < 0.5) a.face = h.face;
      clipPose(p, 'idle', 0, yaw(), now, a.phase);
    }
    p.x = a.x;
    // Whoever's turn it is stands a step forward (towards the camera).
    p.z = a.z + (this.turnSeat === seat && !seg ? 0.6 : 0);
  }

  ball(seat: number, now: number, out: BallState): BallState {
    const b = this.balls[seat];
    out.visible = false;
    if (!b || now < (b.shown ?? b.t0 - 0.5)) return out;
    if (b.off && now > b.t1 && now < b.t1 + 0.95) {
      // Off the set and back down onto the grass.
      const t = now - b.t1;
      const away = Math.sign(b.to.x - b.from.x) || 1;
      out.visible = true;
      out.r = b.r ?? 0.42;
      out.behind = false;
      out.x = b.to.x - away * 1.6 * t;
      out.y = Math.max(out.r, b.to.y + 2.6 * t - 9.5 * t * t);
      out.z = b.to.z + 5.5 * t;
      out.spin = 14 - t * 9;
      return out;
    }
    if (now > b.t1) {
      this.balls[seat] = null;
      return out;
    }
    out.visible = true;
    out.r = b.r ?? 0.32;
    out.behind = false;
    if (b.trick && now < b.t0) {
      const tr = b.trick;
      const t = now - tr.t0;
      const at = streetBall(tr.kind, t, tr.face);
      out.x = tr.x + at.dx + streetShift(tr.kind, t) * tr.face;
      out.y = at.y;
      out.z = tr.z;
      out.spin = t * 6;
      out.behind = at.behind;
      return out;
    }
    if (now < b.t0) {
      out.x = b.from.x;
      out.z = b.from.z;
      out.spin = 0;
      const start = b.shown ?? b.t0;
      const k = THREE.MathUtils.clamp((now - start) / Math.max(0.05, b.t0 - start), 0, 1);
      // Tossed from the hands (up, then down to the strike) or flicked off the toe (up to the head); else at the feet.
      if (b.before === 'toss') out.y = THREE.MathUtils.lerp(2, b.from.y, k) + 2.2 * Math.sin(Math.PI * k);
      else if (b.before === 'flick') out.y = THREE.MathUtils.lerp(0.4, b.from.y, k) + 1.2 * Math.sin(Math.PI * k);
      else out.y = b.from.y;
      return out;
    }
    const k = (now - b.t0) / (b.t1 - b.t0);
    if (b.trick) out.r = THREE.MathUtils.lerp(b.r ?? 0.32, 0.5, Math.min(1, k * 2));
    out.x = THREE.MathUtils.lerp(b.from.x, b.to.x, k);
    out.z = THREE.MathUtils.lerp(b.from.z, b.to.z, k);
    out.y = THREE.MathUtils.lerp(b.from.y, b.to.y, k) + 4 * (b.arc ?? 1.25) * k * (1 - k);
    out.spin = k * 14;
    return out;
  }

  /** A seat's teammate `k` (0–9) walking out to two rows behind them; null before a lineup or after a reset. */
  teammate(seat: number, k: number, now: number, out: { x: number; z: number; walking: boolean }): typeof out | null {
    const at = this.lineups[seat];
    const h = this.home[seat];
    if (at === null || at === undefined || !h) return null;
    const row = k < 5 ? 0 : 1;
    const col = (k % 5) - 2;
    const side = h.x <= 0 ? -1 : 1;
    const gx = h.x + side * 0.4 + col * 0.78 + row * 0.39;
    const gz = h.z - 1.5 - row * 1.1;
    const t = (now - at - k * 0.06) / LINEUP_WALK_S;
    const e = ease(t);
    const startX = side * ((this.fit.openW / 2 + 80) / this.fit.ppu + 2);
    out.x = THREE.MathUtils.lerp(startX, gx, e);
    out.z = gz;
    out.walking = t < 1;
    return out;
  }

  /* ── camera ─────────────────────────────────────────────────────────── */

  private currentShot(now: number): Shot {
    let shot: Shot = { kind: 'game' };
    for (const s of this.shots) if (s.at <= now) shot = s.shot;
    return shot;
  }

  private aim(now: number, dt: number) {
    const f = this.fit;
    const shot = this.currentShot(now);
    // A band leans a little towards whoever's turn it is; wings never pan (a figure would slide under the column).
    const turn = this.turnSeat;
    const focusGoal = !f.wings && !this.ground && turn !== null && this.home[turn] ? this.home[turn].x * 0.18 : 0;
    const fk = 1 - Math.exp(-3 * Math.min(dt, 0.1));
    this.focus += (focusGoal - this.focus) * fk;
    if (Math.abs(focusGoal - this.focus) < 0.005) this.focus = focusGoal;
    else this.keepBusy(now + 0.1);
    if (this.set) {
      const fr = this.set.frame;
      const d = frameDistance(fr, this.setAspect, STAGE_FOV);
      if (shot.kind === 'celebrate') {
        const s = this.celebrateSpot(shot.seat);
        // A step in and towards the winner, with the whole set still in the picture (what won is on it).
        this.goalPos.set(fr.x + (s.x - fr.x) * 0.45, fr.y + 0.2, fr.z + d * 0.97);
        this.goalLook.set(fr.x + (s.x - fr.x) * 0.12, fr.y, fr.z);
      } else {
        this.goalPos.set(fr.x + this.focus * 0.5, fr.y + Math.sin(fr.tilt) * d, fr.z + Math.cos(fr.tilt) * d);
        this.goalLook.set(fr.x + this.focus * 0.2, fr.y, fr.z);
      }
    } else if (this.groundFit) {
      this.goalPos.copy(this.groundFit.pos);
      this.goalLook.copy(this.groundFit.target);
    } else if (shot.kind === 'stand') {
      this.goalPos.set(0, 5.5, LINE_Z + 4);
      this.goalLook.set(0, 9, -30);
    } else if (shot.kind === 'celebrate') {
      const s = this.celebrateSpot(shot.seat);
      const d = f.dist * 0.78;
      this.goalPos.set(s.x, f.lookY + 0.3, s.z + d);
      this.goalLook.set(s.x, f.lookY, s.z);
    } else {
      this.goalPos.set(this.focus, f.lookY + 0.5, LINE_Z + f.dist);
      this.goalLook.set(this.focus, f.lookY, LINE_Z);
    }
    if (!this.placed || this.reduced) {
      this.camPos.copy(this.goalPos);
      this.camLook.copy(this.goalLook);
      this.placed = true;
      return;
    }
    const k = 1 - Math.exp(-2.6 * Math.min(dt, 0.1));
    this.camPos.lerp(this.goalPos, k);
    this.camLook.lerp(this.goalLook, k);
    // The last centimetres snap (an eased glide's long tail would hold the loop at 60 fps for seconds).
    if (this.camPos.distanceToSquared(this.goalPos) < 0.004 && this.camLook.distanceToSquared(this.goalLook) < 0.004) {
      this.camPos.copy(this.goalPos);
      this.camLook.copy(this.goalLook);
    } else this.keepBusy(now + 0.1);
  }
}

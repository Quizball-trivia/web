'use client';

/**
 * The boards group's pieces inside the stage canvas (lazy: three.js stays out of the gallery's 2D chunk). Every frame,
 * after the stage's camera is set: the game's DOM board is mapped onto the pitch (true perspective, its near edge
 * where the seats stand), its pins are stood on it, and the seats' own figures act out the rig's events — runs, the
 * seven kicks with their bought ball, token walks with the ball at their feet, groans, hops and their celebration.
 * The camera is the game's shot: framed so the board, the figures and the stands above them all fit the open area.
 */

import { memo, useEffect, useRef, useState, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { quadMatrix3d } from '@/features/stage/homography';
import { KICKS, kickPose, pickKick, type KickKind } from '@/features/stage/kicks';
import { StageFigure, emptyFigure, placeFigure, pxPerUnitAt, toScreen, type FigureEls } from '@/features/stage/StageFigures';
import { STAGE_FOV } from '@/features/stage/stage.director';
import { stageBurst, type StageShot } from '@/features/stage/stageExtras';
import { KICK_LAND_MS } from '@/features/stage/stageTiming';
import { celebrationOf } from '@/features/locker-games/items';
import { CUTOUT_H, blankPose, clipPose, type CutoutPose } from '@/features/zone-match/zoneMatch3d.director';
import { ballImage } from '@/features/zone-match/zoneMatch.ballSkin';
import type { BoardSpec, Rig, RigEvent, RigSeat, Spot } from './rig';

const now = () => performance.now() / 1000;
const RUN_SPEED = 8;
const HOP_S = 0.85;

const ease = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

/* ── the cast: each seat's figure and ball ─────────────────────────── */

interface Seg {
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
  segs: Seg[];
  pose: CutoutPose;
  phase: number;
}

interface Flight {
  t0: number;
  t1: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  arc: number;
  before: 'feet' | 'toss' | 'flick';
  shown: number;
}

export interface BallOut {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  spin: number;
}

/** Each seat's figure on the board: plain state posed every frame (the stage director's moves, on the game's board). */
export class Cast {
  actors: Actor[] = [];
  home: Spot[] = [];
  flights: (Flight | null)[] = [];
  lastKick: (KickKind | null)[] = [];
  reduced = false;
  lite = false;
  busyUntil = 0;

  constructor(n: number) {
    this.setSeats(n);
  }

  setSeats(n: number) {
    if (n === this.actors.length) return;
    this.actors = Array.from({ length: n }, (_, i) => this.actors[i] ?? { x: 0, z: 0, face: 1, segs: [], pose: blankPose(), phase: (i * 0.37) % 1 });
    this.flights = Array.from({ length: n }, () => null);
    this.lastKick = Array.from({ length: n }, () => null);
  }

  keepBusy(until: number) {
    this.busyUntil = Math.max(this.busyUntil, until);
  }

  busy(t: number) {
    return t < this.busyUntil;
  }

  /** New spots (a new framing): idle figures snap there, a moving one walks there when it is done. */
  setHomes(spots: Spot[], t: number, snap: boolean) {
    this.home = spots;
    this.actors.forEach((a, i) => {
      const h = spots[i];
      if (!h) return;
      if (!a.segs.length || snap) {
        a.segs = [];
        a.x = h.x;
        a.z = h.z;
        a.face = h.face;
      } else this.run(i, this.freeAt(i, t), h);
    });
  }

  freeAt(i: number, t: number) {
    return this.actors[i].segs.reduce((m, s) => Math.max(m, s.t1), t);
  }

  idle(i: number) {
    return this.actors[i].segs.length === 0;
  }

  endPoint(a: Actor) {
    for (let k = a.segs.length - 1; k >= 0; k -= 1) {
      const to = a.segs[k].to;
      if (to) return to;
    }
    return { x: a.x, z: a.z };
  }

  run(i: number, t0: number, to: { x: number; z: number }, slow = 1): number {
    const a = this.actors[i];
    const from = this.endPoint(a);
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    if (dist < 0.05) return t0;
    const t1 = t0 + Math.max(0.3, dist / (RUN_SPEED * slow));
    a.segs.push({ t0, t1, from, to, clip: 'run' });
    this.keepBusy(t1 + 0.1);
    return t1;
  }

  act(i: number, t0: number, length: number, clip: string, face?: 1 | -1): number {
    this.actors[i].segs.push({ t0, t1: t0 + length, clip, face });
    this.keepBusy(t0 + length + 0.1);
    return t0 + length;
  }

  /** The walk-on: everyone runs in from the side they stand on. */
  intro(t: number, edge: number) {
    this.actors.forEach((a, i) => {
      a.segs = [];
      this.flights[i] = null;
      const h = this.home[i];
      if (!h || this.reduced) return;
      a.x = h.x <= 0 ? -edge : edge;
      a.z = h.z;
      this.run(i, t + 0.5 + i * 0.25, h, 0.9);
    });
  }

  hop(i: number, t: number) {
    if (this.reduced || this.freeAt(i, t) - t > 1) return;
    this.act(i, Math.max(t, this.freeAt(i, t)), HOP_S, 'celebrate');
  }

  groan(i: number, t: number, length = 1.3) {
    if (this.reduced || this.freeAt(i, t) - t > 1) return;
    this.act(i, Math.max(t, this.freeAt(i, t)), length, 'groan');
  }

  /** Run to the near edge under the target, strike it with one of the kicks, the ball lands KICK_LAND_MS after `t`. */
  kick(i: number, t: number, to: THREE.Vector3, finisher: boolean, nearZ: number, halfW: number, r: number) {
    const land = t + KICK_LAND_MS / 1000;
    if (this.reduced) {
      this.keepBusy(t + 0.4);
      return land;
    }
    const kind = pickKick({ finisher, last: this.lastKick[i], lite: this.lite, rand: Math.random });
    this.lastKick[i] = kind;
    const k = KICKS[kind];
    const a = this.actors[i];
    a.segs = a.segs.filter((s) => s.t1 <= t);
    const h = this.home[i] ?? { x: 0, z: nearZ, face: 1 };
    const side = h.x <= 0 ? -1 : 1;
    const stand = k.away ? -side : side;
    const spot = { x: THREE.MathUtils.clamp(to.x + stand * 0.7, -halfW - 1, halfW + 1), z: nearZ + 1.3 };
    const runS = Math.max(0.3, KICK_LAND_MS / 1000 - k.contact - k.flight);
    a.segs.push({ t0: t, t1: t + runS, from: this.endPoint(a), to: spot, clip: 'run' });
    const towards: 1 | -1 = to.x >= spot.x ? 1 : -1;
    const face: 1 | -1 = k.away ? (-towards as 1 | -1) : towards;
    const end = this.act(i, t + runS, k.length, `kick_${kind}`, face);
    const contact = t + runS + k.contact;
    this.flights[i] = {
      t0: contact,
      t1: contact + k.flight,
      from: new THREE.Vector3(spot.x - stand * 0.45, k.strikeY, spot.z - 0.2),
      to: to.clone().setY(r),
      arc: k.arc,
      before: k.before,
      shown: t + runS,
    };
    const back = this.run(i, end, h);
    this.keepBusy(Math.max(land + 0.5, back + 0.1));
    return land;
  }

  /** Their catalogue celebration at `spot` (null: where they stand), then back home. */
  celebrate(i: number, t: number, celebration: string, spot: { x: number; z: number } | null, home = true) {
    if (this.reduced) return t;
    const a = this.actors[i];
    a.segs = a.segs.filter((s) => s.t1 <= t);
    const there = spot ? this.run(i, t, spot) : t;
    const c = celebrationOf(celebration);
    const face: 1 | -1 = (this.home[i]?.x ?? 0) <= 0 ? 1 : -1;
    const end = this.act(i, there + 0.05, c.length + 0.4, `celebrate_${c.id}`, face);
    if (home && this.home[i]) this.run(i, end + 0.6, this.home[i], 0.8);
    return end;
  }

  /** A new board: everyone back to their spot, no ball in the air. */
  reset(t: number) {
    this.actors.forEach((a, i) => {
      a.segs = a.segs.filter((s) => s.t1 <= t);
      this.flights[i] = null;
      if (this.home[i]) this.run(i, t, this.home[i]);
    });
  }

  update(t: number, turn: number | null) {
    for (let i = 0; i < this.actors.length; i += 1) {
      const a = this.actors[i];
      while (a.segs.length && a.segs[0].t1 <= t) {
        const done = a.segs.shift()!;
        if (done.to) {
          a.x = done.to.x;
          a.z = done.to.z;
        }
        if (done.face) a.face = done.face;
      }
      const seg = a.segs.find((s) => s.t0 <= t);
      const p = a.pose;
      const yaw = a.face > 0 ? Math.PI / 2 : -Math.PI / 2;
      if (seg?.from && seg.to) {
        const k = ease((t - seg.t0) / (seg.t1 - seg.t0));
        const dx = seg.to.x - seg.from.x;
        const dz = seg.to.z - seg.from.z;
        const speed = Math.hypot(dx, dz) / Math.max(0.1, seg.t1 - seg.t0);
        if (Math.abs(dx) > 0.3) a.face = dx > 0 ? 1 : -1;
        clipPose(p, 'run', t - seg.t0, a.face > 0 ? Math.PI / 2 : -Math.PI / 2, t, a.phase, speed);
        p.x = seg.from.x + dx * k;
        p.z = seg.from.z + dz * k;
        a.x = p.x;
        a.z = p.z;
      } else {
        if (seg?.clip.startsWith('kick_')) {
          if (seg.face) a.face = seg.face;
          kickPose(p, seg.clip.slice(5) as KickKind, t - seg.t0, a.face);
        } else if (seg) {
          if (seg.face) a.face = seg.face;
          clipPose(p, seg.clip, t - seg.t0, a.face > 0 ? Math.PI / 2 : -Math.PI / 2, t, a.phase);
        } else {
          const h = this.home[i];
          if (h && Math.abs(a.x - h.x) < 0.5 && Math.abs(a.z - h.z) < 0.5) a.face = h.face;
          clipPose(p, 'idle', 0, yaw, t, a.phase);
        }
        p.x = a.x;
        // Whoever's turn it is stands a step forward.
        p.z = a.z + (turn === i && !seg ? 0.5 : 0);
      }
    }
  }

  /** A kicked ball (in flight, or at the striker's feet before it). */
  flight(i: number, t: number, out: BallOut): BallOut {
    const b = this.flights[i];
    out.visible = false;
    if (!b || t < b.shown) return out;
    if (t > b.t1) {
      this.flights[i] = null;
      return out;
    }
    out.visible = true;
    if (t < b.t0) {
      out.x = b.from.x;
      out.z = b.from.z;
      out.spin = 0;
      const k = THREE.MathUtils.clamp((t - b.shown) / Math.max(0.05, b.t0 - b.shown), 0, 1);
      if (b.before === 'toss') out.y = THREE.MathUtils.lerp(2, b.from.y, k) + 2.2 * Math.sin(Math.PI * k);
      else if (b.before === 'flick') out.y = THREE.MathUtils.lerp(0.4, b.from.y, k) + 1.2 * Math.sin(Math.PI * k);
      else out.y = b.from.y;
      return out;
    }
    const k = (t - b.t0) / (b.t1 - b.t0);
    out.x = THREE.MathUtils.lerp(b.from.x, b.to.x, k);
    out.z = THREE.MathUtils.lerp(b.from.z, b.to.z, k);
    out.y = THREE.MathUtils.lerp(b.from.y, b.to.y, k) + 4 * b.arc * k * (1 - k);
    out.spin = k * 14;
    return out;
  }
}

/* ── framing ───────────────────────────────────────────────────────── */

interface FitPoint {
  p: THREE.Vector3;
  l: number;
  r: number;
  t: number;
  b: number;
}

export interface BoardFit {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  homes: Spot[];
  w: number;
  d: number;
  z: number;
  wide: boolean;
  /** The far stand, where the walk-on starts. */
  standPos: THREE.Vector3;
  standLook: THREE.Vector3;
}

const _p = new THREE.Vector3();

/**
 * The game's camera: from `elev` above the pitch, as close as the board (with its pins' room round it), the figures
 * and any extra pieces allow inside the open area, with the top share kept for the stands (binary search on the
 * distance, then re-centred, as the stage's own ground fit).
 */
export function fitBoard(spec: BoardSpec, openW: number, openH: number, n: number, ratio: number): BoardFit {
  const aspect = openW / openH;
  const wide = aspect >= 1.15;
  const w = spec.worldW;
  const d = w * ratio;
  const z = spec.centerZ;
  const homes = spec.homes({ n, w, d, z, wide });
  const elev = wide ? spec.elev.wide : spec.elev.tall;
  const top = openH * (wide ? spec.stands.wide : spec.stands.tall);
  const fh = CUTOUT_H;
  const pad = spec.pads;
  const pts: FitPoint[] = [
    { p: new THREE.Vector3(-w / 2, 0, z - d / 2), l: pad.left, r: 0, t: pad.top, b: 0 },
    { p: new THREE.Vector3(w / 2, 0, z - d / 2), l: 0, r: pad.right, t: pad.top, b: 0 },
    { p: new THREE.Vector3(w / 2, 0, z + d / 2), l: 0, r: pad.right, t: 0, b: pad.bottom },
    { p: new THREE.Vector3(-w / 2, 0, z + d / 2), l: pad.left, r: 0, t: 0, b: pad.bottom },
    ...homes.flatMap((h) => [
      { p: new THREE.Vector3(h.x, 0, h.z + 0.4), l: 0, r: 0, t: 0, b: 6 },
      { p: new THREE.Vector3(h.x, fh + 0.2, h.z), l: 28, r: 28, t: 22, b: 0 },
    ]),
  ];
  const cam = new THREE.PerspectiveCamera(STAGE_FOV, aspect, 0.1, 400);
  const dir = new THREE.Vector3(0, Math.sin(elev), Math.cos(elev));
  const target = new THREE.Vector3(0, 0, z);
  const place = (dist: number) => {
    cam.position.copy(target).addScaledVector(dir, dist);
    cam.lookAt(target);
    cam.updateMatrixWorld();
  };
  const box = { l: 0, r: 0, t: 0, b: 0, ok: true };
  const measure = () => {
    box.l = Infinity;
    box.r = -Infinity;
    box.t = Infinity;
    box.b = -Infinity;
    box.ok = true;
    for (const q of pts) {
      _p.copy(q.p).project(cam);
      if (_p.z >= 1) box.ok = false;
      const x = ((_p.x + 1) / 2) * openW;
      const y = ((1 - _p.y) / 2) * openH;
      box.l = Math.min(box.l, x - q.l);
      box.r = Math.max(box.r, x + q.r);
      box.t = Math.min(box.t, y - q.t);
      box.b = Math.max(box.b, y + q.b);
    }
  };
  const fits = (dist: number) => {
    place(dist);
    measure();
    return box.ok && box.r - box.l <= openW - 12 && box.b - box.t <= openH - top - 6;
  };
  let dist = 30;
  for (let pass = 0; pass < 4; pass += 1) {
    let lo = 3;
    let hi = 240;
    for (let i = 0; i < 26; i += 1) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid;
      else lo = mid;
    }
    dist = hi;
    place(dist);
    measure();
    // Slide the view so the content sits centred across and at the bottom of the open area, the stands above it.
    const perPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(STAGE_FOV / 2))) / openH;
    const dx = (box.l + box.r) / 2 - openW / 2;
    const dy = box.b - (openH - 6);
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) break;
    target.x += dx * perPx;
    target.z += (dy * perPx) / Math.sin(elev);
  }
  place(dist);
  return {
    pos: cam.position.clone(),
    look: target.clone(),
    homes,
    w,
    d,
    z,
    wide,
    standPos: new THREE.Vector3(target.x, 4.2, z + d / 2 + 9),
    standLook: new THREE.Vector3(0, 9.5, -34),
  };
}

/* ── the board on the pitch ────────────────────────────────────────── */

/** The projective map of the board's own box onto its quad on screen (coefficients, so pins map without parsing). */
class QuadMap {
  quad = [0, 0, 0, 0, 0, 0, 0, 0];
  a = 1;
  b = 0;
  d = 0;
  e = 1;
  g = 0;
  k = 0;
  set(q: number[]) {
    this.quad = q.slice();
    const [x0, y0, x1, y1, x2, y2, x3, y3] = q;
    const dx1 = x1 - x2;
    const dx2 = x3 - x2;
    const dx3 = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2;
    const dy2 = y3 - y2;
    const dy3 = y0 - y1 + y2 - y3;
    if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) {
      this.g = 0;
      this.k = 0;
    } else {
      const den = dx1 * dy2 - dx2 * dy1;
      this.g = (dx3 * dy2 - dx2 * dy3) / den;
      this.k = (dx1 * dy3 - dx3 * dy1) / den;
    }
    this.a = x1 - x0 + this.g * x1;
    this.b = x3 - x0 + this.k * x3;
    this.d = y1 - y0 + this.g * y1;
    this.e = y3 - y0 + this.k * y3;
  }
  /** Unit coordinates (u, v ∈ 0–1 across the board) → screen px. */
  map(u: number, v: number, out: { x: number; y: number }) {
    const w = this.g * u + this.k * v + 1;
    out.x = (this.a * u + this.b * v + this.quad[0]) / w;
    out.y = (this.d * u + this.e * v + this.quad[1]) / w;
    return out;
  }
}

function setStyle(el: HTMLElement, key: 'opacity' | 'transform' | 'width' | 'height' | 'pointerEvents', value: string) {
  if (el.style[key] !== value) el.style[key] = value;
}

const _ndc = new THREE.Vector2();
const _ray = new THREE.Raycaster();
const _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _corner = new THREE.Vector3();
const _hit = new THREE.Vector3();
const _pt = { x: 0, y: 0 };

/** The point on the pitch under a screen px (canvas box), or null. */
export function groundAt(camera: THREE.Camera, size: { width: number; height: number }, x: number, y: number, out: THREE.Vector3): THREE.Vector3 | null {
  _ndc.set((x / size.width) * 2 - 1, 1 - (y / size.height) * 2);
  _ray.setFromCamera(_ndc, camera);
  return _ray.ray.intersectPlane(_plane, out);
}

/**
 * Everything the scene keeps between frames (one instance per mount, driven from useFrame): the framing, the board's
 * quad, the camera shot, the cast, and which of the rig's events have been played.
 */
class BoardRuntime {
  readonly cast: Cast;
  private readonly map = new QuadMap();
  fit: BoardFit | null = null;
  private fitKey = '';
  private quadKey = '';
  private version = 0;
  private pinsDone = -1;
  private posed: number[] = [];
  private lastEvent: number;
  private lastSeen = Infinity;
  private readonly cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), placed: false, introUntil: 0, celebrate: null as null | { seat: number; until: number } };
  private readonly myShot: StageShot = { pos: [0, 6, 20], look: [0, 0, 0] };
  private readonly ball: BallOut = { visible: false, x: 0, y: 0, z: 0, spin: 0 };
  private readonly goalPos = new THREE.Vector3();
  private readonly goalLook = new THREE.Vector3();
  private readonly quad = [0, 0, 0, 0, 0, 0, 0, 0];
  private size = { width: 1, height: 1 };
  private camera: THREE.PerspectiveCamera | null = null;

  constructor(
    private readonly rig: Rig,
    private readonly shot: RefObject<StageShot | null>,
    private readonly lite: boolean,
  ) {
    this.cast = new Cast(rig.seats.length);
    // The scene loads after the game has started: a walk-on from the last few seconds still plays, older moments don't.
    const t = performance.now();
    this.lastEvent = rig.events.reduce((m, e) => (e.t < t - 3000 ? Math.max(m, e.id) : m), 0);
  }

  mount() {
    this.rig.set('mounted', true);
  }

  unmount() {
    const rig = this.rig;
    rig.set('mounted', false);
    rig.set('live', false);
    if (this.shot.current === this.myShot) this.shot.current = null;
    if (rig.board) {
      rig.board.style.opacity = '0';
      rig.board.style.pointerEvents = 'none';
    }
  }

  get live() {
    return this.rig.live;
  }

  frame(persp: THREE.PerspectiveCamera, size: { width: number; height: number }, delta: number) {
    const rig = this.rig;
    const cast = this.cast;
    const cam = this.cam;
    const t = now();
    this.size = size;
    this.camera = persp;
    const openW = persp.view?.fullWidth ?? size.width;
    const openH = persp.view?.fullHeight ?? size.height;
    const n = rig.seats.length;
    cast.setSeats(n);
    cast.reduced = rig.reduced;
    cast.lite = this.lite;

    // Framing: once per open area / board shape.
    const { w: bw, h: bh } = rig.size;
    if (bw > 0 && bh > 0) {
      const key = `${openW}x${openH}:${bw}x${bh}:${n}`;
      if (key !== this.fitKey) {
        const first = !this.fit;
        this.fitKey = key;
        this.fit = fitBoard(rig.spec, openW, openH, n, bh / bw);
        cast.setHomes(this.fit.homes, t, first);
      }
    }
    const fit = this.fit;
    if (!fit) return;

    // The rig's events, in order; a backlog (hidden tab) is skipped, keeping only what resets the board.
    const stale = t - this.lastSeen > 1;
    this.lastSeen = t;
    for (const e of rig.events) {
      if (e.id <= this.lastEvent) continue;
      this.lastEvent = e.id;
      if (stale && e.kind !== 'reset') continue;
      this.play(e, t, fit);
    }

    // The camera: the walk-on looks at the far stand first, a celebration leans in a little, else the board.
    const { goalPos, goalLook } = this;
    const celebrating = cam.celebrate && t < cam.celebrate.until ? cam.celebrate : null;
    if (t < cam.introUntil) {
      goalPos.copy(fit.standPos);
      goalLook.copy(fit.standLook);
    } else {
      goalPos.copy(fit.pos);
      goalLook.copy(fit.look);
      const focus = celebrating ? cast.actors[celebrating.seat]?.pose : null;
      if (focus) {
        _corner.set(focus.x, CUTOUT_H * 0.6, focus.z);
        // A small lean only: the board, its headers and the stands stay in the frame.
        goalPos.lerp(_corner, 0.12);
        goalLook.lerp(_corner, 0.2);
      }
    }
    if (!cam.placed || rig.reduced) {
      cam.pos.copy(goalPos);
      cam.look.copy(goalLook);
      cam.placed = true;
    } else {
      const k = 1 - Math.exp(-2.4 * Math.min(delta, 0.1));
      cam.pos.lerp(goalPos, k);
      cam.look.lerp(goalLook, k);
      if (cam.pos.distanceToSquared(goalPos) < 0.003 && cam.look.distanceToSquared(goalLook) < 0.003) {
        cam.pos.copy(goalPos);
        cam.look.copy(goalLook);
      } else stageBurst(0.2);
    }
    const shot = this.myShot;
    shot.pos[0] = cam.pos.x;
    shot.pos[1] = cam.pos.y;
    shot.pos[2] = cam.pos.z;
    shot.look[0] = cam.look.x;
    shot.look[1] = cam.look.y;
    shot.look[2] = cam.look.z;
    this.shot.current = shot;

    // The board: its four corners on the pitch, through the camera this frame is drawn with.
    const el = rig.board;
    if (el && bw > 0) {
      const q = this.quad;
      let ok = true;
      for (let i = 0; i < 4; i += 1) {
        _corner.set(i === 0 || i === 3 ? -fit.w / 2 : fit.w / 2, 0, i < 2 ? fit.z - fit.d / 2 : fit.z + fit.d / 2).project(persp);
        if (_corner.z >= 1) ok = false;
        q[i * 2] = ((_corner.x + 1) / 2) * size.width;
        q[i * 2 + 1] = ((1 - _corner.y) / 2) * size.height;
      }
      if (ok) {
        let key = `${bw}x${bh}`;
        for (let i = 0; i < 8; i += 1) key += `,${q[i].toFixed(1)}`;
        if (key !== this.quadKey) {
          this.quadKey = key;
          this.map.set(q);
          this.version += 1;
          setStyle(el, 'transform', quadMatrix3d(bw, bh, q));
          setStyle(el, 'opacity', '1');
          setStyle(el, 'pointerEvents', 'auto');
          rig.set('live', true);
        }
      }
    }

    // Pins: when the board moved or a pin came or went; hidden while the walk-on looks at the stands.
    const pinsOn = t > cam.introUntil - 0.3;
    const pinsStamp = this.version * 100000 + rig.pinsVersion * 2 + (pinsOn ? 1 : 0);
    if (pinsStamp !== this.pinsDone && bw > 0) {
      this.pinsDone = pinsStamp;
      rig.pins.forEach((pin) => {
        this.map.map(pin.x / bw, pin.y / bh, _pt);
        if (pin.mode === 'fixed') {
          setStyle(pin.el, 'transform', `translate3d(${_pt.x.toFixed(1)}px, ${_pt.y.toFixed(1)}px, 0) translate(${((pin.ox ?? -0.5) * 100).toFixed(0)}%, ${((pin.oy ?? -0.5) * 100).toFixed(0)}%)`);
          setStyle(pin.el, 'opacity', pinsOn ? '1' : '0');
          return;
        }
        const g = groundAt(persp, size, _pt.x, _pt.y, _hit);
        const r = pin.r ?? 0.5;
        const c = g ? toScreen(persp, size, g.x, r, g.z) : null;
        if (!g || !c) return;
        const px = 2 * r * pxPerUnitAt(persp, size, g.x, r, g.z);
        setStyle(pin.el, 'transform', `translate3d(${(c.x - px / 2).toFixed(1)}px, ${(c.y - px / 2).toFixed(1)}px, 0)`);
        setStyle(pin.el, 'width', `${px.toFixed(0)}px`);
        setStyle(pin.el, 'height', `${px.toFixed(0)}px`);
        setStyle(pin.el, 'opacity', pinsOn ? '1' : '0');
      });
    }

    // The figures and their balls.
    cast.update(t, rig.turn);
    const r = rig.spec.ballR;
    for (let i = 0; i < n; i += 1) {
      const els = rig.figures[i];
      // A figure that is only breathing is re-posed at most 30 times a second.
      const fresh = !cast.idle(i) || t - (this.posed[i] ?? 0) > 0.033;
      if (fresh) this.posed[i] = t;
      if (els) placeFigure(els, cast.actors[i].pose, persp, size, t, 1, fresh);
      const img = rig.balls[i];
      if (!img) continue;
      const b = cast.flight(i, t, this.ball);
      b.y = Math.max(b.y, r);
      const at = b.visible ? toScreen(persp, size, b.x, b.y, b.z) : null;
      setStyle(img, 'opacity', at ? '1' : '0');
      if (at) {
        const px = Math.max(6, 2 * r * pxPerUnitAt(persp, size, b.x, b.y, b.z));
        setStyle(img, 'transform', `translate3d(${(at.x - px / 2).toFixed(1)}px, ${(at.y - px / 2).toFixed(1)}px, 0) rotate(${(b.spin * 40).toFixed(0)}deg)`);
        setStyle(img, 'width', `${px.toFixed(0)}px`);
        setStyle(img, 'height', `${px.toFixed(0)}px`);
      }
    }
    if (cast.busy(t)) stageBurst(0.25);
  }

  private play(e: RigEvent, t: number, fit: BoardFit) {
    const { rig, cast, cam } = this;
    if (e.kind === 'intro') {
      cast.intro(t, fit.w / 2 + 9);
      if (!rig.reduced) cam.introUntil = t + 1.9;
      cam.celebrate = null;
      cast.keepBusy(t + 3.2);
    } else if (e.kind === 'kick') {
      const hit = this.camera ? groundAt(this.camera, this.size, e.screen.x, e.screen.y, new THREE.Vector3()) : null;
      const at = Math.max(t - 0.5, Math.min(t, e.at / 1000));
      if (hit) cast.kick(e.seat, at, hit, e.finisher, fit.z + fit.d / 2, fit.w / 2, rig.spec.ballR);
      else cast.hop(e.seat, t);
    } else if (e.kind === 'hop') cast.hop(e.seat, t);
    else if (e.kind === 'groan') cast.groan(e.seat, t);
    else if (e.kind === 'celebrate') {
      const h = cast.home[e.seat];
      // Out front of the board, a little towards the middle (on a wide view, a step forward beside it).
      const spot = h ? (fit.wide ? { x: h.x, z: h.z + 1.2 } : { x: h.x * 0.4, z: h.z + 0.6 }) : null;
      const end = cast.celebrate(e.seat, t, rig.seats[e.seat]?.celebration ?? 'classic', spot);
      cast.actors.forEach((_, i) => {
        if (i !== e.seat) cast.groan(i, t, 2.2);
      });
      if (!rig.reduced) cam.celebrate = { seat: e.seat, until: end };
    } else if (e.kind === 'draw') cast.actors.forEach((_, i) => cast.groan(i, t + 0.3, 1.8));
    else if (e.kind === 'reset') {
      cam.celebrate = null;
      cast.reset(t);
    }
  }
}

/** A ring in the seat's colour under whoever's turn it is. */
function TurnRing({ rig, rt }: { rig: Rig; rt: BoardRuntime }) {
  const ring = useRef<THREE.Mesh>(null);
  const [geo] = useState(() => new THREE.RingGeometry(0.62, 0.86, 40));
  const [mat] = useState(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  const shown = useRef('');
  useFrame(() => {
    const r = ring.current;
    if (!r) return;
    const seat = rig.turn;
    const actor = seat === null ? null : rt.cast.actors[seat];
    r.visible = !!actor && rt.live;
    if (!actor || seat === null || !r.visible) return;
    r.position.set(actor.pose.x, 0.04, actor.pose.z);
    const color = rig.seats[seat]?.color ?? '#ffffff';
    const m = r.material as THREE.MeshBasicMaterial;
    if (shown.current !== color) {
      m.color.set(color);
      shown.current = color;
    }
    m.opacity = rig.reduced ? 0.85 : 0.6 + 0.3 * Math.sin(now() * 5);
  }, -1);
  return <mesh ref={ring} geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={2} />;
}

/** The board, its pins, the figures and their balls, the camera. */
function BoardSceneImpl({ rig, shot }: { rig: Rig; shot: RefObject<StageShot | null> }) {
  const [rt] = useState(() => new BoardRuntime(rig, shot, typeof document !== 'undefined' && document.querySelector('[data-match-stage]')?.getAttribute('data-stage-tier') === 'low'));
  useEffect(() => {
    rt.mount();
    return () => rt.unmount();
  }, [rt]);
  useFrame((state, delta) => rt.frame(state.camera as THREE.PerspectiveCamera, state.size, delta), -2);
  return <TurnRing rig={rig} rt={rt} />;
}

export const BoardScene = memo(BoardSceneImpl);

/* ── the figures' DOM (over the board, in the game's layer) ────────── */

/** Each seat's full-body figure and ball, placed every frame by the scene (memoised: refs only). */
export const FigureLayer = memo(function FigureLayer({ rig, seats, plates }: { rig: Rig; seats: RigSeat[]; plates: boolean }) {
  const [els] = useState<FigureEls[]>(() => Array.from({ length: 8 }, emptyFigure));
  useEffect(() => rig.attachFigures(els), [rig, els]);
  return (
    <>
      {seats.map((seat, i) => (
        <StageFigure key={`${i}-${seat.name}-${JSON.stringify(seat.look)}`} customization={seat.look} seed={i * 3} els={els[i]} plate={plates ? seat.name : undefined} plateColor={seat.color} />
      ))}
      {seats.map((seat, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- a ball render moved every frame
        <img key={`b${i}-${seat.ball}`} ref={(el) => rig.attachBall(i, el)} src={ballImage(seat.ball)} alt="" className="absolute left-0 top-0 opacity-0" draggable={false} />
      ))}
    </>
  );
});

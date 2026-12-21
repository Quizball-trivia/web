/**
 * The 3D Tic-Tac-Toe director: turns the game's events (ttt3d.game) into what the stage shows — the walk-on and the
 * board build, a claim (the player runs to the board, strikes, their ball skin flies into the square and settles
 * there), a miss (a groan), three in a row (the line lights up, the winner's tifo goes up, the winner runs out front
 * and plays their catalogue celebration while the camera drops behind them), and the camera's shots. Plain state read
 * by the scene every frame; no React.
 */

import * as THREE from 'three';
import { clipPose, blankPose, type CutoutPose } from '@/features/zone-match/zoneMatch3d.director';
import { celebrationOf } from '@/features/locker-games/items';
import { StageCrowd } from '@/features/stage/stageCrowd';
import type { StandTeams } from '@/features/stadium/Stadium3D';
import type { Claim, SceneEvent, Seat } from './ttt3d.game';
import { CELEBRATE_SPOT, CELL, OFFSTAGE_X, cellCenter, framePoints, kickSpot, spots, type Spot } from './ttt3d.layout';

export const MARKER_R = 1.05;
const FLIGHT_R = 0.34;
const RUN_SPEED = 9;
const STRIKE_S = 1.45;
const CONTACT_S = 0.72;
const FLIGHT_S = 0.7;
const BUILD_STAGGER = 0.07;
export const FOV = 36;

export interface SeatItems {
  celebration: string;
  tifo: string | null;
}

interface Segment {
  t0: number;
  t1: number;
  /** Moving from → to (a run), or standing still playing `clip`. */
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

interface CellAnim {
  by: Seat;
  name: string;
  /** The ball is at the kicker's feet from `shown`, struck at `contact`, lands at `land`. */
  shown: number;
  contact: number;
  land: number;
  from: { x: number; z: number };
  /** Cleared (a new board) at this time. */
  out: number;
}

type Shot = { kind: 'game' } | { kind: 'wide' } | { kind: 'stand' } | { kind: 'celebrate'; seat: Seat };

export interface BallState {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  r: number;
  spin: number;
}

const ease = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

export class TttDirector {
  readonly crowd: StageCrowd;
  reduced = false;
  items: Record<Seat, SeatItems> = { you: { celebration: 'classic', tifo: null }, rival: { celebration: 'classic', tifo: null } };
  private actors: Record<Seat, Actor>;
  private cells: (CellAnim | null)[] = Array(9).fill(null);
  /** When each square's tile pops up (the board build). */
  private builtAt: number[] = Array(9).fill(-100);
  line: { cells: readonly number[]; by: Seat; at: number } | null = null;
  private lastEvent = 0;
  private lastSeen = Infinity;
  private busyUntil = 0;
  private shots: { at: number; shot: Shot }[] = [];
  /** Camera: where it is and looks, eased towards the shot's. */
  readonly camPos = new THREE.Vector3(0, 40, 40);
  readonly camLook = new THREE.Vector3();
  private placed = false;
  private fit = { key: '', dist: 30, target: new THREE.Vector3(), elev: 0.9 };
  private scratch = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  private goalPos = new THREE.Vector3();
  /** Tall (phone) or wide layout: where the players wait. */
  private tall = false;
  private home: Record<Seat, Spot> = spots(false);
  private goalLook = new THREE.Vector3();

  constructor(teams: StandTeams) {
    this.crowd = new StageCrowd(teams);
    const actor = (seat: Seat): Actor => ({ x: this.home[seat].x, z: this.home[seat].z, face: this.home[seat].face, segments: [], pose: blankPose(), phase: seat === 'you' ? 0 : 0.37 });
    this.actors = { you: actor('you'), rival: actor('rival') };
  }

  /** The board as it is (a tier switch remounts the scene): no replays; the intro only if it is still on. */
  init(cells: readonly (Claim | null)[], line: { cells: readonly number[]; by: Seat } | null, events: readonly SceneEvent[], intro: boolean, now: number) {
    cells.forEach((c, i) => {
      this.cells[i] = c ? { by: c.by, name: c.name, shown: -100, contact: -100, land: -100, from: cellCenter(i), out: Infinity } : null;
    });
    if (line) this.line = { ...line, at: -100 };
    this.lastEvent = events.reduce((m, e) => Math.max(m, e.id), 0);
    if (intro) this.intro(now);
    else this.shots = [{ at: -100, shot: { kind: 'game' } }];
  }

  /** The open area's shape: a phone's tall view moves the waiting spots below the board (idle players walk over). */
  setAspect(aspect: number, now: number) {
    const tall = aspect < 0.8;
    if (tall === this.tall) return;
    this.tall = tall;
    const old = this.home;
    this.home = spots(tall);
    for (const seat of ['you', 'rival'] as const) {
      const a = this.actors[seat];
      // A run already heading home (the walk-on) goes to the new home instead.
      const last = [...a.segments].reverse().find((s) => s.to);
      if (last?.to && last.to.x === old[seat].x && last.to.z === old[seat].z) last.to = { x: this.home[seat].x, z: this.home[seat].z };
      if (a.segments.length) continue;
      if (!this.placed || this.reduced) {
        a.x = this.home[seat].x;
        a.z = this.home[seat].z;
        a.face = this.home[seat].face;
      } else this.run(seat, now, this.home[seat]);
    }
  }

  /** The settings the game hands over every frame. */
  sync(reduced: boolean, items: Record<Seat, SeatItems>) {
    this.reduced = reduced;
    this.items = { you: items.you, rival: items.rival };
  }

  setTeams(teams: StandTeams) {
    this.crowd.teams = teams;
  }

  busy(now: number) {
    return now < this.busyUntil;
  }
  keepBusy(until: number) {
    this.busyUntil = Math.max(this.busyUntil, until);
  }

  /**
   * Play the game's new events. A backlog (the tab was hidden, the loop stopped) or a gap in the ids (events trimmed
   * before they were seen) is not replayed: `reconcile` puts the board right instead.
   */
  consume(events: readonly SceneEvent[], now: number) {
    const fresh = events.filter((e) => e.id > this.lastEvent);
    const stale = now - this.lastSeen > 1 || (fresh.length > 0 && fresh[0].id > this.lastEvent + 1);
    this.lastSeen = now;
    for (const e of fresh) {
      this.lastEvent = e.id;
      if (stale) continue;
      if (e.kind === 'intro') this.intro(now);
      else if (e.kind === 'claim') this.claim(e.cell, e.by, e.name, now);
      else if (e.kind === 'miss') this.miss(e.by, now);
      else if (e.kind === 'win') this.win(e.by, e.line, now);
      else if (e.kind === 'drawn') this.drawn(now);
      else if (e.kind === 'reset') this.reset(now);
      else if (e.kind === 'celebrate') this.preview(e.by, now);
    }
  }

  /** The board always matches the game: a square the scene missed appears in place, a cleared one fades. */
  reconcile(cells: readonly (Claim | null)[], line: { cells: readonly number[]; by: Seat } | null, now: number) {
    cells.forEach((c, i) => {
      const d = this.cells[i];
      if (c && (!d || d.name !== c.name || d.out !== Infinity)) {
        this.cells[i] = { by: c.by, name: c.name, shown: now, contact: now - 1, land: now, from: cellCenter(i), out: Infinity };
      } else if (!c && d && d.out === Infinity) d.out = now;
    });
    if (line && !this.line) this.line = { ...line, at: now };
    else if (!line && this.line) this.line = null;
  }

  /* ── events ─────────────────────────────────────────────────────────── */

  private shot(at: number, shot: Shot) {
    this.shots = this.shots.filter((s) => s.at < at);
    this.shots.push({ at, shot });
  }

  /**
   * The walk-on (matches INTRO_MS): the camera opens on the far stand while your tifo forms, pulls back wide as the two
   * players run out from either end, and settles over the board as it builds square by square.
   */
  private intro(now: number) {
    const r = this.reduced;
    for (const seat of ['you', 'rival'] as const) {
      const a = this.actors[seat];
      a.segments = [];
      if (r) continue;
      a.x = OFFSTAGE_X[seat];
      a.z = this.home[seat].z;
      this.run(seat, now + 1.7, this.home[seat], 0.95);
    }
    this.builtAt = this.builtAt.map((_, i) => (r ? -100 : now + 3.1 + i * BUILD_STAGGER));
    this.line = null;
    this.shots = [];
    const tifo = this.items.you.tifo ? this.crowd.raiseTifo('you', this.items.you.tifo, now, 7) : false;
    this.shot(-100, { kind: r ? 'game' : tifo ? 'stand' : 'wide' });
    if (!r) {
      this.shot(now + 2.7, { kind: 'wide' });
      this.shot(now + 3.7, { kind: 'game' });
    }
    this.keepBusy(now + 5);
    this.placed = r;
  }

  /** A run to `to` starting at t0 (from wherever the actor will be by then); returns its end time. */
  private run(seat: Seat, t0: number, to: { x: number; z: number }, slow = 1): number {
    const a = this.actors[seat];
    const from = this.endPoint(a);
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    const t1 = t0 + Math.max(0.3, dist / (RUN_SPEED * slow));
    a.segments.push({ t0, t1, from, to, clip: 'run' });
    return t1;
  }

  private act(seat: Seat, t0: number, length: number, clip: string, face?: 1 | -1): number {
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

  private claim(cell: number, by: Seat, name: string, now: number) {
    const c = cellCenter(cell);
    if (this.reduced) {
      this.cells[cell] = { by, name, shown: now, contact: now - 1, land: now, from: c, out: Infinity };
      this.crowd.react(by === 'you' ? 'you' : 'them', 'applause', now, 2.2);
      this.keepBusy(now + 0.4);
      return;
    }
    const a = this.actors[by];
    a.segments = a.segments.filter((s) => s.t1 > now);
    const spot = kickSpot(by, cell);
    const atBall = this.run(by, now, spot);
    const face: 1 | -1 = c.x >= spot.x ? 1 : -1;
    const strikeEnd = this.act(by, atBall, STRIKE_S, 'strike', face);
    const contact = atBall + CONTACT_S;
    const land = contact + FLIGHT_S;
    this.cells[cell] = { by, name, shown: now, contact, land, from: { x: spot.x + face * 0.55, z: spot.z - 0.2 }, out: Infinity };
    const home = this.run(by, strikeEnd, this.home[by]);
    this.crowd.react(by === 'you' ? 'you' : 'them', 'applause', land, 2.2);
    this.keepBusy(Math.max(land + 0.8, home + 0.1));
  }

  private miss(by: Seat, now: number) {
    if (!this.reduced) this.act(by, Math.max(now, this.freeAt(by, now)), 1.3, 'groan');
    this.crowd.react(by === 'you' ? 'you' : 'them', 'ooh', now, 2.2);
    this.keepBusy(now + 1.5);
  }

  /** When an actor's queued moves end. */
  private freeAt(seat: Seat, now: number) {
    return this.actors[seat].segments.reduce((m, s) => Math.max(m, s.t1), now);
  }

  private win(by: Seat, line: readonly number[], now: number) {
    const lastLand = line.reduce((m, i) => Math.max(m, this.cells[i]?.land ?? now), now);
    const at = this.reduced ? now : lastLand + 0.15;
    this.line = { cells: line, by, at };
    const winner = by === 'you' ? 'you' : 'them';
    const loser = winner === 'you' ? 'them' : 'you';
    if (this.items[by].tifo) this.crowd.raiseTifo(winner, this.items[by].tifo!, at + 0.1, 7);
    this.crowd.react(winner, 'erupt', at, 7);
    this.crowd.react(loser, 'despair', at, 5);
    if (this.reduced) {
      this.keepBusy(now + 0.5);
      return;
    }
    const other: Seat = by === 'you' ? 'rival' : 'you';
    this.act(other, Math.max(at, this.freeAt(other, now)), 2.2, 'groan');
    this.celebrate(by, at, now);
  }

  /** The winner runs out front (cutting short the run back) and plays their celebration; the camera drops behind. */
  private celebrate(by: Seat, from: number, now: number) {
    const a = this.actors[by];
    // Keep what runs before `from` (the strike); replace the run back with the run out front.
    a.segments = a.segments.filter((s) => s.clip !== 'run' || s.t1 <= from);
    const start = Math.max(from, this.freeAt(by, now));
    const there = this.run(by, start, CELEBRATE_SPOT[by]);
    const celebration = celebrationOf(this.items[by].celebration);
    const face: 1 | -1 = by === 'you' ? 1 : -1;
    const end = this.act(by, there + 0.05, celebration.length + 0.4, `celebrate_${celebration.id}`, face);
    this.shot(Math.max(now, there - 0.5), { kind: 'celebrate', seat: by });
    this.shot(end + 0.6, { kind: 'game' });
    // Back to the touchline once the camera is back on the board.
    this.run(by, end + 0.9, this.home[by], 0.8);
    this.keepBusy(end + 2.6);
  }

  private drawn(now: number) {
    if (!this.reduced) for (const seat of ['you', 'rival'] as const) this.act(seat, Math.max(now + 1, this.freeAt(seat, now)), 1.8, 'groan');
    this.crowd.react('you', 'applause', now + 1, 2.6);
    this.crowd.react('them', 'applause', now + 1, 2.6);
    this.keepBusy(Math.max(now + 3, this.freeAt('you', now), this.freeAt('rival', now)));
  }

  private reset(now: number) {
    this.cells.forEach((c) => {
      if (c) c.out = now;
    });
    this.line = null;
    this.crowd.calm();
    this.builtAt = this.builtAt.map((_, i) => (this.reduced ? -100 : now + 0.45 + i * BUILD_STAGGER));
    for (const seat of ['you', 'rival'] as const) {
      const a = this.actors[seat];
      a.segments = a.segments.filter((s) => s.t1 <= now);
      if (!this.reduced) this.run(seat, now, this.home[seat]);
      else {
        a.x = this.home[seat].x;
        a.z = this.home[seat].z;
      }
    }
    this.shots = [{ at: -100, shot: { kind: 'game' } }];
    this.keepBusy(now + 1.6);
  }

  /** The locker's "play it": your figure runs out, does the move, runs back; your tifo goes up. */
  private preview(by: Seat, now: number) {
    const half = by === 'you' ? 'you' : 'them';
    if (this.items[by].tifo) this.crowd.raiseTifo(half, this.items[by].tifo!, now + 0.4, 6);
    this.crowd.react(half, 'erupt', now + 0.4, 4);
    if (this.reduced) return;
    this.actors[by].segments = this.actors[by].segments.filter((s) => s.t1 <= now);
    this.celebrate(by, now, now);
  }

  /* ── every frame ────────────────────────────────────────────────────── */

  /** Advance the actors and the camera. `aspect`: the open area's (the camera frames into it). */
  update(now: number, dt: number, aspect: number) {
    for (const seat of ['you', 'rival'] as const) this.poseActor(seat, now);
    this.aim(now, dt, aspect);
  }

  /** Standing at home with nothing queued (its pose is only breathing). */
  idle(seat: Seat): boolean {
    return this.actors[seat].segments.length === 0;
  }

  pose(seat: Seat): CutoutPose {
    return this.actors[seat].pose;
  }

  private poseActor(seat: Seat, now: number) {
    const a = this.actors[seat];
    // Finished segments leave the actor where they ended.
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
    if (seg?.from && seg.to) {
      const k = ease((now - seg.t0) / (seg.t1 - seg.t0));
      const dx = seg.to.x - seg.from.x;
      const dz = seg.to.z - seg.from.z;
      const speed = Math.hypot(dx, dz) / Math.max(0.1, seg.t1 - seg.t0);
      if (Math.abs(dx) > 0.3) a.face = dx > 0 ? 1 : -1;
      clipPose(p, 'run', now - seg.t0, a.face > 0 ? Math.PI / 2 : -Math.PI / 2, now, a.phase, speed);
      p.x = seg.from.x + dx * k;
      p.z = seg.from.z + dz * k;
      a.x = p.x;
      a.z = p.z;
      return;
    }
    if (seg) {
      if (seg.face) a.face = seg.face;
      clipPose(p, seg.clip, now - seg.t0, a.face > 0 ? Math.PI / 2 : -Math.PI / 2, now, a.phase);
    } else {
      // Waiting: turned towards the board's middle.
      const home = Math.abs(a.x - this.home[seat].x) < 0.5 && Math.abs(a.z - this.home[seat].z) < 0.5;
      if (home) a.face = this.home[seat].face;
      clipPose(p, 'idle', 0, a.face > 0 ? Math.PI / 2 : -Math.PI / 2, now, a.phase);
    }
    p.x = a.x;
    p.z = a.z;
  }

  /** Is this square's tile up yet (the board build), and how far popped (0–1). */
  tilePop(i: number, now: number): number {
    return this.reduced ? 1 : ease((now - this.builtAt[i]) / 0.35);
  }

  /** How much of the owner's colour a square shows (0 until the ball lands). */
  tileFill(i: number, now: number): { by: Seat; k: number } | null {
    const c = this.cells[i];
    if (!c) return null;
    const out = now >= c.out ? 1 - ease((now - c.out) / 0.4) : 1;
    if (out <= 0) {
      this.cells[i] = null;
      return null;
    }
    return { by: c.by, k: ease((now - c.land) / 0.3) * out };
  }

  /** The claimed name's chip: shown once the ball has landed. */
  label(i: number, now: number): { name: string; by: Seat; on: boolean } | null {
    const c = this.cells[i];
    if (!c) return null;
    return { name: c.name, by: c.by, on: now >= c.land && now < c.out };
  }

  ball(i: number, now: number, out: BallState): BallState {
    const c = this.cells[i];
    out.visible = false;
    if (!c || now < c.shown) return out;
    const to = cellCenter(i);
    out.visible = true;
    out.spin = 0;
    if (now < c.contact) {
      out.x = c.from.x;
      out.z = c.from.z;
      out.r = FLIGHT_R;
      out.y = FLIGHT_R;
      return out;
    }
    if (now < c.land) {
      const k = (now - c.contact) / (c.land - c.contact);
      out.x = THREE.MathUtils.lerp(c.from.x, to.x, k);
      out.z = THREE.MathUtils.lerp(c.from.z, to.z, k);
      out.r = THREE.MathUtils.lerp(FLIGHT_R, MARKER_R * 0.7, k);
      out.y = out.r + 4 * 3.2 * k * (1 - k);
      out.spin = k * 9;
      return out;
    }
    // Landed: one bounce, swelling to the marker's size with a little overshoot, then still.
    const t = now - c.land;
    const swell = 1 + 0.18 * Math.sin(Math.min(t, 0.6) * Math.PI * 3.4) * Math.exp(-5 * t);
    const grow = THREE.MathUtils.lerp(0.7, 1, ease(t / 0.25));
    const out01 = now >= c.out ? 1 - ease((now - c.out) / 0.4) : 1;
    out.r = MARKER_R * grow * swell * out01;
    out.x = to.x;
    out.z = to.z;
    out.y = out.r + Math.abs(Math.sin(Math.min(t, 0.45) * Math.PI / 0.45)) * 0.9 * Math.exp(-4 * t);
    out.spin = 9 + Math.min(t, 0.5) * 3;
    out.visible = out.r > 0.01;
    return out;
  }

  /* ── camera ─────────────────────────────────────────────────────────── */

  private currentShot(now: number): Shot {
    let shot: Shot = { kind: 'game' };
    for (const s of this.shots) if (s.at <= now) shot = s.shot;
    return shot;
  }

  /** The game view for this aspect: high over the near side, as close as the board, headers and players allow. */
  private fitGame(aspect: number) {
    const key = aspect.toFixed(2);
    if (this.fit.key === key) return this.fit;
    // Phones look down steeply (the board fills the width); wide screens lower, with room for the stands behind.
    const elev = aspect < 0.8 ? 1.0 : 0.68;
    const margin = aspect < 0.8 ? 1.02 : 1.12;
    const box = new THREE.Box3();
    const points = framePoints(aspect < 0.8);
    for (const [x, y, z] of points) box.expandByPoint(new THREE.Vector3(x, y * 0.5, z));
    const target = box.getCenter(new THREE.Vector3()).setY(0);
    const cam = this.scratch;
    cam.aspect = aspect;
    cam.fov = FOV;
    cam.updateProjectionMatrix();
    const dir = new THREE.Vector3(0, Math.sin(elev), Math.cos(elev));
    const p = new THREE.Vector3();
    const fits = (d: number) => {
      cam.position.copy(target).addScaledVector(dir, d);
      cam.lookAt(target);
      cam.updateMatrixWorld();
      return points.every(([x, y, z]) => {
        p.set(x, y, z).project(cam);
        return Math.abs(p.x) <= 0.94 && Math.abs(p.y) <= 0.92 && p.z < 1;
      });
    };
    let lo = 6;
    let hi = 160;
    for (let i = 0; i < 22; i += 1) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid;
      else lo = mid;
    }
    this.fit = { key, dist: hi * margin, target, elev };
    return this.fit;
  }

  private aim(now: number, dt: number, aspect: number) {
    const fit = this.fitGame(aspect);
    const shot = this.currentShot(now);
    if (shot.kind === 'celebrate') {
      const s = CELEBRATE_SPOT[shot.seat];
      const side = shot.seat === 'you' ? -1 : 1;
      // A phone's narrow view stands further back, so the whole move and the stand behind it fit.
      if (aspect < 0.8) {
        this.goalPos.set(s.x + side * 1.2, 2.4, s.z + 17);
        this.goalLook.set(s.x * 0.5, 4.4, s.z - 14);
      } else {
        this.goalPos.set(s.x + side * 1.8, 1.6, s.z + 11);
        this.goalLook.set(s.x * 0.35, 4.2, s.z - 14);
      }
    } else if (shot.kind === 'stand') {
      // Facing the far stand (the mosaic stand) from the middle of the pitch.
      this.goalPos.set(0, 6.5, 6);
      this.goalLook.set(0, 8.5, -30);
    } else {
      const wide = shot.kind === 'wide';
      const elev = wide ? 0.42 : fit.elev;
      const az = wide ? -0.55 : 0;
      const d = wide ? fit.dist * 1.9 : fit.dist;
      this.goalPos.set(fit.target.x + Math.sin(az) * Math.cos(elev) * d, Math.sin(elev) * d, fit.target.z + Math.cos(az) * Math.cos(elev) * d);
      this.goalLook.copy(fit.target);
    }
    if (!this.placed || this.reduced) {
      this.camPos.copy(this.goalPos);
      this.camLook.copy(this.goalLook);
      this.placed = true;
      return;
    }
    const rate = shot.kind === 'celebrate' ? 2.4 : 2.6;
    const k = 1 - Math.exp(-rate * Math.min(dt, 0.1));
    this.camPos.lerp(this.goalPos, k);
    this.camLook.lerp(this.goalLook, k);
    // The last few centimetres snap (an eased glide's long tail would keep the loop at 60 fps for seconds).
    if (this.camPos.distanceToSquared(this.goalPos) < 0.01 && this.camLook.distanceToSquared(this.goalLook) < 0.01) {
      this.camPos.copy(this.goalPos);
      this.camLook.copy(this.goalLook);
    } else this.keepBusy(now + 0.1);
  }

  /** The board's words (DOM) only once the camera is settled over the board: a moving or low view would bend them out of their squares. */
  wordsOn(now: number): boolean {
    const shot = this.currentShot(now).kind;
    const reach = this.goalPos.distanceTo(this.goalLook);
    return (shot === 'game' || shot === 'wide') && this.camPos.y > 9 && this.camPos.distanceTo(this.goalPos) < reach * 0.05;
  }

  /** The cell's square on the ground (corners), for the hit areas. */
  static corners(i: number): [number, number][] {
    const c = cellCenter(i);
    const h = CELL / 2 - 0.08;
    return [
      [c.x - h, c.z - h],
      [c.x + h, c.z - h],
      [c.x + h, c.z + h],
      [c.x - h, c.z + h],
    ];
  }
}

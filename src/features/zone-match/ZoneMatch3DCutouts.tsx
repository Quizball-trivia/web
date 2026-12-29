'use client';

/**
 * Zone match 3D view: the players as cut-outs of their real avatar art on drawn legs (AvatarFullBody: the app's own
 * AvatarPreview upper body), drawn as DOM over the canvas and projected every frame onto the director's pose
 * (zoneMatch3d.director): standing on the grass, striding, kicking, sliding, diving, tipping over, spinning. Ghosts
 * (Tiki-Taka teammate, Dummy Run decoy) are translucent copies of the same art. On the figure: the keeper's gloves (put
 * on as a shot comes, tossed away after it — bigger and glowing with Goalkeeper Gloves), Captain's Armband, gold / First
 * Touch boots, a Yellow Card's tint and lock, the card activation hop, and the celebration confetti.
 */

import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SceneClock } from './zoneMatch3d.clock';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from './AvatarFullBody';
import type { AvatarCustomization } from '@/types/game';
import { otherZoneSide, type ZoneSide } from './zoneMatch.rules';
import { CUTOUT_ASPECT, CUTOUT_BASE, CUTOUT_H, GLOVED_ARMS, blankPose, clipPose, type CutoutPose, type DuelDirector, type GhostFx } from './zoneMatch3d.director';
import { ARMS_REST, mixArms } from './zoneMatch.fullBody';
import { SpriteLayer, layoutSprites, type SpriteEls } from './dark-arts/DarkArtSprites';
import { WearLayer, applyWear, type WearEls } from './dark-arts/DarkArtWear';
import type { CardEffectsEngine } from './zoneMatch3d.effects';
import type { CardFx } from './zoneMatch3d.fx';

const SIDES: ZoneSide[] = ['player', 'opponent'];
/** Ghost copies per side (a Tiki-Taka team-mate, a Dummy Run decoy). */
const GHOSTS_PER_SIDE = 2;
const BASE_W = 160;
const BASE_H = BASE_W / CUTOUT_ASPECT;
const CONFETTI = 14;
/** Boots per side (AvatarFullBody's seed). */
const SEED: Record<ZoneSide, number> = { player: 0, opponent: 3 };
const CONFETTI_COLORS = ['#FFE500', '#1CB0F6', '#FF4B4B', '#58CC02', '#FFFFFF', '#FF9600'];
/** Raw colours live in style objects (no hex Tailwind classes). */
const BLUFF_INK = '#7B45E8';
const BOOT_GLOW: Record<'gold' | 'mint', string> = {
  gold: 'radial-gradient(closest-side, rgba(255,214,60,0.95), rgba(255,170,0,0.45) 60%, transparent)',
  mint: 'radial-gradient(closest-side, rgba(255,255,255,0.95), rgba(88,204,2,0.55) 60%, transparent)',
};
const FALLBACK_AVATAR: AvatarCustomization = { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' };

export interface CutoutEls {
  root: HTMLDivElement | null;
  art: HTMLDivElement | null;
  armband: HTMLDivElement | null;
  boots: HTMLDivElement | null;
  /** Yellow Card: a lock over the head. */
  lock: HTMLDivElement | null;
  /** Dummy Run's decoy: its "?". */
  bluff: HTMLDivElement | null;
  /** A caught ball held to the chest (drawn here: the 3D ball would be behind the figure). */
  heldBall: HTMLDivElement | null;
  /** What the Dark Arts have put on him. */
  wear: WearEls;
  confetti: (HTMLSpanElement | null)[];
  /** The legs and upper body, posed every frame. */
  body: FullBodyEls | null;
}

/** Which Dark Art is on, told to the DOM layer by the driver: its drawn props, and what it puts on the players. */
export interface SceneStore {
  id: string | null;
  scorer: ZoneSide;
  sprites: SpriteEls;
  subscribe(listener: () => void): () => void;
  set(id: string | null, scorer?: ZoneSide): void;
}
function createSceneStore(): SceneStore {
  const listeners = new Set<() => void>();
  return {
    id: null,
    scorer: 'player',
    sprites: new Map(),
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    set(id, scorer = 'player') {
      if (id === this.id && (id === null || scorer === this.scorer)) return;
      this.id = id;
      this.scorer = scorer;
      listeners.forEach((l) => l());
    },
  };
}

export type CutoutRegistry = Record<ZoneSide, { main: CutoutEls; ghosts: CutoutEls[] }> & { scene: SceneStore };

const emptyEls = (): CutoutEls => ({ root: null, art: null, armband: null, boots: null, lock: null, bluff: null, heldBall: null, wear: {}, confetti: [], body: null });

/** The DOM nodes of every cut-out, filled in by the layer's refs and read by the driver each frame. */
export function createCutoutRegistry(): CutoutRegistry {
  return {
    player: { main: emptyEls(), ghosts: Array.from({ length: GHOSTS_PER_SIDE }, emptyEls) },
    opponent: { main: emptyEls(), ghosts: Array.from({ length: GHOSTS_PER_SIDE }, emptyEls) },
    scene: createSceneStore(),
  };
}

type ElKey = 'root' | 'art' | 'armband' | 'boots' | 'lock' | 'bluff' | 'heldBall';
function keep(els: CutoutEls, key: ElKey, el: HTMLDivElement | null) {
  els[key] = el;
}
function keepPiece(els: CutoutEls, index: number, el: HTMLSpanElement | null) {
  els.confetti[index] = el;
}

function keepBody(els: CutoutEls, body: FullBodyEls) {
  els.body = body;
}

/** The card glows that ride on the upper body: the armband on the arm, a caught ball at the chest. */
function UpperBadges({ els, scene }: { els: CutoutEls; scene: SceneStore }) {
  // (The first Dark Art of the match brings the dressing-up box; it stays, for what is left on a player afterwards.)
  const [dressed, setDressed] = useState(false);
  useEffect(() => scene.subscribe(() => { if (scene.id) setDressed(true); }), [scene]);
  return (
    <>
      {dressed && <WearLayer els={els.wear} />}
      {/* Captain's Armband: a gold band with a C on the upper arm. */}
      <div
        ref={(el) => keep(els, 'armband', el)}
        className="absolute grid place-items-center rounded-md font-black text-black"
        style={{ left: '74%', top: '54%', width: '17%', height: '9%', opacity: 0, background: 'linear-gradient(180deg, #FFE45C, #FFB800)', boxShadow: '0 0 10px 3px rgba(255,200,0,0.75)', fontSize: 15, transform: 'rotate(-28deg)' }}
      >
        C
      </div>
      {/* A caught ball, held to the chest between the gripping gloves. */}
      <div ref={(el) => keep(els, 'heldBall', el)} className="absolute" style={{ left: '42.5%', top: '68%', width: '15%', aspectRatio: '1', opacity: 0 }}>
        <svg viewBox="-50 -50 100 100" className="size-full" aria-hidden>
          <circle r={47} fill="#F7F8FA" stroke="#1B1D22" strokeWidth={4} />
          <path d="M0 -17 L16 -5 L10 14 L-10 14 L-16 -5 Z" fill="#1B1D22" />
          <path d="M-30 -36 L-20 -26 M30 -36 L20 -26 M-44 8 L-30 4 M44 8 L30 4 M-14 42 L-8 30 M14 42 L8 30" stroke="#1B1D22" strokeWidth={4} />
        </svg>
      </div>
    </>
  );
}

/** One cut-out: the full-body avatar, with the card badges and confetti on the main figures. */
// Memoised: the match room re-renders 10× a second (its clock); the cut-outs are posed through refs.
const Figure = memo(function Figure({ customization, seed, els, main, side, scene }: { customization: AvatarCustomization | null; seed: number; els: CutoutEls; main: boolean; side: ZoneSide; scene: SceneStore }) {
  return (
    <div
      ref={(el) => keep(els, 'root', el)}
      // The players' own figures, for layout checks (is the step card clear of them?).
      data-zm-cutout={main ? side : undefined}
      className="absolute left-0 top-0"
      style={{ width: BASE_W, height: BASE_H, opacity: 0, transformOrigin: `50% ${CUTOUT_BASE * 100}%`, willChange: 'transform' }}
    >
      <div ref={(el) => keep(els, 'art', el)} className="size-full">
        <AvatarFullBody
          customization={customization ?? FALLBACK_AVATAR}
          seed={seed}
          onEls={(body) => keepBody(els, body)}
          style={{ width: '100%' }}
          upperOverlay={main ? <UpperBadges els={els} scene={scene} /> : undefined}
          movingArms={main ? 'auto' : false}
        />
      </div>
      {!main && (
        // Dummy Run's decoy is a bluff: it wears a question mark.
        <div
          ref={(el) => keep(els, 'bluff', el)}
          className="absolute left-1/2 grid -translate-x-1/2 place-items-center rounded-full bg-white font-black"
          style={{ top: '-8%', width: '26%', aspectRatio: '1', opacity: 0, color: BLUFF_INK, fontSize: 34 }}
        >
          ?
        </div>
      )}
      {main && (
        <>
          {/* Golden Boot (gold) or First Touch (mint): a glow round the boots. */}
          <div
            ref={(el) => keep(els, 'boots', el)}
            className="absolute rounded-[50%]"
            style={{ left: '14%', width: '72%', top: `${CUTOUT_BASE * 100 - 9}%`, height: '13%', opacity: 0, background: BOOT_GLOW.gold }}
          />
          {/* Yellow Card: booked — a lock over the head while they can't play cards. */}
          <div
            ref={(el) => keep(els, 'lock', el)}
            className="absolute left-1/2 grid -translate-x-1/2 place-items-center rounded-lg"
            style={{ top: '-9%', width: '24%', aspectRatio: '1', opacity: 0, background: '#FFD60A', boxShadow: '0 0 12px rgba(255,214,10,0.8)', fontSize: 26 }}
          >
            🔒
          </div>
          {/* Celebration confetti. */}
          {Array.from({ length: CONFETTI }, (_, i) => (
            <span
              key={i}
              ref={(el) => keepPiece(els, i, el)}
              className="absolute block"
              style={{ left: '50%', top: '30%', width: 9, height: 14, opacity: 0, background: CONFETTI_COLORS[i % CONFETTI_COLORS.length], borderRadius: 2 }}
            />
          ))}
        </>
      )}
    </div>
  );
});

/** The DOM layer over the canvas: both players and their ghost copies. */
export function CutoutLayer({ registry: reg, customizations, names }: { registry: CutoutRegistry; customizations: Record<ZoneSide, AvatarCustomization | null>; names: Record<ZoneSide, string> }) {
  const scene = useSyncExternalStore(reg.scene.subscribe, () => reg.scene.id, () => null);
  const victim = useSyncExternalStore(reg.scene.subscribe, () => names[otherZoneSide(reg.scene.scorer)], () => '');
  return (
    <div className="pointer-events-none absolute inset-0 z-[3] overflow-hidden">
      {SIDES.map((side) => (
        <div key={side}>
          {reg[side].ghosts.map((els, i) => (
            <Figure key={i} customization={customizations[side]} seed={SEED[side]} els={els} main={false} side={side} scene={reg.scene} />
          ))}
          <Figure customization={customizations[side]} seed={SEED[side]} els={reg[side].main} main side={side} scene={reg.scene} />
        </div>
      ))}
      {scene && <SpriteLayer key={scene} scene={scene} els={reg.scene.sprites} victim={victim} />}
    </div>
  );
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _right = new THREE.Vector3();

export interface Look {
  opacity: number;
  /** CSS filter: blur, darkness, fog. */
  filter: string;
  armband: boolean;
  /** `on` 0–1: being put on (from the waist) / 1 worn; `off` 0–1: being tossed away. `card`: Goalkeeper Gloves (glowing). */
  gloves: { on: number; off: number; card: boolean; flash: number; beaten: boolean; inGoal: boolean };
  boots: number;
  bootsTone: 'gold' | 'mint';
  locked: boolean;
  bluff: boolean;
}

export const NO_GLOVES: Look['gloves'] = { on: 0, off: 1, card: false, flash: 0, beaten: false, inGoal: false };

/**
 * The clip that hides what is inside a bin: everything under the near edge of its mouth. The figure is drawn over the
 * canvas, so the bin itself can't cover it. In the figure's own box, whose transform (`at`) is undone.
 */
function belowMouth(corners: THREE.Vector3[], camera: THREE.Camera, size: { width: number; height: number }, at: { x: number; y: number; angle: number; sx: number; sy: number }): string {
  const on = corners
    .map((c) => {
      _c.copy(c).project(camera);
      return { x: ((_c.x + 1) / 2) * size.width, y: ((1 - _c.y) / 2) * size.height };
    })
    .sort((a, b) => a.x - b.x);
  // The mouth's lower edge on screen, left to right (the lower hull of its corners).
  const edge: { x: number; y: number }[] = [];
  for (const p of on) {
    while (edge.length > 1) {
      const a = edge[edge.length - 2];
      const b = edge[edge.length - 1];
      if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) < 0) break;
      edge.pop();
    }
    edge.push(p);
  }
  const first = edge[0];
  const last = edge[edge.length - 1];
  const FAR = 4000;
  const outline = [{ x: first.x - FAR, y: first.y - FAR }, { x: last.x + FAR, y: last.y - FAR }, { x: last.x + FAR, y: last.y }, ...edge.reverse(), { x: first.x - FAR, y: first.y }];
  const cos = Math.cos(at.angle);
  const sin = Math.sin(at.angle);
  const local = outline.map((p) => {
    const dx = p.x - at.x;
    const dy = p.y - at.y;
    return `${(BASE_W / 2 + (dx * cos + dy * sin) / at.sx).toFixed(1)}px ${(BASE_H * CUTOUT_BASE + (dy * cos - dx * sin) / at.sy).toFixed(1)}px`;
  });
  return `polygon(${local.join(', ')})`;
}

/** Project a cut-out pose and write its CSS (module scope: the elements are DOM, not React state). */
export function layoutFigure(els: CutoutEls, pose: CutoutPose, look: Look, camera: THREE.Camera, size: { width: number; height: number }, now: number) {
  const root = els.root;
  if (!root) return;
  const foot = _a.set(pose.x, pose.y, pose.z).project(camera);
  if (foot.z > 1 || look.opacity <= 0.01) {
    root.style.opacity = '0';
    return;
  }
  const fx = ((foot.x + 1) / 2) * size.width;
  const fy = ((1 - foot.y) / 2) * size.height;
  // Pixels per world unit at the figure's depth, across the view.
  _right.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  const side = _b.set(pose.x, pose.y, pose.z).add(_right).project(camera);
  const pxPerUnit = Math.hypot(((side.x - foot.x) / 2) * size.width, ((side.y - foot.y) / 2) * size.height);
  // The figure's lean, as the screen sees it (a dive or a fall towards / away from the camera shortens it).
  const tall = CUTOUT_H * CUTOUT_BASE;
  const top = _b.set(pose.x, pose.y, pose.z).addScaledVector(pose.up, tall).project(camera);
  const tx = ((top.x + 1) / 2) * size.width - fx;
  const ty = ((1 - top.y) / 2) * size.height - fy;
  const angle = Math.atan2(tx, -ty);
  const shown = Math.hypot(tx, ty) / Math.max(1, tall * pxPerUnit);
  const scale = (CUTOUT_H * pxPerUnit) / BASE_H;
  const sx = scale * pose.sx;
  const sy = scale * pose.sy * THREE.MathUtils.clamp(shown, 0.35, 1.15);
  root.style.transform = `translate3d(${(fx - BASE_W / 2).toFixed(1)}px, ${(fy - BASE_H * CUTOUT_BASE).toFixed(1)}px, 0) rotate(${angle.toFixed(3)}rad) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
  root.style.opacity = look.opacity.toFixed(2);
  root.style.filter = look.filter;
  // Nearer figures in front.
  root.style.zIndex = String(1000 - Math.round(camera.position.distanceTo(_a.set(pose.x, pose.y, pose.z)) * 10));
  if (els.art) els.art.style.transform = `scaleX(${pose.face}) rotateY(${pose.spin.toFixed(3)}rad)`;
  // Gloves are worn on the moving hands (the save animation's fitted gloves): pulled on into the keeper's set stance in
  // goal (or carried by the sides with Goalkeeper Gloves elsewhere), the arms back to the art's own when they come off.
  // A dive drives its own arms (with gloves) and wins.
  const g = look.gloves;
  const wear = g.on * (1 - g.off);
  let body = pose.body;
  if (!body.arms && wear > 0.01) {
    const target = g.inGoal ? GLOVED_ARMS.ready : GLOVED_ARMS.down;
    const arms = mixArms(ARMS_REST, target, smoothStep(wear));
    // Breathing in the set stance.
    if (g.inGoal && wear > 0.99) {
      const b = Math.sin(now * 2.2) * 3;
      arms.L = { ...arms.L, upper: arms.L.upper + b, fore: arms.L.fore + b };
      arms.R = { ...arms.R, upper: arms.R.upper - b, fore: arms.R.fore - b };
    }
    body = { ...body, arms };
  }
  if (els.body) {
    applyFullBodyPose(els.body, body);
    // Goalkeeper Gloves glow (and flash on a save); grey once beaten.
    const glow = g.beaten ? 'grayscale(1) brightness(0.6)' : g.card ? `drop-shadow(0 0 ${(8 + g.flash * 14).toFixed(0)}px rgba(90,220,255,${(0.75 + g.flash * 0.25).toFixed(2)}))` : '';
    for (const layer of els.body.armLayers ?? []) if (layer && layer.style.filter !== glow) layer.style.filter = glow;
  }
  if (els.armband) els.armband.style.opacity = look.armband ? String(0.85 + 0.15 * Math.sin(now * 6)) : '0';
  if (els.heldBall) els.heldBall.style.opacity = body.arms?.L.shape === 'grip' ? '1' : '0';
  applyWear(els.wear, pose.wear, pose.face < 0);
  const hide = pose.inside ? belowMouth(pose.inside, camera, size, { x: fx, y: fy, angle, sx, sy }) : '';
  if (root.style.clipPath !== hide) root.style.clipPath = hide;
  if (els.boots) {
    els.boots.style.opacity = look.boots.toFixed(2);
    els.boots.style.background = BOOT_GLOW[look.bootsTone];
  }
  if (els.lock) els.lock.style.opacity = look.locked ? String(0.85 + 0.15 * Math.sin(now * 4)) : '0';
  if (els.bluff) els.bluff.style.opacity = look.bluff ? String(Math.min(1, look.opacity * 1.8)) : '0';
  // Confetti bursting up and falling, for two seconds after a celebration starts.
  const age = pose.party > 0 ? now - pose.party : Infinity;
  els.confetti.forEach((piece, i) => {
    if (!piece) return;
    if (age > 2.2) {
      piece.style.opacity = '0';
      return;
    }
    const a = -Math.PI / 2 + ((i / CONFETTI) - 0.5) * 2.4;
    const v = 260 + (i % 4) * 55;
    const x = Math.cos(a) * v * age;
    const y = Math.sin(a) * v * age + 380 * age * age;
    piece.style.opacity = String(Math.max(0, 1 - age / 2.2));
    piece.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(age * 720 + i * 40).toFixed(0)}deg)`;
  });
}

const isDark = (fx: CardFx) => fx.dark !== null && Date.now() >= fx.dark.from && Date.now() < fx.dark.until;

/** Inside the Canvas: places every cut-out after the director and the effects have run. */
export function CutoutDriver({ director, engine, fx, registry: reg, clock }: { director: DuelDirector; engine: CardEffectsEngine; fx: RefObject<CardFx>; registry: CutoutRegistry; clock: SceneClock }) {
  const ghostPose = useMemo(() => blankPose(), []);
  const hopPose = useMemo(() => blankPose(), []);
  const fogLevel = useRef(0);
  // When each side last started / stopped wearing gloves (the put-on and toss-away beats).
  const gloveState = useRef<Record<ZoneSide, { wearing: boolean; since: number }>>({ player: { wearing: false, since: -10 }, opponent: { wearing: false, since: -10 } });
  useFrame(({ camera, size }, delta) => {
    const now = clock.now();
    const f = fx.current;
    const sfx = director.scriptFx;
    fogLevel.current = THREE.MathUtils.damp(fogLevel.current, f.fog ? 1 : 0, 1.8, Math.min(delta * clock.rate(), 0.1));
    const dark = isDark(f);
    const reduced = engine.extras.reduced;
    reg.scene.set(sfx.scene?.id ?? null, sfx.scene?.scorer);
    if (sfx.scene) layoutSprites(reg.scene.sprites, sfx.scene.sprites, camera, size);
    for (const side of SIDES) {
      const lit = !dark || f.dark?.victim === side;
      // A card firing: a quick fist-pump hop.
      const pose = hopped(hopPose, director.poseOf(side), reduced ? 10 : now - engine.extras.activation[side]);
      // Gloves: on while in goal for a shot (or while Goalkeeper Gloves are on), off when it is over.
      const card = f.gloves[side] || sfx.gloves?.side === side;
      const wearing = card || director.keeper === side;
      const state = gloveState.current[side];
      if (wearing !== state.wearing) {
        state.wearing = wearing;
        state.since = now;
      }
      const t = reduced ? 10 : now - state.since;
      const gloves: Look['gloves'] = {
        on: wearing ? smoothStep(t / 0.5) : 1,
        off: wearing ? 0 : smoothStep(t / 0.65),
        card,
        flash: sfx.gloves?.side === side ? sfx.gloves.flash : 0,
        beaten: sfx.gloves?.side === side && sfx.gloves.beaten,
        inGoal: director.keeper === side,
      };
      if (t < 0.7) keepAnimating(engine, now);
      const booked = f.booked.includes(side);
      const blur = pose.blur * 2.2 + fogLevel.current * 0.8;
      const filter = [
        blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : '',
        lit ? (dark ? 'brightness(1.15) drop-shadow(0 0 14px rgba(255,240,200,0.8))' : '') : 'brightness(0.22)',
        fogLevel.current > 0.05 ? `opacity(${(1 - 0.25 * fogLevel.current).toFixed(2)})` : '',
        // Booked: a yellow tint.
        booked ? 'sepia(1) saturate(3.2) hue-rotate(-12deg) brightness(1.08)' : '',
      ].join(' ');
      const golden = sfx.goldBoots?.side === side ? sfx.goldBoots.glow : f.goldenBoot === side ? 0.8 : 0;
      const firstTouch = f.firstTouch === side ? 0.6 + 0.3 * Math.sin(now * 5) : 0;
      layoutFigure(reg[side].main, pose, {
        opacity: 1,
        filter,
        armband: f.armband === side,
        gloves,
        boots: Math.max(golden, firstTouch),
        bootsTone: golden >= firstTouch ? 'gold' : 'mint',
        locked: booked,
        bluff: false,
      }, camera, size, now);
    }
    // Ghost copies (translucent avatar art) from the effects engine.
    const used: Record<ZoneSide, number> = { player: 0, opponent: 0 };
    for (const g of engine.ghostRequests) {
      const els = reg[g.side].ghosts[used[g.side]];
      if (!els) continue;
      used[g.side] += 1;
      // The decoy dissolves (blurs away) as the bluff is revealed.
      const dissolve = g.bluff ? `blur(${((1 - g.opacity / 0.55) * 6).toFixed(1)}px) ` : '';
      layoutFigure(els, poseGhost(ghostPose, g, now), {
        opacity: g.opacity,
        filter: `${dissolve}saturate(0.6) brightness(1.25) drop-shadow(0 0 10px rgba(140,220,255,0.9))`,
        armband: false,
        gloves: NO_GLOVES,
        boots: 0,
        bootsTone: 'gold',
        locked: false,
        bluff: Boolean(g.bluff),
      }, camera, size, now);
    }
    for (const side of SIDES) {
      reg[side].ghosts.slice(used[side]).forEach((els) => hideFigure(els));
    }
  });
  return null;
}

/** A ghost's cut-out pose from the script's request. */
function poseGhost(out: CutoutPose, g: GhostFx, now: number): CutoutPose {
  clipPose(out, g.clip, g.time, g.yaw, now, 0, g.clip === 'dribble' ? 9 : 0);
  out.x = g.x;
  out.y += g.y;
  out.z = g.z;
  out.party = 0;
  return out;
}

/** Gloves going on / coming off: hold the full frame rate for them. */
function keepAnimating(engine: CardEffectsEngine, now: number) {
  engine.keepBusyUntil(now + 0.2);
}

const smoothStep = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

/** The pose with a card's activation hop on top (a copy: the director's pose is left alone). */
function hopped(out: CutoutPose, pose: CutoutPose, age: number): CutoutPose {
  if (age >= 0.6) return pose;
  Object.assign(out, pose);
  const k = Math.sin(Math.PI * (age / 0.6));
  out.y = pose.y + 0.7 * k;
  out.sy = pose.sy * (1 + 0.08 * k);
  out.sx = pose.sx * (1 - 0.05 * k);
  return out;
}

function hideFigure(els: CutoutEls) {
  if (els.root) els.root.style.opacity = '0';
}

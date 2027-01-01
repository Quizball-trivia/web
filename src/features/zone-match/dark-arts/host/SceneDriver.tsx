'use client';

/**
 * Plays a Dark Art inside another game's canvas. The scene is written in Kickoff's world; `place` says where its middle
 * stands in the game's and how big its players are there, and whether the camera cuts to them or stays where it is.
 * The DOM players are laid out through a camera moved the other way round, so nothing of the scene knows it has moved.
 */

import { useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NO_GLOVES, layoutFigure } from '../../ZoneMatch3DCutouts';
import { WheelieBin } from '../../ZoneMatch3DBin';
import { makeBallMaterial } from '../../zoneMatch3d.balls';
import { CUTOUT_H, blankPose, clearProps } from '../../zoneMatch3d.clips';
import { BALL_R } from '../../zoneMatch3d.layout';
import type { CamHint, ScriptFx } from '../../zoneMatch3d.script';
import { DarkArtProps } from '../DarkArtProps';
import { layoutSprites } from '../DarkArtSprites';
import { SPOT_X, SPOT_Z } from '../kit';
import { scorerSide } from './play';
import type { SceneHost } from './sceneHost';

export interface ScenePlace {
  x: number;
  y: number;
  z: number;
  /** The game's units to one of Kickoff's. */
  scale: number;
  /** Cut to a close look at the two of them; `open`: the part of the screen it is framed in (px kept free on each side). */
  cut: boolean;
  /** How much closer than Kickoff's own framing (1). */
  zoom?: number;
  open?: { left: number; top: number; right: number; bottom: number };
}

const FOV = 36;
const SIDES = ['player', 'opponent'] as const;
const LOOK = { opacity: 1, filter: '', armband: false, gloves: NO_GLOVES, boots: 0, bootsTone: 'gold', locked: false, bluff: false } as const;
const KITS = { player: '#1CB0F6', opponent: '#FF4B4B' };
const _p = new THREE.Vector3();
const _look = new THREE.Vector3();
const _one = new THREE.Matrix4();

/** The close-up: Kickoff's own framing, straight on. */
function cutTo(camera: THREE.PerspectiveCamera, hint: CamHint, dir: 1 | -1, place: ScenePlace, size: { width: number; height: number }, hit: ScriptFx['hit']) {
  camera.fov = FOV;
  if (place.open) {
    const { left, top, right, bottom } = place.open;
    const w = Math.max(120, size.width - left - right);
    const h = Math.max(120, size.height - top - bottom);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -left, -top, size.width, size.height);
  }
  camera.updateProjectionMatrix();
  const tanV = Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
  const dist = Math.max((hint.span / 2 + 0.7) / (tanV * camera.aspect), (hint.half ?? 3.3) / tanV) / (place.zoom ?? 1);
  const x = hint.focus.x - dir * SPOT_X;
  const jolt = hit ? 0.14 * Math.exp(-9 * hit.age) : 0;
  const to = (v: THREE.Vector3, px: number, py: number, pz: number) => v.set(place.x + px * place.scale, place.y + py * place.scale, place.z + pz * place.scale);
  to(camera.position, x + jolt * 0.6 * Math.sin((hit?.age ?? 0) * 53), 0.9 + dist * 0.26 + jolt * Math.sin((hit?.age ?? 0) * 70), dist);
  camera.lookAt(to(_look, x, hint.lookY ?? 1.75, 0));
}

function hide(host: SceneHost) {
  for (const side of SIDES) {
    const root = host.registry[side].main.root;
    if (root) root.style.opacity = '0';
    const tag = host.tags[side];
    if (tag) tag.style.opacity = '0';
  }
  host.registry.scene.sprites.forEach((el) => { el.style.opacity = '0'; });
  if (host.burst) host.burst.style.opacity = '0';
}

function placeTag(tag: HTMLDivElement, spot: { x: number; y: number }, shown: boolean) {
  tag.style.opacity = shown ? '1' : '0';
  tag.style.transform = `translate3d(${spot.x.toFixed(1)}px, ${Math.max(18, spot.y).toFixed(1)}px, 0) translate(-50%, -100%)`;
}

function placeBurst(burst: HTMLDivElement, at?: { x: number; y: number }, unit = 0, k = 1, age = 0) {
  burst.style.opacity = at ? (1 - k * k).toFixed(2) : '0';
  if (at) burst.style.transform = `translate3d(${(at.x - 100).toFixed(1)}px, ${(at.y - 100).toFixed(1)}px, 0) scale(${((unit * (0.5 + 0.8 * k)) / 100).toFixed(3)}) rotate(${(age * 90).toFixed(0)}deg)`;
}

export function SceneDriver({ host, place, priority = -2, onFrame, onEnd }: { host: SceneHost; place: () => ScenePlace; priority?: number; onFrame?: () => void; onEnd?: () => void }) {
  const world = useRef<THREE.Group>(null);
  const ball = useRef<THREE.Mesh>(null);
  const fx = useRef<ScriptFx | null>(null);
  const showing = useRef(false);
  const poses = useMemo(() => ({ player: blankPose(), opponent: blankPose() }), []);
  const eye = useMemo(() => { const c = new THREE.PerspectiveCamera(); c.matrixAutoUpdate = false; return c; }, []);
  const map = useMemo(() => new THREE.Matrix4(), []);
  const skin = useMemo(() => makeBallMaterial('classic'), []);
  const play = useSyncExternalStore(host.subscribe, () => host.current, () => null);
  const [words, colors] = useMemo(() => {
    if (!play) return [null, KITS] as const;
    const left = scorerSide(play) === 'player';
    const [scored, conceded] = play.score ?? [];
    return [
      scored === undefined || conceded === undefined ? null : { score: left ? { player: scored, opponent: conceded } : { player: conceded, opponent: scored } },
      left ? { player: play.scorer.color, opponent: play.victim.color } : { player: play.victim.color, opponent: play.scorer.color },
    ] as const;
  }, [play]);
  useFrame(({ camera: any, size }) => {
    const camera = any as THREE.PerspectiveCamera;
    const now = host.clock();
    const { current: play, script, registry } = host;
    registry.scene.set(play?.art ?? null, play?.dir === -1 ? 'opponent' : 'player');
    const on = host.on(now) && !!play && !!script;
    if (world.current) world.current.visible = on;
    if (!on) {
      if (play && script) fx.current = script.fx?.(-1) ?? null; // (its props go up before its first picture)
      else fx.current = null;
      if (showing.current) { showing.current = false; hide(host); onEnd?.(); }
      return;
    }
    showing.current = true;
    const t = now - play.at;
    const at = place();
    const frame = script.fx?.(t) ?? null;
    fx.current = frame;
    const hint = script.cam?.(t);
    if (at.cut && hint) cutTo(camera, hint, play.dir, at, size, frame?.hit ?? null);
    camera.updateMatrixWorld();
    map.makeScale(at.scale, at.scale, at.scale).setPosition(at.x - play.dir * SPOT_X * at.scale, at.y, at.z - SPOT_Z * at.scale);
    if (world.current) { world.current.matrix.copy(map); world.current.matrixWorldNeedsUpdate = true; }
    // The camera as the scene's own world would see it.
    eye.matrixWorld.multiplyMatrices(_one.copy(map).invert(), camera.matrixWorld);
    eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    eye.position.setFromMatrixPosition(eye.matrixWorld);
    const px = (v: THREE.Vector3) => { v.project(eye); return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height }; };
    const names = { player: { x: 0, y: 0, shown: false }, opponent: { x: 0, y: 0, shown: false } };
    for (const side of SIDES) {
      const pose = poses[side];
      clearProps(pose);
      const f = script.actor(side, t);
      if (f.kind === 'move') f.act?.(pose, now);
      layoutFigure(registry[side].main, pose, LOOK, eye, size, now);
      const tag = host.tags[side];
      if (!tag) continue;
      const head = pose.plate ? _p.copy(pose.plate) : _p.set(pose.x, pose.y, pose.z).addScaledVector(pose.up, CUTOUT_H * 1.06 * pose.sy);
      const spot = px(head);
      const inside = spot.x > -40 && spot.x < size.width + 40;
      // (In place the two stand too close together for two names; the game's own header has them.)
      names[side] = { x: spot.x, y: spot.y, shown: inside && !!at.cut };
    }
    // Two long names over two heads close together: each gives way by half.
    const { player: left, opponent: right } = host.tags;
    if (left && right && names.player.shown && names.opponent.shown) {
      const apart = names.opponent.x - names.player.x;
      const short = (left.offsetWidth + right.offsetWidth) / 2 + 6 - Math.abs(apart);
      if (short > 0 && Math.abs(names.player.y - names.opponent.y) < 24) {
        const by = (Math.sign(apart || 1) * short) / 2;
        names.player.x -= by;
        names.opponent.x += by;
      }
    }
    for (const side of SIDES) if (host.tags[side]) placeTag(host.tags[side]!, names[side], names[side].shown);
    if (frame?.scene) layoutSprites(registry.scene.sprites, frame.scene.sprites, eye, size);
    if (host.burst) {
      const hit = frame?.hit;
      const k = hit ? hit.age / 0.26 : 1;
      if (hit && k < 1) {
        const c = px(_p.set(hit.x, hit.y, hit.z));
        const e = px(_p.set(hit.x, hit.y + 1, hit.z));
        placeBurst(host.burst, c, Math.abs(c.y - e.y), k, hit.age);
      } else placeBurst(host.burst);
    }
    if (ball.current) {
      const b = script.ball(t);
      ball.current.visible = b.kind === 'at';
      if (b.kind === 'at') { ball.current.position.set(b.x, b.y, b.z); ball.current.rotation.z = -b.x / BALL_R; }
    }
    onFrame?.();
  }, priority);
  return (
    <group ref={world} matrixAutoUpdate={false} visible={false}>
      <DarkArtProps frame={() => fx.current?.scene ?? null} words={words} colors={colors} />
      <WheelieBin frame={() => fx.current?.bin ?? null} />
      <mesh ref={ball} material={skin} castShadow visible={false}><sphereGeometry args={[BALL_R, 24, 18]} /></mesh>
    </group>
  );
}

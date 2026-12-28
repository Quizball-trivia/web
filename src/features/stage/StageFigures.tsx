'use client';

/**
 * The stage's players: each seat's real avatar art on drawn legs (AvatarFullBody, as in Quiz Match's cut-outs), drawn as
 * DOM over the canvas and placed every frame as an upright billboard on the pitch (a high board-game camera would
 * squash a paper cut-out leaning back with the view). Poses come from Quiz Match's pure `clipPose` (runs, strikes, the
 * catalogue celebrations, the groan); a celebration throws confetti. Nothing here re-renders per frame.
 */

import { memo } from 'react';
import * as THREE from 'three';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { CUTOUT_ASPECT, CUTOUT_BASE, CUTOUT_H, type CutoutPose } from '@/features/zone-match/zoneMatch3d.director';
import type { AvatarCustomization } from '@/types/game';
import { inkOn } from './ink';

/** Ref callbacks fill the registry (module scope: the registry is plain data, not React state). */
function keep<K extends 'root' | 'art' | 'plate'>(els: FigureEls, key: K, el: FigureEls[K]) {
  els[key] = el;
}
function keepPiece(els: FigureEls, i: number, el: HTMLSpanElement | null) {
  els.confetti[i] = el;
}
function keepBody(els: FigureEls, body: FullBodyEls) {
  els.body = body;
}

const BASE_W = 160;
const BASE_H = BASE_W / CUTOUT_ASPECT;
const CONFETTI = 14;
const CONFETTI_COLORS = ['#FFE500', '#1CB0F6', '#FF4B4B', '#58CC02', '#FFFFFF', '#FF9600'];

export interface FigureEls {
  root: HTMLDivElement | null;
  art: HTMLDivElement | null;
  plate: HTMLDivElement | null;
  confetti: (HTMLSpanElement | null)[];
  body: FullBodyEls | null;
}

export const emptyFigure = (): FigureEls => ({ root: null, art: null, plate: null, confetti: [], body: null });

/** One seat's figure (memoised: posed through refs only). `plate`: its nameplate, kept above the head. */
export const StageFigure = memo(function StageFigure({ customization, seed, els, plate, plateColor, compactPlate, seat }: { /** Which seat of the match it is (`data-stage-seat`). */ seat?: number; customization: AvatarCustomization; seed: number; els: FigureEls; plate?: string; plateColor?: string; compactPlate?: boolean }) {
  return (
    <>
      <div
        ref={(el) => keep(els, 'root', el)}
        data-stage-seat={seat}
        className="absolute left-0 top-0"
        style={{ width: BASE_W, height: BASE_H, opacity: 0, transformOrigin: `50% ${CUTOUT_BASE * 100}%`, willChange: 'transform' }}
      >
        <div
          ref={(el) => keep(els, 'art', el)}
          className="size-full"
        >
          <AvatarFullBody
            customization={customization}
            seed={seed}
            onEls={(body) => keepBody(els, body)}
            style={{ width: '100%' }}
            movingArms="auto"
          />
        </div>
        {Array.from({ length: CONFETTI }, (_, i) => (
          <span
            key={i}
            ref={(el) => keepPiece(els, i, el)}
            className="absolute block"
            style={{ left: '50%', top: '30%', width: 9, height: 14, opacity: 0, background: CONFETTI_COLORS[i % CONFETTI_COLORS.length], borderRadius: 2 }}
          />
        ))}
      </div>
      {plate && (
        <div
          ref={(el) => keep(els, 'plate', el)}
          data-stage-plate={seat}
          className="absolute left-0 top-0"
          style={{ opacity: 0, willChange: 'transform' }}
        >
          <span className="flex max-w-[min(30vw,7.5rem)] items-center gap-1 whitespace-nowrap rounded-full border-2 border-white/70 px-2 py-[1px] text-[10px] font-extrabold uppercase leading-[16px] shadow-[0_3px_10px_rgba(0,0,0,0.45)]" style={{ background: plateColor, color: inkOn(plateColor ?? '#000000'), maxWidth: compactPlate ? 'min(23vw, 7.5rem)' : undefined }}>
            <span dir="auto" className="truncate">{plate}</span>
          </span>
        </div>
      )}
    </>
  );
});

const _foot = new THREE.Vector3();
const _side = new THREE.Vector3();
const _head = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();

/** Pixels per world unit at a world point, across the view. */
export function pxPerUnitAt(camera: THREE.Camera, size: { width: number; height: number }, x: number, y: number, z: number): number {
  const a = _foot.set(x, y, z).project(camera);
  const ax = a.x;
  const ay = a.y;
  _right.setFromMatrixColumn(camera.matrixWorld, 0);
  const b = _side.set(x, y, z).add(_right).project(camera);
  return Math.hypot(((b.x - ax) / 2) * size.width, ((b.y - ay) / 2) * size.height);
}

/** Project a world point to canvas px (null behind the camera). */
export function toScreen(camera: THREE.Camera, size: { width: number; height: number }, x: number, y: number, z: number): { x: number; y: number } | null {
  const p = _head.set(x, y, z).project(camera);
  if (p.z > 1) return null;
  return { x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height };
}

function write(style: CSSStyleDeclaration, key: 'transform' | 'opacity' | 'zIndex', value: string) {
  if (style[key] !== value) style[key] = value;
}

/** A plate's measured width, with the screen width and font load it was measured at (either can change it). */
const plateWidth = new WeakMap<HTMLElement, { w: number; at: number; fonts: number }>();
// The brand font swaps in after first paint: each finished font load re-measures the plates once.
let fontLoads = 0;
if (typeof document !== 'undefined' && document.fonts) document.fonts.addEventListener('loadingdone', () => { fontLoads += 1; });

/**
 * Place a figure (and its plate) for `pose`. The figure stays upright on screen whatever the camera's pitch; a lean
 * in the pose tilts it sideways only. `posed` false: keep last frame's legs and arms (a figure standing still can breathe at half rate). Returns the
 * head's screen point (for labels), or null when hidden.
 */
export function placeFigure(els: FigureEls, pose: CutoutPose, camera: THREE.Camera, size: { width: number; height: number }, now: number, opacity = 1, posed = true): { x: number; y: number } | null {
  const root = els.root;
  if (!root) return null;
  const foot = toScreen(camera, size, pose.x, pose.y, pose.z);
  if (!foot || opacity <= 0.01) {
    root.style.opacity = '0';
    if (els.plate) els.plate.style.opacity = '0';
    return null;
  }
  const ppu = pxPerUnitAt(camera, size, pose.x, pose.y, pose.z);
  const scale = (CUTOUT_H * ppu) / BASE_H;
  _right.setFromMatrixColumn(camera.matrixWorld, 0);
  _up.setFromMatrixColumn(camera.matrixWorld, 1);
  // atan2, not asin: an overhead tilts the figure past 90°.
  const lean = Math.atan2(pose.up.dot(_right), pose.up.dot(_up));
  // Written only when they change (a still camera and a standing figure write nothing but the pose).
  write(root.style, 'transform', `translate3d(${(foot.x - BASE_W / 2).toFixed(1)}px, ${(foot.y - BASE_H * CUTOUT_BASE).toFixed(1)}px, 0) rotate(${lean.toFixed(3)}rad) scale(${(scale * pose.sx).toFixed(3)}, ${(scale * pose.sy).toFixed(3)})`);
  write(root.style, 'opacity', opacity.toFixed(2));
  write(root.style, 'zIndex', String(Math.round(foot.y)));
  if (els.art) write(els.art.style, 'transform', `scaleX(${pose.face}) rotateY(${pose.spin.toFixed(3)}rad)`);
  if (els.body && posed) applyFullBodyPose(els.body, pose.body);
  // Confetti bursting up and falling for two seconds after a celebration starts.
  const age = pose.party > 0 ? now - pose.party : Infinity;
  els.confetti.forEach((piece, i) => {
    if (!piece) return;
    if (age > 2.2) {
      if (piece.style.opacity !== '0') piece.style.opacity = '0';
      return;
    }
    const a = -Math.PI / 2 + (i / CONFETTI - 0.5) * 2.4;
    const v = 260 + (i % 4) * 55;
    piece.style.opacity = String(Math.max(0, 1 - age / 2.2));
    piece.style.transform = `translate(${(Math.cos(a) * v * age).toFixed(1)}px, ${(Math.sin(a) * v * age + 380 * age * age).toFixed(1)}px) rotate(${(age * 720 + i * 40).toFixed(0)}deg)`;
  });
  // The head: the figure's top on screen (the art's frame is CUTOUT_H tall, the soles at CUTOUT_BASE of it).
  const headY = foot.y - CUTOUT_H * CUTOUT_BASE * ppu * pose.sy * 0.98;
  if (els.plate) {
    // Kept on screen: a figure near the edge of a phone would push its name half off it.
    let measured = plateWidth.get(els.plate);
    if (!measured?.w || measured.at !== size.width || measured.fonts !== fontLoads) plateWidth.set(els.plate, (measured = { w: els.plate.offsetWidth, at: size.width, fonts: fontLoads }));
    const w = measured.w;
    const x = w ? THREE.MathUtils.clamp(foot.x, w / 2 + 4, Math.max(w / 2 + 4, size.width - w / 2 - 4)) : foot.x;
    write(els.plate.style, 'opacity', opacity.toFixed(2));
    write(els.plate.style, 'transform', `translate3d(${x.toFixed(1)}px, ${Math.max(24, headY - 4).toFixed(1)}px, 0) translate(-50%, -100%)`);
    write(els.plate.style, 'zIndex', String(Math.round(foot.y) + 1));
  }
  return { x: foot.x, y: headY };
}

export function hideFigure(els: FigureEls) {
  if (els.root) els.root.style.opacity = '0';
  if (els.plate) els.plate.style.opacity = '0';
}

'use client';

/**
 * The stadium boards' sponsor loop and its counting, for Stadium3D's LedBoards. The component keeps its own boards and
 * frame callback and asks this once a frame which textures the boards show; with no sponsor served (or the flag off,
 * or the stadium opted out) the answer is always null after one check, and nothing else here runs.
 *
 * Textures: one face per creative and board length, made when the served sponsors change (never in a frame), swapped
 * for the logo's once its image has loaded, disposed when the creative leaves the feed or the stadium unmounts.
 */

import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { sponsorFace, type SponsorPanel } from './boardPanels';
import { creativeKey, type SponsorFeed, type SponsorSlot } from './feed';
import { adsEnabled } from './flag';
import { loopSlots, slotAt } from './loop';
import { newSponsorSession, reportSponsorEvent, type SponsorSession } from './reporter';
import { ensureSponsors, getSponsors, subscribeSponsors } from './store';
import { VIEW, boardArea, createBoardTracker, createGraceGate, inView, type BoardEvent } from './viewability';

export interface BoardShape {
  /** Each board's length, in the order the component draws them. */
  lens: readonly number[];
  height: number;
  /** A face (`panelsPerFace` panels) repeats every this many units along a board. */
  faceLen: number;
  panelsPerFace: number;
  /** Draws a face's panels onto a board texture (Stadium3D's own `boardTexture`). */
  texture: (panels: SponsorPanel[]) => THREE.Texture;
}

interface Face {
  /** The creative (the first slot that used it; every slot with this face draws the same). */
  slot: SponsorSlot;
  /** One texture per board (boards of a length share one). */
  textures: THREE.Texture[];
  image: HTMLImageElement | null;
  /** The image once it has loaded. */
  logo: HTMLImageElement | null;
}

const _mvp = new THREE.Matrix4();
const _cam: [number, number, number] = [0, 0, 0];

export function createSponsorRuntime(first: BoardShape) {
  let shape = first;
  const faces = new Map<string, Face>();
  /** The served loop with a face per slot (null: a house slot); null while no sponsor has a board slot. */
  let loop: { spec: SponsorFeed['loop']; slots: ({ face: Face; lineId: string } | null)[] } | null = null;
  /** Wall-clock phase of the loop, fixed at the first frame: no sponsor is favoured by always being first up. */
  let phase: number | null = null;
  let session: SponsorSession | null = null;
  let mountedAt = 0;
  let lastSample = 0;
  let lastT = Number.NaN;
  let gate = createGraceGate<BoardEvent>(() => undefined);
  let tracker = createBoardTracker(() => undefined);

  const build = (panels: SponsorPanel[]): THREE.Texture[] => {
    const byLen = new Map<number, THREE.Texture>();
    return shape.lens.map((len) => {
      let texture = byLen.get(len);
      if (!texture) {
        texture = shape.texture(panels);
        texture.repeat.set(len / shape.faceLen, 1);
        byLen.set(len, texture);
      }
      return texture;
    });
  };
  const dispose = (textures: THREE.Texture[]) => new Set(textures).forEach((texture) => texture.dispose());
  const drop = (face: Face) => {
    if (face.image) {
      face.image.onload = null;
      face.image.onerror = null;
      face.image = null;
    }
    dispose(face.textures);
  };

  function sync(feed: SponsorFeed | null) {
    const wanted = new Map<string, SponsorSlot>();
    for (const slot of feed?.boards ?? []) if (slot) wanted.set(creativeKey(slot), slot);
    for (const [key, face] of faces) {
      if (wanted.has(key)) continue;
      drop(face);
      faces.delete(key);
    }
    for (const [key, slot] of wanted) {
      if (faces.has(key)) continue;
      // The name first; the logo takes over once (and only if) its image arrives.
      const face: Face = { slot, textures: build(sponsorFace(slot, null)), image: null, logo: null };
      faces.set(key, face);
      if (!slot.imageUrl) continue;
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => {
        if (faces.get(key) !== face) return;
        try {
          const next = build(sponsorFace(face.slot, image));
          face.logo = image;
          const old = face.textures;
          face.textures = next;
          dispose(old);
        } catch { /* the name stays */ }
      };
      image.onerror = () => {
        face.image = null;
      };
      face.image = image;
      image.src = slot.imageUrl;
    }
    loop = feed && wanted.size > 0
      ? { spec: feed.loop, slots: loopSlots(feed.boards, (slot) => faces.get(creativeKey(slot))) }
      : null;
  }

  /** The boards were cut anew (a home ground's tunnel): the same faces on the new lengths; the counting goes on. */
  function reshape(next: BoardShape) {
    if (next === shape) return;
    shape = next;
    for (const face of faces.values()) {
      const old = face.textures;
      face.textures = build(sponsorFace(face.slot, face.logo));
      dispose(old);
    }
  }

  function sample(nowMs: number, t: number, scroll: number, turn: number, lineId: string | null, camera: THREE.Camera, meshes: readonly (THREE.Object3D | null)[], groups: readonly (THREE.Object3D | null)[]) {
    const dt = (nowMs - lastSample) / 1000;
    lastSample = nowMs;
    gate.tick((nowMs - mountedAt) / 1000);
    const hidden = typeof document !== 'undefined' && document.hidden;
    // A scene whose clock stands still is paused: its boards are frozen, and nothing is counted.
    const live = !hidden && t !== lastT;
    lastT = t;
    if (!hidden) ensureSponsors();
    let area = 0;
    if (lineId && live) {
      const e = camera.matrixWorld.elements;
      _cam[0] = e[12]!;
      _cam[1] = e[13]!;
      _cam[2] = e[14]!;
      for (let i = 0; i < shape.lens.length; i += 1) {
        const mesh = meshes[i];
        // A board the camera is behind is hidden by the component (it would show its dark back).
        if (!mesh || groups[i]?.visible === false) continue;
        _mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
        area += boardArea(_mvp.elements, mesh.matrixWorld.elements, _cam, shape.lens[i]!, shape.height, scroll, shape.faceLen, shape.panelsPerFace);
      }
    }
    tracker.sample({ lineId, turn, viewable: inView(area), dt, live });
  }

  return {
    reshape,
    /** Mounted: start a session for this screen, follow the served sponsors. Returns the unmount. */
    start(game: string) {
      session = newSponsorSession(game);
      const mine = session;
      mountedAt = lastSample = performance.now();
      gate = createGraceGate<BoardEvent>((event) => reportSponsorEvent(mine, event.lineId, event.type, event.value));
      tracker = createBoardTracker((event) => gate.push(event));
      const follow = () => sync(getSponsors());
      const stop = subscribeSponsors(follow);
      follow();
      ensureSponsors();
      return () => {
        stop();
        gate.close((performance.now() - mountedAt) / 1000);
        session = null;
        loop = null;
        faces.forEach(drop);
        faces.clear();
      };
    },
    /**
     * Once a frame: the textures the boards show now (one per board), or null for QuizBall's own. `t` is the scene's
     * clock (seconds), `scroll` the boards' texture offset; every 200 ms it also measures what the camera sees.
     */
    frame(t: number, scroll: number, camera: THREE.Camera, meshes: readonly (THREE.Object3D | null)[], groups: readonly (THREE.Object3D | null)[]): readonly THREE.Texture[] | null {
      if (!loop) return null;
      phase ??= Date.now() / 1000 - t;
      const { turn, index } = slotAt(t + phase, loop.spec);
      const slot = loop.slots[index] ?? null;
      const nowMs = performance.now();
      if (nowMs - lastSample >= VIEW.sampleMs) sample(nowMs, t, scroll, turn, slot ? slot.lineId : null, camera, meshes, groups);
      if (!slot) return null;
      const face = slot.face;
      // Boards of a length share a texture: the same offset twice is harmless.
      for (const texture of face.textures) texture.offset.x = scroll;
      return face.textures;
    },
  };
}

export type SponsorBoards = Pick<ReturnType<typeof createSponsorRuntime>, 'frame'>;

/**
 * `game`: the short name events from this stadium are reported under, or false for a stadium that never shows
 * sponsors. A new `shape` (keep it stable between renders) redraws the boards within the same session.
 */
export function useSponsorBoards(game: string | false, shape: BoardShape): SponsorBoards {
  const [runtime] = useState(() => createSponsorRuntime(shape));
  useEffect(() => runtime.reshape(shape), [runtime, shape]);
  useEffect(() => {
    if (game === false || !adsEnabled()) return;
    return runtime.start(game);
  }, [runtime, game]);
  return runtime;
}

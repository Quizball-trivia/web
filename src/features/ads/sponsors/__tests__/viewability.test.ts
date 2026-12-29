import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { VIEW, boardArea, createBoardTracker, createGraceGate, inView, panelCounts, panelSpans, viewPanel, visibleArea, type BoardEvent } from '../viewability';

/** A 16:9 camera at `pos` looking at `at`, and a board `len` × 0.95 at the origin facing +z (turned by `rotY`). */
function rig(pos: [number, number, number], at: [number, number, number], rotY = 0, fov = 42) {
  const camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 400);
  camera.position.set(...pos);
  camera.lookAt(...at);
  camera.updateMatrixWorld(true);
  const board = new THREE.Object3D();
  board.rotation.y = rotY;
  board.updateMatrixWorld(true);
  const mvp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(board.matrixWorld);
  return { mvp: mvp.elements, world: board.matrixWorld.elements, cam: pos };
}

describe('panels along a board', () => {
  it('tiles the board and cuts the end panels', () => {
    const spans = panelSpans(22, 0, 22, 4);
    expect(spans.map((s) => [s.x0, s.x1])).toEqual([[-11, -5.5], [-5.5, 0], [0, 5.5], [5.5, 11]]);
    const scrolled = panelSpans(22, 0.125, 22, 4);
    expect(scrolled).toHaveLength(5);
    expect(scrolled[0]).toMatchObject({ x0: -11, x1: -8.25, share: 0.5 });
    expect(scrolled.reduce((s, p) => s + (p.x1 - p.x0), 0)).toBeCloseTo(22);
  });
  it('covers any length at any scroll', () => {
    for (const scroll of [0, 0.3, 0.999]) {
      const spans = panelSpans(71.3, scroll, 22, 4);
      expect(spans.reduce((s, p) => s + (p.x1 - p.x0), 0)).toBeCloseTo(71.3);
      expect(spans.every((p) => p.share > 0 && p.share <= 1 + 1e-9)).toBe(true);
    }
  });
});

describe('what the camera sees of a panel', () => {
  it('a panel square on, filling the view, counts in full', () => {
    const { mvp, world, cam } = rig([0, 0, 4], [0, 0, 0]);
    const view = viewPanel(mvp, world, cam, -2.75, 2.75, 0.95);
    expect(view.onScreen).toBe(1);
    expect(view.cos).toBeCloseTo(1);
    // 5.5 × 0.95 at 4 away, 42° tall: (5.5 / 5.46) wide × (0.95 / 3.07) tall of the view.
    expect(view.area).toBeGreaterThan(0.25);
    expect(view.area).toBeLessThan(0.33);
    expect(panelCounts(view)).toBe(true);
  });
  it('matches the projected size', () => {
    const { mvp, world, cam } = rig([0, 0, 20], [0, 0, 0]);
    const h = 2 * 20 * Math.tan((21 * Math.PI) / 180);
    expect(viewPanel(mvp, world, cam, -2.75, 2.75, 0.95).area).toBeCloseTo((5.5 * 0.95) / (h * h * (16 / 9)), 4);
  });
  it('a panel mostly off the side does not count, and only its visible part has area', () => {
    const { mvp, world, cam } = rig([0, 0, 20], [0, 0, 0]);
    const halfW = 20 * Math.tan((21 * Math.PI) / 180) * (16 / 9);
    const view = viewPanel(mvp, world, cam, halfW - 1.1, halfW + 4.4, 0.95);
    expect(view.onScreen).toBeLessThan(0.5);
    expect(panelCounts(view)).toBe(false);
    const whole = viewPanel(mvp, world, cam, -2.75, 2.75, 0.95).area;
    expect(view.area).toBeGreaterThan(whole * 0.12);
    expect(view.area).toBeLessThan(whole * 0.28);
  });
  it('a panel behind the camera is nothing', () => {
    const { mvp, world, cam } = rig([0, 0, 4], [0, 0, 10]);
    const view = viewPanel(mvp, world, cam, -2.75, 2.75, 0.95);
    expect(view.onScreen).toBe(0);
    expect(view.area).toBe(0);
  });
  it('a panel crossing the camera plane keeps a finite, visible-only area', () => {
    const { mvp, world, cam } = rig([0, 0.2, 0.5], [10, 0.2, 0.5], 0);
    const area = boardArea(mvp, world, cam, 60, 0.95, 0, 22, 4);
    expect(Number.isFinite(area)).toBe(true);
    expect(area).toBeLessThanOrEqual(1);
  });
  it('the 55° limit', () => {
    const at = (deg: number) => {
      const a = (deg * Math.PI) / 180;
      const pos: [number, number, number] = [Math.sin(a) * 12, 0, Math.cos(a) * 12];
      const { mvp, world, cam } = rig(pos, [0, 0, 0]);
      return viewPanel(mvp, world, cam, -2.75, 2.75, 0.95);
    };
    expect(at(50).cos).toBeCloseTo(Math.cos((50 * Math.PI) / 180), 5);
    expect(panelCounts(at(50))).toBe(true);
    expect(panelCounts(at(54.5))).toBe(true);
    expect(panelCounts(at(56))).toBe(false);
    // From behind the board.
    expect(panelCounts(at(170))).toBe(false);
  });
  it('the whole far board from a match camera passes 1.5%, one distant panel does not', () => {
    const { mvp, world, cam } = rig([0, 14, 30], [0, 0, -4], 0);
    expect(inView(boardArea(mvp, world, cam, 80, 0.95, 0.4, 22, 4))).toBe(true);
    expect(inView(boardArea(mvp, world, cam, 5.5, 0.95, 0, 22, 4))).toBe(false);
  });
  it('clips a polygon to the viewport', () => {
    expect(visibleArea([[-1, -1, 0, 1], [1, -1, 0, 1], [1, 1, 0, 1], [-1, 1, 0, 1]])).toBeCloseTo(1);
    expect(visibleArea([[-3, -3, 0, 1], [3, -3, 0, 1], [3, 3, 0, 1], [-3, 3, 0, 1]])).toBeCloseTo(1);
    expect(visibleArea([[0, 0, 0, 1], [2, 0, 0, 1], [2, 2, 0, 1], [0, 2, 0, 1]])).toBeCloseTo(0.25);
    expect(visibleArea([[2, 2, 0, 1], [3, 2, 0, 1], [3, 3, 0, 1], [2, 3, 0, 1]])).toBe(0);
  });
});

describe('counting', () => {
  const run = () => {
    const events: BoardEvent[] = [];
    const tracker = createBoardTracker((e) => events.push(e));
    const feed = (n: number, s: Partial<{ lineId: string | null; turn: number; viewable: boolean; live: boolean; dt: number }> = {}) => {
      for (let i = 0; i < n; i += 1) tracker.sample({ lineId: 'a', turn: 0, viewable: true, dt: 0.2, live: true, ...s });
    };
    const of = (type: string) => events.filter((e) => e.type === type);
    const time = () => of('time').reduce((s, e) => s + (e.value ?? 0), 0);
    return { events, tracker, feed, of, time };
  };

  it('one continuous second in view is the impression: six samples 200 ms apart, not five', () => {
    const t = run();
    // The first sample in view is second 0; the fifth is 0.8 s later.
    t.feed(5);
    expect(t.events).toEqual([]);
    t.feed(1);
    expect(t.events[0]).toEqual({ lineId: 'a', type: 'impression' });
    expect(t.time()).toBeCloseTo(1);
    t.feed(10);
    expect(t.of('impression')).toHaveLength(1);
    expect(t.of('show')).toHaveLength(0);
    expect(t.time()).toBeCloseTo(3);
  });
  it('a break starts the second again', () => {
    const t = run();
    t.feed(5);
    t.feed(1, { viewable: false });
    // In view again: the sample after the break starts a new second, it is not credited the gap before it.
    t.feed(5);
    expect(t.events).toEqual([]);
    t.feed(1);
    expect(t.of('impression')).toHaveLength(1);
    expect(t.time()).toBeCloseTo(1);
  });
  it('a long gap before coming into view is not credited', () => {
    const t = run();
    t.feed(1, { viewable: false });
    t.feed(1, { dt: 0.5 });
    t.feed(4);
    expect(t.events).toEqual([]);
    t.feed(1);
    expect(t.of('impression')).toHaveLength(1);
  });
  it('a hidden tab, a paused scene or a stalled frame loop count nothing', () => {
    const t = run();
    t.feed(20, { live: false });
    t.feed(20, { dt: 2 });
    t.feed(20, { dt: 0 });
    expect(t.events).toEqual([]);
  });
  it('each later appearance in view is a show; two slots in a row are one appearance', () => {
    const t = run();
    t.feed(10, { turn: 0 });
    t.feed(10, { turn: 1 });
    expect(t.of('impression')).toHaveLength(1);
    expect(t.of('show')).toHaveLength(0);
    t.feed(10, { lineId: null, turn: 2 });
    t.feed(3, { turn: 8 });
    expect(t.of('show')).toHaveLength(0);
    t.feed(10, { lineId: null, turn: 9 });
    t.feed(10, { turn: 16 });
    t.feed(10, { turn: 24 });
    expect(t.of('impression')).toHaveLength(1);
    expect(t.of('show')).toHaveLength(2);
    // The 0.4 s glimpse at turn 8 added no time.
    expect(t.time()).toBeCloseTo(3.8 + 1.8 + 1.8);
  });
  it('another line gets its own impression', () => {
    const t = run();
    t.feed(5, { lineId: 'a', turn: 0 });
    expect(t.events).toEqual([]);
    t.feed(1, { lineId: 'a', turn: 0 });
    t.feed(6, { lineId: 'b', turn: 1 });
    t.feed(6, { lineId: 'a', turn: 8 });
    expect(t.events.filter((e) => e.type !== 'time')).toEqual([{ lineId: 'a', type: 'impression' }, { lineId: 'b', type: 'impression' }, { lineId: 'a', type: 'show' }]);
  });
  it('the rule is the contract', () => {
    expect(VIEW).toMatchObject({ minOnScreen: 0.5, minArea: 0.015, maxAngleDeg: 55, holdS: 1, sampleMs: 200, graceS: 5 });
  });
});

describe('the first five seconds', () => {
  it('holds events until the screen has lasted, then passes them through', () => {
    const sent: string[] = [];
    const gate = createGraceGate<string>((e) => sent.push(e));
    gate.push('one');
    gate.tick(4.9);
    expect(sent).toEqual([]);
    gate.tick(5);
    expect(sent).toEqual(['one']);
    gate.push('two');
    expect(sent).toEqual(['one', 'two']);
  });
  it('a screen left early sends nothing', () => {
    const sent: string[] = [];
    const gate = createGraceGate<string>((e) => sent.push(e));
    gate.push('one');
    gate.close(3);
    expect(sent).toEqual([]);
  });
  it('a screen left after five seconds sends what waited', () => {
    const sent: string[] = [];
    const gate = createGraceGate<string>((e) => sent.push(e));
    gate.push('one');
    gate.close(6);
    expect(sent).toEqual(['one']);
  });
});

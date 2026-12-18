import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createStageCue } from '../stageCue';
import { KICK_LAND_MS, StageDirector, fitGround, fitStage, stageCelebrationMs } from '../stage.director';
import { KICKS, pickKick } from '../kicks';
import { mapQuad, quadMatrix3d } from '../homography';

const TEAMS = { colors: { you: ['#1E9E4A', '#FFFFFF'] as [string, string], them: ['#C8102E', '#FFFFFF'] as [string, string] }, yourEnd: -1 as const };
const PHONE = { width: 390, height: 844, top: 180, bottom: 536, left: 0, right: 0, clear: 0 };

describe('stage cue', () => {
  it('queues moments with rising ids, keeps the turn and props as state, and tells listeners', () => {
    let t = 0;
    const cue = createStageCue(() => (t += 10));
    const heard: string[] = [];
    cue.subscribe((e) => heard.push(e.kind));
    cue.onIntro();
    cue.onTurn(1);
    cue.onTurn(1);
    cue.onKick(0, { x: 120, y: 300 }, { finisher: true });
    cue.setProp(2, 'paddle');
    cue.setBoard('MD 1');
    expect(cue.events.map((e) => e.kind)).toEqual(['intro', 'turn', 'kick']);
    expect(cue.events[2]).toMatchObject({ seat: 0, target: { x: 120, y: 300 }, finisher: true });
    expect(cue.active).toBe(1);
    expect(cue.props.get(2)).toBe('paddle');
    expect(cue.board).toBe('MD 1');
    expect(heard).toEqual(['intro', 'turn', 'kick', 'board']);
    cue.onWin(0);
    cue.onReset();
    expect(cue.active).toBeNull();
    expect(cue.props.size).toBe(0);
    for (let i = 0; i < 40; i += 1) cue.onCorrect(0);
    expect(cue.events.length).toBe(32);
  });
});

describe('stage framing', () => {
  it('a band shares the width; wings keep the column clear', () => {
    const band = fitStage(PHONE, 2);
    expect(band.wings).toBe(false);
    expect(band.xs[0]).toBeLessThan(0);
    expect(band.xs[1]).toBeGreaterThan(0);
    const wide = fitStage({ width: 1440, height: 900, top: 120, bottom: 0, left: 0, right: 0, clear: 240 }, 2);
    expect(wide.wings).toBe(true);
    // Both figures stand outside the column (240 px either side of the centre).
    for (const x of wide.xs) expect(Math.abs(x * wide.ppu)).toBeGreaterThan(240);
  });

  it('gives every player a distinct slot beside the board and in the phone band', () => {
    for (const [width, clear] of [[320, 0], [375, 0], [908, 240], [1440, 240], [1560, 566], [1920, 566]]) {
      for (let n = 3; n <= 6; n++) {
        const fit = fitStage({ ...PHONE, width, clear, top: 0, height: clear ? 900 : 140, bottom: 0 }, n);
        const centers = fit.xs.map(x => x * fit.ppu).sort((a, b) => a - b);
        for (const [i, x] of centers.entries()) {
          expect(Math.abs(x) + fit.figPx * 0.3).toBeLessThanOrEqual(width / 2 + 0.01);
          if (clear) expect(Math.abs(x) - fit.figPx * 0.3).toBeGreaterThanOrEqual(clear - 0.01);
          if (i) expect(x - centers[i - 1]).toBeGreaterThanOrEqual(fit.figPx * 0.6 - 0.01);
        }
      }
    }
  });

  it('the ground camera keeps the board and the players in frame, below the stadium', () => {
    for (const layout of [{ ...PHONE, bottom: 90 }, { width: 1440, height: 900, top: 150, bottom: 100, left: 0, right: 0, clear: 0 }]) {
      const g = fitGround(layout, 2, { w: 12, ratio: 1.1 });
      expect(g.d).toBeGreaterThan(12);
      expect(g.pos.y).toBeGreaterThan(0);
      expect(g.near).toBeGreaterThan(-7);
      expect(g.xs).toHaveLength(2);
    }
  });

  it('a celebration lasts its move plus the run, a reduced one is short', () => {
    expect(stageCelebrationMs('classic')).toBeGreaterThan(3000);
    expect(stageCelebrationMs('classic', true)).toBe(600);
  });
});

describe('kicks', () => {
  it('every kick fits the fixed land time (the game shows the claim then)', () => {
    for (const k of Object.values(KICKS)) {
      expect(k.contact).toBeLessThan(k.length);
      expect((k.contact + k.flight) * 1000).toBeLessThan(KICK_LAND_MS - 300);
    }
  });

  it('the line-winning square is the overhead, kicks do not repeat, the low tier keeps to two', () => {
    expect(pickKick({ finisher: true, last: null, lite: false, rand: () => 0.5 })).toBe('bicycle');
    expect(pickKick({ finisher: true, last: null, lite: true, rand: () => 0.5 })).not.toBe('bicycle');
    for (let i = 0; i < 20; i += 1) {
      const r = (i + 0.5) / 20;
      expect(pickKick({ finisher: false, last: 'drive', lite: false, rand: () => r })).not.toBe('drive');
      expect(['pass', 'drive']).toContain(pickKick({ finisher: false, last: null, lite: true, rand: () => r }));
    }
  });

  it('without a ground board a kick is a plain hop (no ball)', () => {
    const d = new StageDirector(TEAMS, 2);
    d.setLayout(PHONE, 0);
    d.consume([{ id: 1, kind: 'kick', seat: 0, at: 0, target: { x: 195, y: 400 } }], 0);
    expect(d.ball(0, 1, { visible: false, x: 0, y: 0, z: 0, r: 1, spin: 0 }).visible).toBe(false);
    expect(d.idle(0)).toBe(false);
  });

  it('ignores a turn for a seat that is not there', () => {
    const d = new StageDirector(TEAMS, 2);
    d.setLayout(PHONE, 0);
    d.consume([{ id: 1, kind: 'turn', seat: -1, at: 0 }], 0);
    expect(d.turnSeat).toBeNull();
    d.consume([{ id: 2, kind: 'turn', seat: 5, at: 0 }], 0);
    expect(d.turnSeat).toBeNull();
  });

  it('a kick on a ground board runs, strikes and lands the ball at the target in time', () => {
    const d = new StageDirector(TEAMS, 2);
    d.setLayout({ ...PHONE, bottom: 90 }, 0, { w: 12, ratio: 1.1 });
    d.setScreenToGround(() => new THREE.Vector3(0, 0, 0));
    d.consume([{ id: 1, kind: 'kick', seat: 0, at: 0, target: { x: 195, y: 400 } }], 0);
    const out = { visible: false, x: 0, y: 0, z: 0, r: 1, spin: 0 };
    const before = d.ball(0, KICK_LAND_MS / 1000 - 0.05, out);
    expect(before.visible).toBe(true);
    expect(Math.hypot(before.x, before.z)).toBeLessThan(2);
    expect(d.ball(0, KICK_LAND_MS / 1000 + 0.05, out).visible).toBe(false);
    expect(d.busy(KICK_LAND_MS / 1000)).toBe(true);
  });
});

describe('homography', () => {
  it('maps the box corners onto the quad', () => {
    const quad = [100, 50, 300, 60, 340, 400, 60, 380];
    expect(quadMatrix3d(200, 300, quad)).toMatch(/^matrix3d\(/);
    const corners: [number, number][] = [[0, 0], [200, 0], [200, 300], [0, 300]];
    corners.forEach(([x, y], i) => {
      const p = mapQuad(200, 300, quad, x, y);
      expect(p.x).toBeCloseTo(quad[i * 2], 3);
      expect(p.y).toBeCloseTo(quad[i * 2 + 1], 3);
    });
  });
});

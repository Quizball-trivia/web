import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ report: vi.fn(), feed: null as unknown }));
vi.mock('../store', () => ({ ensureSponsors: () => undefined, getSponsors: () => h.feed, subscribeSponsors: () => () => undefined }));
vi.mock('../reporter', () => ({ newSponsorSession: (game: string) => ({ game }), reportSponsorEvent: (_s: unknown, line: string, type: string, value: number) => h.report(line, type, value) }));

import { createSponsorRuntime, type BoardShape } from '../useSponsorBoards';

const slot = { lineId: 'line-1', campaignId: 'c', brand: 'Harbor Lions', text: 'Harbor Lions', line: 'Invented', bg: '#000', fg: '#fff', imageUrl: null };
const shape = (...lens: number[]): BoardShape => ({ lens, height: 0.95, faceLen: 22, panelsPerFace: 4, texture: () => new THREE.Texture() });
/** Boards end to end along x, as a side's one board or the two a tunnel leaves. */
const meshes = (...at: [number, number][]) => at.map(([x]) => {
  const mesh = new THREE.Object3D();
  mesh.position.x = x;
  mesh.updateMatrixWorld(true);
  return mesh;
});

describe('sponsor boards cut in two while the screen is up', () => {
  let now = 0;
  beforeEach(() => {
    h.report.mockReset();
    h.feed = { market: 'x', token: 't', loop: { slots: 1, seconds: 600 }, boards: [slot], queue: null, result: null, home: null, daily: null };
    now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });
  afterEach(() => vi.restoreAllMocks());

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 400);
  camera.position.set(0, 0, 9);
  camera.updateMatrixWorld(true);

  function watch(seconds: number, cutAt: number | null) {
    const runtime = createSponsorRuntime(shape(44));
    const stop = runtime.start('test');
    let boards = meshes([0, 44]);
    let shown: readonly THREE.Texture[] | null = null;
    for (let t = 0; t < seconds; t += 0.1) {
      if (cutAt !== null && t >= cutAt && boards.length === 1) {
        runtime.reshape(shape(20, 20));
        boards = meshes([-12, 20], [12, 20]);
      }
      now += 100;
      shown = runtime.frame(t, 0, camera, boards, boards);
    }
    stop();
    return { shown, views: h.report.mock.calls.filter(([, type]) => type === 'impression').length };
  }

  it('shows the sponsor on every new board', () => {
    expect(watch(3, null).shown).toHaveLength(1);
    const { shown } = watch(6, 3);
    expect(shown).toHaveLength(2);
    expect(shown![0].repeat.x).toBeCloseTo(20 / 22);
  });

  it('counts the same views as if the boards had never changed', () => {
    const { views } = watch(12, null);
    expect(views).toBeGreaterThan(0);
    h.report.mockReset();
    expect(watch(12, 6).views).toBe(views);
  });
});

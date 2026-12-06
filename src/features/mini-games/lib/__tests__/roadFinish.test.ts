import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { updateRoadFinish, type RoadFinishState } from '../roadFinish';
const create = (): RoadFinishState => ({ started: null, elapsed: null, saved: false, catchPoint: new THREE.Vector3() });
describe('Road to Goal final opponent', () => {
  it('leaves early-zone losses to the tackle', () => {
    const state = create(); updateRoadFinish(state, 9, 'tackle', 5);
    expect(state.elapsed).toBeNull();
  });
  it.each([['correct', 'complete', 11, false], ['tackle', 'tackled', 10, true]] as const)('keeps one shot clock across %s to %s', (first, terminal, progress, saved) => {
    const state = create(); updateRoadFinish(state, 10, first, 5);
    updateRoadFinish(state, progress, terminal, 7.3);
    expect(state.elapsed).toBeCloseTo(2.3); expect(state.saved).toBe(saved);
    updateRoadFinish(state, 10, 'question', 8); expect(state.elapsed).toBeNull();
    updateRoadFinish(state, 10, first, 9); expect(state.elapsed).toBe(0);
  });
  it('plays a saved shot for a restored final-zone loss', () => {
    const state = create(); updateRoadFinish(state, 10, 'tackled', 5);
    expect(state.saved).toBe(true); expect(state.elapsed).toBe(0);
  });
});

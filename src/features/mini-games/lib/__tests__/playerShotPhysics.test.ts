import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { sampleStyledShot, SHOT_PROFILES } from '../playerShotPhysics';
import type { FootballStyle } from '../footballActions';

const styles = Object.keys(SHOT_PROFILES) as FootballStyle[];
const origin = new THREE.Vector3(0, .13, 9);
const target = new THREE.Vector3(2.45, 1.9, .42);

describe('player shooting styles', () => {
  it('preserves release and keeper contact for every style and pitch orientation', () => {
    for (const style of styles) for (const axis of ['x', 'z'] as const) for (const duration of [.78, .78 * .88, .9]) {
      const out = new THREE.Vector3();
      expect(sampleStyledShot(out, origin, target, -.1, duration, style, axis).distanceTo(origin)).toBeLessThan(1e-8);
      expect(sampleStyledShot(out, origin, target, duration, duration, style, axis).distanceTo(target)).toBeLessThan(1e-8);
      expect(sampleStyledShot(out, origin, target, duration + 1, duration, style, axis).distanceTo(target)).toBeLessThan(1e-8);
    }
  });
});

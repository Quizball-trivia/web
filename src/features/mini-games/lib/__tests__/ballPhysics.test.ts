import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { shotFlight } from '../ballPhysics';

describe('football flight and impacts', () => {
  it('hits the selected arrival point and time for low, high and curved shots', () => {
    const origin = new THREE.Vector3(0, .13, 9), out = new THREE.Vector3();
    for (const height of [.56, 1.9]) for (const duration of [.78, .78 * .88]) {
      const target = new THREE.Vector3(2.45, height, .42);
      expect(shotFlight(out, origin, target, 0, duration, .4).distanceTo(origin)).toBeLessThan(1e-8);
      expect(shotFlight(out, origin, target, duration, duration, .4).distanceTo(target)).toBeLessThan(1e-8);
      for (let i = 0; i <= 100; i++) expect(shotFlight(out, origin, target, duration * i / 100, duration, .4).y).toBeGreaterThanOrEqual(.13 - 1e-8);
    }
  });
});

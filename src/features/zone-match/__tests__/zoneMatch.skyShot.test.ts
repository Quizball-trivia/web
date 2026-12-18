import { describe, expect, it } from 'vitest';
import { measureLanes, skyScale } from '../ZoneMatchSkyShot';

describe('sky shot scale', () => {
  it('copes with one side not answering and with everything equal', () => {
    const missing = skyScale({ answer: 5, guesses: { player: 5, opponent: null } }, 0);
    expect(missing.top).toBeGreaterThan(5);
    const same = skyScale({ answer: 1998, guesses: { player: 1998, opponent: 1998 } }, 0);
    expect(same.top).toBeGreaterThan(same.bottom);
    expect(Number.isFinite(same.step)).toBe(true);
  });
});

describe('sky shot layout', () => {
  it('separates the two kicks while the renderer is still placing both avatars at the origin', () => {
    const stage = document.createElement('div');
    document.body.append(stage);
    try {
      for (const side of ['player', 'opponent']) {
        const cutout = document.createElement('div');
        cutout.dataset.zmCutout = side;
        cutout.getBoundingClientRect = () => new DOMRect(0, 0, 160, 240);
        stage.append(cutout);
      }
      const sheet = document.createElement('div');
      sheet.dataset.zmNumericVerdict = '';
      sheet.style.bottom = '16px';
      Object.defineProperty(sheet, 'offsetHeight', { value: 140 });
      stage.append(sheet);
      const { x, chartBottom, launch } = measureLanes();
      expect(x.player).toBeLessThan(window.innerWidth / 2);
      expect(x.opponent).toBeGreaterThan(window.innerWidth / 2);
      expect(chartBottom).toBeLessThan(window.innerHeight - 156);
      expect(launch).toBeGreaterThan(window.innerHeight / 2);
    } finally {
      stage.remove();
    }
  });
});

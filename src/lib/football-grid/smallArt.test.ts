import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gridSmallArt } from './smallArt';

const root = 'public/assets/football-grid';

describe('small clue pictures', () => {
  it('exist for every manager photo, league logo and club crest, and stay small', () => {
    for (const family of ['managers', 'leagues', 'clubs']) {
      for (const file of readdirSync(`${root}/${family}`).filter((name) => /\.(?:jpe?g|png|webp)$/i.test(name))) {
        const small = `public${gridSmallArt(`/assets/football-grid/${family}/${file}`)}`;
        expect(existsSync(small), small).toBe(true);
        expect(statSync(small).size, small).toBeLessThan(20_000);
      }
    }
  });

  it('leaves every other picture alone', () => {
    for (const source of ['/clubs/x.webp', '/assets/football-grid/flags/x.svg', '/assets/football-grid/managers/x.svg', 'https://cdn.example/assets/football-grid/managers/x.jpg']) {
      expect(gridSmallArt(source)).toBe(source);
    }
  });
});

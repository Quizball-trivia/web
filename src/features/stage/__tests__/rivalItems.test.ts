import { describe, expect, it } from 'vitest';
import { DEFAULT_BALL, DEFAULT_CELEBRATIONS, DEFAULT_TIFOS } from '@/features/locker-games/shuffle';
import { rivalItems } from '@/features/stage/myLoadout';

describe('rivalItems', () => {
  it('uses the items the server sent for the rival', () => {
    expect(rivalItems({ ball: 'classicred', celebration: 'zen', tifo: 'inferno' }, 7)).toEqual({ ball: 'classicred', celebration: 'zen', tifo: 'inferno' });
  });

  it('gives the free ones, fixed by the seed, for slots not sent or not drawable here', () => {
    const free = rivalItems(null, 7);
    expect(free.ball).toBe(DEFAULT_BALL);
    expect(DEFAULT_CELEBRATIONS).toContain(free.celebration);
    expect(DEFAULT_TIFOS).toContain(free.tifo);
    expect(rivalItems(undefined, 7)).toEqual(free);
    expect(rivalItems({ ball: 'no-such-ball', celebration: '<img>', tifo: 'matchday-mix' }, 7)).toEqual(free);
    expect(rivalItems({ celebration: 'zen' }, 7)).toEqual({ ...free, celebration: 'zen' });
  });
});

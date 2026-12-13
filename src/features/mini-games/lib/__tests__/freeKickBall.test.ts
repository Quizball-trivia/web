import { describe, expect, it } from 'vitest';
import { freeKickBallSkin } from '../freeKickBall';

describe('the free-kick ball', () => {
  it('is the ball the player equipped', () => {
    expect(freeKickBallSkin('neon')).toBe('neon');
    expect(freeKickBallSkin('season3')).toBe('season3');
  });

  it('stays the game’s own ball until the player has picked one', () => {
    expect(freeKickBallSkin('classic')).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { KEEPY_VOLLEY_CONTACT, RAINBOW_HANDOFF, duetMoveFrame } from '../zoneMatch.duetMoves';
import { RALLY, rallyPlayLength } from '../search/rallyPlays';

const near = (a: { x: number; y: number } | undefined, b: [number, number], within = 12) => !!a && Math.hypot(a.x - b[0], a.y - b[1]) < within;

describe('search warm-up rally', () => {
  it('hands the ball from each trick to its flight on the same spot, and lets go of it after', () => {
    expect(near(duetMoveFrame('rainbow-flick', RAINBOW_HANDOFF.at - 0.005, 0).ball, RAINBOW_HANDOFF.point)).toBe(true);
    expect(duetMoveFrame('rainbow-flick', RAINBOW_HANDOFF.at + 0.01, 0).ball).toBeUndefined();
    expect(near(duetMoveFrame('keepy-volley', KEEPY_VOLLEY_CONTACT.at - 0.005, 0).ball, KEEPY_VOLLEY_CONTACT.ball)).toBe(true);
    expect(duetMoveFrame('keepy-volley', KEEPY_VOLLEY_CONTACT.at + 0.01, 0).ball).toBeUndefined();
  });

  it('never moves or fades a player off his card', () => {
    for (const move of ['rainbow-flick', 'keepy-volley'] as const) {
      for (let t = 0; t < 2.6; t += 0.05) {
        const f = duetMoveFrame(move, t, 0);
        expect(f.fade).toBe(1);
        expect(Math.abs(f.shift)).toBeLessThan(5);
      }
    }
  });

  it('loops back to the side it started on, each play a few seconds long', () => {
    expect(RALLY.length % 2).toBe(0);
    for (const play of RALLY) expect(rallyPlayLength(play)).toBeLessThan(5);
  });
});

import { describe, expect, it } from 'vitest';
import { createServerClock, MAX_ONE_WAY_MS } from '../serverClock';

/** The server's clock runs `AHEAD` before this page's monotonic one. */
const AHEAD = 1_000_000;

describe("the server's clock on this page", () => {
  it('adds the way here: half the round trip', () => {
    const clock = createServerClock();
    expect(clock.at(0)).toBeNull();
    clock.note(AHEAD + 500, 500 + 120, 240);
    expect(clock.at(1_000)).toBe(AHEAD + 1_000);
  });

  it('one late snapshot does not set it back', () => {
    const clock = createServerClock();
    clock.note(AHEAD + 1_000, 1_050, 100);
    clock.note(AHEAD + 2_000, 2_900, 100);
    expect(clock.at(3_000)).toBe(AHEAD + 3_000);
  });

  it('an odd round trip corrects it by no more than its cap', () => {
    const clock = createServerClock();
    clock.note(AHEAD, 0, 30_000);
    expect(clock.at(0)).toBe(AHEAD + MAX_ONE_WAY_MS);
  });

  it('starts over after a sleep, and not for a snapshot a busy page read late', () => {
    const clock = createServerClock();
    clock.note(AHEAD, 0, 0);
    clock.note(AHEAD + 60_000, 1_000, 0);
    expect(clock.at(1_000)).toBe(AHEAD + 60_000);
    clock.note(AHEAD + 61_000, 5_000, 0);
    expect(clock.at(5_000)).toBe(AHEAD + 64_000);
  });

  it('forgets what it heard half a minute ago', () => {
    const clock = createServerClock();
    clock.note(AHEAD + 100, 0, 0);
    clock.note(AHEAD + 40_000, 40_000, 0);
    expect(clock.at(40_000)).toBe(AHEAD + 40_000);
  });
});

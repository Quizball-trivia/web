import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ on: true, check: () => {}, playing: new Set<number>(), next: 1, resume: () => {} }));
vi.mock('../gameSounds', () => ({ canPlayEffect: () => h.on, subscribeMuted: (listener: () => void) => { h.check = listener; } }));
vi.mock('howler', () => ({
  Howl: class {
    constructor(options: { onload: () => void }) { queueMicrotask(options.onload); }
    on(_event: string, listener: () => void) { h.resume = listener; }
    state() { return 'loaded'; }
    play() { h.playing.add(h.next); return h.next++; }
    stop(id: number) { h.playing.delete(id); }
    playing(id: number) { return h.playing.has(id); }
    volume() { return 0.1; }
    fade() {}
    duration() { return 20; }
  },
}));

describe('the stadium crowd', () => {
  beforeEach(() => { vi.useFakeTimers(); });

  it('goes silent at once when sounds are switched off, also while one pass is laid over the next', async () => {
    const { setStadiumCrowd } = await import('../stadiumCrowd');
    setStadiumCrowd(0.5);
    await vi.advanceTimersByTimeAsync(0);
    expect(h.playing.size).toBe(1);
    await vi.advanceTimersByTimeAsync(18_900);
    expect(h.playing.size).toBe(2);
    h.on = false;
    h.check();
    expect(h.playing.size).toBe(0);
    // Switched on while the browser still holds the sound back: it starts when that lets go.
    h.check();
    expect(h.playing.size).toBe(0);
    h.on = true;
    h.resume();
    expect(h.playing.size).toBe(1);
    setStadiumCrowd(null);
    await vi.advanceTimersByTimeAsync(500);
    expect(h.playing.size).toBe(0);
  });
});

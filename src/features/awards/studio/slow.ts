/**
 * Dev only: slows the page's clock while a moment plays, so the owner can study it at half speed. Motion, rAF loops
 * and timers all read time through these, so scaling them slows everything together. Restored when it ends.
 */

let restore: (() => void) | null = null;

export function slowTime(factor: number) {
  endSlowTime();
  if (factor >= 1 || typeof window === 'undefined') return;
  const perf = performance.now.bind(performance);
  const raf = window.requestAnimationFrame.bind(window);
  const st = window.setTimeout.bind(window);
  const si = window.setInterval.bind(window);
  const t0 = perf();
  const scaled = (t: number) => t0 + (t - t0) * factor;
  performance.now = () => scaled(perf());
  window.requestAnimationFrame = (cb) => raf((ts) => cb(scaled(ts)));
  window.setTimeout = ((fn: TimerHandler, ms?: number, ...a: unknown[]) => st(fn, (ms ?? 0) / factor, ...a)) as typeof window.setTimeout;
  window.setInterval = ((fn: TimerHandler, ms?: number, ...a: unknown[]) => si(fn, (ms ?? 0) / factor, ...a)) as typeof window.setInterval;
  restore = () => {
    performance.now = perf;
    window.requestAnimationFrame = raf;
    window.setTimeout = st as typeof window.setTimeout;
    window.setInterval = si as typeof window.setInterval;
  };
}

export function endSlowTime() {
  restore?.();
  restore = null;
}

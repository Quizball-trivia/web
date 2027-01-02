import { useEffect, useRef, useState } from "react";

/** Runs up to `to` in steps of `step` while the card comes in; there at once for somebody who wants no motion. */
export function useCountUp(to: number, step: number, calm: boolean): number {
  const [shown, setShown] = useState(calm ? to : 0);
  const still = useRef(calm);
  useEffect(() => {
    if (still.current) return;
    let frame = 0;
    const start = performance.now();
    const run = (now: number) => {
      const k = Math.min(1, (now - start) / 1200);
      setShown(k < 1 ? Math.round((to * (1 - (1 - k) ** 3)) / step) * step : to);
      if (k < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [to, step]);
  return shown;
}

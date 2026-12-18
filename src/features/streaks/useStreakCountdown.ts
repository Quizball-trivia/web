import { useEffect, useReducer } from "react";
import { timeLeft } from "./streakTime";

export function useStreakCountdown(until: string | null | undefined, tr: NonNullable<Parameters<typeof timeLeft>[2]>) {
  // The timer triggers renders. Read the clock on each render so a new
  // offer never inherits the time at which an empty panel first mounted.
  const [, tick] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, [until]);
  return until ? timeLeft(until, undefined, tr) : null;
}

import { useEffect, useState } from "react";
import { timeLeft } from "./streakTime";

export function useStreakCountdown(until: string | null | undefined, tr: NonNullable<Parameters<typeof timeLeft>[2]>) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [until]);
  return until ? timeLeft(until, now, tr) : null;
}

"use client";

import { useEffect, useState } from "react";

/**
 * The moment this round's clock runs out, for the stage's own time bar. These dailies count whole seconds themselves;
 * the stage needs one fixed end per round. `key` names the round; null = no clock is running.
 */
export function useStageDeadline(key: string | null, secondsLeft: number): string | null {
  const [end, setEnd] = useState<{ key: string; iso: string } | null>(null);
  const known = end?.key === key;
  useEffect(() => {
    if (key === null || known) return;
    const id = window.setTimeout(() => setEnd({ key, iso: new Date(Date.now() + secondsLeft * 1000).toISOString() }), 0);
    return () => window.clearTimeout(id);
  }, [key, known, secondsLeft]);
  return known && key !== null ? end!.iso : null;
}

"use client";

import { useEffect, useState } from "react";

type Loaded<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

/** Runs `load` for each new `load` and on retry; what an older call brings back is ignored. Keep `load` stable. */
export function useLoad<T>(load: () => Promise<T>): Loaded<T> & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ load: () => Promise<T>; attempt: number; value: Loaded<T> } | null>(null);
  useEffect(() => {
    let alive = true;
    const done = (value: Loaded<T>) => { if (alive) setResult({ load, attempt, value }); };
    load().then((data) => done({ status: "ready", data }), () => done({ status: "error" }));
    return () => { alive = false; };
  }, [load, attempt]);
  const value: Loaded<T> = result?.load === load && result.attempt === attempt ? result.value : { status: "loading" };
  return { ...value, retry: () => setAttempt((n) => n + 1) };
}

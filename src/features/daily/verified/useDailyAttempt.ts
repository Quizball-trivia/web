"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notifyFinish } from "@/features/rewards/finishEvents";
import { attemptOf, finishedAttempts, memberAttemptTransport, openItemMsLeft, type AttemptTransport, type DailyAttemptView } from "./attemptApi";

export interface AttemptStep<F = unknown, R = unknown> {
  /** The server's judgement of this step; null for a stale step (a retry, a timeout that got there first). */
  feedback: F | null;
  stale: boolean;
  /** Whether the item is over now, and its answer fields once it is. */
  resolved: boolean;
  reveal: R | null;
  attempt: DailyAttemptView;
}

export interface DailyAttempt {
  attempt: DailyAttemptView;
  /** Where a (resumed) game starts: the open item, or the one after the last resolved item. */
  startIndex: number;
  /** The item's public view (null until opened). */
  item<T>(index: number): T | null;
  reveal<T>(index: number): T | null;
  /** Seconds left on the item a resumed game starts on (the server's clock), else `fallback`. */
  startSeconds(fallback: number): number;
  /** The exact time left on a resumed item; null when the game starts on a fresh one. */
  startMs(): number | null;
  /** Server points of the resolved items before `index` (a resumed game's running score). */
  pointsBefore(index: number): number;
  /** Opens item `index` (idempotent) and resolves once its view is here. */
  open(index: number): Promise<DailyAttemptView>;
  /** One judged step on item `index`. Steps run one at a time, in order. */
  act<F = unknown, R = unknown>(index: number, action: { type: string } & Record<string, unknown>): Promise<AttemptStep<F, R>>;
  /** Re-reads the attempt (the server applies a passed deadline, or opens a clue its clock reached). */
  refresh(): Promise<DailyAttemptView>;
}

/**
 * The browser side of a server-verified daily attempt. Returns null for a legacy session (no `attempt`), so a game
 * reads `const verified = useDailyAttempt(session)` and keeps its old path when it is null.
 */
export function useDailyAttempt(session: unknown, options: { transport?: AttemptTransport; autoOpenFirst?: boolean } = {}): DailyAttempt | null {
  const initial = attemptOf(session);
  const [attempt, setAttempt] = useState<DailyAttemptView | null>(initial);
  const latest = useRef<DailyAttemptView | null>(initial);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const transport = options.transport ?? memberAttemptTransport;
  const notified = useRef(false);

  const accept = useCallback((next: DailyAttemptView) => {
    const current = latest.current;
    // Responses can only move forward: an older view (a slow request) never replaces a newer one.
    if (current && current.id === next.id && next.version < current.version) return current;
    latest.current = next;
    setAttempt(next);
    if (next.state === "finished") {
      finishedAttempts.set(next.id, next);
      if (!notified.current) {
        notified.current = true;
        notifyFinish(next.rewardRef);
      }
    }
    return next;
  }, []);

  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(task, task);
    queue.current = run.catch(() => undefined);
    return run;
  }, []);

  // Reads go through the same queue as steps: a read landing between a step's send and its answer must not race it.
  const refresh = useCallback(() => enqueue(async () => {
    const id = latest.current?.id;
    if (!id) throw new Error("no_attempt");
    return accept((await transport.get(id)).attempt);
  }), [accept, enqueue, transport]);

  const open = useCallback((index: number) => enqueue(async () => {
    const current = latest.current!;
    if (current.items[index] != null) return current;
    // A dropped request must not strand the game on an item that never arrived: try again a few times.
    let lastError: unknown;
    for (const wait of [0, 600, 1500, 3000]) {
      if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
      try {
        return accept((await transport.open(current.id, index)).attempt);
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  }), [accept, enqueue, transport]);

  const act = useCallback(<F, R>(index: number, action: { type: string } & Record<string, unknown>) => enqueue(async (): Promise<AttemptStep<F, R>> => {
    const current = latest.current!;
    let response: { attempt: DailyAttemptView; feedback?: unknown; stale?: boolean };
    try {
      response = await transport.act(current.id, { index, version: current.version, action });
    } catch (error) {
      // No answer: the step may or may not have landed. The attempt as it is now says which.
      try {
        response = { attempt: (await transport.get(current.id)).attempt, stale: true };
      } catch {
        throw error;
      }
    }
    const next = accept(response.attempt);
    return {
      feedback: (response.stale ? null : response.feedback ?? null) as F | null,
      stale: Boolean(response.stale),
      resolved: Boolean(next.resolved[index]),
      reveal: (next.reveals[index] ?? null) as R | null,
      attempt: next,
    };
  }), [accept, enqueue, transport]);

  const startIndex = useMemo(() => {
    if (!initial || initial.index < 0) return 0;
    return initial.resolved[initial.index] ? Math.min(initial.index + 1, initial.itemCount - 1) : initial.index;
    // The start is fixed at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!initial || options.autoOpenFirst === false || initial.state !== "playing") return;
    void open(startIndex).catch(() => undefined);
    // Once, at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return useMemo(() => {
    if (!attempt) return null;
    return {
      attempt,
      startIndex,
      startSeconds: (fallback: number) => {
        const left = openItemMsLeft(initial);
        return left === null ? fallback : Math.max(1, Math.floor(left / 1000));
      },
      startMs: () => openItemMsLeft(initial),
      item: <T,>(index: number) => (attempt.items[index] ?? null) as T | null,
      reveal: <T,>(index: number) => (attempt.reveals[index] ?? null) as T | null,
      pointsBefore: (index: number) => attempt.points.slice(0, index).reduce<number>((sum, p) => sum + (p ?? 0), 0),
      open,
      act,
      refresh,
    };
    // `initial` is the mount-time attempt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act, attempt, open, refresh, startIndex]);
}

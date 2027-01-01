"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notifyFinish } from "@/features/rewards/finishEvents";
import { attemptOf, finishedAttempts, memberAttemptTransport, noteArrival, openItemMsLeft, type AttemptTransport, type DailyAttemptView } from "./attemptApi";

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
  /** The server's time left on item `index` as it was last heard, when that is the open one: its clock may have started before it got here. 0: it is over there. */
  msLeft(index: number): number | null;
  /** Opens item `index` (idempotent) and resolves once its view is here. */
  open(index: number): Promise<DailyAttemptView>;
  /** Opens item `index` however long it takes, for a screen that has nothing else to show; gives up only when refused. */
  bring(index: number): Promise<void>;
  /** One judged step on item `index`. Steps run one at a time, in order. */
  act<F = unknown, R = unknown>(index: number, action: { type: string } & Record<string, unknown>): Promise<AttemptStep<F, R>>;
  /**
   * Ends item `index` for the player (skip, time up), tried a few times until the server has it over. Null: it could
   * not be confirmed, and nothing may be shown as final yet.
   */
  end(index: number): Promise<DailyAttemptView | null>;
  /** After a step that got no answer at all: where the run stands, asked until the server says. */
  recover(): Promise<DailyAttemptView>;
  /** Re-reads the attempt (the server applies a passed deadline, or opens a clue its clock reached). */
  refresh(): Promise<DailyAttemptView>;
}

/**
 * The browser side of a server-verified daily attempt. Returns null for a legacy session (no `attempt`), so a game
 * reads `const verified = useDailyAttempt(session)` and keeps its old path when it is null.
 */
export function useDailyAttempt(session: unknown, options: { transport?: AttemptTransport; autoOpenFirst?: boolean; /** The game's clock starts with its item and follows `msLeft`: the first item is asked for until it is here. */ followsServer?: boolean } = {}): DailyAttempt | null {
  const initial = attemptOf(session);
  const [attempt, setAttempt] = useState<DailyAttemptView | null>(initial);
  const latest = useRef<DailyAttemptView | null>(initial);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const transport = options.transport ?? memberAttemptTransport;
  const followsServer = options.followsServer ?? false;
  const notified = useRef(false);
  /** Whoever has left the game starts no more clocks and ends no more items from here. */
  const left = useRef(false);
  useEffect(() => { left.current = false; return () => { left.current = true; }; }, []);

  const accept = useCallback((next: DailyAttemptView, asked?: number) => {
    const current = latest.current;
    // Responses can only move forward: an older view (a slow request) never replaces a newer one.
    if (current && current.id === next.id && next.version < current.version) return current;
    noteArrival(next, asked);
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
    let asked: number | undefined;
    const { attempt: now } = await transport.get(id, () => { asked = Date.now(); });
    return accept(now, asked);
  }), [accept, enqueue, transport]);

  const open = useCallback((index: number) => enqueue(async () => {
    const current = latest.current!;
    if (current.items[index] != null) return current;
    // A dropped request must not strand the game on an item that never arrived: try again a few times.
    let lastError: unknown;
    for (const wait of [0, 600, 1500, 3000]) {
      if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
      if (left.current) throw new Error("left");
      // The server starts the clock before its answer gets here: counted from when it was asked, never late.
      let asked: number | undefined;
      const sent = () => {
        if (left.current) throw new Error("left");
        asked = Date.now();
      };
      try {
        const { attempt: served } = await transport.open(current.id, index, sent);
        // (Under a second it does not matter: the server takes a hand-in that much late.)
        if (!followsServer || asked === undefined || Date.now() - asked < 1_000) return accept(served);
        // A slow answer: which way was the slow one is not known. A quick second look says how much time there really is.
        // (Never for long: the question's time runs meanwhile.)
        const patience = Math.min(3_000, Math.max(0, (asked + (served.remainingMs ?? 0) - Date.now()) / 4));
        let lookedAt = 0;
        const now = await Promise.race([
          transport.get(current.id, () => { lookedAt = Date.now(); }).then((response) => response.attempt, () => null),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), patience)),
        ]);
        if (!now || !lookedAt || now.version < served.version) return accept(served, asked);
        // Both are never late, so the later end is the truer one.
        const end = now.index === served.index ? asked + (served.remainingMs ?? 0) : 0;
        return accept(now, now.remainingMs === null ? undefined : Math.max(lookedAt, end - now.remainingMs));
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  }), [accept, enqueue, followsServer, transport]);

  const msLeft = useCallback((index: number) => (latest.current?.resolved[index] ? 0 : latest.current?.index === index ? openItemMsLeft(latest.current) : null), []);

  const recover = useCallback(async () => {
    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, 3_000));
      if (left.current) throw new Error("left");
      const now = await refresh().catch(() => null);
      if (now) return now;
    }
  }, [refresh]);

  const bring = useCallback(async (index: number) => {
    while (!left.current) {
      try {
        await open(index);
        return;
      } catch (error) {
        const status = (error as { status?: number } | null)?.status ?? 0;
        if (status >= 400 && status < 500 && status !== 401 && status !== 429) return;
        await new Promise((resolve) => setTimeout(resolve, 5_000));
      }
    }
  }, [open]);

  const act = useCallback(<F, R>(index: number, action: { type: string } & Record<string, unknown>) => enqueue(async (): Promise<AttemptStep<F, R>> => {
    const current = latest.current!;
    // It waited behind another step, and the player has left meanwhile: the item stays open for their return.
    if (left.current && action.type === "skip") throw new Error("left");
    let response: { attempt: DailyAttemptView; feedback?: unknown; stale?: boolean };
    // The time left it brings counts from when it was asked for: a slow answer must not give time the server has not.
    let asked = Date.now();
    try {
      response = await transport.act(current.id, { index, version: current.version, action });
    } catch (error) {
      // No answer: the step may or may not have landed. The attempt as it is now says which.
      try {
        response = { attempt: (await transport.get(current.id, () => { asked = Date.now(); })).attempt, stale: true };
      } catch {
        throw error;
      }
    }
    const next = accept(response.attempt, asked);
    return {
      feedback: (response.stale ? null : response.feedback ?? null) as F | null,
      stale: Boolean(response.stale),
      resolved: Boolean(next.resolved[index]),
      reveal: (next.reveals[index] ?? null) as R | null,
      attempt: next,
    };
  }), [accept, enqueue, transport]);

  const end = useCallback(async (index: number): Promise<DailyAttemptView | null> => {
    for (const wait of [0, 600, 1500, 3000]) {
      if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
      if (left.current) return null;
      if (latest.current?.resolved[index]) return latest.current;
      const step = await act(index, { type: "skip" }).catch(() => null);
      if (step?.resolved) return step.attempt;
    }
    return null;
  }, [act]);

  const startIndex = useMemo(() => {
    if (!initial || initial.index < 0) return 0;
    return initial.resolved[initial.index] ? Math.min(initial.index + 1, initial.itemCount - 1) : initial.index;
    // The start is fixed at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!initial || options.autoOpenFirst === false || initial.state !== "playing") return;
    if (options.followsServer) void bring(startIndex);
    else void open(startIndex).catch(() => undefined);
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
      msLeft,
      open,
      bring,
      act,
      end,
      recover,
      refresh,
    };
    // `initial` is the mount-time attempt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act, attempt, bring, end, msLeft, recover, open, refresh, startIndex]);
}

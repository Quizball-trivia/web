'use client';

/**
 * The match room's clock, outside React state: it ticks every 100 ms, but only the parts that show a countdown (or
 * flip on a moment, e.g. an optimistic tap's window closing) subscribe to it, each re-rendering only when what it reads
 * from the clock changes. The 3D scene, cut-outs, HUD avatars and cards never re-render on a tick.
 */

import { createContext, useContext, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';

export interface ZoneClock {
  /** The time at the last tick (stable between ticks, as a React state value would be). */
  now: () => number;
  subscribe: (onTick: () => void) => () => void;
  /** Reads the time from `read` from here on (the connection handed over a new reader). */
  readFrom: (read: () => number) => void;
}

const TICK_MS = 100;

export function createZoneClock(read: () => number): ZoneClock {
  let current = read();
  let timer = 0;
  const listeners = new Set<() => void>();
  const tick = () => {
    current = read();
    listeners.forEach((listener) => listener());
  };
  return {
    now: () => current,
    readFrom(next) {
      read = next;
    },
    subscribe(listener) {
      listeners.add(listener);
      if (!timer) {
        current = read();
        timer = window.setInterval(tick, TICK_MS);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && timer) {
          window.clearInterval(timer);
          timer = 0;
        }
      };
    },
  };
}

export const ZoneClockContext = createContext<ZoneClock | null>(null);

const noSubscription = () => () => {};

function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

/**
 * `select(now)` on `clock`, re-rendering only when its result changes (compared shallowly: return a primitive or a
 * flat object). `now` given (a screen on its own clock, e.g. the prototype): computed from it, nothing subscribed.
 */
export function useClockValue<T>(clock: ZoneClock | null, select: (now: number) => T, now?: number): T {
  const live = now === undefined ? clock : null;
  // Without either, time stands where it was when the component mounted.
  const mounted = useRef<number | null>(null);
  // What is on screen (set on commit), so a render React threw away can't make an unchanged tick look like a change;
  // and the last value computed, so asking twice in a row gives the same object.
  const shown = useRef<{ value: T } | null>(null);
  const last = useRef<{ value: T } | null>(null);
  const read = () => {
    let at = now;
    if (at === undefined) at = live ? live.now() : (mounted.current ??= Date.now());
    const value = select(at);
    if (shown.current && sameValue(shown.current.value, value)) return shown.current.value;
    if (last.current && sameValue(last.current.value, value)) return last.current.value;
    last.current = { value };
    return value;
  };
  const value = useSyncExternalStore(live ? live.subscribe : noSubscription, read, read);
  useLayoutEffect(() => {
    shown.current = { value };
  });
  return value;
}

/** `select(now)` on the room's clock (ZoneClockContext); see useClockValue. */
export function useZoneTime<T>(select: (now: number) => T, now?: number): T {
  return useClockValue(useContext(ZoneClockContext), select, now);
}

/** The room clock's time, re-rendering at every tick: for the few parts that count in tenths (the question panel). */
export function useZoneNow(now?: number): number {
  return useZoneTime(identity, now);
}

const identity = (now: number) => now;

/** Renders `children(now)` on every tick, so only this part of a screen re-renders with the clock. */
export function ZoneNow({ now, children }: { now?: number; children: (now: number) => ReactNode }) {
  return children(useZoneNow(now));
}

/** Renders `children(select(now))`, re-rendering only this part when that value changes (e.g. whole seconds left). */
export function ZoneTime<T>({ select, now, children }: { select: (now: number) => T; now?: number; children: (value: T) => ReactNode }) {
  return children(useZoneTime(select, now));
}

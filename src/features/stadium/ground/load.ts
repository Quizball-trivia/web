import { useEffect, useState, useSyncExternalStore } from 'react';
import type { GroundKit } from './kit';

type Code = typeof import('./kit').kitOf;
/** null: on its way (or not asked for yet); 'failed': it did not come. */
let code: Code | 'failed' | null = null;
let asked: Promise<void> | null = null;
const listeners = new Set<() => void>();
const settle = (next: Code | 'failed') => {
  code = next;
  listeners.forEach((l) => l());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Starts fetching the grounds' code (it is not part of the match's own). */
export function preloadGrounds(): Promise<void> {
  asked ??= import('./kit').then((m) => settle(m.kitOf), () => {
    // A dropped connection: this match plays in the plain bowl, the next one asks again.
    asked = null;
    settle('failed');
  });
  return asked;
}

/** A ground by its stadium's id: undefined while its code is on the way, null when there is none (or it never came). */
export function useGroundKit(id: string | null): GroundKit | null | undefined {
  const now = useSyncExternalStore(subscribe, () => code, () => null);
  useEffect(() => {
    if (id) void preloadGrounds();
  }, [id]);
  if (!id || now === 'failed') return null;
  return now ? now(id) : undefined;
}

/** How long a scene waits for its ground before it starts in the plain bowl. */
const WAIT_MS = 2500;
/** Whether a scene can go up: its ground is known, or has taken too long. Once true it stays true: a ground that comes
 * later goes up round the running scene, which is never taken down for it. */
export function useGroundSettled(kit: GroundKit | null | undefined): boolean {
  const known = kit !== undefined;
  const [settled, setSettled] = useState(known);
  if (known && !settled) setSettled(true);
  useEffect(() => {
    if (settled) return;
    const id = setTimeout(() => setSettled(true), WAIT_MS);
    return () => clearTimeout(id);
  }, [settled]);
  return settled || known;
}

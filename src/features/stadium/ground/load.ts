import { useEffect, useState } from 'react';
import type { GroundKit } from './kit';

let code: Promise<typeof import('./kit') | null> | null = null;
let kitOf: typeof import('./kit').kitOf | null = null;

/** Starts fetching the grounds' code (it is not part of the match's own). */
export function preloadGrounds() {
  code ??= import('./kit').then((m) => {
    kitOf = m.kitOf;
    return m;
  }, () => {
    // A dropped connection: this match plays in the plain bowl, the next one asks again.
    code = null;
    return null;
  });
  return code;
}

/** A ground by its stadium's id: undefined while its code is on the way, null when there is none (or it never came). */
export function useGroundKit(id: string | null): GroundKit | null | undefined {
  const [got, setGot] = useState<{ id: string; kit: GroundKit | null } | null>(null);
  useEffect(() => {
    if (!id || kitOf) return;
    let gone = false;
    void preloadGrounds().then((m) => {
      if (!gone) setGot({ id, kit: m?.kitOf(id) ?? null });
    });
    return () => {
      gone = true;
    };
  }, [id]);
  if (!id) return null;
  if (kitOf) return kitOf(id);
  return got?.id === id ? got.kit : undefined;
}

'use client';

/**
 * The demo player's shared state across the dev page's tabs: what was unlocked in "You get it", and what each profile
 * state wears. Module-level, so Wear / Pin in an unlock summary shows on the profile tab. Dev prototype only.
 */

import { useSyncExternalStore } from 'react';
import { defaultLoadout, earnedIn, withPrereqs, type Loadout, type Mode, type Phase, type Worn } from './data';

type Key = `${Mode}-${Phase}`;
interface State {
  unlocked: readonly string[];
  loadouts: Partial<Record<Key, Loadout>>;
}

let state: State = { unlocked: [], loadouts: {} };
const subs = new Set<() => void>();
const set = (next: State) => {
  state = next;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

export function useDemoState(): State {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

const unlockedFor = (mode: Mode, s: State) => (mode === 'demo' ? s.unlocked : []);

export function earnedFor(mode: Mode, phase: Phase, s: State): Set<string> {
  return earnedIn(mode, phase, unlockedFor(mode, s));
}

export function loadoutFor(mode: Mode, phase: Phase, s: State): Loadout {
  return s.loadouts[`${mode}-${phase}`] ?? defaultLoadout(mode, phase, earnedFor(mode, phase, s));
}

export function updateLoadout(mode: Mode, phase: Phase, fn: (l: Loadout) => Loadout) {
  set({ ...state, loadouts: { ...state.loadouts, [`${mode}-${phase}`]: fn(loadoutFor(mode, phase, state)) } });
}

/** The demo player got this award in "You get it" (with whatever it needs). */
export function unlockDemo(id: string) {
  if (state.unlocked.includes(id)) return;
  set({ ...state, unlocked: withPrereqs([...state.unlocked, id]) });
}

/** The "You get it" summary acts on the demo player's season, as it runs. */
export const DEMO_STATE = { mode: 'demo', phase: 'running' } as const satisfies { mode: Mode; phase: Phase };

/** One equip toggle: whether it is on in a loadout, and the loadout with it switched. */
export interface Equip {
  on: (l: Loadout) => boolean;
  toggle: (l: Loadout) => Loadout;
}
export const EQUIP = {
  frame: (id: string): Equip => ({ on: (l) => l.frame === id, toggle: (l) => ({ ...l, frame: l.frame === id ? null : id }) }),
  title: (id: string): Equip => ({ on: (l) => l.title === id, toggle: (l) => ({ ...l, title: l.title === id ? null : id }) }),
  worn: (w: Worn): Equip => ({ on: (l) => l.worn.includes(w), toggle: (l) => ({ ...l, worn: l.worn.includes(w) ? l.worn.filter((x) => x !== w) : [...l.worn, w] }) }),
  flag: (k: 'locker' | 'holo'): Equip => ({ on: (l) => !!l[k], toggle: (l) => ({ ...l, [k]: !l[k] }) }),
  /** A GOAT's golden item, used in its game unless switched off. */
  item: (awardId: string): Equip => ({ on: (l) => !l.off.includes(awardId), toggle: (l) => ({ ...l, off: l.off.includes(awardId) ? l.off.filter((x) => x !== awardId) : [...l.off, awardId] }) }),
};

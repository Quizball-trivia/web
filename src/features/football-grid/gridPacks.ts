import { useSyncExternalStore } from 'react';

/**
 * The packs a ranked or practice search can ask for: the European mix and the league packs. The server deals the
 * European mix when a pack has no board to give, so any of them is safe to ask for.
 */
export const GRID_PACKS = ['european', 'england', 'spain', 'italy', 'germany', 'france', 'netherlands', 'brazil', 'turkey', 'argentina', 'georgia'] as const;
export type GridPack = (typeof GRID_PACKS)[number];

/** A league pack's country, as the flag list names it. */
export const GRID_PACK_COUNTRY: Record<Exclude<GridPack, 'european'>, string> = {
  england: 'England', spain: 'Spain', italy: 'Italy', germany: 'Germany', france: 'France', netherlands: 'Netherlands',
  brazil: 'Brazil', turkey: 'Turkey', argentina: 'Argentina', georgia: 'Georgia',
};

export const isGridPack = (value: string | null | undefined): value is GridPack => (GRID_PACKS as readonly string[]).includes(value ?? '');

const KEY = 'quizball.grid.pack';
const listeners = new Set<() => void>();

function read(): GridPack {
  try {
    const stored = window.localStorage.getItem(KEY);
    return isGridPack(stored) ? stored : 'european';
  } catch {
    return 'european';
  }
}

export function setGridPack(pack: GridPack): void {
  try {
    window.localStorage.setItem(KEY, pack);
  } catch { /* private mode: the choice lasts for this page only */ }
  remembered = pack;
  listeners.forEach((listener) => listener());
}

let remembered: GridPack | null = null;
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const snapshot = () => (remembered ??= read());

/** The pack this player last chose on the game page (European until they choose). */
export function useGridPack(): GridPack {
  return useSyncExternalStore(subscribe, snapshot, () => 'european');
}

/** A link into Tic Tac Toe with the pack it should ask for. */
export function withGridPack(href: string, pack: GridPack): string {
  return href.replace(/([?&]pack=)[a-z]+/, `$1${pack}`);
}

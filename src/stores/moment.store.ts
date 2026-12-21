import { useCallback, useEffect, useRef } from "react";
import { create } from "zustand";

/**
 * Full-screen moments and sheets on screen now (Season 3), in the order they opened: a finish's reward sheet
 * ("result"), the streak, pass and crate moments and sheets ("moment"), and the unlock feed's own moment ("unlock").
 * The feed neither claims nor plays while a result or moment shows, a crate reveal waits for the feed's moment, a result
 * sheet closing is the feed's cue, and only the top-most layer answers Escape.
 */
/** An open dialog or menu of another kind: ours set aria-modal; Radix dialogs and menus do not, but mark themselves open. */
export const OPEN_DIALOG = "[aria-modal='true'], [role='dialog'][data-state='open'], [role='alertdialog'][data-state='open'], [role='menu'][data-state='open']";

export type MomentKind = "result" | "moment" | "unlock";
interface Layer { id: number; kind: MomentKind }
interface MomentState {
  layers: Layer[];
  open: (kind: MomentKind) => number;
  close: (id: number) => void;
}

let nextId = 1;
export const useMomentStore = create<MomentState>((set) => ({
  layers: [],
  open: (kind) => {
    const id = nextId++;
    set((s) => ({ layers: [...s.layers, { id, kind }] }));
    return id;
  },
  close: (id) => set((s) => ({ layers: s.layers.filter((l) => l.id !== id) })),
}));

type Layers = Pick<MomentState, "layers">;
/** A result sheet or another moment (not the unlock feed's own) is on screen. */
export const momentShowing = (s: Layers = useMomentStore.getState()) => s.layers.some((l) => l.kind !== "unlock");
export const resultShowing = (s: Layers) => s.layers.some((l) => l.kind === "result");
export const unlockShowing = (s: Layers) => s.layers.some((l) => l.kind === "unlock");

/**
 * Counts the calling component as a layer on screen while it is mounted and `active`. Returns whether it is the
 * top-most layer now (for keyboard ownership); true while it isn't registered.
 */
export function useShowingMoment(kind: MomentKind, active = true): () => boolean {
  const id = useRef<number | null>(null);
  useEffect(() => {
    if (!active) return;
    const { open, close } = useMomentStore.getState();
    const mine = open(kind);
    id.current = mine;
    return () => {
      id.current = null;
      close(mine);
    };
  }, [kind, active]);
  return useCallback(() => {
    const layers = useMomentStore.getState().layers;
    return id.current === null || layers[layers.length - 1]?.id === id.current;
  }, []);
}

/** Rendered inside a dialog's own element: its layer lives exactly as long as that element is mounted. */
export function MomentLayer({ kind }: { kind: MomentKind }): null {
  useShowingMoment(kind);
  return null;
}

"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { figureFramesReduced } from "./ticker";

/**
 * A grid of animated cards (the store): at most `max` figures play at a time, taking turns — whoever has waited
 * longest goes next, staggered — while the others hold a still pose (one at a time once the device is found slow). Hover or focus plays that one at once (on top of
 * the budget). Without a budget around it, a CardFigure animates on its own as before.
 */
export interface PlayMember {
  el: HTMLElement;
  /** Turned on (with a delay before its play, s) or off by the budget. */
  setLive: (live: boolean, delayS: number) => void;
  /** Hover / focus during its turn: play now if it is still waiting to. */
  hurry?: () => void;
}

interface MemberState {
  visible: boolean;
  live: boolean;
  /** Played out of turn (hover), outside the budget. */
  extra: boolean;
  /** When its last turn ended (ms); never played: -Infinity. */
  lastDone: number;
}

/** A turn's wait before its play, and at least this long between two turns' starts (not in step). */
const FIRST_DELAY_S = 0.9;
const STAGGER_S = 1.4;

export class FigurePlayBudget {
  private members = new Map<PlayMember, MemberState>();
  /** The earliest the next turn may start (performance.now ms): turns granted one by one still start apart. */
  private nextStart = 0;

  constructor(private max: number) {}

  setMax(max: number) {
    if (max === this.max) return;
    this.max = max;
    this.pump();
  }

  join(member: PlayMember): () => void {
    this.members.set(member, { visible: false, live: false, extra: false, lastDone: -Infinity });
    return () => {
      const state = this.members.get(member);
      this.members.delete(member);
      if (state?.live && !state.extra) this.pump();
    };
  }

  setVisible(member: PlayMember, visible: boolean) {
    const state = this.members.get(member);
    if (!state || state.visible === visible) return;
    state.visible = visible;
    if (!visible && state.live) this.stop(member, state);
    this.pump();
  }

  /** Its play is over: the turn passes on. */
  done(member: PlayMember) {
    const state = this.members.get(member);
    if (!state?.live) return;
    state.lastDone = performance.now();
    this.stop(member, state);
    this.pump();
  }

  /** Hover / focus: play this one now. */
  wake(member: PlayMember) {
    const state = this.members.get(member);
    if (!state || !state.visible) return;
    if (state.live) {
      member.hurry?.();
      return;
    }
    state.live = true;
    state.extra = true;
    member.setLive(true, 0);
  }

  private stop(member: PlayMember, state: MemberState) {
    state.live = false;
    state.extra = false;
    member.setLive(false, 0);
  }

  private pump() {
    let live = 0;
    for (const state of this.members.values()) if (state.live && !state.extra) live += 1;
    // A device the shared loop has found slow plays one at a time.
    const max = figureFramesReduced() ? 1 : this.max;
    while (live < max) {
      let next: PlayMember | null = null;
      let nextState: MemberState | null = null;
      for (const [member, state] of this.members) {
        if (!state.visible || state.live) continue;
        const earlier =
          !nextState ||
          state.lastDone < nextState.lastDone ||
          (state.lastDone === nextState.lastDone && !!next && (next.el.compareDocumentPosition(member.el) & Node.DOCUMENT_POSITION_PRECEDING) !== 0);
        if (earlier) {
          next = member;
          nextState = state;
        }
      }
      if (!next || !nextState) return;
      nextState.live = true;
      live += 1;
      const now = performance.now();
      const delay = Math.max(FIRST_DELAY_S, (this.nextStart - now) / 1000);
      this.nextStart = now + (delay + STAGGER_S) * 1000;
      next.setLive(true, delay);
    }
  }
}

const BudgetContext = createContext<FigurePlayBudget | null>(null);

export const useFigurePlayBudget = () => useContext(BudgetContext);

/** Card figures inside take turns: at most `max` playing at once. */
export function FigurePlayBudgetProvider({ max, children }: { max: number; children: ReactNode }) {
  const [budget] = useState(() => new FigurePlayBudget(max));
  useEffect(() => budget.setMax(max), [budget, max]);
  return <BudgetContext.Provider value={budget}>{children}</BudgetContext.Provider>;
}

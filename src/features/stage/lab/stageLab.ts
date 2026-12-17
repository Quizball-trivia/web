/**
 * Dev: how /dev/game-lab reaches a game's stage. The stages on the page hand the lab their cue (and the show set's or the
 * wall's shot, which also marks the hit); with no lab around (every real screen) nothing is handed anywhere.
 */

import { createContext, useContext } from 'react';
import type { CalloutWord } from '@/features/stage/set/Callout';
import type { ShowHitKind } from '@/features/stage/set/show';
import type { KickKind } from '@/features/stage/kicks';
import type { StageCue } from '@/features/stage/stageCue';

/** A place on a game's set to aim at: a world point on a show set, or a cell of the Tic Tac Toe wall. */
export interface LabTarget {
  label: string;
  at?: { x: number; y: number; z?: number };
  cell?: number;
}

export interface LabShooter {
  /** `seat` is the stage's index (0: you). */
  shoot(seat: number, target: LabTarget, kind: ShowHitKind, kick?: KickKind): void;
  say?(text: string, tone: CalloutWord['tone']): void;
  /** The set's own targets, when it knows them better than the lab's list (the wall measures its cells). */
  targets?: readonly LabTarget[];
}

/** The rival's items as the lab picks them (a slot left out: the rival's own). */
export interface LabItems {
  ball?: string;
  celebration?: string;
  tifo?: string;
}

export interface StageLabSink {
  rival: LabItems;
  stage(cue: StageCue, seats: number): () => void;
  shooter(shooter: LabShooter): () => void;
}

export const StageLabContext = createContext<StageLabSink | null>(null);
export const useStageLab = () => useContext(StageLabContext);

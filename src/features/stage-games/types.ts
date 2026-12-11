import type { ComponentType, ReactNode, RefObject } from 'react';
import type { StageShot } from '@/features/stage/stageExtras';
import type { StageCue } from '@/features/stage/stageCue';
import type { StageSeat } from '@/features/stage/MatchStage';
import type { AvatarCustomization } from '@/types/game';

/** What a game in the gallery is given: the cue to play its moments on, and a way to name the stage's seats after its own players. */
export interface StageGameProps {
  cue: StageCue;
  locale: string;
  /** The stage's seats as they are (your items, the rivals'). */
  seats: StageSeat[];
  /** The game's own seat names (and bot looks), in seat order; seat 0 is you. */
  setSeats: (seats: { name: string; look?: AvatarCustomization }[]) => void;
  /** A 3D variant's own pieces inside the stage's canvas (pass a memoised node; null removes them). */
  setScene: (node: ReactNode) => void;
  /** Set .current to take the camera (a StageShot), null to give it back to the stage's director. */
  shot: RefObject<StageShot | null>;
}

export interface StageGameEntry {
  id: string;
  name: string;
  /** 'real': the game's own 2D screens and engine; 'mock': a faithful stand-in (the screen needs its room or socket). */
  source: 'real' | 'mock';
  seats: number;
  /** The body column on a wide screen (wider screens than the wings allow play in a band instead) and the phone band. */
  column?: number;
  band?: number;
  /** The game paints its own page background (cleared so the stage shows). */
  clearBody?: boolean;
  /** What the stage does on this game's moments (SHARED-LOCKER-PER-GAME, translated to the stage). */
  stage: string[];
  Body: ComponentType<StageGameProps>;
  /** A 3D variant (the game played in the stadium), grouped apart in the picker. */
  variant3d?: boolean;
}

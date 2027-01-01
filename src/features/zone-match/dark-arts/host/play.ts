/**
 * A Dark Art played outside Kickoff's own pitch: in the auction room, in front of the goal wall, on a stage of its own.
 * A play says who does what to whom and from when; the script is the same one a goal's celebration has.
 */

import type { AvatarCustomization } from '@/types/game';
import type { ZoneSide } from '../../zoneMatch.rules';
import { BIN_DAY, binDay } from '../../zoneMatch3d.bin';
import type { Script } from '../../zoneMatch3d.script';
import { ALL_ARTS } from '../arts';
import { CUT_AFTER_NET, playScene } from '../kit';

export interface ScenePlayer {
  name: string;
  look: AvatarCustomization | null;
  color: string;
}
export interface ScenePlay {
  /** Changes with every play. */
  key: string;
  art: string;
  /** Who does it, who gets it. */
  scorer: ScenePlayer;
  victim: ScenePlayer;
  /** The score as this goal has made it, the scorer's first. Without one nothing in the scene names a score. */
  score?: readonly [number, number];
  /** +1: the one who does it stands on the left. */
  dir: 1 | -1;
  /** From when (performance clock, s), for how long (s). */
  at: number;
  length: number;
  rate?: number;
}

export const isDarkArt = (id: string | null | undefined): id is string => !!id && (id === BIN_DAY || Object.hasOwn(ALL_ARTS, id));

export const scorerSide = (play: Pick<ScenePlay, 'dir'>): ZoneSide => (play.dir === 1 ? 'player' : 'opponent');

/** A goal that is already in: its script starts at the cut. */
const nothing = (scorer: ZoneSide): Script => ({
  kind: 'scene',
  end: Infinity,
  beats: { contact: -2, arrival: -CUT_AFTER_NET, celebrate: 0 },
  actor: () => ({ kind: 'settle' }),
  ball: () => ({ kind: 'loose' }),
  lit: () => scorer,
});

/** The play as a script whose second 0 is its first picture. */
export function playScript(play: Pick<ScenePlay, 'art' | 'dir' | 'rate'>): Script | null {
  const side = scorerSide(play);
  if (play.art === BIN_DAY) return binDay(nothing(side), side, false, play.rate);
  return Object.hasOwn(ALL_ARTS, play.art) ? playScene(ALL_ARTS[play.art], nothing(side), side, false, play.rate) : null;
}

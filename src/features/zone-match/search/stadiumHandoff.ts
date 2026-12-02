/**
 * Season 3: the search screen hands its stadium to the match room (/sala/<id>) it navigates to, so the room's first
 * paint carries on the same scene: your card with your helplines, the same "???" silhouette, the stands as full as they
 * got. Kept in memory only: a reload starts the room from its own state.
 */

import type { HelplineId } from '@/features/play-redesign/helplines/helplineDefs';
import type { FutSeat } from '../ZoneMatchFutCard';

export interface StadiumHandoff {
  matchId: string;
  self: FutSeat;
  helplines: HelplineId[];
  /** When the search started (Date.now clock): the stands keep filling from there. */
  startedAt: number;
  mystery: FutSeat;
  /** The search's last frame (kept current until the search unmounts), shown by the room's stadium until its own canvas has painted. */
  still?: HTMLCanvasElement;
}

let current: StadiumHandoff | null = null;

export function handOffStadium(handoff: StadiumHandoff): void {
  current = handoff;
}

export function stadiumHandoff(matchId: string | null | undefined): StadiumHandoff | null {
  return matchId && current?.matchId === matchId ? current : null;
}

/** The handoff the search is still drawing its frame into (until the room takes it). */
export function stadiumTakingStill(): StadiumHandoff | null {
  return current;
}

/** The room took it: a later visit to the same room (back from full time, another account in this tab) starts plain. */
export function retireStadiumHandoff(matchId: string): void {
  if (current?.matchId === matchId) current = null;
}

/** Frees a still's pixels once the room's own canvas is up. */
export function releaseStill(still: HTMLCanvasElement): void {
  still.width = 0;
  still.height = 0;
}

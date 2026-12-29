import { createContext, useContext } from 'react';
import type { SeatMoments } from './dark-arts/moments';

/** One seat's Season 3 loadout as the server sends it (engine v5): its celebration and tifo. */
export interface ZoneSeatLoadout {
  celebration: string;
  tifo: string;
  /** What this seat plays when it saves a penalty or wins the match (dark-arts/moments); absent: nothing special. */
  moments?: SeatMoments;
}
export interface ZoneSeatLoadouts {
  you: ZoneSeatLoadout;
  them: ZoneSeatLoadout;
}

/**
 * The match's loadouts (version 5), for the scene: the scorer's celebration and each seat's tifo play for both
 * viewers. Null outside a v5 match (the screens then fall back to your own equipped items, as before).
 */
export const ZoneLoadoutsContext = createContext<ZoneSeatLoadouts | null>(null);
export const useZoneLoadouts = () => useContext(ZoneLoadoutsContext);

/**
 * The match's seed for the local fallback (no v5 loadouts): the goal scene and the full-time screen pick the same bought
 * celebration and tifo from it. 0 outside a room.
 */
export const ZoneMatchSeedContext = createContext(0);
export const useZoneMatchSeed = () => useContext(ZoneMatchSeedContext);

'use client';

import { useContext, useEffect, useRef, useSyncExternalStore } from 'react';
import { GameSoundOverrideContext } from './GameSoundOverrideContext';
import {
  areEffectsOn,
  isMuted,
  isMusicOn,
  playBgm,
  playSfx,
  preloadAll,
  preloadSfx,
  stopBgm,
  subscribeMuted,
  toggleMute,
  type BgmName,
  type SoundName,
} from './gameSounds';

/**
 * React hook for game sounds. What the player switched off stays silent whatever a game asks for (see gameSounds).
 * Preloads sounds on mount: the ones named, or every game's when none are.
 */
export function useGameSounds(only?: readonly SoundName[]) {
  const initialized = useRef(false);
  const override = useContext(GameSoundOverrideContext);

  useEffect(() => {
    if (!initialized.current) {
      if (only) preloadSfx(...only);
      else preloadAll();
      initialized.current = true;
    }
    // The list is read once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    playSfx: override?.playSfx ?? playSfx,
    toggleMute: override?.toggleMute ?? toggleMute,
    isMuted: override?.isMuted ?? isMuted,
  };
}

const wanted: Record<BgmName, number> = { match: 0, search: 0 };
const settle = () => {
  if (wanted.match > 0) playBgm('match');
  else if (wanted.search > 0) playBgm('search');
  else stopBgm(400);
};

/**
 * Background music while `on`. Screens that follow each other, or lie inside one another, share one playback: the song
 * goes on from one to the next and stops when the last of them no longer wants it.
 */
export function useBgm(name: BgmName, on: boolean): void {
  const override = useContext(GameSoundOverrideContext);
  useEffect(() => {
    if (!on) return;
    if (override) {
      override.playBgm(name);
      return () => override.stopBgm(400);
    }
    wanted[name] += 1;
    settle();
    return () => {
      wanted[name] -= 1;
      settle();
    };
  }, [name, on, override]);
}

/** True while nothing can be heard; follows changes made anywhere, in this tab or another. */
export const useMuted = () => useSyncExternalStore(subscribeMuted, isMuted, () => false);
/** The music and effects switches as the player hears them: both off while muted. */
export const useMusicOn = () => useSyncExternalStore(subscribeMuted, isMusicOn, () => true);
export const useEffectsOn = () => useSyncExternalStore(subscribeMuted, areEffectsOn, () => true);

'use client';

import { useContext, useEffect, useRef } from 'react';
import { GameSoundOverrideContext } from './GameSoundOverrideContext';
import {
  playBgm,
  playSfx,
  stopBgm,
  setBgmVolume,
  toggleMute,
  isMuted,
  isMuted as mutedNow,
  preloadAll,
  preloadSfx,
  type SoundName,
} from './gameSounds';

/**
 * React hook for game sounds.
 * Preloads sounds on mount: the ones named, or every game's when none are.
 */
export function useGameSounds(only?: readonly SoundName[]) {
  const initialized = useRef(false);
  const override = useContext(GameSoundOverrideContext);

  useEffect(() => {
    if (!initialized.current) {
      if (!only) preloadAll();
      else if (!mutedNow()) preloadSfx(...only);
      initialized.current = true;
    }
    // The list is read once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    playSfx: override?.playSfx ?? playSfx,
    playBgm: override?.playBgm ?? playBgm,
    stopBgm: override?.stopBgm ?? stopBgm,
    setBgmVolume,
    toggleMute: override?.toggleMute ?? toggleMute,
    isMuted: override?.isMuted ?? isMuted,
  };
}

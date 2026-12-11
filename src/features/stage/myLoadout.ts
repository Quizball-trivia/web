'use client';

/**
 * Your items on the stage, as the store sold them to you (the 3D variants, /dev/stage-games): your avatar and kit
 * (the account's, or the store test page's local purchases), your ball, celebration and tifo (the locker), your home
 * stadium (the account's loadout, or a dev pick kept in this browser). A dev pick for any slot wins, so every item can
 * be tried without buying it.
 */

import { useSyncExternalStore } from 'react';
import { useIdentityLoadout } from '@/features/flair/api';
import { useLocker } from '@/features/play-redesign/helplines/locker';
import { STADIUMS, type HomeStadiumId } from '@/features/stadiums/catalog';
import { stadiumLoadout } from '@/features/stadiums/store/StadiumsStoreSection';
import { THEMES } from '@/features/stadiums/themes';
import type { StadiumId } from '@/features/stadiums/art/scenes';
import { LOCAL_STORE_KEY, readLocalStore } from '@/features/store/localStorePreview';
import { MATCHDAY_MIX } from '@/features/zone-match/zoneMatch.tifos';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { useAuthStore } from '@/stores/auth.store';
import type { AvatarCustomization } from '@/types/game';
import type { StageTheme } from './MatchStage';

export interface DevPicks {
  stadium?: HomeStadiumId | 'none';
  jersey?: string;
  ball?: BallStyle;
  celebration?: string;
  tifo?: string;
}

const PICKS_KEY = 'quizball:stage-dev-picks:v1';
let picks: DevPicks = {};
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(PICKS_KEY) ?? '{}');
    picks = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as DevPicks) : {};
  } catch {
    picks = {};
  }
}

/** Blocked or full storage: the pick still holds for this page. */
function persist(write: () => void) {
  try {
    write();
  } catch {
    // ignore
  }
}

export const devPicks = {
  get: (): DevPicks => (load(), picks),
  set(next: DevPicks) {
    picks = Object.fromEntries(Object.entries({ ...picks, ...next }).filter(([, v]) => v)) as DevPicks;
    persist(() => window.localStorage.setItem(PICKS_KEY, JSON.stringify(picks)));
    listeners.forEach((l) => l());
  },
  clear() {
    picks = {};
    persist(() => window.localStorage.removeItem(PICKS_KEY));
    listeners.forEach((l) => l());
  },
};

const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
const EMPTY: DevPicks = {};

export function useDevPicks(): DevPicks {
  return useSyncExternalStore(subscribe, devPicks.get, () => EMPTY);
}

function localStoreLook(): AvatarCustomization | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) return null;
    const s = readLocalStore(raw);
    return Object.keys(s.customization).length ? s.customization : null;
  } catch {
    return null;
  }
}

const DRAWN = new Set(Object.keys(THEMES));

export interface MyLoadout {
  look: AvatarCustomization;
  ball: BallStyle;
  celebration: string;
  tifo: string;
  stadium: HomeStadiumId | null;
  /** The stage theme for MatchStage (null: the default bowl). */
  theme: StageTheme | null;
}

/** Everything you own and wear, ready for a stage seat; `fallbackLook` when you have no avatar yet. */
export function useMyLoadout(fallbackLook: AvatarCustomization): MyLoadout {
  const user = useAuthStore((s) => s.user);
  const locker = useLocker();
  const { loadout } = useIdentityLoadout();
  const dev = useDevPicks();
  const base = (user?.avatar_customization as AvatarCustomization | null | undefined) ?? localStoreLook() ?? fallbackLook;
  const look = dev.jersey ? { ...base, jersey: dev.jersey } : base;
  const owned = stadiumLoadout(loadout).equipped;
  const stadium = dev.stadium === 'none' ? null : dev.stadium ?? owned ?? null;
  const theme = stadium && DRAWN.has(stadium) ? { id: stadium, stadium: THEMES[stadium as StadiumId] } : null;
  return {
    look,
    ball: dev.ball ?? locker.ball,
    celebration: dev.celebration ?? locker.celebration,
    tifo: dev.tifo ?? (locker.tifo === MATCHDAY_MIX ? 'roaring-lion' : locker.tifo),
    stadium,
    theme,
  };
}

/** The grounds a dev pick can choose (drawn in 3D). */
export const PICKABLE_STADIUMS = STADIUMS.filter((s) => DRAWN.has(s.id));

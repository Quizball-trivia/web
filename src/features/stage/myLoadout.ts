'use client';

/**
 * Your items in every 3D game: your avatar and kit (the account's, or the store test page's local purchases), the ball,
 * celebration and tifo you equipped in the avatar editor (useMyCosmetics) and your home stadium (the profile's pick).
 * A dev pick for any slot (/dev/stage-games' My items, this browser only) wins, so every item can be tried unbought.
 */

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useIdentityLoadout } from '@/features/flair/api';
import { useMyCosmetics, useMyCosmeticsReady } from '@/features/play-redesign/cosmetics/quizMatchItems';
import { STADIUMS, type HomeStadiumId } from '@/features/stadiums/catalog';
import { stadiumLoadout } from '@/features/stadiums/store/StadiumsStoreSection';
import { HOME_THEMES } from '@/features/stadiums/themes';
import { LOCAL_STORE_KEY, readLocalStore } from '@/features/store/localStorePreview';
import { DEFAULT_BALL, DEFAULT_CELEBRATIONS, pickOne, stageTifoFor } from '@/features/locker-games/shuffle';
import { CELEBRATION_LIST } from '@/features/zone-match/zoneMatch.celebrations';
import { MATCHDAY_MIX, tifoScene } from '@/features/zone-match/zoneMatch.tifos';
import { BALL_STYLES, type BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import type { SeatMoments } from '@/features/zone-match/dark-arts/moments';
import type { StageItemsPayload } from '@/lib/realtime/socket.types';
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

const DRAWN = new Set<string>(Object.keys(HOME_THEMES));

export interface MyLoadout {
  look: AvatarCustomization;
  ball: BallStyle;
  celebration: string;
  tifo: string;
  stadium: HomeStadiumId | null;
  /** The stage theme for MatchStage (null: the default bowl). */
  theme: StageTheme | null;
  /** Your items are known (or 2.5 s have passed): a stage's one-time walk-on waits for this, so it raises your tifo. */
  ready: boolean;
}

const ITEMS_WAIT_MS = 2500;

function useItemsReady(): boolean {
  const known = useMyCosmeticsReady();
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    if (known) return;
    const id = window.setTimeout(() => setTimedOut(true), ITEMS_WAIT_MS);
    return () => window.clearTimeout(id);
  }, [known]);
  return known || timedOut;
}

/** A tifo as the stage raises it: Matchday Mix (a match's random kick-off scene) is shown as the Roaring Lion. */
export const stageTifo = (id: string): string => (id === MATCHDAY_MIX ? 'roaring-lion' : id);

/** Your home stadium (the profile's pick, or a dev pick) and its drawn theme (null: the default bowl). */
export function useMyStadium(): { stadium: HomeStadiumId | null; theme: StageTheme | null } {
  const { loadout } = useIdentityLoadout();
  const dev = useDevPicks();
  const owned = stadiumLoadout(loadout).equipped;
  const stadium = dev.stadium === 'none' ? null : dev.stadium ?? owned ?? null;
  const theme = stadium && DRAWN.has(stadium) ? { id: stadium, stadium: HOME_THEMES[stadium] } : null;
  return { stadium, theme };
}

/** Everything you own and wear, ready for a stage seat; `fallbackLook` when you have no avatar yet. */
export function useMyLoadout(fallbackLook: AvatarCustomization): MyLoadout {
  const user = useAuthStore((s) => s.user);
  const locker = useMyCosmetics();
  const { stadium, theme } = useMyStadium();
  const ready = useItemsReady();
  const dev = useDevPicks();
  const base = (user?.avatar_customization as AvatarCustomization | null | undefined) ?? localStoreLook() ?? fallbackLook;
  const look = dev.jersey ? { ...base, jersey: dev.jersey } : base;
  return {
    look,
    ball: dev.ball ?? locker.ball,
    celebration: dev.celebration ?? locker.celebration,
    tifo: dev.tifo ?? stageTifo(locker.tifo),
    stadium,
    theme,
    ready,
  };
}

/** The grounds a dev pick can choose (drawn in 3D). */
export const PICKABLE_STADIUMS = STADIUMS.filter((s) => DRAWN.has(s.id));

const CELEBRATION_IDS = new Set(CELEBRATION_LIST.map((c) => c.id));

/**
 * A rival's items on a stage: the bought ones the server sends (only ids this screen can draw), each missing one free
 * and fixed by `seed` (their id or name), so a rival looks the same on every screen and in every match.
 */
export function rivalItems(server: StageItemsPayload | null | undefined, seed: number): { celebration: string; ball: BallStyle; tifo: string; moments?: SeatMoments } {
  const celebration = server?.celebration && CELEBRATION_IDS.has(server.celebration) ? server.celebration : pickOne(DEFAULT_CELEBRATIONS, seed);
  const ball = BALL_STYLES.find((b) => b.id === server?.ball)?.id ?? (DEFAULT_BALL as BallStyle);
  const tifo = server?.tifo && server.tifo !== MATCHDAY_MIX && tifoScene(server.tifo) ? server.tifo : stageTifoFor([], seed);
  return { celebration, ball, tifo, ...(server?.moments ? { moments: server.moments } : {}) };
}

/**
 * The match-ball designs (drawn by zoneMatch3d.balls' shader) and the one you play with — your ball skin — without
 * three.js, so the 2D balls and the store can read it. Kept per browser: the Season 3 store's Equip sets it (prototype
 * locker), and so do the dev pickers (/dev/balls, the animation lab).
 */

import { useSyncExternalStore } from 'react';
import { SEASON_3_ENABLED } from '@/lib/config';
import { STAR_PACKS } from '@/features/star-packs/packs.generated';
import type { StarItemId } from '@/features/star-packs/types';
import { useAuthStore } from '@/stores/auth.store';

export type BallStyle =
  | 'classic'
  | 'classicred'
  | 'classicblue'
  | 'classicgreen'
  | 'classicblack'
  | 'quizball'
  | 'leather'
  | 'tournament'
  | 'neon'
  | 'winter'
  | 'triads78'
  | 'aztec86'
  | 'lions90'
  | 'tricolour98'
  | 'flame02'
  | 'propeller06'
  | 'goldfinal06'
  | 'triangles10'
  | 'ribbons14'
  | 'pixels18'
  | 'waves22'
  | 'starfinal'
  | 'zigzag54'
  | 'amber66'
  | 'white74'
  | 'goldfinal10'
  | 'goldribbons14'
  | 'redpixels18'
  | 'goldwaves22'
  | 'flow26'
  | 'goldflow26'
  | 'explorer'
  | 'perfect'
  | 'season3'
  | 'orbits94'
  | 'silverstream00'
  | 'silversweep04'
  | 'dots08'
  | 'brushstrokes12'
  | 'streaks16'
  | 'lines20'
  | 'wings24'
  | 'redstars08'
  | 'silverstars11'
  | 'laceup30'
  | 'snoworange'
  | 'road-ball'
  | 'road-ball-live'
  | 'season3-road'
  | StarItemId;

/** Labels name the tournament a design recalls, never a maker or a ball's trade name. */
export const BALL_STYLES: { id: BallStyle; label: string; famous?: boolean }[] = [
  { id: 'classic', label: "Classic ('70)" },
  { id: 'classicred', label: 'Classic red' },
  { id: 'classicblue', label: 'Classic blue' },
  { id: 'classicgreen', label: 'Classic green' },
  { id: 'classicblack', label: 'Classic black' },
  { id: 'quizball', label: 'Quizball' },
  { id: 'leather', label: 'Retro leather' },
  { id: 'tournament', label: 'Tournament' },
  { id: 'neon', label: 'Night neon' },
  { id: 'winter', label: 'Hi-vis winter' },
  { id: 'triads78', label: "Argentina '78", famous: true },
  { id: 'aztec86', label: "Mexico '86", famous: true },
  { id: 'lions90', label: "Italia '90", famous: true },
  { id: 'tricolour98', label: "France '98", famous: true },
  { id: 'flame02', label: "Korea–Japan '02", famous: true },
  { id: 'propeller06', label: "Germany '06", famous: true },
  { id: 'goldfinal06', label: "Berlin final '06", famous: true },
  { id: 'triangles10', label: "South Africa '10", famous: true },
  { id: 'ribbons14', label: "Brazil '14", famous: true },
  { id: 'pixels18', label: "Russia '18", famous: true },
  { id: 'waves22', label: "Qatar '22", famous: true },
  { id: 'starfinal', label: 'Star final', famous: true },
  { id: 'zigzag54', label: "Switzerland '54", famous: true },
  { id: 'amber66', label: "England '66", famous: true },
  { id: 'white74', label: "West Germany '74 (white)", famous: true },
  { id: 'goldfinal10', label: "Johannesburg final '10", famous: true },
  { id: 'goldribbons14', label: "Gold Pinwheel '14", famous: true },
  { id: 'redpixels18', label: "Russia knockouts '18", famous: true },
  { id: 'goldwaves22', label: "Qatar finals '22", famous: true },
  { id: 'flow26', label: "North America '26", famous: true },
  { id: 'goldflow26', label: "North America finals '26", famous: true },
  // Earned (never sold) and the Season Set's ball.
  { id: 'explorer', label: 'Explorer (earned)' },
  { id: 'perfect', label: 'Perfect (earned)' },
  { id: 'season3', label: 'Season 3' },
  // More famous balls (12-01).
  { id: 'orbits94', label: "USA '94", famous: true },
  { id: 'silverstream00', label: 'Euro 2000', famous: true },
  { id: 'silversweep04', label: 'Euro 2004', famous: true },
  { id: 'dots08', label: 'Euro 2008', famous: true },
  { id: 'brushstrokes12', label: 'Euro 2012', famous: true },
  { id: 'streaks16', label: 'Euro 2016', famous: true },
  { id: 'lines20', label: 'Euro 2020', famous: true },
  { id: 'wings24', label: 'Euro 2024', famous: true },
  { id: 'redstars08', label: "Champions final '08", famous: true },
  { id: 'silverstars11', label: "Champions final '11", famous: true },
  { id: 'laceup30', label: "Uruguay '30 (laced leather)", famous: true },
  { id: 'snoworange', label: 'Snow orange (winter)' },
  // Season Road rewards (earned by level or with the Season Pass; never sold): drawn by season-road/art/roadBallDesign.
  { id: 'road-ball', label: 'Floodlight (Season Road)' },
  { id: 'road-ball-live', label: 'Comet (Season Road)' },
  { id: 'season3-road', label: 'Laurel (Season Road)' },
  // Sold only inside a Star Pack.
  ...STAR_PACKS.map((pack) => ({ id: `star_${pack.id}` as const, label: pack.name })),
];

/* ── the chosen design ───────────────────────────────────────────────── */

const KEY = 'zm-ball-style';
// A signed-in account keeps its own choice, so one account's ball never shows for the next on a shared browser.
// Guests (and the moment before the session is known) keep the browser's, as before.
const keyFor = (account: string | null) => (account ? `${KEY}:${account}` : KEY);
const listeners = new Set<() => void>();
let account: string | null = null;

function readStyle(key: string): BallStyle {
  try {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
    if (saved && BALL_STYLES.some((b) => b.id === saved)) return saved as BallStyle;
  } catch {
    // Storage unavailable: the default design.
  }
  return 'classic';
}

let current: BallStyle = readStyle(KEY);

function bindAccount(next: string | null) {
  if (next === account) return;
  account = next;
  current = readStyle(keyFor(account));
  listeners.forEach((l) => l());
}

type AuthState = ReturnType<typeof useAuthStore.getState>;
const accountOf = (s: AuthState) => (s.status === 'authenticated' ? s.user?.id ?? null : s.status === 'loading' ? undefined : null);
try {
  const initial = accountOf(useAuthStore.getState());
  if (initial !== undefined) bindAccount(initial);
  useAuthStore.subscribe((s: AuthState) => {
    const next = accountOf(s);
    if (next !== undefined) bindAccount(next);
  });
} catch {
  // A stubbed auth store (tests): the browser's choice, as for a guest.
}

/**
 * Sets this browser's ball for the signed-in account (a guest: the browser's). `forAccount`: the account the choice was
 * made for; once another one is signed in it is dropped.
 */
export function setBallStyle(style: BallStyle, forAccount?: string | null) {
  if (forAccount !== undefined && forAccount !== account) return;
  current = style;
  try {
    window.localStorage.setItem(keyFor(account), style);
  } catch {
    // Not kept; still used this session.
  }
  listeners.forEach((l) => l());
}

export function useBallStyle(): BallStyle {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => 'classic',
  );
}

/**
 * Your ball: the design you equipped (Season 3 store's Equip, or a dev picker), drawn on every ball in your view — the
 * 3D scene's and the 2D ones (ballImage). Only you see it: the opponent's screen draws their own. Off Season 3 (outside
 * dev) it is always the classic ball, as before.
 */
export function useBallSkin(): BallStyle {
  const style = useBallStyle();
  // Season 3: a guest plays the free classic ball (owner 12-16: guests get the free defaults); dev pickers still work locally.
  const guest = useAuthStore((s) => s.status !== 'authenticated');
  if (SEASON_3_ENABLED && guest && process.env.NODE_ENV !== 'development') return 'classic';
  return SEASON_3_ENABLED || process.env.NODE_ENV === 'development' ? style : 'classic';
}

/** A design's 2D picture: the toon ball rendered once per design (/dev/balls-toon?render=1, scripts/balls/render-toon.mjs). */
const knownBalls = new Set<string>(BALL_STYLES.map(({ id }) => id));
/** A public card never inherits the viewing account's equipped ball. */
export const portraitBall = (id?: string | null): BallStyle => id && knownBalls.has(id) ? id as BallStyle : 'classic';

export const ballImage = (style: BallStyle) => `/assets/balls/toon/${style}.webp`;

/** The match's 2D ball before Season 3: the brand picture. */
export const LEGACY_BALL_IMAGE = '/assets/brand/ball.webp';

/**
 * Your ball's 2D picture in a match. Off Season 3 the classic ball stays the legacy brand picture (the toon pictures
 * are Season 3's); a dev picker's other design still shows in dev.
 */
export const matchBallImage = (skin: BallStyle, season3: boolean = SEASON_3_ENABLED) =>
  !season3 && skin === 'classic' ? LEGACY_BALL_IMAGE : ballImage(skin);

export const useMatchBallImage = () => matchBallImage(useBallSkin());

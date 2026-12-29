/**
 * Centralized color system for Quizball.
 *
 * Usage in components:
 *   import { colors } from '@/lib/colors';
 *   <div style={{ background: colors.surface.base }} />
 *   <div style={{ backgroundColor: colors.green.base }} />
 *
 * Button pattern:  bg + border-b-4 shadow + hover glow
 *   style={{ backgroundColor: colors.green.base, borderColor: colors.green.shadow }}
 *
 * NOTE: Do NOT use template interpolation in className (e.g. `bg-[${colors.green.base}]`)
 * — Tailwind cannot statically scan dynamic class names. Use inline styles or
 * static Tailwind classes like `bg-brand-green` instead.
 */

export const colors = {
  // ── Surfaces / Backgrounds ─────────────────────────────
  surface: {
    /** Main app & landing page background */
    base: '#03101F',
    /** Card / container background */
    card: '#051A32',
    /** Inner panels, modals, overlays */
    overlay: '#051A32',
    /** Hover state on cards */
    hover: '#0D2A4A',
    /** Deep border / border-b-4 shadow */
    border: '#051A32',
    /** Secondary border */
    borderLight: '#051A32',
  },

  // ── Greens — success, correct, primary CTA ─────────────
  green: {
    /** Primary green (kick-off button, CTAs, correct answer) */
    base: '#4BC81E',
    /** Button border-b-4 shadow */
    shadow: '#37B409',
    /** Bright accent / glow */
    light: '#4BC81E',
    /** Answer highlight green */
    correct: '#4BC81E',
  },

  // ── Reds — errors, wrong, destructive ──────────────────
  red: {
    /** Primary red (wrong answer, errors, destructive) */
    base: '#FF6660',
    /** Button border-b-4 shadow */
    shadow: '#CC3C3C',
    /** Slightly softer red */
    mid: '#FF6660',
  },

  // ── Blues — info, secondary actions, player accent ─────
  blue: {
    /** Primary blue (player accent, info buttons) */
    base: '#7FA4FF',
    /** Button border-b-4 shadow */
    shadow: '#14627F',
    /** Light tint */
    light: '#A9E6FF',
    /** Brand blue (footer, marketing accents) */
    brand: '#0643FB',
  },

  // ── Oranges — countdown, time pressure, warnings ──────
  orange: {
    /** Primary orange (timer, countdown mode) */
    base: '#FDB301',
    /** Button border-b-4 shadow */
    shadow: '#CC7800',
    /** Light accent */
    light: '#FFB800',
  },

  // ── Purples — epic rarity, premium ────────────────────
  purple: {
    /** Primary purple (epic rarity) */
    base: '#B98AE6',
    /** Button border-b-4 shadow */
    shadow: '#B066E0',
    /** Soft tint */
    light: '#D8B8FF',
  },

  // ── Yellows — CTA accent, Google sign-in ──────────────
  yellow: {
    /** Primary yellow (Google sign-in button) */
    base: '#FFE500',
    /** Button border-b-4 shadow */
    shadow: '#CCB800',
    /** Hover state */
    hover: '#FDB301',
  },

  // ── Golds — rewards, money, trophies ─────────────────
  gold: {
    /** Primary gold (rewards, money) */
    base: '#FDB301',
    /** Darker gold variant */
    dark: '#C98A00',
    /** Warm gold */
    warm: '#FFC800',
    /** Bright highlight */
    light: '#E6CF00',
  },

  // ── Text ──────────────────────────────────────────────
  text: {
    /** Primary text */
    primary: '#FFFFFF',
    /** Secondary / muted text */
    secondary: '#A3B6D0',
  },

  // ── Game Mode Colors ──────────────────────────────────
  mode: {
    multipleChoice: '#7FA4FF',
    trueFalse: '#4BC81E',
    countdown: '#FDB301',
    putInOrder: '#B98AE6',
    moneyDrop: '#FDB301',
  },

  // ── Rarity System ─────────────────────────────────────
  rarity: {
    common: '#A3B6D0',
    rare: '#7FA4FF',
    epic: '#B98AE6',
    premium: '#FDB301',
  },
} as const;

// ── Type helpers ────────────────────────────────────────
export type ColorToken = typeof colors;

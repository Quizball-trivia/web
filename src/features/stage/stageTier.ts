/**
 * The 3D match stage's quality ladder (docs/season3/GAMES-IN-3D.md §2): every game scene renders at one of these tiers,
 * picked from device hints before the first frame and stepped down (never up) when measured frames run late. '2d' is
 * the game's own 2D board — always there underneath, so a game never waits on WebGL. No three.js here (the 2D UI imports
 * it); the in-canvas pieces are in stageQuality.
 */

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { lowEndDevice } from '@/lib/lowEndDevice';

export type StageTier = 'high' | 'medium' | 'low' | '2d';
export type StageTierChoice = StageTier | 'auto';
export const STAGE_TIERS: StageTier[] = ['high', 'medium', 'low', '2d'];

export interface StageTierSpec {
  /** Canvas pixel ratio (a phone's 3× screen at 1× is a ninth of the pixels). */
  dpr: number | [number, number];
  antialias: boolean;
  shadows: boolean;
  /** The instanced avatar crowd (Stadium3D); without it, painted stands (LiteStands) with a still tifo banner. */
  crowd: boolean;
  /** Sky, roof, concourse and floodlight beams (StadiumExterior). */
  exterior: boolean;
  /** Frames per second while nothing scripted moves (the crowd, idle figures breathing). */
  idleFps: number;
}

export const TIER_SPEC: Record<Exclude<StageTier, '2d'>, StageTierSpec> = {
  high: { dpr: [1, 1.5], antialias: true, shadows: true, crowd: true, exterior: true, idleFps: 30 },
  medium: { dpr: 1, antialias: true, shadows: false, crowd: true, exterior: false, idleFps: 30 },
  low: { dpr: 1, antialias: false, shadows: false, crowd: false, exterior: false, idleFps: 20 },
};

export const stepDown = (tier: StageTier): StageTier => STAGE_TIERS[Math.min(STAGE_TIERS.length - 1, STAGE_TIERS.indexOf(tier) + 1)];

let webgl2: boolean | null = null;
/** Can this browser run the stage at all (the bundled three.js needs WebGL 2)? One throwaway context. */
export function hasWebGL2(): boolean {
  if (webgl2 !== null) return webgl2;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    webgl2 = gl !== null;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl2 = false;
  }
  return webgl2;
}

/** The tier to start at, before measuring anything. */
export function initialTier(): StageTier {
  if (typeof window === 'undefined') return '2d';
  if (!hasWebGL2()) return '2d';
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  if (lowEndDevice() || saveData) return 'low';
  const phone = window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth <= 640;
  return phone ? 'medium' : 'high';
}

/* ── the browser's own frame rate ────────────────────────────────────── */

/** Average frame time (ms) above which a 60 Hz page is not keeping up. */
const SLOW_FRAME_MS = 24;
/** A page whose quickest frames come this far apart (ms) is being held to ~30 a second by the browser. */
const CAPPED_GAP_MS = 28;

/**
 * The slow-frame limit, given the gaps between frames seen before the 3D scene drew anything. A browser saving battery
 * (Chrome's Energy Saver, iOS Low Power Mode) holds every page to 30 fps: there a steady 33 ms is on time, and stepping
 * the quality down would buy nothing. A busy page still shows some quick frames, so the quick end of the gaps decides.
 */
export function slowFrameMs(gaps: number[]): number {
  if (gaps.length < 10) return SLOW_FRAME_MS;
  const quick = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length * 0.2)];
  return quick >= CAPPED_GAP_MS && quick <= 40 ? quick * 1.45 : SLOW_FRAME_MS;
}

const cadence: number[] = [];
let sampling = false;
/** Frames timed before a scene may draw: enough for slowFrameMs, about a fifth of a second at 60 Hz. */
const BASELINE_FRAMES = 12;
const waiting = new Set<() => void>();
/**
 * Times the page's first frames, once per page, while the scene's code is still loading. The scene waits for
 * them (useCadenceReady), so none of these gaps is its own: a device that only draws it at 30 fps is still stepped down.
 */
function sampleCadence() {
  if (sampling || typeof requestAnimationFrame !== 'function') return;
  sampling = true;
  let last = 0;
  const tick = (ms: number) => {
    if (last && document.visibilityState !== 'hidden') cadence.push(ms - last);
    last = ms;
    if (cadence.length < BASELINE_FRAMES) requestAnimationFrame(tick);
    else waiting.forEach((tell) => tell());
  };
  requestAnimationFrame(tick);
}
const onCadence = (tell: () => void) => { waiting.add(tell); return () => void waiting.delete(tell); };
/** Whether the page's own frame rate has been timed, so a 3D scene may start drawing. */
export const useCadenceReady = () => useSyncExternalStore(onCadence, () => cadence.length >= BASELINE_FRAMES, () => false);
/** The limit for this page (see slowFrameMs). */
export const pageSlowFrameMs = () => slowFrameMs(cadence);

const noSubscribe = () => () => {};
let startTier: StageTier | null = null;
/** Picked once per page: a window resized across a breakpoint must not swap the canvas (or step a tier up). */
const firstTier = () => (startTier ??= initialTier());
/** null while server-rendering / hydrating. */
export const useInitialTier = () => useSyncExternalStore(noSubscribe, firstTier, () => null);

/**
 * The tier in use: a fixed one, or (auto) the device's starting tier, stepped down each time the scene reports it
 * can't hold its frames. The step down sticks for the page's life (a device too slow once is too slow again).
 */
export function useStageTier(choice: StageTierChoice): { tier: StageTier | null; onSlow: () => void; stepped: number } {
  const start = useInitialTier();
  const [stepped, setStepped] = useState(0);
  const onSlow = useCallback(() => setStepped((n) => n + 1), []);
  useEffect(sampleCadence, []);
  if (choice !== 'auto') return { tier: start === '2d' && choice !== '2d' ? '2d' : start === null ? null : choice, onSlow, stepped };
  if (start === null) return { tier: null, onSlow, stepped };
  let tier = start;
  for (let i = 0; i < stepped; i += 1) tier = stepDown(tier);
  // Auto never drops below 'low' by itself: the 2D board is a choice (or no WebGL), not a penalty.
  return { tier: tier === '2d' && start !== '2d' ? 'low' : tier, onSlow, stepped };
}

/* ── FPS readout ─────────────────────────────────────────────────────── */

/** Frames the canvas drew (counted inside it) and the page's own rAF rate, for the dev readout. */
export interface FpsMeter {
  drawn: number;
  frameMs: number;
}

export const createFpsMeter = (): FpsMeter => ({ drawn: 0, frameMs: 0 });

export interface FpsReading {
  /** Page frames per second (rAF: what scrolling and the 2D HUD get). */
  page: number;
  /** 3D frames drawn per second (30 or less while idle is by design). */
  drawn: number;
  /** Smoothed spacing between drawn frames (ms). */
  frameMs: number;
}

/** Polls the meter twice a second (outside the canvas: one small re-render of the readout only). */
export function useFpsReading(meter: FpsMeter | null): FpsReading {
  const [reading, setReading] = useState<FpsReading>({ page: 0, drawn: 0, frameMs: 0 });
  useEffect(() => {
    let frames = 0;
    let raf = 0;
    const tick = () => {
      frames += 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    let last = performance.now();
    let drawn = meter?.drawn ?? 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      const secs = (now - last) / 1000;
      const d = meter?.drawn ?? 0;
      setReading({ page: Math.round(frames / secs), drawn: Math.round((d - drawn) / secs), frameMs: meter ? Math.round(meter.frameMs * 10) / 10 : 0 });
      frames = 0;
      drawn = d;
      last = now;
    }, 500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, [meter]);
  return reading;
}

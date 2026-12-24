'use client';

import { useSyncExternalStore } from 'react';

export type RealtimeConnectionPhase =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

export type RealtimeConnectionTier = 'unknown' | 'good' | 'unstable' | 'bad';

export interface RealtimeConnectionHealth {
  phase: RealtimeConnectionPhase;
  tier: RealtimeConnectionTier;
  connected: boolean;
  rttMs: number | null;
  /** The last ping's reply on this very connection; null until one has come back (a reconnect starts over). */
  lastPing: { rttMs: number; zoneLateMs: number; atMs: number } | null;
  sampleCount: number;
  missedPongs: number;
  lastDisconnectReason: string | null;
  lastError: string | null;
  recoveredUntilMs: number | null;
  updatedAtMs: number;
}

const MIN_STABLE_SAMPLES = 3;
const EWMA_ALPHA = 0.35;
const BACK_ONLINE_VISIBLE_MS = 2500;

const listeners = new Set<() => void>();

let state: RealtimeConnectionHealth = {
  phase: 'idle',
  tier: 'unknown',
  connected: false,
  rttMs: null,
  lastPing: null,
  sampleCount: 0,
  missedPongs: 0,
  lastDisconnectReason: null,
  lastError: null,
  recoveredUntilMs: null,
  updatedAtMs: Date.now(),
};

/** The oldest ping still without a reply. Not part of the state: nothing on screen changes with it. */
/** Pings on this connection with no reply yet. They can overlap: a new match or a reconnect sends one at once. */
const pingsOut = new Set<{ sentAtMs: number }>();
/** A measurement older than this says nothing about now (pings go out every 4 s in a match). */
const PING_FRESH_MS = 10_000;

function emit(): void {
  listeners.forEach((listener) => listener());
}

function computeTier(next: RealtimeConnectionHealth): RealtimeConnectionTier {
  if (next.phase === 'reconnecting' || next.phase === 'disconnected' || next.phase === 'error') return 'bad';
  if (next.missedPongs >= 2) return 'bad';
  if (next.missedPongs >= 1) return 'unstable';
  if (next.sampleCount < MIN_STABLE_SAMPLES || next.rttMs == null) return 'unknown';
  if (next.rttMs > 250) return 'bad';
  if (next.rttMs >= 150) return 'unstable';
  return 'good';
}

function setState(update: Partial<RealtimeConnectionHealth>): void {
  const next = {
    ...state,
    ...update,
    updatedAtMs: Date.now(),
  };
  state = {
    ...next,
    tier: computeTier(next),
  };
  emit();
}

export function getRealtimeConnectionHealth(): RealtimeConnectionHealth {
  return state;
}

export function subscribeRealtimeConnectionHealth(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRealtimeConnectionHealth(): RealtimeConnectionHealth {
  return useSyncExternalStore(
    subscribeRealtimeConnectionHealth,
    getRealtimeConnectionHealth,
    getRealtimeConnectionHealth,
  );
}

export function markRealtimeConnecting(): void {
  setState({ phase: 'connecting', connected: false, lastError: null });
}

export function markRealtimeConnected(): void {
  pingsOut.clear();
  const wasUnhealthy = state.phase === 'reconnecting' || state.phase === 'disconnected' || state.phase === 'error';
  setState({
    phase: 'connected',
    connected: true,
    lastPing: null,
    missedPongs: 0,
    lastDisconnectReason: null,
    lastError: null,
    recoveredUntilMs: wasUnhealthy ? Date.now() + BACK_ONLINE_VISIBLE_MS : state.recoveredUntilMs,
  });
}

export function markRealtimeDisconnected(reason: string): void {
  setState({
    phase: 'disconnected',
    connected: false,
    lastDisconnectReason: reason,
    missedPongs: Math.max(state.missedPongs, 1),
    recoveredUntilMs: null,
  });
}

export function markRealtimeReconnectAttempt(): void {
  setState({
    phase: 'reconnecting',
    connected: false,
    missedPongs: Math.max(state.missedPongs, 1),
    recoveredUntilMs: null,
  });
}

export function markRealtimeConnectionError(message: string): void {
  setState({
    phase: 'error',
    connected: false,
    lastError: message,
    missedPongs: Math.max(state.missedPongs, 1),
    recoveredUntilMs: null,
  });
}

/** Returns what to call once this ping is answered or given up on. */
export function markRealtimePingSent(): () => void {
  const ping = { sentAtMs: Date.now() };
  pingsOut.add(ping);
  return () => pingsOut.delete(ping);
}

/**
 * What is known right now about reaching the server: null while it can't be reached. `zoneLateMs` is null until a
 * recent ping on this connection has come back; a ping still on its way counts as a round trip at least that long.
 */
export function getServerReach(): { roundTripMs: number; zoneLateMs: number | null } | null {
  if (!state.connected || state.missedPongs > 0) return null;
  const now = Date.now();
  const waitingMs = Math.max(0, ...[...pingsOut].map((ping) => now - ping.sentAtMs));
  const ping = state.lastPing && now - state.lastPing.atMs <= PING_FRESH_MS ? state.lastPing : null;
  return { roundTripMs: Math.max(waitingMs, state.rttMs ?? 0, ping?.rttMs ?? 0), zoneLateMs: ping?.zoneLateMs ?? null };
}

/** `zoneLateMs`: how long after the clock the server on this connection still takes a Kick Off answer (older ones don't say). */
export function recordRealtimeRtt(sampleMs: number, zoneLateMs = 0): void {
  const roundedSample = Math.max(0, Math.round(sampleMs));
  const smoothed = state.rttMs == null
    ? roundedSample
    : Math.round((state.rttMs * (1 - EWMA_ALPHA)) + (roundedSample * EWMA_ALPHA));
  setState({
    phase: 'connected',
    connected: true,
    rttMs: smoothed,
    lastPing: { rttMs: roundedSample, zoneLateMs, atMs: Date.now() },
    sampleCount: state.sampleCount + 1,
    missedPongs: 0,
    lastError: null,
  });
}

export function markRealtimePingMissed(): void {
  if (!state.connected) return;
  setState({
    phase: state.missedPongs >= 1 ? 'error' : 'connected',
    missedPongs: state.missedPongs + 1,
  });
}

export function __resetRealtimeConnectionHealthForTests(): void {
  pingsOut.clear();
  state = {
    phase: 'idle',
    tier: 'unknown',
    connected: false,
    rttMs: null,
    lastPing: null,
    sampleCount: 0,
    missedPongs: 0,
    lastDisconnectReason: null,
    lastError: null,
    recoveredUntilMs: null,
    updatedAtMs: Date.now(),
  };
  emit();
}

'use client';

import { Howl } from 'howler';
import type { HostCue } from './cues';

/**
 * The host's voice: one line at a time from a short queue. He never holds the auction up, so a line that could
 * not start in time is dropped, and a line that belongs to a moment already gone is cut off.
 */
const DEFAULT_TTL_MS = 4_000;
const GAP_MS = 120;
/** A recording that never reports its end must not silence him for the rest of the match. */
const STUCK_MS = 15_000;
const KEEP_LOADED = 36;
const VOLUME = 0.95;

interface Waiting { cue: HostCue; at: number }
interface Speaking { cue: HostCue; howl: Howl; watchdog: ReturnType<typeof setTimeout> }

let locale = 'ka';
let queue: Waiting[] = [];
let speaking: Speaking | null = null;
let gap: ReturnType<typeof setTimeout> | null = null;
const loaded = new Map<string, Howl>();
const broken = new Set<string>();

const sourceOf = (id: string) => `/sounds/auction/host/${locale}/${id}.mp3`;

function howlFor(id: string): Howl | null {
  if (broken.has(id)) return null;
  const existing = loaded.get(id);
  if (existing) {
    // Most recently used last.
    loaded.delete(id);
    loaded.set(id, existing);
    return existing;
  }
  const howl = new Howl({ src: [sourceOf(id)], volume: VOLUME, preload: true });
  howl.once('loaderror', () => {
    broken.add(id);
    loaded.delete(id);
    howl.unload();
    if (speaking?.howl === howl) finish(speaking);
  });
  loaded.set(id, howl);
  for (const [oldId, old] of loaded) {
    if (loaded.size <= KEEP_LOADED) break;
    if (old === speaking?.howl || old === howl) continue;
    old.unload();
    loaded.delete(oldId);
  }
  return howl;
}

function finish(entry: Speaking): void {
  if (speaking !== entry) return;
  clearTimeout(entry.watchdog);
  entry.howl.off('end');
  entry.howl.off('playerror');
  entry.howl.off('load');
  speaking = null;
  gap = setTimeout(() => {
    gap = null;
    pump();
  }, GAP_MS);
}

function pump(): void {
  if (speaking || gap) return;
  for (;;) {
    const next = queue.shift();
    if (!next) return;
    if (Date.now() - next.at > (next.cue.ttlMs ?? DEFAULT_TTL_MS)) continue;
    const howl = howlFor(next.cue.id);
    if (!howl) continue;
    const entry: Speaking = { cue: next.cue, howl, watchdog: setTimeout(() => { howl.stop(); finish(entry); }, STUCK_MS) };
    speaking = entry;
    const start = () => {
      if (speaking !== entry) return;
      // A recording that took too long to arrive is as late as one that waited too long in the queue.
      if (Date.now() - next.at > (next.cue.ttlMs ?? DEFAULT_TTL_MS)) {
        finish(entry);
        return;
      }
      howl.once('end', () => finish(entry));
      howl.once('playerror', () => finish(entry));
      howl.play();
    };
    if (howl.state() === 'loaded') start();
    else howl.once('load', start);
    return;
  }
}

function stopSpeaking(): void {
  const entry = speaking;
  if (!entry) return;
  clearTimeout(entry.watchdog);
  entry.howl.off('end');
  entry.howl.off('playerror');
  entry.howl.off('load');
  entry.howl.stop();
  speaking = null;
}

let watching = false;
function watchVisibility(): void {
  if (watching) return;
  watching = true;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hostHush();
  });
}

export function hostSay(cues: readonly HostCue[]): void {
  if (cues.length === 0 || typeof window === 'undefined') return;
  // Like the rest of the game's sound, he does not talk to a tab nobody is looking at.
  if (document.hidden) return;
  watchVisibility();
  const at = Date.now();
  for (const cue of cues) {
    if (cue.cut) {
      queue = [];
      stopSpeaking();
    } else if (cue.cutSlot && speaking?.cue.slot === cue.cutSlot) {
      stopSpeaking();
    }
    if (cue.cutSlot) queue = queue.filter((waiting) => waiting.cue.slot !== cue.cutSlot);
    if (cue.slot) queue = queue.filter((waiting) => waiting.cue.slot !== cue.slot);
    queue.push({ cue, at });
  }
  pump();
}

/** Stops him mid-word and forgets what he was about to say. */
export function hostHush(): void {
  queue = [];
  stopSpeaking();
  if (gap) {
    clearTimeout(gap);
    gap = null;
  }
}

/** Fetches recordings he is about to need, so a bid is called the moment it lands. */
export function hostPreload(ids: readonly string[]): void {
  if (typeof window === 'undefined') return;
  for (const id of ids.slice(0, KEEP_LOADED - 4)) howlFor(id);
}

export function hostSetLocale(next: string): void {
  if (next === locale) return;
  hostHush();
  for (const howl of loaded.values()) howl.unload();
  loaded.clear();
  broken.clear();
  locale = next;
}

// ── whether a host is on stage at all: the audio menu only offers his switch while he is ──────────────────────
let present = 0;
const listeners = new Set<() => void>();

export function hostEnter(): () => void {
  present += 1;
  listeners.forEach((listener) => listener());
  return () => {
    present -= 1;
    if (present === 0) hostHush();
    listeners.forEach((listener) => listener());
  };
}

export function subscribeHostPresent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const isHostPresent = () => present > 0;

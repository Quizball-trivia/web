'use client';

import { Howl } from 'howler';
import { canPlayEffect, subscribeMuted } from './gameSounds';

/**
 * The crowd under a match: one long murmur, laid over its own beginning so it never stops, louder the closer the ball
 * is to a goal. It is an effect: the effects switch and the mute button silence it, and it comes back with them.
 */
const FILE = '/sounds/kickoff/crowd.m4a';
/** Each pass is laid over the next for this long. */
const OVERLAP_MS = 1_200;
const EASE_MS = 700;
/** The loudest it gets (level 1): under every other sound. */
const LOUDEST = 0.16;

let howl: Howl | null = null;
/** 0–1, or null while no match wants a crowd. */
let level: number | null = null;
let voice: number | null = null;
/** The pass before it, still fading out under the start of this one. */
let fading: number | null = null;
let timer = 0;

const volume = () => (level ?? 0) * LOUDEST;

function silence(fadeMs: number) {
  window.clearTimeout(timer);
  timer = 0;
  const ids = [voice, fading];
  voice = null;
  fading = null;
  if (!howl) return;
  const sound = howl;
  for (const id of ids) {
    if (id === null || !sound.playing(id)) continue;
    if (fadeMs === 0) { sound.stop(id); continue; }
    sound.fade(sound.volume(id) as number, 0, fadeMs, id);
    window.setTimeout(() => sound.stop(id), fadeMs + 50);
  }
}

function pass() {
  timer = 0;
  if (level === null || !howl || howl.state() !== 'loaded') return;
  // Not now (muted, or the page still locked or hidden): asked again until it may.
  if (!canPlayEffect()) {
    silence(0);
    timer = window.setTimeout(pass, 1_000);
    return;
  }
  const before = voice;
  const id = howl.play();
  voice = id;
  fading = before;
  howl.volume(0, id);
  howl.fade(0, volume(), OVERLAP_MS, id);
  if (before !== null) howl.fade(howl.volume(before) as number, 0, OVERLAP_MS, before);
  timer = window.setTimeout(pass, howl.duration() * 1000 - OVERLAP_MS);
}

function check() {
  if (level === null || !howl) return;
  if (!canPlayEffect()) silence(0);
  else if (voice === null) { window.clearTimeout(timer); pass(); }
}

let listening = false;
/** Muted or in the background: silent at once; back: the stadium fills again. */
function listen() {
  if (listening) return;
  listening = true;
  subscribeMuted(check);
  document.addEventListener('visibilitychange', check);
}

/** How loud the stadium is (0–1); null: no crowd on this screen. Best-effort, like every sound. */
export function setStadiumCrowd(next: number | null) {
  if (typeof window === 'undefined' || next === level) return;
  const was = level;
  level = next;
  try {
    if (next === null) { silence(400); return; }
    listen();
    if (!howl) {
      howl = new Howl({ src: [FILE], preload: true, onload: () => { if (!timer && voice === null) pass(); }, onloaderror: () => { howl = null; } });
      // The browser let sound through again (as for the soundtrack).
      howl.on('resume' as 'play', check);
    }
    else if (was === null) pass();
    else if (voice !== null) howl.fade(howl.volume(voice) as number, volume(), EASE_MS, voice);
  } catch {
    // No sound is never a reason to stop a match.
  }
}

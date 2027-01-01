"use client";

import { Howl, Howler } from "howler";
import { getUserPreferences, setUserPreferences, subscribeUserPreferences } from "@/lib/preferences/userPreferences";
import { registerBgmStop } from "./audioControl";

// ─── Sound file paths (place MP3s in /public/sounds/) ────────────
export const SOUND_FILES = {
  draftSpin: "/sounds/draft/spin.mp3",
  draftLand: "/sounds/draft/land.mp3",
  draftSign: "/sounds/draft/sign.mp3",
  draftSignStar: "/sounds/draft/sign-star.mp3",
  draftRespin: "/sounds/draft/respin.mp3",
  draftHurry: "/sounds/draft/hurry.mp3",
  draftKickoff: "/sounds/draft/kickoff.mp3",
  draftFullTime: "/sounds/draft/full-time.mp3",
  draftGoal: "/sounds/draft/goal.mp3",
  draftConceded: "/sounds/draft/conceded.mp3",
  draftGlory: "/sounds/draft/glory.mp3",
  draftPerfect: "/sounds/draft/perfect.mp3",
  draftResult: "/sounds/draft/result.mp3",
  draftDefeat: "/sounds/draft/defeat.mp3",
  draftMatchWin: "/sounds/draft/match-win.mp3",
  draftCoins: "/sounds/draft/coins.mp3",
  whistle: "/sounds/whistle.mp3",
  kick: "/sounds/kick.mp3",
  pass: "/sounds/pass.mp3",
  correctRanked: "/sounds/correct_ranked.mp3",
  dailyCorrect: "/sounds/correct_answer.mp3",
  // Shared wrong-answer buzzer for daily challenges and ranked gameplay.
  wrongAnswer: "/sounds/wrong_answer.mp3",
  imposterReveal: "/sounds/imposter.wav",
  auctionClue: "/sounds/auction/mixkit-free/stat-player-select.mp3",
  auctionBid: "/sounds/auction/mixkit-free/bid-coins-handling.mp3",
  auctionFold: "/sounds/auction/mixkit-free/fold-paper-slide.mp3",
  auctionReveal: "/sounds/auction/mixkit-free/sold-service-bell.mp3",
  auctionWon: "/sounds/auction/mixkit-free/won-casino-bling.mp3",
  auctionGavel: "/sounds/auction/mixkit-free/sold-wood-hit.mp3",
  auctionCrowd: "/sounds/auction/elevenlabs/sold-crowd.mp3",
  auctionWarning: "/sounds/auction/mixkit-free/warning-racing-countdown.mp3",
  auctionFinished: "/sounds/auction/mixkit-free/finish-crowd-ovation.mp3",
  // Synthesised for Quizball (scratch generator, stdlib only); no third-party audio.
  codenamesOwnGoal: "/sounds/codenames/own-goal.mp3",
  // Winter pack opening, synthesised by scripts/generate-pack-sounds.py.
  packShake: "/sounds/packs/shake.mp3",
  packTear: "/sounds/packs/tear.mp3",
  packFlip1: "/sounds/packs/flip-1.mp3",
  packFlip2: "/sounds/packs/flip-2.mp3",
  packFlip3: "/sounds/packs/flip-3.mp3",
  packFlip4: "/sounds/packs/flip-4.mp3",
  packFlip5: "/sounds/packs/flip-5.mp3",
  packCascade: "/sounds/packs/cascade.mp3",
  packReveal: "/sounds/packs/reveal.mp3",
  // Freecroco games and Trivia Mines: ElevenLabs, by scripts/sounds/generate-freecroco-sounds.mjs.
  gameTap: "/sounds/freecroco/tap.mp3",
  gameTick: "/sounds/freecroco/tick.mp3",
  gameBank: "/sounds/freecroco/bank.mp3",
  gameWin: "/sounds/freecroco/win.mp3",
  gameZero: "/sounds/freecroco/zero.mp3",
  minesSafe: "/sounds/freecroco/safe.mp3",
  minesScout: "/sounds/freecroco/scout.mp3",
  minesSpotted: "/sounds/freecroco/spotted.mp3",
  minesTackle: "/sounds/freecroco/tackle.mp3",
  playSwipe: "/sounds/freecroco/swipe.mp3",
  playRight: "/sounds/freecroco/right.mp3",
  playPop: "/sounds/freecroco/pop.mp3",
  playPin: "/sounds/freecroco/pin.mp3",
  playWrong: "/sounds/freecroco/wrong.mp3",
  playCount: "/sounds/freecroco/count.mp3",
  playPrint: "/sounds/freecroco/print.mp3",
  playPerfect: "/sounds/freecroco/perfect.mp3",
  playTimeup: "/sounds/freecroco/timeup.mp3",
  playStamp: "/sounds/freecroco/stamp.mp3",
  playReveal: "/sounds/freecroco/reveal.mp3",
  playFound: "/sounds/freecroco/found.mp3",
  playStation: "/sounds/freecroco/station.mp3",
  playBusted: "/sounds/freecroco/busted.mp3",
  playClimb: "/sounds/freecroco/climb.mp3",
  playGoal: "/sounds/freecroco/goal.mp3",
  playOpen: "/sounds/freecroco/open.mp3",
  playDribble: "/sounds/freecroco/dribble.mp3",
  playLock: "/sounds/freecroco/lock.mp3",
  // Bundle openings: ElevenLabs, by scripts/sounds/generate-store-opening-sounds.mjs.
  openingCrowdRoar: "/sounds/opening/crowd-roar.mp3",
  openingRush: "/sounds/opening/rush.mp3",
  openingImpact: "/sounds/opening/impact.mp3",
  openingPackShake: "/sounds/opening/pack-shake.mp3",
  openingPackRip: "/sounds/opening/pack-rip.mp3",
  openingCardsBurst: "/sounds/opening/cards-burst.mp3",
  openingCardFlip: "/sounds/opening/card-flip.mp3",
  openingDrumroll: "/sounds/opening/drumroll.mp3",
  openingStar: "/sounds/opening/star.mp3",
  openingCoins: "/sounds/opening/coins.mp3",
  openingFinale: "/sounds/opening/finale.mp3",
  // The crowd of the Auction's matches: ElevenLabs, by scripts/sounds/generate-auction-crowd-sounds.mjs.
  crowdBuild: "/sounds/auction/crowd/build.mp3",
  crowdGroan: "/sounds/auction/crowd/groan.mp3",
  crowdPenalty: "/sounds/auction/crowd/penalty.mp3",
  // Kickoff's match: ElevenLabs, by scripts/sounds/generate-kickoff-sounds.mjs.
  kickoffRivalIn: "/sounds/kickoff/rival-in.m4a",
  kickoffTick: "/sounds/kickoff/tick.m4a",
  kickoffBan: "/sounds/kickoff/ban.m4a",
  kickoffLock: "/sounds/kickoff/lock.m4a",
  kickoffCoinFlip: "/sounds/kickoff/coin-flip.m4a",
  kickoffCoinLand: "/sounds/kickoff/coin-land.m4a",
  kickoffGoal: "/sounds/kickoff/goal.m4a",
  kickoffConceded: "/sounds/kickoff/conceded.m4a",
  kickoffSave: "/sounds/kickoff/save.m4a",
  kickoffMiss: "/sounds/kickoff/miss.m4a",
  kickoffTackle: "/sounds/kickoff/tackle.m4a",
} as const;

/** The one soundtrack of every match, in every game (owner, 2026-12-22), and the music of the search for a rival. */
const BGM_FILES = {
  // "Football Quiz Anthem" (made in ElevenLabs for QuizBall, December 2026). A track is downloaded and unpacked in
  // memory whole before it plays: keep these files small.
  match: "/sounds/football-quiz-anthem-lite.m4a",
  search: "/sounds/quizball-search-loop.m4a",
} as const;

export type SoundName = keyof typeof SOUND_FILES;
export type BgmName = keyof typeof BGM_FILES;

// ─── Volume defaults ─────────────────────────────────────────────
export const GAME_SOUND_VOLUME = {
  sfx: 0.3,
  // The soundtrack is mastered ~4.5 dB louder than the search loop, so it is played quieter to sit at the same level.
  matchBgm: 0.015,
  searchBgm: 0.025,
} as const;
const MUTE_STORAGE_KEY = 'quizball_audio_muted';
const MUTE_CHANGED_EVENT = 'quizball:audio-muted-changed';

// ─── Howl instances (lazy-loaded) ────────────────────────────────
const sounds: Partial<Record<SoundName, Howl>> = {};

// Per-sound volume overrides (default is GAME_SOUND_VOLUME.sfx).
const SOUND_VOLUME: Partial<Record<SoundName, number>> = {
  correctRanked: 0.45,
  dailyCorrect: 0.55,
  wrongAnswer: 0.5,
  imposterReveal: 0.7,
  auctionClue: 0.3,
  auctionBid: 0.34,
  auctionFold: 0.32,
  auctionReveal: 0.34,
  auctionWon: 0.3,
  auctionGavel: 0.5,
  auctionCrowd: 0.3,
  auctionWarning: 0.28,
  auctionFinished: 0.22,
  codenamesOwnGoal: 0.6,
  packShake: 0.42,
  packTear: 0.4,
  packFlip1: 0.38,
  packFlip2: 0.38,
  packFlip3: 0.38,
  packFlip4: 0.38,
  packFlip5: 0.38,
  packCascade: 0.36,
  packReveal: 0.42,
  gameTap: 0.35,
  gameTick: 0.4,
  gameBank: 0.5,
  gameWin: 0.42,
  gameZero: 0.4,
  minesSafe: 0.5,
  minesScout: 0.35,
  minesSpotted: 0.5,
  minesTackle: 0.55,
  playSwipe: 0.34,
  playPop: 0.14,
  playPin: 0.48,
  playCount: 0.35,
  playRight: 0.22,
  playWrong: 0.32,
  playPerfect: 0.4,
  playOpen: 0.46,
  playDribble: 0.9,
  playTimeup: 0.45,
  playPrint: 0.26,
  playStamp: 0.55,
  playReveal: 0.42,
  playFound: 0.6,
  playStation: 0.24,
  playBusted: 0.42,
  playClimb: 0.22,
  playGoal: 0.34,
  playLock: 0.6,
  openingCrowdRoar: 0.42,
  openingRush: 0.42,
  openingImpact: 0.32,
  openingPackShake: 0.6,
  openingPackRip: 0.65,
  openingCardsBurst: 0.8,
  openingCardFlip: 0.8,
  openingDrumroll: 0.45,
  openingStar: 0.55,
  openingCoins: 0.7,
  openingFinale: 0.42,
  crowdBuild: 0.2,
  crowdGroan: 0.3,
  crowdPenalty: 0.3,
  kickoffRivalIn: 0.5,
  kickoffTick: 0.4,
  kickoffBan: 0.55,
  kickoffLock: 0.5,
  kickoffCoinFlip: 0.4,
  kickoffCoinLand: 0.55,
  kickoffGoal: 0.5,
  kickoffConceded: 0.4,
  kickoffSave: 0.5,
  kickoffMiss: 0.4,
  kickoffTackle: 0.45,
};

function getSound(name: SoundName): Howl {
  if (!sounds[name]) {
    sounds[name] = new Howl({
      src: [SOUND_FILES[name]],
      volume: SOUND_VOLUME[name] ?? GAME_SOUND_VOLUME.sfx,
      preload: true,
      onloaderror: () => { delete sounds[name]; },
      ...(SOUND_FILES[name].endsWith(".wav") ? { html5: true } : {}),
    });
  }
  return sounds[name]!;
}

// ─── Public API ──────────────────────────────────────────────────

/** Whether an effect may sound this moment. One asked for on a page still locked is dropped: later it would mean nothing. */
export const canPlayEffect = () => areEffectsOn() && !isDocumentHidden() && isAudioAwake();

/** Play a one-shot sound effect; `rate` 1.1 is a little higher and faster. */
export function playSfx(name: SoundName, { rate = 1 }: { rate?: number } = {}) {
  try {
    if (!canPlayEffect()) return;
    const sound = getSound(name);
    const id = sound.play();
    if (rate !== 1) sound.rate(rate, id);
  } catch {
    // Silently fail — sound files might not exist yet
  }
}

/** Cuts a long effect short. */
export function stopSfx(name: SoundName) {
  sounds[name]?.stop();
}

/** Ends an effect that is still sounding, gently: the crowd's rise when the shot has been taken. */
export function fadeOutSfx(name: SoundName, fadeMs = 250) {
  try {
    const sound = sounds[name];
    if (!sound?.playing()) return;
    const volume = SOUND_VOLUME[name] ?? GAME_SOUND_VOLUME.sfx;
    sound.fade(volume, 0, fadeMs);
    window.setTimeout(() => { sound.stop(); sound.volume(volume); }, fadeMs + 20);
  } catch {
    // Same as playSfx.
  }
}

/** Set master volume (0-1) */
export function setMasterVolume(vol: number) {
  Howler.volume(vol);
}

// ─── What the player allows ──────────────────────────────────────
// Three switches, kept across games and visits: mute (everything), and the music and effects settings. They are obeyed
// here and nowhere else, so no game can forget them: a sound that is off is neither played nor downloaded.

let _muted = false;
let settingsLoaded = false;

/** Whether background music may play now. */
export function isMusicOn(): boolean {
  loadAudioSettings();
  return !_muted && getUserPreferences().musicEnabled;
}

/** Whether sound effects may play now. */
export function areEffectsOn(): boolean {
  loadAudioSettings();
  return !_muted && getUserPreferences().soundEnabled;
}

/** Mute or unmute everything. The music and effects settings stay as the player left them. */
export function setMuted(muted: boolean) {
  loadAudioSettings();
  _muted = muted;
  persistMutePreference(muted);
  Howler.mute(muted);
  settingsChanged();
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(MUTE_CHANGED_EVENT));
}

/** Nothing can be heard: muted, or music and effects both switched off. */
export function isMuted(): boolean {
  return !isMusicOn() && !areEffectsOn();
}

/** One button for all sound. Coming back from "both switched off" switches both on, or the button would do nothing. */
export function toggleMute(): boolean {
  if (!isMuted()) setMuted(true);
  else {
    const { musicEnabled, soundEnabled } = getUserPreferences();
    if (!musicEnabled && !soundEnabled) setUserPreferences({ musicEnabled: true, soundEnabled: true });
    setMuted(false);
  }
  return isMuted();
}

/** Music or effects alone. Switching one on while muted ends the mute without bringing the other back. */
export function setAudioChannel(channel: 'music' | 'effects', on: boolean) {
  loadAudioSettings();
  const key = channel === 'music' ? 'musicEnabled' : 'soundEnabled';
  if (on && _muted) {
    setUserPreferences({ musicEnabled: channel === 'music', soundEnabled: channel === 'effects' });
    setMuted(false);
    return;
  }
  setUserPreferences({ [key]: on });
}

/** Told whenever something above may have changed, in this tab or another. */
export function subscribeMuted(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  loadAudioSettings();
  window.addEventListener(MUTE_CHANGED_EVENT, listener);
  const stop = subscribeUserPreferences(listener);
  return () => {
    window.removeEventListener(MUTE_CHANGED_EVENT, listener);
    stop();
  };
}

function settingsChanged(): void {
  syncBgm();
  if (!areEffectsOn()) Object.values(sounds).forEach((sound) => sound?.stop());
}

function loadAudioSettings(): void {
  if (settingsLoaded || typeof window === 'undefined') return;
  settingsLoaded = true;
  _muted = readStoredMutePreference() ?? false;
  Howler.mute(_muted);
  subscribeUserPreferences(settingsChanged);
  window.addEventListener('storage', (event) => {
    if (event.key !== MUTE_STORAGE_KEY) return;
    _muted = readStoredMutePreference() ?? false;
    Howler.mute(_muted);
    settingsChanged();
    window.dispatchEvent(new Event(MUTE_CHANGED_EVENT));
  });
  // Silent in the background, and on from the same place when the player is back.
  document.addEventListener('visibilitychange', syncBgm);
  window.addEventListener('pagehide', () => pauseBgm(current));
  window.addEventListener('pageshow', syncBgm);
}

/** Load these sounds now so their first play starts on time. */
export function preloadSfx(...names: SoundName[]) {
  if (!areEffectsOn()) return;
  try {
    names.forEach(getSound);
  } catch {
    // Same as playSfx: a missing file must not break the game.
  }
}

/** Preload all sounds (call on game start) */
export function preloadAll() {
  if (!areEffectsOn()) return;
  // Football Draft, Kickoff, the pack and bundle openings, the Auction's crowd and Freecroco load their own clips, so other screens do not download them.
  (Object.keys(SOUND_FILES) as SoundName[]).filter((name) => !/^(draft|pack|opening|crowd|kickoff)/.test(name) && !SOUND_FILES[name].startsWith("/sounds/freecroco/")).forEach(getSound);
}

// ─── Background music (looping) ──────────────────────────────────

interface Track {
  name: BgmName;
  howl: Howl;
  /** Howler's number for the one playback of this track: it is paused and resumed, never started twice. */
  playback: number | null;
  sounding: boolean;
  /** When a screen last let go of the music; null while one wants it. */
  stoppedAt: number | null;
  fade: number | undefined;
}

/**
 * The song goes on where it was: between screens, after a mute, and for someone who comes back to a match. It begins
 * again only after this long away, or when other music (a search) played in between.
 */
const FORGET_AFTER_MS = 10 * 60_000;

const tracks: Partial<Record<BgmName, Track>> = {};
/** The track a screen asked for, whether or not the player hears it. */
let current: BgmName | null = null;

/**
 * Browsers keep audio locked until the first tap. Nothing is started before that: a playback queued on a locked page
 * could no longer be stopped. Howler wakes the audio up on the tap and tells every sound ('resume').
 */
interface HowlerAudio { ctx?: AudioContext | null; state?: string; _autoResume?: () => void }
function isAudioAwake(): boolean {
  const audio = Howler as unknown as HowlerAudio;
  if (!audio.ctx || (audio.ctx.state === 'running' && audio.state === 'running')) return true;
  audio._autoResume?.();
  return false;
}

function trackOf(name: BgmName): Track {
  const known = tracks[name];
  if (known) return known;
  const howl = new Howl({
    src: [BGM_FILES[name]],
    volume: volumeOf(name),
    loop: true,
    preload: true,
    format: ['m4a'],
    // Nothing is played before it is here, so a change of mind meanwhile leaves nothing behind.
    onload: () => syncBgm(),
    // Not here after all (the connection dropped): the next screen or setting that asks downloads it again.
    onloaderror: () => { delete tracks[name]; },
    // Refused by the browser: again at the next tap.
    onplayerror: () => {
      track.sounding = false;
      track.playback = null;
      window.addEventListener('pointerdown', syncBgm, { once: true });
    },
  });
  const track: Track = { name, howl, playback: null, sounding: false, stoppedAt: null, fade: undefined };
  howl.on('resume' as 'play', () => syncBgm());
  tracks[name] = track;
  return track;
}

const volumeOf = (name: BgmName) => (name === 'search' ? GAME_SOUND_VOLUME.searchBgm : GAME_SOUND_VOLUME.matchBgm);

function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

/** Ends a fade that is taking a track away, at once. */
function cutFade(track: Track): void {
  if (track.fade === undefined) return;
  window.clearTimeout(track.fade);
  track.fade = undefined;
  if (track.playback === null) return;
  track.howl.pause(track.playback);
  track.howl.volume(volumeOf(track.name), track.playback);
}

function pauseBgm(name: BgmName | null, fadeMs = 0): void {
  const track = name ? tracks[name] : undefined;
  if (!track) return;
  cutFade(track);
  if (!track.sounding || track.playback === null) return;
  const id = track.playback;
  track.sounding = false;
  if (fadeMs <= 0) { track.howl.pause(id); return; }
  track.howl.fade(volumeOf(track.name), 0, fadeMs, id);
  track.fade = window.setTimeout(() => cutFade(track), fadeMs);
}

/** Makes what is heard match what the screen asked for and what the player allows. */
function syncBgm(): void {
  try {
    if (!current) return;
    if (!isMusicOn() || isDocumentHidden()) { pauseBgm(current); return; }
    const track = trackOf(current);
    if (track.sounding || track.howl.state() !== 'loaded' || !isAudioAwake()) return;
    // One music at a time: what is still fading out gives way.
    Object.values(tracks).forEach((other) => { if (other && other !== track) rewind(other); });
    cutFade(track);
    track.sounding = true;
    const id = track.playback === null ? track.howl.play() : track.howl.play(track.playback);
    if (!track.sounding) return; // refused on the spot
    track.playback = id;
  } catch {
    // Keep audio best-effort. Missing/blocked audio should never break UI.
  }
}

/** Prepare a background track without starting playback. */
export function preloadBgm(name: BgmName) {
  try {
    if (isMusicOn()) trackOf(name);
  } catch {
    // Best-effort, as above.
  }
}

/** The next time this track plays it begins at its beginning. */
function rewind(track: Track): void {
  cutFade(track);
  if (track.playback !== null) track.howl.stop(track.playback);
  track.playback = null;
  track.sounding = false;
}

/** The screen wants this track. Asking again for the one already on changes nothing: the song goes on. */
export function playBgm(asked: BgmName | 'kickoff') {
  // 'kickoff': the soundtrack's name in the frozen pre-Season 3 Kick Off.
  const name = asked === 'kickoff' ? 'match' : asked;
  loadAudioSettings();
  if (current !== name) {
    if (current) stopBgm(0);
    const known = tracks[name];
    if (known && known.stoppedAt !== null && Date.now() - known.stoppedAt > FORGET_AFTER_MS) rewind(known);
    current = name;
  }
  if (tracks[name]) tracks[name]!.stoppedAt = null;
  syncBgm();
}

/** The screen no longer wants music. Optionally fade out over `fadeMs` first. */
export function stopBgm(fadeMs = 0) {
  if (!current) return;
  const track = tracks[current];
  if (track) track.stoppedAt = Date.now();
  pauseBgm(current, fadeMs);
  current = null;
}

/** Unload all sounds (cleanup) */
export function unloadAll() {
  stopBgm(0);
  Object.values(sounds).forEach((sound) => sound?.unload());
  Object.keys(sounds).forEach((name) => delete sounds[name as SoundName]);
  Object.values(tracks).forEach((track) => track?.howl.unload());
  Object.keys(tracks).forEach((name) => delete tracks[name as BgmName]);
}

function readStoredMutePreference(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MUTE_STORAGE_KEY);
    return raw === null ? null : raw === 'true';
  } catch {
    return null;
  }
}

function persistMutePreference(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
  } catch {
    // Storage can be unavailable in private browsing; audio still works in memory.
  }
}

registerBgmStop(stopBgm);

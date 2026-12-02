"use client";

import { Howl } from "howler";

// Global mute is Howler's (gameSounds.toggleMute), so these Howls follow the player's sound setting.
const SFX = {
  roll: { src: "/sounds/tablero/roll.mp3", volume: 0.5 },
  step: { src: "/sounds/tablero/step.mp3", volume: 0.35 },
  card: { src: "/sounds/tablero/card.mp3", volume: 0.5 },
  sign: { src: "/sounds/tablero/sign.mp3", volume: 0.5 },
  coinsIn: { src: "/sounds/tablero/coins-in.mp3", volume: 0.45 },
  coinsOut: { src: "/sounds/tablero/coins-out.mp3", volume: 0.4 },
  correct: { src: "/sounds/tablero/correct.mp3", volume: 0.3 },
  wrong: { src: "/sounds/tablero/wrong.mp3", volume: 0.3 },
  lap: { src: "/sounds/tablero/lap.mp3", volume: 0.35 },
  luck: { src: "/sounds/tablero/luck.mp3", volume: 0.35 },
  injury: { src: "/sounds/tablero/injury.mp3", volume: 0.35 },
  redCard: { src: "/sounds/tablero/red-card.mp3", volume: 0.3 },
  trophy: { src: "/sounds/tablero/trophy.mp3", volume: 0.45 },
  win: { src: "/sounds/tablero/win.mp3", volume: 0.45 },
  yourTurn: { src: "/sounds/tablero/your-turn.mp3", volume: 0.35 },
  tick: { src: "/sounds/tablero/tick.mp3", volume: 0.3 },
  duel: { src: "/sounds/tablero/duel.mp3", volume: 0.4 },
} as const;

export type BoardSfx = keyof typeof SFX;

const MUSIC = {
  calm: { src: "/sounds/tablero/music/board-loop.mp3", volume: 0.22 },
  tense: { src: "/sounds/tablero/music/board-tense.mp3", volume: 0.22 },
} as const;

export type BoardMusic = keyof typeof MUSIC;

const sfx: Partial<Record<BoardSfx, Howl>> = {};
const music: Partial<Record<BoardMusic, Howl>> = {};
let playing: BoardMusic | null = null;
let musicOn = true;
let sfxOn = true;

/** Big moments (a trophy, the win) dip the music so the sting is heard, then bring it back. */
const DUCK: Partial<Record<BoardSfx, number>> = { trophy: 2600, win: 3500 };

let restore: number | undefined;
function duckMusic(ms: number) {
  const track = playing ? music[playing] : null;
  if (!track || !musicOn) return;
  const full = MUSIC[playing!].volume;
  track.fade(track.volume(), full * 0.25, 200);
  // A second sting before the music came back pushes the return to after the last one.
  window.clearTimeout(restore);
  restore = window.setTimeout(() => track.fade(track.volume(), full, 600), ms);
}

export function playBoardSfx(name: BoardSfx) {
  if (!sfxOn || typeof window === "undefined") return;
  try {
    const def = SFX[name];
    sfx[name] ??= new Howl({ src: [def.src], volume: def.volume });
    sfx[name]!.play();
    if (DUCK[name]) duckMusic(DUCK[name]!);
  } catch {
    // Audio is best-effort; a blocked or missing file never breaks the board.
  }
}

export function preloadBoardSfx() {
  if (typeof window === "undefined") return;
  for (const name of Object.keys(SFX) as BoardSfx[]) sfx[name] ??= new Howl({ src: [SFX[name].src], volume: SFX[name].volume });
}

export function playBoardMusic(name: BoardMusic) {
  if (typeof window === "undefined" || playing === name) return;
  try {
    const prev = playing ? music[playing] : null;
    playing = name;
    if (prev) prev.fade(prev.volume(), 0, 800).once("fade", () => prev.stop());
    if (!musicOn) return;
    music[name] ??= new Howl({ src: [MUSIC[name].src], volume: MUSIC[name].volume, loop: true, html5: true });
    const track = music[name]!;
    track.volume(0);
    track.play();
    track.fade(0, MUSIC[name].volume, 1200);
  } catch {
    // best-effort, as above
  }
}

export function stopBoardMusic() {
  const track = playing ? music[playing] : null;
  playing = null;
  track?.fade(track.volume(), 0, 600).once("fade", () => track.stop());
}

export function setBoardMusicOn(on: boolean) {
  musicOn = on;
  const name = playing;
  if (!name) return;
  if (!on) music[name]?.pause();
  else {
    playing = null;
    playBoardMusic(name);
  }
}

export function setBoardSfxOn(on: boolean) {
  sfxOn = on;
}

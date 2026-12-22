"use client";

import { Howl } from "howler";
import { areEffectsOn, canPlayEffect, subscribeMuted } from "@/lib/sounds/gameSounds";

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

const sfx: Partial<Record<BoardSfx, Howl>> = {};
const howlFor = (name: BoardSfx) => (sfx[name] ??= new Howl({ src: [SFX[name].src], volume: SFX[name].volume, onloaderror: () => { delete sfx[name]; } }));

export function playBoardSfx(name: BoardSfx) {
  if (typeof window === "undefined" || !canPlayEffect()) return;
  try {
    howlFor(name).play();
  } catch {
    // Audio is best-effort; a blocked or missing file never breaks the board.
  }
}

export function preloadBoardSfx() {
  if (typeof window === "undefined" || !areEffectsOn()) return;
  (Object.keys(SFX) as BoardSfx[]).forEach(howlFor);
}

// Switched off: also what is playing now, or was asked for and is still downloading.
if (typeof window !== "undefined") subscribeMuted(() => { if (!areEffectsOn()) Object.values(sfx).forEach((howl) => howl?.stop()); });

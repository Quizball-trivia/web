import { Howler } from "howler";
import { canPlayEffect } from "@/lib/sounds/gameSounds";

/** One click of the wheel's pointer, made here: a file could not follow the wheel as it slows down. `speed`: 0 to 1. */
export function wheelTick(speed: number): void {
  const ctx = Howler.ctx as AudioContext | undefined;
  if (!ctx || !canPlayEffect()) return;
  const at = ctx.currentTime;
  const tone = ctx.createOscillator();
  const gain = ctx.createGain();
  tone.type = "triangle";
  tone.frequency.setValueAtTime(900 + 900 * speed, at);
  tone.frequency.exponentialRampToValueAtTime(260, at + 0.035);
  gain.gain.setValueAtTime(0.1 + 0.08 * (1 - speed), at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
  tone.connect(gain).connect(ctx.destination);
  tone.start(at);
  tone.stop(at + 0.06);
}

import { useLayoutEffect } from "react";
import { SIDE_COLOR } from "@/features/zone-match/zoneMatch3d.layout";

/**
 * Freecroco's colours (freecroco.com and its logo) in the names Quizball's own screens use, so the ones a Freecroco
 * player also sees (Kick Off, the dialogs) come out in them. The paper games' own palette is PAPER in PlayFrame.
 */
const LOOK: Record<string, string> = {
  "--color-ground": "#00141e",
  "--color-surface": "#00222f",
  "--color-raised": "#073648",
  "--color-line": "#1a4d5e",
  "--color-cream": "#f4fbf7",
  "--color-white": "#f4fbf7",
  "--color-black": "#00141e",
  "--color-mist": "#a5c4bb",
  "--color-action": "#fbae34",
  "--color-action-press": "#e0962a",
  "--color-play-ink": "#00141e",
  "--color-win": "#27b654",
  "--color-loss": "#ff6f7b",
  "--color-friends": "#7d3fb5",
  "--color-info": "#c39bf5",
  "--color-tictactoe": "#d94a5a",
  "--color-kickoff": "#15af44",
  "--color-stage-ink": "#00141e",
  "--color-stage-panel": "#00222f",
  "--color-stage-muted": "#a5c4bb",
  "--color-play-panel": "#00222f",
  "--color-play-panel-hover": "#073648",
  "--color-play-muted": "#a5c4bb",
  "--color-play-divider": "#1a4d5e",
  // (Parts of hsl().)
  "--surface-page": "200 100% 5.9%",
  "--surface-page-alt": "200 100% 5.9%",
  "--surface-page-deep": "200 100% 5.9%",
  "--surface-darkest": "200 100% 5.9%",
  "--surface-card": "196.6 100% 9.2%",
  "--surface-card-deep": "196.6 100% 9.2%",
  "--surface-card-deeper": "196.6 100% 9.2%",
  "--surface-deep": "196.6 100% 9.2%",
  "--surface-card-tint": "196.6 82.3% 15.5%",
  "--surface-card-light": "196.6 82.3% 15.5%",
  "--brand-blue": "274.8 52.6% 37.3%",
  "--brand-blue-soft": "266.9 82.4% 78.6%",
  "--brand-blue-light": "266.9 82.4% 78.6%",
  "--brand-cyan": "266.9 82.4% 78.6%",
  "--brand-cyan-deep": "266.9 82.4% 78.6%",
  "--brand-green": "138.9 64.7% 43.3%",
  "--brand-green-light": "138.9 64.7% 43.3%",
  "--brand-green-bright": "138.9 64.7% 43.3%",
  "--brand-green-deep": "139.5 76.8% 30.4%",
  "--brand-orange": "36.8 96.1% 59.4%",
  "--brand-gold": "36.8 96.1% 59.4%",
  "--brand-yellow": "36.8 96.1% 59.4%",
  "--brand-yellow-soft": "36.8 96.1% 59.4%",
  "--brand-yellow-deep": "35.6 74.6% 52.2%",
};
/** On the pitch: you in their purple, the rival in red. */
const SIDES = { player: "#8d4bc9", opponent: "#e2505f" };

/** Pages wearing it now: one page's shell can mount before the last one's has gone. */
let wearers = 0;
const before = { ...SIDE_COLOR };

/** The whole document wears it while a Freecroco page is open (dialogs are drawn outside the page's own element). */
export function useFreecrocoLook(): void {
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    if (wearers++ === 0) {
      for (const [name, value] of Object.entries(LOOK)) style.setProperty(name, value);
      Object.assign(SIDE_COLOR, SIDES);
    }
    return () => {
      if (--wearers > 0) return;
      for (const name of Object.keys(LOOK)) style.removeProperty(name);
      Object.assign(SIDE_COLOR, before);
    };
  }, []);
}

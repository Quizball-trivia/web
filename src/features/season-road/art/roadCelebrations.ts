import type { Celebration, CelebrationFrame } from "@/features/zone-match/zoneMatch.celebrations";
import { ARMS_REST, celebratePose, idlePose, kneeSlidePose, mixArms, mixPose, runPose, type ArmPose, type FullBodyPose } from "@/features/zone-match/zoneMatch.fullBody";

/*
 * The Road's celebrations (new moves on the match rig, not store ones), each its own move: Floodlight Slide (L10) runs
 * and drops into a knee slide; Sky Scissor (L30) leaps with scissor kicks and a turn; Finisher's Lift (L50, Iconic) lifts
 * a cup overhead and jumps with it (the cup is drawn by RoadCelebrationFigure, confetti by the card around it).
 */

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
const frame = (body: FullBodyPose, extra: Partial<CelebrationFrame> = {}): CelebrationFrame => ({ body, lift: 0, tilt: 0, spin: 0, shift: 0, caption: null, ...extra });

function pumpingArms(phase: number): ArmPose {
  const k = Math.sin(phase * Math.PI * 2);
  return {
    L: { upper: -8 + 28 * k, fore: 115 + 30 * k, hand: 120 + 30 * k, shape: "fist" },
    R: { upper: 8 - 28 * k, fore: 115 - 30 * k, hand: 120 - 30 * k, shape: "fist" },
  };
}

export const RUN = 1.1;
export const INTO_SLIDE = 0.3;
const SLIDE = 1.0;

/** Out of the art's raised arms into running ones (the moving arms take over from the art without a jump). */
const runIn = (t: number) => mixArms(ARMS_REST, pumpingArms(t * 2.6), smooth(t / 0.15));

function runAndSlide(t: number): CelebrationFrame {
  if (t < RUN) return frame({ ...runPose(t * 2.6, 1), arms: runIn(t) }, { tilt: -4 });
  const slide = kneeSlidePose();
  // The arms go up into the art's own raised pose as he drops, and stay there through the slide.
  if (t < RUN + INTO_SLIDE) {
    const k = smooth((t - RUN) / INTO_SLIDE);
    return frame({ ...mixPose(runPose(RUN * 2.6, 1), slide, k), arms: mixArms(pumpingArms(RUN * 2.6), ARMS_REST, k) }, { tilt: -4 * (1 - (t - RUN) / INTO_SLIDE) });
  }
  return frame({ ...slide, arms: ARMS_REST }, { shift: 4 * smooth((t - RUN - INTO_SLIDE) / SLIDE) });
}

const SLIDE_END = RUN + INTO_SLIDE + SLIDE;

export const ROAD_CELEBRATION: Celebration = {
  id: "road-celebration",
  label: "Road run",
  about: "Run on the spot, then a knee slide with the arms up.",
  length: SLIDE_END + 0.5,
  frame(t) {
    if (t < SLIDE_END) return runAndSlide(t);
    return frame({ ...mixPose(kneeSlidePose(), idlePose(t), smooth((t - SLIDE_END) / 0.4)), arms: ARMS_REST }, { shift: 4 * (1 - smooth((t - SLIDE_END) / 0.4)) });
  },
};

const WIDE: ArmPose = {
  L: { upper: -100, fore: -108, hand: -112, shape: "open" },
  R: { upper: 100, fore: 108, hand: 112, shape: "open" },
};

const POINT_UP: ArmPose = {
  L: { upper: -40, fore: -60, hand: -64, shape: "fist" },
  R: { upper: 168, fore: 176, hand: 178, shape: "point" },
};
const LOW_OUT: ArmPose = {
  L: { upper: -30, fore: -20, hand: -24, shape: "open" },
  R: { upper: 30, fore: 20, hand: 24, shape: "open" },
};
export const SCISSOR = { run: 0.7, crouch: 0.22, air: 1.1 };

/** Sky Scissor (L30): a short run, a big leap with the legs scissoring and arms wide, a full turn, then one finger to the
 * sky. No knee slide (owner 12-01: every Road item distinct). */
export const ROAD_CELEBRATION_LIVE: Celebration = {
  id: "road-celebration-live",
  label: "Sky Scissor",
  about: "Run, leap with scissor kicks and a full turn, land pointing to the sky.",
  length: SCISSOR.run + SCISSOR.crouch + SCISSOR.air + 1.2,
  frame(t) {
    if (t < SCISSOR.run) return frame({ ...runPose(t * 2.6, 1), arms: runIn(t) }, { tilt: -4 });
    const c = t - SCISSOR.run;
    if (c < SCISSOR.crouch) {
      const k = smooth(c / SCISSOR.crouch);
      // Arms open down and out to wide (straight there, the left forearm would swing up across his face).
      const arms = mixArms(mixArms(pumpingArms(SCISSOR.run * 2.6), LOW_OUT, clamp01(k / 0.6)), WIDE, smooth((k - 0.3) / 0.7));
      return frame({ ...mixPose(runPose(SCISSOR.run * 2.6, 1), celebratePose(0), k), arms }, { tilt: -4 * (1 - k) });
    }
    const j = c - SCISSOR.crouch;
    if (j < SCISSOR.air) {
      const k = j / SCISSOR.air;
      const air = Math.sin(Math.PI * k);
      // Off both boots into the scissor stride.
      const legs = mixPose(celebratePose(0), runPose(k * 3.2, 1), smooth(j / 0.12));
      return frame({ ...legs, arms: WIDE }, { lift: 52 * air, spin: 360 * smooth(clamp01((k - 0.1) / 0.8)) });
    }
    const land = j - SCISSOR.air;
    const L = this.length;
    const arms = mixArms(mixArms(WIDE, POINT_UP, smooth(land / 0.28)), ARMS_REST, smooth((t - (L - 0.35)) / 0.35));
    // Out of the scissor stride onto both boots as he lands.
    const touchdown = mixPose(runPose(3.2, 1), celebratePose(0.85), smooth(land / 0.14));
    return frame({ ...mixPose(touchdown, idlePose(t), smooth(land / 0.35)), arms }, { lift: 0 });
  },
};

const LIFT_ARMS: ArmPose = {
  L: { upper: -158, fore: -172, hand: -176, shape: "fist" },
  R: { upper: 158, fore: 172, hand: 176, shape: "fist" },
};
export const RAISE = 0.6;
const LIFT = 2.6;

/** Finisher's Lift (L50, Iconic): he raises the cup overhead and bounces with it, three times (no slide: unlike L10). */
export const ROAD_CELEBRATION_ICONIC: Celebration = {
  id: "road-finisher-celebration",
  label: "Finisher's Lift",
  about: "Raise the cup overhead and jump with it, three times.",
  length: RAISE + LIFT + 0.4,
  frame(t) {
    if (t < RAISE) return frame({ ...idlePose(t), arms: mixArms(ARMS_REST, LIFT_ARMS, smooth(t / 0.25)) });
    const u = t - RAISE;
    if (u < LIFT) {
      const jumps = 0.85 * 3;
      const inJumps = u < jumps;
      const air = inJumps ? Math.sin(Math.PI * clamp01(((u % 0.85) / 0.85 - 0.25) / 0.55)) : 0;
      return frame({ ...(inJumps ? celebratePose(u) : idlePose(t)), arms: LIFT_ARMS }, { lift: 18 * air });
    }
    // Back down into the art's own arms before it takes over.
    const down = smooth((u - LIFT) / 0.35);
    return frame({ ...idlePose(t), arms: mixArms(LIFT_ARMS, ARMS_REST, down) });
  },
};

/** When the Finisher's cup is up (seconds into the move). */
export const LIFT_WINDOW = [0.25, RAISE + LIFT] as const;

/** The Road's moves on the match rig, by the item id the server equips: Quiz Match plays them as goal celebrations. */
export const ROAD_MATCH_CELEBRATIONS: readonly Celebration[] = [ROAD_CELEBRATION, ROAD_CELEBRATION_LIVE, ROAD_CELEBRATION_ICONIC];

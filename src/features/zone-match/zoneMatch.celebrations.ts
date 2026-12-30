/**
 * Ten goal celebrations after famous ones, with moving arms and hands (AvatarFullBody `movingArms`): legs, arms, the
 * whole figure's lift / tilt / spin, and a caption. Each starts and ends on the art's own raised arms (ARMS_REST), so
 * it can begin and finish anywhere. Pure — no React.
 *
 * (The labels name the players they're after for the dev lab; anything shipped would get neutral names.)
 */

import {
  ANKLE_Y,
  ARMS_REST,
  FOOT,
  GROUND_Y,
  STAND,
  celebratePose,
  crouchPose,
  footAt,
  idlePose,
  kneeSlidePose,
  mixArms,
  mixPose,
  reachArm,
  runPose,
  type ArmPose,
  type ArmSegments,
  type FullBodyPose,
  type HandShape,
} from './zoneMatch.fullBody';
import { DARK_ART_SOLOS } from './dark-arts/solo';
import { starCelebrations } from '@/features/star-packs/celebrations';
import { ROAD_MATCH_CELEBRATIONS } from '@/features/season-road/art/roadCelebrations';

export interface CelebrationFrame {
  body: FullBodyPose;
  /** % of the figure's height. */
  lift: number;
  tilt: number;
  /** Turn about the vertical (degrees): a spin. */
  spin: number;
  /** Travel (% of the figure's width). */
  shift: number;
  caption: { text: string; opacity: number; scale: number } | null;
}

export interface Celebration {
  id: string;
  label: string;
  about: string;
  length: number;
  frame: (t: number) => CelebrationFrame;
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
const bell = (t: number, t0: number, t1: number) => Math.sin(Math.PI * clamp01((t - t0) / (t1 - t0))) ** 2;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The same arm on both sides (mirrored). */
const both = (upper: number, fore: number, hand: number, shape: HandShape): ArmPose => ({
  L: { upper: -upper, fore: -fore, hand: -hand, shape },
  R: { upper, fore, hand, shape },
});

/** In from the art's raised arms over the first `inS`, back to them over the last `outS`. */
function withArms(t: number, length: number, arms: ArmPose, inS = 0.3, outS = 0.35): ArmPose {
  const k = Math.min(smooth(t / inS), smooth((length - t) / outS));
  return mixArms(ARMS_REST, arms, k);
}
const frame = (body: FullBodyPose, extra: Partial<CelebrationFrame> = {}): CelebrationFrame => ({ body, lift: 0, tilt: 0, spin: 0, shift: 0, caption: null, ...extra });
/** Legs into `pose` from the idle and back. */
const legs = (t: number, length: number, pose: FullBodyPose) => mixPose(idlePose(t), pose, Math.min(smooth(t / 0.25), smooth((length - t) / 0.3)));

/** Running arms: bent at the elbow, swinging opposite to each other. */
function runningArms(phase: number): ArmPose {
  const s = Math.sin(phase * Math.PI * 2);
  return {
    L: { upper: -8 + 28 * s, fore: 115 + 30 * s, hand: 120 + 30 * s, shape: 'fist' },
    R: { upper: 8 - 28 * s, fore: 115 - 30 * s, hand: 120 - 30 * s, shape: 'fist' },
  };
}

/* ── 1. SIU: run, jump and spin, land wide, arms thrown down ──────────── */

const siu: Celebration = {
  id: 'siu',
  label: 'SIU (Ronaldo)',
  about: 'A run, a leap with a full spin, landing wide with the arms thrown down and out: “Siuuu!”',
  length: 3.4,
  frame(t) {
    const L = this.length;
    const jump = { take: 0.7, land: 1.35 };
    const wide: FullBodyPose = { ...STAND, hipL: -20, kneeL: 34, ankleL: 14, hipR: 20, kneeR: 34, ankleR: -14, bodyY: 26, lean: -6 };
    const air = Math.sin(Math.PI * clamp01((t - jump.take) / (jump.land - jump.take)));
    let body: FullBodyPose;
    let arms: ArmPose;
    if (t < jump.take) {
      body = runPose(t * 2.6, 1);
      arms = runningArms(t * 2.6);
    } else if (t < jump.land) {
      // Off the running stride into the tuck, and the legs straighten again to meet the grass.
      const tuck = mixPose(mixPose(celebratePose(0.5), STAND, 0.2), STAND, smooth((t - (jump.land - 0.22)) / 0.22));
      body = mixPose(runPose(jump.take * 2.6, 1), tuck, smooth((t - jump.take) / 0.14));
      arms = mixArms(runningArms(jump.take * 2.6), both(150, 165, 172, 'open'), smooth((t - jump.take) / 0.2));
    } else {
      body = mixPose(STAND, wide, smooth((t - jump.land) / 0.12));
      // The arms come down hard and out.
      arms = mixArms(both(150, 165, 172, 'open'), both(42, 36, 30, 'open'), smooth((t - jump.land) / 0.14));
    }
    const shout = bell(t, jump.land, L - 0.3);
    return frame(
      { ...mixPose(body, idlePose(t), smooth((t - (L - 0.35)) / 0.35)), arms: withArms(t, L, arms, 0.15) },
      {
        lift: 26 * air - 1.5 * bell(t, jump.land, jump.land + 0.25),
        spin: 360 * smooth((t - jump.take) / (jump.land - jump.take)),
        shift: t < jump.take ? lerp(-40, 0, t / jump.take) : 0,
        caption: t > jump.land ? { text: 'SIUUU!', opacity: Math.min(1, shout * 2), scale: 0.7 + 0.4 * smooth((t - jump.land) / 0.15) } : null,
      },
    );
  },
};

/* ── 2. Shaka (Ronaldinho): a happy bounce, both hands shaking the shaka ─ */

const shaka: Celebration = {
  id: 'shaka',
  label: 'Shaka (Ronaldinho)',
  about: "A bouncing little dance with the avatar's own hang-loose hands up by the shoulders, shaken by a shimmy.",
  length: 3,
  frame(t) {
    const L = this.length;
    const bounce = Math.abs(Math.sin(t * 7));
    const shimmy = Math.sin(t * 17) * Math.min(smooth(t / 0.3), smooth((L - t) / 0.3));
    // Both hands up by the head, out to the sides, giving the shaka (HandShapeArt 'shaka') and shaken at the wrist.
    const shake = 16 * Math.sin(t * 17);
    const arms: ArmPose = {
      L: reachArm('L', 22, 236 + 6 * bounce, 180 + shake, 'shaka'),
      R: reachArm('R', 473, 236 + 6 * bounce, -180 - shake, 'shaka'),
    };
    const body = legs(t, L, { ...STAND, kneeL: STAND.kneeL + 16 * bounce, kneeR: STAND.kneeR + 16 * bounce, bodyY: STAND.bodyY + 12 * bounce, bodyX: 8 * Math.sin(t * 3.5) + 5 * shimmy, lean: 3 * Math.sin(t * 3.5) + 4 * shimmy });
    return frame({ ...body, arms: withArms(t, L, arms, 0.2) }, { lift: 2 * bounce });
  },
};

/* ── 3. Samba (Neymar): quick samba steps, hips and arms swinging ────── */

const samba: Celebration = {
  id: 'samba',
  label: 'Samba (Neymar)',
  about: 'Quick samba steps on the spot: knees up in turn, the hips swaying, the arms swinging side to side.',
  length: 3.2,
  frame(t) {
    const L = this.length;
    const step = t * 8;
    const upR = Math.max(0, Math.sin(step));
    const upL = Math.max(0, -Math.sin(step));
    const sway = Math.sin(t * 4);
    const body = legs(t, L, {
      ...STAND,
      hipR: STAND.hipR + 28 * upR,
      kneeR: STAND.kneeR + 52 * upR,
      ankleR: STAND.ankleR + 24 * upR,
      hipL: STAND.hipL + 28 * upL,
      kneeL: STAND.kneeL + 52 * upL,
      ankleL: STAND.ankleL + 24 * upL,
      bodyX: 14 * sway,
      bodyY: STAND.bodyY + 6,
      lean: 5 * sway,
    });
    const arms: ArmPose = {
      L: { upper: -22 + 14 * sway, fore: 80 + 45 * sway, hand: 90 + 50 * sway, shape: 'open' },
      R: { upper: 22 + 14 * sway, fore: -80 + 45 * sway, hand: -90 + 50 * sway, shape: 'open' },
    };
    return frame({ ...body, arms: withArms(t, L, arms) });
  },
};

/* ── 4. To the sky (Messi): both index fingers pointed up, looking up ─── */

const sky: Celebration = {
  id: 'sky',
  label: 'To the sky (Messi)',
  about: 'A few slow steps, then both arms straight up, index fingers pointing at the sky, head back.',
  length: 3.2,
  frame(t) {
    const L = this.length;
    const walking = t < 0.9;
    const body = mixPose(runPose(Math.min(t, 0.9) * 1.6, 0.05), legs(t, L, { ...STAND, lean: -9 }), smooth((t - 0.8) / 0.25));
    const reach = smooth((t - 0.8) / 0.35);
    const pump = 6 * Math.sin((t - 1.2) * 5) * bell(t, 1.2, L - 0.5);
    const up = both(165 - pump, 172 - pump, 179, 'point');
    const arms = mixArms(both(12, 8, 6, 'relaxed'), up, reach);
    return frame({ ...body, arms: withArms(t, L, arms) }, { shift: walking ? lerp(-20, 0, t / 0.9) : 0 });
  },
};

/* ── 5. Heart hands (Bale): the hands make a heart in front of the chest ─ */

const heart: Celebration = {
  id: 'heart',
  label: 'Heart hands (Bale)',
  about: 'Standing tall, the two hands joined in a heart in front of the chest, held out to the crowd.',
  length: 3,
  frame(t) {
    const L = this.length;
    const breathe = Math.sin(t * 3);
    // Wrists either side of the chest, fingers up: the two half hearts meet in the middle round a gap that shows the
    // shirt through it (HandShapeArt 'heart').
    const arms: ArmPose = {
      L: reachArm('L', 200, 398 + 3 * breathe, 180, 'heart'),
      R: reachArm('R', 296, 398 + 3 * breathe, -180, 'heart'),
    };
    return frame({ ...legs(t, L, { ...STAND, lean: -3 }), arms: withArms(t, L, arms) }, { caption: { text: '♥', opacity: bell(t, 0.6, L - 0.3), scale: 1 + 0.12 * Math.sin(t * 9) } });
  },
};

/* ── 6. Arms folded (Mbappé): still, arms crossed, chin up ──────────── */

const folded: Celebration = {
  id: 'folded',
  label: 'Arms folded (Mbappé)',
  about: 'Dead still, arms crossed over the chest, chin up — nothing to see here.',
  length: 3,
  frame(t) {
    const L = this.length;
    const arms: ArmPose = {
      L: reachArm('L', 296, 398, 96, 'fist'),
      R: reachArm('R', 200, 388, -96, 'fist'),
    };
    return frame({ ...legs(t, L, { ...STAND, lean: -5, bodyY: STAND.bodyY - 2 * Math.sin(t * 2) }), arms: withArms(t, L, arms) });
  },
};

/* ── 7. Shush: a finger to the lips ──────────────────────────────────── */

const shush: Celebration = {
  id: 'shush',
  label: 'Shush (finger to the lips)',
  about: 'Walking towards the crowd, one finger to the lips, the other arm down.',
  length: 3,
  frame(t) {
    const L = this.length;
    const walking = t < 0.8;
    const body = mixPose(runPose(Math.min(t, 0.8) * 1.8, 0.05), legs(t, L, { ...STAND, lean: 4 }), smooth((t - 0.7) / 0.25));
    const arms: ArmPose = {
      L: { upper: -10, fore: -6, hand: -4, shape: 'relaxed' },
      R: reachArm('R', 282, 236, -176, 'point'),
    };
    return frame({ ...body, arms: withArms(t, L, arms) }, { shift: walking ? lerp(-18, 0, t / 0.8) : 0, caption: t > 0.8 ? { text: 'shh…', opacity: bell(t, 0.8, L - 0.3), scale: 0.8 } : null });
  },
};

/* ── 8. Zen (Haaland): down on the knees, hands on the thighs, calm ───── */

const zen: Celebration = {
  id: 'zen',
  label: 'Zen (Haaland)',
  about: 'Down onto the knees, sitting back, hands resting on the thighs with the fingers in an OK circle, eyes front.',
  length: 3.4,
  frame(t) {
    const L = this.length;
    const sit = { ...kneeSlidePose(), lean: 0 };
    const k = Math.min(smooth((t - 0.1) / 0.45), smooth((L - 0.2 - t) / 0.45));
    const body = mixPose(idlePose(t), sit, k);
    // The thighs, in the upper body's units (it is carried down with the hips).
    const arms: ArmPose = {
      L: reachArm('L', 168, 528, -6, 'ok'),
      R: reachArm('R', 328, 528, 6, 'ok'),
    };
    return frame({ ...body, arms: mixArms(ARMS_REST, arms, k) }, { lift: 1.2 * Math.sin(t * 2.2) * k });
  },
};

/* ── 9. Aeroplane: arms out like wings, banking round ───────────────── */

const aeroplane: Celebration = {
  id: 'aeroplane',
  label: 'Aeroplane',
  about: 'Running with the arms out wide like wings, banking one way then the other.',
  length: 3.2,
  frame(t) {
    const L = this.length;
    const bank = Math.sin(t * 2.4);
    const wings: ArmPose = {
      L: { upper: -94 + 14 * bank, fore: -94 + 16 * bank, hand: -94 + 18 * bank, shape: 'flat' },
      R: { upper: 94 + 14 * bank, fore: 94 + 16 * bank, hand: 94 + 18 * bank, shape: 'flat' },
    };
    return frame({ ...runPose(t * 2.4, 0.8), arms: withArms(t, L, wings) }, { tilt: 12 * bank * Math.min(smooth(t / 0.3), smooth((L - t) / 0.3)), shift: 6 * Math.sin(t * 1.2) });
  },
};

/* ── 10. Dab (Pogba): two quick dabs ─────────────────────────────────── */

const dab: Celebration = {
  id: 'dab',
  label: 'Dab (Pogba)',
  about: 'Two quick dabs: one arm thrown out straight and high, the head ducked into the other elbow.',
  length: 3,
  frame(t) {
    const L = this.length;
    const hit = Math.max(bell(t, 0.35, 1.25), bell(t, 1.55, 2.5));
    // Both arms aimed up and out the same way: the near one straight, the far one bent with its elbow up by the face
    // and the forearm across the eyes, the hand out past the head.
    const pose: ArmPose = {
      L: { upper: -142, fore: -142, hand: -142, shape: 'flat' },
      R: { upper: -162, fore: -120, hand: -114, shape: 'fist' },
    };
    const ready: ArmPose = both(18, 30, 30, 'fist');
    const arms = mixArms(ready, pose, Math.min(1, hit * 1.6));
    // Leaning into the dab: the body and head go down towards the bent elbow, the way the arms point.
    const body = { ...mixPose(STAND, { ...crouchPose(0.3), lean: -14 }, hit), arms: withArms(t, L, arms, 0.2) };
    return frame(body, { tilt: -6 * hit, lift: 2 * bell(t, 0.3, 0.5) + 2 * bell(t, 1.5, 1.7) });
  },
};

/* ── Season 3 store, 12-01: six new moves (neutral names; none needs a new asset — the corner flag is a hand shape) ── */

/** Down on the left knee, the right foot planted in front (the archer's stance). */
function oneKnee(): FullBodyPose {
  const bodyY = 178;
  const r = footAt('R', FOOT.R + 70, ANKLE_Y, 0, bodyY);
  const l = footAt('L', FOOT.L - 110, GROUND_Y - 22, 0, bodyY);
  return { hipL: l.hip, kneeL: l.knee, ankleL: -85, hipR: r.hip, kneeR: r.knee, ankleR: r.ankle, lean: 0, bodyX: 0, bodyY };
}

/** A short jog in from the side over `len` s (legs, pumping arms and the travel), for the moves that run to the fans. */
function jogIn(t: number, len: number, from = -18) {
  return { body: runPose(t * 2.4, 0.5), arms: runningArms(t * 2.4), shift: lerp(from, 0, smooth(t / len)) };
}

/* ── 11. Phone Call: a hand to the ear like a phone, the other pointing at the crowd ── */

const phone: Celebration = {
  id: 'phone',
  label: 'Phone call',
  about: 'A jog to the fans, then the thumb and little finger to the ear like a phone, nodding, the other hand pointing at them.',
  length: 3,
  frame(t) {
    const L = this.length;
    const RUN = 0.6;
    const nod = Math.sin(t * 5.2) * bell(t, 0.8, L - 0.35);
    const pulse = Math.max(0, Math.sin(t * 5.2)) * bell(t, 0.8, L - 0.35);
    // The phone against his cheek (thumb at the ear, little finger at the mouth; owner 12-04: never a lone raised finger); the free hand points the way he faces.
    const call: ArmPose = {
      L: reachArm('L', 168, 244, -80, 'phone'),
      R: { upper: 104 + 18 * pulse, fore: 106 + 28 * pulse, hand: 110 + 28 * pulse, shape: 'point' },
    };
    if (t < RUN) {
      const j = jogIn(t, RUN);
      return frame({ ...j.body, arms: withArms(t, L, mixArms(j.arms, call, smooth((t - 0.3) / 0.3)), 0.12) }, { shift: j.shift });
    }
    const body = legs(t, L, { ...STAND, lean: 4 + 9 * nod, bodyY: STAND.bodyY + 8 * Math.abs(nod), bodyX: 4 + 6 * nod });
    return frame({ ...mixPose(runPose(RUN * 2.4, 0.5), body, smooth((t - RUN) / 0.2)), arms: withArms(t, L, call, 0.12) });
  },
};

/* ── 12. The Robot: stiff, stepped arm and knee moves that snap from one pose to the next ── */

const ROBOT_POSES: ArmPose[] = [
  // Straight up/down set 1° outward: exactly ±180 blends the short way round inwards, through the shoulder.
  { L: { upper: -90, fore: -179, hand: -179, shape: 'flat' }, R: { upper: 90, fore: 1, hand: 1, shape: 'flat' } },
  { L: { upper: -90, fore: -1, hand: -1, shape: 'flat' }, R: { upper: 90, fore: 179, hand: 179, shape: 'flat' } },
  { L: { upper: -90, fore: -90, hand: -90, shape: 'flat' }, R: { upper: 90, fore: 1, hand: 1, shape: 'flat' } },
  { L: { upper: -90, fore: -1, hand: -1, shape: 'flat' }, R: { upper: 90, fore: 90, hand: 90, shape: 'flat' } },
  { L: { upper: -90, fore: -179, hand: -179, shape: 'flat' }, R: { upper: 90, fore: 179, hand: 179, shape: 'flat' } },
];

const robot: Celebration = {
  id: 'robot',
  label: 'The robot',
  about: 'Stiff as a machine: the arms snap from one right angle to the next, the knees pop and the body ticks side to side.',
  length: 3.2,
  frame(t) {
    const L = this.length;
    const BEAT = 0.42;
    const start = 0.25;
    const u = Math.max(0, t - start) / BEAT;
    const i = Math.min(ROBOT_POSES.length - 1, Math.floor(u));
    // Past the last beat the final pose holds (the fraction would start the last snap over again).
    const snap = u >= ROBOT_POSES.length ? 1 : smooth((u - Math.floor(u)) / 0.26);
    const from = ROBOT_POSES[Math.max(0, i - 1)];
    const to = ROBOT_POSES[i];
    const arms = t < start ? ROBOT_POSES[0] : i === 0 ? to : mixArms(from, to, snap);
    const tick = (k: number) => (k % 2 ? 1 : -1);
    const side = t < start ? 0 : lerp(tick(Math.max(0, i - 1)), tick(i), i === 0 ? 1 : snap);
    const pop = t < start ? 0 : Math.abs(Math.sin(Math.PI * snap)) * (i < ROBOT_POSES.length - 1 ? 1 : 0);
    const body = legs(t, L, { ...STAND, bodyX: 14 * side, lean: 6 * side, bodyY: STAND.bodyY + 30 * pop });
    return frame({ ...body, arms: withArms(t, L, arms, 0.25) }, { tilt: 3 * side });
  },
};

/* ── 13. Cradle Rock: the arms cradle a baby, rocking it side to side ── */

const cradle: Celebration = {
  id: 'cradle',
  label: 'Cradle rock',
  about: 'Arms folded into a cradle in front of the belly, rocked from side to side, swaying with it.',
  length: 3.2,
  frame(t) {
    const L = this.length;
    const rock = Math.sin(t * 4.2) * Math.min(smooth((t - 0.15) / 0.4), smooth((L - 0.3 - t) / 0.4));
    // Both forearms level across the chest, one stacked over the other (never crossed), tipping together as it rocks.
    const tip = 12 * rock;
    const arms: ArmPose = {
      L: { upper: -6, fore: 90 + tip, hand: 92 + tip, shape: 'flat' },
      R: { upper: 34, fore: -90 + tip, hand: -92 + tip, shape: 'flat' },
    };
    const body = legs(t, L, { ...STAND, bodyX: 16 * rock, lean: 12 * rock, bodyY: STAND.bodyY + 4 + 8 * Math.abs(rock) });
    return frame({ ...body, arms: withArms(t, L, arms) }, { tilt: 4 * rock });
  },
};

/* ── 14. Cupped Ear: "I can't hear you" — a hand cupped behind the ear, the other beckoning for more ── */

const ear: Celebration = {
  id: 'ear',
  label: 'Cupped ear',
  about: 'A jog to the crowd, both hands cupped behind the ears, leaning in for more noise, then the arms flung wide.',
  length: 3.2,
  frame(t) {
    const L = this.length;
    const RUN = 0.6;
    const WIDE = 2.3;
    const bob = Math.sin(t * 7) * bell(t, 0.9, WIDE);
    const listen: ArmPose = {
      L: reachArm('L', 98 - 4 * bob, 268, -178, 'curl'),
      R: reachArm('R', 340 + 6 * bob, 228, 168, 'curl'),
    };
    const wide: ArmPose = { L: { upper: -118, fore: -132, hand: -138, shape: 'open' }, R: { upper: 118, fore: 132, hand: 138, shape: 'open' } };
    const pose = t < WIDE ? listen : mixArms(listen, wide, smooth((t - WIDE) / 0.18));
    if (t < RUN) {
      const j = jogIn(t, RUN);
      return frame({ ...j.body, arms: withArms(t, L, mixArms(j.arms, listen, smooth((t - 0.3) / 0.3)), 0.12) }, { shift: j.shift });
    }
    const lean = 9 * smooth((t - RUN) / 0.3) * (1 - smooth((t - WIDE) / 0.25)) - 5 * bell(t, WIDE, L);
    const body = legs(t, L, { ...STAND, lean: lean + 2 * bob, bodyX: 8 * smooth((t - RUN) / 0.3), bodyY: STAND.bodyY + 6 + 4 * Math.abs(bob) });
    return frame({ ...mixPose(runPose(RUN * 2.4, 0.5), body, smooth((t - RUN) / 0.2)), arms: withArms(t, L, pose, 0.12) }, { lift: 2 * bell(t, WIDE, WIDE + 0.4) });
  },
};

/* ── 15. The Archer: down on one knee, draws a bow, holds, lets the arrow fly and watches it go ── */

const archer: Celebration = {
  id: 'archer',
  label: 'The archer',
  about: 'Down on one knee, the bow arm out, the string drawn back to the cheek and held; the arrow flies and he follows it up.',
  length: 3.6,
  frame(t) {
    const L = this.length;
    const DOWN = 0.45;
    const RELEASE = 2.2;
    const knee = oneKnee();
    const into = smooth(t / DOWN);
    const out = smooth((t - (L - 0.55)) / 0.45);
    const tremble = Math.sin(t * 40) * 1.6 * bell(t, 1.2, RELEASE);
    // The bow arm points the way he faces; the left hand draws the string back to the chin, the elbow out high.
    const bow = { upper: 104, fore: 106, hand: 108, shape: 'fist' as const };
    const drawn: ArmSegments = { upper: -110 - tremble, fore: 110, hand: 100, shape: 'fist' };
    const loose: ArmSegments = { upper: -70, fore: -96, hand: -100, shape: 'open' };
    const drawK = smooth((t - 0.55) / 0.6);
    const relK = smooth((t - RELEASE) / 0.13);
    // The drawing hand starts at shoulder height, or the forearm folds flat onto the upper arm on the way up.
    const ready: ArmPose = { L: reachArm('L', 240, 290, 90, 'fist'), R: { upper: 60, fore: 80, hand: 80, shape: 'fist' } };
    const aim: ArmPose = { L: drawn, R: { ...bow, upper: bow.upper + tremble } };
    const fly: ArmPose = { L: loose, R: { upper: 148, fore: 156, hand: 160, shape: 'point' } };
    let arms = mixArms(ready, aim, drawK);
    if (t > RELEASE) arms = mixArms(aim, fly, relK);
    const recoil = bell(t, RELEASE, RELEASE + 0.25);
    const body = mixPose(mixPose(idlePose(t), knee, into), idlePose(t), out);
    return frame({ ...body, lean: body.lean - 6 * recoil - 4 * smooth((t - RELEASE) / 0.4) * (1 - out), arms: withArms(t, L, arms, 0.3, 0.45) });
  },
};

/* ── 16. Corner Flag: a sprint to the corner, the flag pulled out and swung round overhead, planted, a fist pump ── */

const cornerFlag: Celebration = {
  id: 'cornerflag',
  label: 'Corner flag',
  about: 'A sprint to the corner, the corner flag pulled out of the grass, swung round overhead like a banner, then held up high.',
  length: 3.8,
  frame(t) {
    const RUN = 0.7;
    const GRAB = 0.78;
    const PULL = 1.22;
    const HOLD = 2.7;
    const swing = Math.sin((t - PULL) * 6.2) * bell(t, PULL, HOLD);
    // Low by the hip (grabbing it), overhead swinging it round, then held up straight, the other fist pumping.
    const low: ArmSegments = reachArm('R', 400, 560, 176, 'cornerflag');
    const high: ArmSegments = { upper: 120 + 12 * swing, fore: 130 + 16 * swing, hand: 132 + 30 * swing, shape: 'cornerflag' };
    const aloft: ArmSegments = { upper: 126, fore: 140, hand: 138, shape: 'cornerflag' };
    const pump = Math.abs(Math.sin((t - HOLD) * 8)) * smooth((t - HOLD) / 0.15);
    // Each arm leaves the run from where its swing was when it set off (a swinging source can wrap the long way round).
    const run = (from: number) => runningArms(Math.min(t, from) * 2.6);
    // Reaching down for it from the run, the pull up overhead, then held up straight.
    let R = mixArms(run(GRAB - 0.16), { L: low, R: low }, smooth((t - (GRAB - 0.16)) / 0.2)).R;
    R = mixArms({ L: R, R }, { L: high, R: high }, smooth((t - GRAB - 0.2) / 0.24)).R;
    R = mixArms({ L: R, R }, { L: aloft, R: aloft }, smooth((t - HOLD) / 0.2)).R;
    const balance: ArmSegments = { upper: -40 - 30 * Math.max(0, -swing), fore: -40 - 40 * Math.max(0, -swing), hand: -40, shape: 'fist' };
    const fist: ArmSegments = { upper: -150 + 25 * pump, fore: -170 + 60 * pump, hand: -172 + 60 * pump, shape: 'fist' };
    let Larm = mixArms(run(RUN), { L: balance, R: balance }, smooth((t - RUN) / 0.2)).L;
    Larm = mixArms({ L: Larm, R: Larm }, { L: fist, R: fist }, smooth((t - HOLD) / 0.22)).L;
    // In from the art's arms; no blend back at the end: he finishes with the flag up (the match cuts away from here).
    const arms = mixArms(ARMS_REST, { L: Larm, R }, smooth(t / 0.12));
    if (t < RUN) return frame({ ...runPose(t * 2.6, 1), arms }, { shift: lerp(-34, 0, smooth(t / RUN)), tilt: -3 });
    const stoop = bell(t, RUN - 0.05, PULL);
    const body = mixPose(runPose(RUN * 2.6, 1), { ...STAND, lean: 16 * stoop - 4 * bell(t, PULL, HOLD), bodyY: STAND.bodyY + 44 * stoop, bodyX: 6 * swing }, smooth((t - RUN) / 0.18));
    return frame({ ...body, arms }, { lift: 1.5 * pump, tilt: 2 * swing - 3 * (1 - smooth((t - RUN) / 0.18)) });
  },
};

/* ── Bin Day (Dark Arts): the scorer's half of it, where there is no beaten player to put in a bin ── */

/** Dusts his hands off, one over the other, then waves goodbye. The match plays the whole scene (zoneMatch3d.bin). */
const binDay: Celebration = {
  id: 'binday',
  label: 'Bin Day (the rival goes in the bin)',
  about: 'Dusts his hands off, then waves goodbye. In a match: the beaten player is scooped into a wheelie bin and wheeled off.',
  length: 3,
  frame(t) {
    const L = this.length;
    const rub = 40 * Math.sin(t * 19);
    const dust: ArmPose = { L: reachArm('L', 262, 340 + rub, 150, 'flat'), R: reachArm('R', 318, 340 - rub, 165, 'flat') };
    const wave = 24 * Math.sin(t * 11);
    const bye: ArmPose = { L: { upper: -14, fore: -8, hand: -6, shape: 'relaxed' }, R: { upper: 132, fore: 172 + wave, hand: 178 + wave * 1.4, shape: 'open' } };
    const arms = mixArms(dust, bye, smooth((t - 1.15) / 0.3));
    return frame({ ...legs(t, L, { ...STAND, lean: 5 * bell(t, 0.1, 1.3) }), arms: withArms(t, L, arms) });
  },
};

/** The match's own goal moves: a side without a celebration of its own (Season 3 off) gets the next of these. */
export const CELEBRATION_CYCLE: Celebration[] = [siu, shaka, samba, sky, heart, folded, shush, zen, aeroplane, dab];
/** Every celebration (the cycle + the store-only moves + the Season Road's earned ones + the Star Packs'), looked up by id. */
const SHARED: Celebration[] = [...CELEBRATION_CYCLE, phone, robot, cradle, ear, archer, cornerFlag, binDay, ...DARK_ART_SOLOS, ...ROAD_MATCH_CELEBRATIONS];
export const CELEBRATION_LIST: Celebration[] = [...SHARED, ...starCelebrations(SHARED)];

/* ── The free one everyone has: the match's own jump (the director's plain `celebrate` clip) ── */

/** Three jumps with the knees up, a full turn on the first, the art's own raised arms; then standing. */
export const CLASSIC_CELEBRATION: Celebration = {
  id: 'classic',
  label: 'Classic jump',
  about: 'Three jumps with the knees up and a full turn on the first, arms up.',
  length: 3,
  frame(t) {
    const jumps = 0.85 * 3;
    const body = t < jumps ? celebratePose(t) : mixPose(celebratePose(jumps), idlePose(t), smooth((t - jumps) / 0.25));
    const air = t < jumps ? Math.sin(Math.PI * clamp01(((t % 0.85) / 0.85 - 0.25) / 0.55)) : 0;
    return frame(body, { lift: 27 * air, spin: 360 * smooth(t / 0.9) });
  },
};

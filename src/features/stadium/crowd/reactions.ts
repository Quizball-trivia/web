import {
  ARMS_CLAP,
  ARMS_HEAD,
  ARMS_JEER,
  ARMS_UP,
  PROP_FLAG,
  PROP_TORCH,
  PROP_TWIRL,
  type Mechanic,
} from "./mechanics";

/*
 * Short crowd reactions for one side of the stadium (the match plays them on the half that backs a player). Palette:
 * [team colour, second colour, flare colour]. Offsets are 2D stage percent like every mechanic (oy < 0 lifts).
 * Motion is big on purpose: the match camera sees these fans small.
 */

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** A fan's own phase, 0–1. */
const phase = (seed: number) => (seed % 97) / 97;

/** Goal / full time: everyone jumps with arms up, then scarves twirl, flags wave, flares burn, the rest bounce. */
export const erupt: Mechanic = {
  id: "erupt",
  label: "Erupt",
  blurb: "Arms up, big jumps, then scarves twirling, flags, flares and bouncing in the team's colours.",
  stillAt: 1.6,
  loops: true,
  create({ crowd }) {
    return {
      update(t, _dt, out) {
        for (let i = 0; i < crowd.count; i++) {
          const seed = crowd.seed[i];
          const tt = t - (crowd.row[i] % 7) * 0.035;
          const jump = Math.abs(Math.sin(tt * Math.PI * 2.3 + phase(seed) * 0.8));
          if (tt < 1.5) {
            out.oy[i] = -jump * 1.35;
            out.arms[i] = ARMS_UP;
            continue;
          }
          const k = seed % 20;
          if (k < 6) {
            out.prop[i] = PROP_TWIRL;
            out.propA[i] = tt * 8 + seed * 0.01;
            out.propColor[i] = k % 2;
            out.oy[i] = -jump * 0.5;
          } else if (k < 9) {
            out.prop[i] = PROP_FLAG;
            out.propA[i] = seed * 0.02 + tt * 1.4;
            out.propColor[i] = k % 2;
            out.oy[i] = -jump * 0.4;
          } else if (k === 9 && crowd.row[i] % 3 === 0) {
            // A flare held up: a big pulsing glow in the flare colour.
            out.prop[i] = PROP_TORCH;
            out.propA[i] = 1;
            out.propB[i] = 1.6;
            out.propColor[i] = 2;
          } else {
            out.oy[i] = -jump * 1.05;
            out.arms[i] = (Math.floor(tt * 4 + phase(seed) * 2) % 2) === 0 ? ARMS_UP : ARMS_CLAP;
          }
        }
      },
    };
  },
};

/** Conceded: hands on heads, a slump, then stillness. */
export const despair: Mechanic = {
  id: "despair",
  label: "Hands on heads",
  blurb: "The end that conceded: hands go to heads and the stand slumps and goes still.",
  stillAt: 1,
  loops: false,
  duration: 6,
  create({ crowd }) {
    return {
      update(t, _dt, out) {
        for (let i = 0; i < crowd.count; i++) {
          const seed = crowd.seed[i];
          const p = clamp01((t - phase(seed) * 0.35) / 0.4);
          out.oy[i] = p * 0.35;
          out.scale[i] = 1 - 0.04 * p;
          if (p > 0.2 && seed % 10 < 7) out.arms[i] = ARMS_HEAD;
        }
      },
    };
  },
};

/** A near miss: everyone rises as the shot goes in, then "ooh" — hands on heads, back down. */
export const ooh: Mechanic = {
  id: "ooh",
  label: "Ooh!",
  blurb: "The attacking end rises for the shot, then hands on heads as it's saved or goes wide.",
  stillAt: 0.9,
  loops: false,
  duration: 3,
  create({ crowd }) {
    return {
      update(t, _dt, out) {
        for (let i = 0; i < crowd.count; i++) {
          const seed = crowd.seed[i];
          const tt = t - phase(seed) * 0.12;
          if (tt < 0.4) {
            out.oy[i] = -clamp01(tt / 0.25) * 0.9;
            out.arms[i] = ARMS_UP;
          } else {
            const down = clamp01((tt - 0.4) / 0.3);
            out.oy[i] = -0.9 * (1 - down) + 0.15 * down;
            const release = 2.1 + phase(seed) * 0.8;
            if (tt < release) out.arms[i] = ARMS_HEAD;
          }
        }
      },
    };
  },
};

/** The keeper's end applauds a save: clapping overhead, a small bounce. */
export const applause: Mechanic = {
  id: "applause",
  label: "Applause",
  blurb: "The defending end claps the keeper's save overhead.",
  stillAt: 0.5,
  loops: true,
  create({ crowd }) {
    return {
      update(t, _dt, out) {
        for (let i = 0; i < crowd.count; i++) {
          const seed = crowd.seed[i];
          if (seed % 5 === 0) continue;
          const beat = t * 3.6 + phase(seed) * 2;
          out.arms[i] = Math.floor(beat) % 2 === 0 ? ARMS_CLAP : ARMS_UP;
          out.oy[i] = -Math.abs(Math.sin(beat * Math.PI)) * 0.18;
        }
      },
    };
  },
};

/** Whistles at a helpline played against their player: fingers in the mouth, a fist shaken. */
export const jeer: Mechanic = {
  id: "jeer",
  label: "Whistles",
  blurb: "Fingers in mouths and fists shaken at a helpline played against their player.",
  stillAt: 0.5,
  loops: true,
  create({ crowd }) {
    return {
      update(t, _dt, out) {
        for (let i = 0; i < crowd.count; i++) {
          const seed = crowd.seed[i];
          if (seed % 10 >= 7) continue;
          out.arms[i] = ARMS_JEER;
          out.ox[i] = Math.sin(t * 17 + seed) * 0.12;
          out.oy[i] = -Math.abs(Math.sin(t * 8.5 + seed * 0.01)) * 0.2;
        }
      },
    };
  },
};

/** Phone lights across the stadium: torches come on in a wave and sway slowly side to side. No cards. */
export const phoneLights: Mechanic = {
  id: "phoneLights",
  label: "Phone lights",
  blurb: "Torches come on round the bowl and sway, arms up — the last-round atmosphere.",
  stillAt: 2.5,
  loops: true,
  create({ crowd }) {
    const TAU = Math.PI * 2;
    return {
      update(t, _dt, out) {
        for (let i = 0; i < crowd.count; i++) {
          // Not everyone: a scatter of lights reads as lights, a wall of them as noise.
          if (crowd.seed[i] % 5 >= 3) continue;
          const onAt = 0.15 + (crowd.angle[i] / TAU) * 1.4 + (crowd.seed[i] % 13) * 0.03;
          if (t < onAt) continue;
          const p = clamp01((t - onAt) / 0.25);
          out.prop[i] = PROP_TORCH;
          out.propA[i] = p;
          out.propColor[i] = 0;
          out.ox[i] = Math.sin(t * 1.7 + crowd.angle[i] * 3) * 0.35 * p;
        }
      },
    };
  },
};

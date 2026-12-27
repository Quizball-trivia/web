import { ball, blend, CHEER, clamp, confetti, CORAL, CREAM, ease, mix, NAVY, pitch, player, READY, running, SAD, shadow, SKY, stadium, YELLOW, type Pose } from "../../game-kit/play/matchPainter";

export type RoadPhase = "idle" | "question" | "correct" | "decision" | "tackle" | "tackled" | "cashed" | "complete";
export interface RoadSceneState {
  phase: RoadPhase;
  /** Zones cleared so far. */
  progress: number;
  /** What each zone is worth once cleared, painted on the grass. */
  points: number[];
  /** 0 to 1: how much of the answer time is gone; the defender comes closer with it. */
  pressure: number;
  /** Milliseconds since the phase began. */
  since: number;
  time: number;
  still: boolean;
}

/** One zone's run, and the shot at the end, in step with the game's own waits. */
const RUN_MS = 1000;
const SHOT_MS = 620;

const GUARD: Pose = { lean: 0.3, hip: -0.07, thigh: [0.7, -0.5], knee: [0.8, 0.5], arm: [-0.9, 0.9], elbow: [0.5, 0.6] };
const LUNGE: Pose = { lean: -0.75, hip: -0.24, thigh: [1.45, 0.5], knee: [0.05, 1.5], arm: [-1.3, 1.5], elbow: [0.3, 0.4] };
const FALLEN: Pose = { lean: 1.35, hip: -0.3, thigh: [-0.8, -1.2], knee: [0.4, 0.2], arm: [1.7, 1.2], elbow: [0.3, 0.6] };
const KEEPER: Pose = { lean: 0, hip: -0.05, thigh: [0.3, -0.3], knee: [0.3, 0.3], arm: [1.35, -1.35], elbow: [0.5, -0.5] };
const DIVE: Pose = { lean: 1.2, hip: 0.06, thigh: [-0.9, -1.25], knee: [0.5, 0.15], arm: [2, 1.75], elbow: [0.1, 0.1] };

/** Players on the left face right: this draws one facing the striker. */
function facing(c: CanvasRenderingContext2D, x: number, y: number, tall: number, pose: Pose, kit: Parameters<typeof player>[5]) {
  c.save(); c.translate(x, 0); c.scale(-1, 1); player(c, 0, y, tall, pose, { ...kit, number: undefined }); c.restore();
}

export function drawRoad(c: CanvasRenderingContext2D, w: number, h: number, s: RoadSceneState) {
  const zones = s.points.length, wide = w > h * 1.5;
  const horizon = h * 0.47, ground = horizon + (h - horizon) * 0.46;
  const tall = Math.min((ground - horizon) * 2.5, h * 0.5, w * 0.42), gap = Math.max(tall * 1.75, w * (wide ? 0.42 : 0.62));
  const last = s.progress >= zones - 1;
  const passing = s.phase === "correct" ? ease(s.since / RUN_MS) * (last ? 0.18 : 1) : 0;
  const at = s.progress + (s.phase === "complete" ? -0.82 : passing);
  const camera = at * gap, home = w * (wide ? 0.3 : 0.25), heat = clamp(at / zones);
  const cheering = s.phase === "complete" || s.phase === "cashed" || (s.phase === "correct" && last && s.since > SHOT_MS);
  const lost = s.phase === "tackle" || s.phase === "tackled";
  const spot = (zone: number) => home + (zone - at) * gap;

  c.save();
  if (!s.still && s.phase === "tackle" && s.since > 230 && s.since < 520) { const k = (1 - (s.since - 230) / 290) * 8; c.translate(Math.sin(s.since * 0.09) * k, Math.cos(s.since * 0.07) * k * 0.6); }
  stadium(c, w, h, horizon, camera, { heat, cheering, time: s.time, still: s.still });
  pitch(c, w, h, horizon, ground, camera, home);

  // What each zone is worth, painted where the defender stands.
  const size = Math.min(44, h * 0.13), labelY = ground + (h - ground) * 0.56;
  for (let zone = Math.max(0, Math.floor(at) - 1); zone < zones && spot(zone) < w; zone++) {
    const x = spot(zone) + gap * 0.62 + (ground - labelY) * 0.34;
    c.save(); c.translate(x, labelY); c.transform(1, 0, -0.34, 1, 0, 0); c.font = `900 ${size}px Poppins, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = zone < s.progress || (zone === s.progress && passing > 0.6) ? YELLOW : zone === s.progress ? CREAM : "rgba(255,238,198,.5)"; c.fillText(String(s.points[zone]), 0, 0); c.restore();
  }

  // The goal stands behind the last defender's place.
  const goal = spot(zones - 1) + gap * 0.5, goalW = tall * 0.95, goalH = tall * 1.12, goalY = ground - tall * 0.12;
  if (goal < w + goalW) {
    c.strokeStyle = "rgba(255,238,198,.4)"; c.lineWidth = 1.5; c.beginPath();
    for (let i = 1; i < 7; i++) { c.moveTo(goal + (goalW * i) / 7, goalY - goalH); c.lineTo(goal + (goalW * i) / 7, goalY); }
    for (let i = 1; i < 7; i++) { c.moveTo(goal, goalY - (goalH * i) / 7); c.lineTo(goal + goalW, goalY - (goalH * i) / 7); }
    c.stroke(); c.strokeStyle = CREAM; c.lineWidth = Math.max(4, tall * 0.045); c.lineJoin = "round"; c.beginPath(); c.moveTo(goal, goalY); c.lineTo(goal, goalY - goalH); c.lineTo(goal + goalW, goalY - goalH); c.lineTo(goal + goalW, goalY); c.stroke();
  }

  const kit = { shirt: CORAL, shorts: NAVY, socks: CORAL };
  const me = home, kick = clamp(s.since / SHOT_MS);
  const sway = s.still ? 0 : Math.sin(s.time * 0.008) * tall * 0.03;
  const scored = s.phase === "complete" || (s.phase === "correct" && last);
  for (let zone = Math.max(0, s.progress - 1); zone < zones; zone++) {
    const active = zone === s.progress && s.phase !== "complete" , keeper = zone === zones - 1;
    const close = active ? s.pressure * (keeper ? 0.05 : 0.24) : 0;
    let x = spot(zone) + gap * (keeper ? 0.66 : 0.62 - close);
    if (x < -tall || x > w + tall) continue;
    if (keeper) {
      const jump = scored ? (s.phase === "complete" ? 1 : ease(s.since / SHOT_MS)) : active && lost ? ease(s.since / SHOT_MS) : 0;
      const pose = blend(KEEPER, DIVE, scored ? jump : jump * 0.35);
      x += scored ? -jump * tall * 0.12 : sway;
      shadow(c, x, ground - tall * 0.1, tall * 0.9);
      facing(c, x, ground - tall * 0.1 - (scored ? Math.sin(jump * Math.PI) * tall * 0.1 : 0), tall * 0.92, pose, { shirt: YELLOW, shorts: NAVY, socks: YELLOW });
    } else {
      const slide = active && lost ? ease(s.since / 330) : active && s.phase === "correct" ? ease((s.since - 180) / 260) : zone < s.progress ? 1 : 0;
      if (active && lost) x = mix(x, me + tall * 0.42, slide);
      const pose = blend(active ? GUARD : { ...GUARD, lean: 0.12, hip: 0 }, LUNGE, slide);
      shadow(c, x, ground, tall * 0.9);
      facing(c, x + (slide ? 0 : sway * (active ? 1 + s.pressure * 2 : 0.6)), ground, tall * 0.96, pose, kit);
    }
  }

  // The striker, the ball at the feet.
  const stride = s.time * 0.0165, moving = s.phase === "correct" && !last && s.since < RUN_MS;
  const swerve = s.phase === "correct" && !last ? Math.sin(clamp(s.since / 620) * Math.PI) * (h - ground) * 0.34 : 0;
  const falling = lost && !last ? ease((s.since - 200) / 320) : 0;
  const settled = s.phase === "tackled" ? clamp((s.since - 200) / 400) : 0;
  const pose = moving ? blend(READY, running(stride, 0.6), clamp(s.since / 140))
    : s.phase === "correct" && last ? blend(READY, { ...running(0.9, 1), thigh: [1.2, -0.7] }, Math.sin(clamp(s.since / 420) * Math.PI))
    : s.phase === "cashed" || s.phase === "complete" ? CHEER
    : s.phase === "tackled" ? blend(last ? READY : FALLEN, SAD, settled)
    : lost ? blend(READY, last ? SAD : FALLEN, last ? ease((s.since - 500) / 400) : falling)
    : { ...READY, hip: READY.hip + (s.still ? 0 : Math.sin(s.time * 0.005) * 0.008) };
  const hop = (s.phase === "cashed" || s.phase === "complete") && !s.still ? Math.abs(Math.sin(s.since * 0.007)) * tall * 0.1 * clamp(2.4 - s.since / 1200) : 0;
  const footY = ground + swerve;
  shadow(c, me, footY, tall);
  const r = tall * 0.075;
  let bx = me + tall * 0.34 + (moving && !s.still ? Math.abs(Math.sin(stride * 0.5)) * tall * 0.2 : 0), by = footY - r, turn = moving ? s.time * 0.018 : 0;
  if (s.phase === "complete") { bx = goal + goalW * 0.72; by = goalY - r; }
  else if (s.phase === "correct" && last) { const t = ease(kick), drop = clamp((s.since - SHOT_MS) / 420); bx = mix(bx, goal + goalW * 0.72, t); by = mix(by, goalY - goalH * 0.78, t) + drop * drop * goalH * 0.7; turn = s.since * 0.03; }
  else if (lost && last) { const t = ease(kick); bx = mix(bx, goal + goalW * 0.02, t); by = mix(by, goalY - goalH * 0.5, t); turn = s.since * 0.03 * (1 - t); }
  else if (lost) { const t = ease((s.since - 210) / 700); bx += t * w * 0.7; by -= Math.sin(clamp((s.since - 210) / 700) * Math.PI) * tall * 0.4; turn = s.since * 0.03; if (s.phase === "tackled") bx = w * 2; }
  const behind = s.phase === "complete" || (last && (lost || s.phase === "correct"));
  if (!behind) ball(c, bx, by, r, turn);
  player(c, me, footY - hop, tall, pose, { shirt: CREAM, shorts: NAVY, socks: CREAM, number: "9" });
  if (behind) ball(c, bx, by, r, turn);

  if (s.phase === "tackle" && !last && s.since > 200 && s.since < 620) {
    const t = (s.since - 200) / 420;
    c.strokeStyle = SKY; c.lineWidth = 5 * (1 - t); c.beginPath();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; c.moveTo(me + tall * 0.34 + Math.cos(a) * tall * (0.12 + t * 0.2), ground - tall * 0.1 + Math.sin(a) * tall * (0.12 + t * 0.2)); c.lineTo(me + tall * 0.34 + Math.cos(a) * tall * (0.2 + t * 0.36), ground - tall * 0.1 + Math.sin(a) * tall * (0.2 + t * 0.36)); }
    c.stroke();
  }
  if (!s.still && ((s.phase === "complete" && s.since < 2600) || (s.phase === "cashed" && s.since < 1800))) confetti(c, w, horizon * 0.8, s.since);
  c.restore();
}

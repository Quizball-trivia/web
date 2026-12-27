/** Flat poster art of a match, painted on a canvas: players, ball, stadium and pitch. Shared by the Freecroco games. */

export const NAVY = "#041a33", CREAM = "#ffeec6", CORAL = "#ff6a60", YELLOW = "#ffcf26", SKY = "#8fcbff", GREENS = ["#37a34f", "#309647"], SKIN = "#b5714a", SKIN_BACK = "#8d5535";
const SKY_STOPS: [number, number, number][] = [[6, 28, 58], [38, 34, 104], [112, 32, 104], [188, 44, 72]];

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const noise = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
function skyAt(heat: number, shade = 1) {
  const spot = clamp(heat) * (SKY_STOPS.length - 1), i = Math.min(SKY_STOPS.length - 2, Math.floor(spot)), t = spot - i;
  return `rgb(${SKY_STOPS[i].map((c, k) => Math.round(mix(c, SKY_STOPS[i + 1][k], t) * shade)).join(",")})`;
}

export type Pose = { lean: number; hip: number; thigh: [number, number]; knee: [number, number]; arm: [number, number]; elbow: [number, number] };
export const running = (p: number, speed: number): Pose => {
  const leg = (a: number) => 0.22 + 0.92 * Math.sin(a), knee = (a: number) => 0.22 + 1.55 * Math.max(0, Math.cos(a)) ** 1.2;
  return { lean: 0.2 + 0.12 * speed, hip: Math.abs(Math.sin(p)) * 0.05, thigh: [leg(p), leg(p + Math.PI)], knee: [knee(p), knee(p + Math.PI)], arm: [-0.95 * Math.sin(p), 0.95 * Math.sin(p)], elbow: [1.5, 1.5] };
};
export const READY: Pose = { lean: 0.42, hip: -0.05, thigh: [0.75, -0.42], knee: [0.75, 0.42], arm: [-0.7, 0.75], elbow: [1.2, 1.25] };
export const SKID: Pose = { lean: -0.32, hip: -0.1, thigh: [0.98, 0.34], knee: [0.1, 0.95], arm: [-1.15, 1.2], elbow: [0.35, 0.5] };
export const CHEER: Pose = { lean: -0.05, hip: 0, thigh: [0.16, -0.16], knee: [0.02, 0.05], arm: [2.72, -2.72], elbow: [0.25, -0.25] };
export const SAD: Pose = { lean: 0.2, hip: 0, thigh: [0.12, -0.14], knee: [0.04, 0.04], arm: [2.5, -2.5], elbow: [2.1, -2.1] };
export const blend = (a: Pose, b: Pose, t: number): Pose => {
  const two = (x: [number, number], y: [number, number]): [number, number] => [mix(x[0], y[0], t), mix(x[1], y[1], t)];
  return { lean: mix(a.lean, b.lean, t), hip: mix(a.hip, b.hip, t), thigh: two(a.thigh, b.thigh), knee: two(a.knee, b.knee), arm: two(a.arm, b.arm), elbow: two(a.elbow, b.elbow) };
};

/** Feet at (x, y), `h` tall, facing right. */
export function player(c: CanvasRenderingContext2D, x: number, y: number, h: number, pose: Pose, kit: { shirt: string; shorts: string; socks: string; number?: string; hair?: string }) {
  const thigh = h * 0.235, shin = h * 0.25, torso = h * 0.3, upper = h * 0.155, fore = h * 0.15;
  const at = (px: number, py: number, angle: number, length: number): [number, number] => [px + Math.sin(angle) * length, py + Math.cos(angle) * length];
  const limb = (from: [number, number], to: [number, number], width: number, color: string) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.beginPath(); c.moveTo(...from); c.lineTo(...to); c.stroke(); };
  const hip: [number, number] = [x, y - (thigh + shin) * 0.985 - pose.hip * h];
  const neck: [number, number] = [hip[0] + Math.sin(pose.lean) * torso, hip[1] - Math.cos(pose.lean) * torso];
  const leg = (side: 0 | 1, skin: string, sock: string, shorts: string) => {
    const knee = at(hip[0], hip[1], pose.thigh[side], thigh), foot = at(knee[0], knee[1], pose.thigh[side] - pose.knee[side], shin);
    const half: [number, number] = [mix(hip[0], knee[0], 0.62), mix(hip[1], knee[1], 0.62)], calf: [number, number] = [mix(knee[0], foot[0], 0.3), mix(knee[1], foot[1], 0.3)];
    limb(hip, knee, h * 0.078, skin); limb(knee, foot, h * 0.06, skin); limb(calf, foot, h * 0.066, sock); limb(hip, half, h * 0.115, shorts);
    const toe = pose.thigh[side] - pose.knee[side] + Math.PI / 2;
    limb(foot, at(foot[0], foot[1], toe, h * 0.07), h * 0.055, NAVY);
  };
  const arm = (side: 0 | 1, skin: string, sleeve: string) => {
    const shoulder: [number, number] = [mix(hip[0], neck[0], 0.9), mix(hip[1], neck[1], 0.9)];
    const elbow = at(shoulder[0], shoulder[1], pose.arm[side], upper), hand = at(elbow[0], elbow[1], pose.arm[side] + pose.elbow[side], fore);
    limb(shoulder, elbow, h * 0.055, skin); limb(elbow, hand, h * 0.05, skin); limb(shoulder, [mix(shoulder[0], elbow[0], 0.62), mix(shoulder[1], elbow[1], 0.62)], h * 0.078, sleeve);
  };
  const dark = (color: string) => { c.fillStyle = color; return color === CREAM ? "#d9c498" : color === YELLOW ? "#d6a90f" : color === CORAL ? "#c9473f" : color; };
  arm(1, SKIN_BACK, dark(kit.shirt)); leg(1, SKIN_BACK, dark(kit.socks), "#03142a");
  leg(0, SKIN, kit.socks, kit.shorts);
  limb([hip[0], hip[1] - h * 0.02], [mix(hip[0], neck[0], 0.84), mix(hip[1], neck[1], 0.84)], h * 0.165, kit.shirt);
  if (kit.number) {
    c.save(); c.translate(mix(hip[0], neck[0], 0.5), mix(hip[1], neck[1], 0.5)); c.rotate(pose.lean); c.fillStyle = NAVY; c.font = `900 ${h * 0.115}px Poppins, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(kit.number, 0, 0); c.restore();
  }
  const head: [number, number] = [neck[0] + Math.sin(pose.lean) * h * 0.105, neck[1] - Math.cos(pose.lean) * h * 0.105];
  limb(neck, head, h * 0.055, SKIN);
  c.fillStyle = kit.hair ?? "#1b0f0a"; c.beginPath(); c.arc(head[0] - h * 0.012, head[1] - h * 0.018, h * 0.078, 0, 7); c.fill();
  c.fillStyle = SKIN; c.beginPath(); c.ellipse(head[0] + h * 0.02, head[1] + h * 0.012, h * 0.056, h * 0.066, 0, 0, 7); c.fill();
  arm(0, SKIN, kit.shirt);
}

export function ball(c: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number) {
  c.save(); c.translate(x, y); c.rotate(turn); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = "#fff6df"; c.fill(); c.clip(); c.fillStyle = NAVY;
  for (let i = -1; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5, cx = i < 0 ? 0 : Math.cos(a) * r * 0.98, cy = i < 0 ? 0 : Math.sin(a) * r * 0.98;
    c.beginPath(); for (let k = 0; k < 5; k++) c.lineTo(cx + Math.cos(k * 1.2566 + a) * r * 0.38, cy + Math.sin(k * 1.2566 + a) * r * 0.38); c.fill();
  }
  c.restore();
}

/** Sky, floodlights, stand and ad boards, each sliding slower than the pitch. */
export function stadium(c: CanvasRenderingContext2D, w: number, h: number, horizon: number, camera: number, { heat, cheering, time, still }: { heat: number; cheering: boolean; time: number; still: boolean }) {
  c.fillStyle = skyAt(heat); c.fillRect(-20, -20, w + 40, horizon + 40);

  // Floodlights, then the stand, each slower than the pitch.
  const towers = w * 0.75, far = camera * 0.05;
  for (let i = Math.floor(far / towers) - 1; i * towers - far < w + 80; i++) {
    const x = i * towers - far + w * 0.2, top = horizon - h * 0.36;
    c.fillStyle = "rgba(255,238,198,.07)"; c.beginPath(); c.moveTo(x - 24, top); c.lineTo(x + 24, top); c.lineTo(x + w * 0.42, horizon); c.lineTo(x - w * 0.42, horizon); c.fill();
    c.fillStyle = skyAt(heat, 0.55); c.fillRect(x - 3, top, 6, horizon - top); c.fillRect(x - 32, top - 13, 64, 28);
    c.fillStyle = CREAM; for (let k = 0; k < 8; k++) c.fillRect(x - 28 + (k % 4) * 15, top - 9 + (k > 3 ? 12 : 0), 10, 8);
  }
  const stand = horizon - h * 0.17, crowd = camera * 0.22, seat = 15;
  c.fillStyle = skyAt(heat, 0.62); c.fillRect(-20, stand, w + 40, h * 0.18);
  c.fillStyle = skyAt(heat, 0.42); c.fillRect(-20, stand - 7, w + 40, 7);
  const first = Math.floor(crowd / seat);
  for (let row = 0; row * seat < h * 0.17 - 30; row++) for (let i = first; (i - first) * seat < w + 40; i++) {
    const r = noise(i * 7.3 + row * 31.7); if (r < 0.26) continue;
    const jump = still ? 0 : Math.max(0, Math.sin(time * (0.007 + r * 0.006) + r * 40)) * (2 + 6 * (cheering ? 1 : heat));
    c.fillStyle = r > 0.93 ? YELLOW : r > 0.86 ? CORAL : r > 0.8 ? SKY : `rgba(255,238,198,${0.16 + r * 0.24})`;
    c.beginPath(); c.arc(i * seat - crowd + (row % 2) * 7, stand + 12 + row * seat - jump, 4.6, 0, 7); c.fill();
  }

  // Ad boards run along the far touchline.
  const board = 250, boards = camera * 0.7, bh = Math.max(20, h * 0.036);
  for (let i = Math.floor(boards / board) - 1; i * board - boards < w; i++) {
    const x = i * board - boards; c.fillStyle = i % 2 ? "#1645ff" : NAVY; c.fillRect(x, horizon - bh, board + 1, bh);
    c.fillStyle = i % 2 ? CREAM : YELLOW; c.font = `900 ${bh * 0.62}px Poppins, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("QUIZBALL", x + board / 2, horizon - bh / 2 + 1);
  }
}

/** The grass, mown in stripes that lean with the camera; `ground` is the line the players run on. */
export function pitch(c: CanvasRenderingContext2D, w: number, h: number, horizon: number, ground: number, camera: number, home: number) {
  const skew = (y: number) => (ground - y) * 0.34;
  c.fillStyle = GREENS[0]; c.fillRect(-20, horizon, w + 40, h - horizon + 20);
  const mow = 230; c.fillStyle = GREENS[1];
  for (let i = Math.floor((camera - w) / mow) - 1; i * mow - camera < w * 1.6; i++) if (i % 2 === 0) {
    const x = i * mow - camera + home; c.beginPath(); c.moveTo(x + skew(horizon), horizon); c.lineTo(x + mow + skew(horizon), horizon); c.lineTo(x + mow + skew(h), h + 20); c.lineTo(x + skew(h), h + 20); c.fill();
  }
  c.fillStyle = "rgba(255,238,198,.85)"; c.fillRect(-20, horizon + 5, w + 40, 4);
}

export function shadow(c: CanvasRenderingContext2D, x: number, y: number, tall: number) {
  c.fillStyle = "rgba(4,26,51,.3)"; c.beginPath(); c.ellipse(x, y + 3, tall * 0.27, tall * 0.04, 0, 0, 7); c.fill();
}

export function confetti(c: CanvasRenderingContext2D, w: number, top: number, since: number) {
  for (let i = 0; i < 70; i++) {
    const t = since / 1000, a = noise(i * 2.7) * Math.PI * 2, v = 160 + noise(i * 4.9) * 460;
    c.save(); c.globalAlpha = clamp(2.6 - t); c.translate(w / 2 + Math.cos(a) * v * Math.min(t, 0.9 + t * 0.1), top + Math.sin(a) * v * 0.7 * Math.min(t, 0.8) + 260 * t * t); c.rotate(t * 7 + i);
    c.fillStyle = [YELLOW, CREAM, SKY, CORAL][i % 4]; c.fillRect(-5, -3, 10, 6); c.restore();
  }
}

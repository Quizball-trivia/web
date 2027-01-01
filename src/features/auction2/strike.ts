import { SKIN } from './figure';

// The moment somebody strikes the ball at goal, seen from above: each way has a movement of its own, so that one sees at a
// glance what it was. Metres of the pitch, like figure.ts.

export type StrikeMove = 'foot' | 'volley' | 'header' | 'bicycle' | 'freekick' | 'chip';
/** When he meets the ball, as a part of the whole movement. */
export const CONTACT = 0.42;

/** Where the movement is when the strike of a match is at `k`, and the ball is met at `hit`. */
export const movementAt = (k: number, hit: number) => (k < hit ? (k / hit) * CONTACT : CONTACT + ((k - hit) / (1 - hit)) * (1 - CONTACT));

/** Where foot or head meets the ball, along his way to the goal and across it, standing on the spot. */
const MEETS: Record<StrikeMove, [number, number]> = { foot: [1.25, 0.55], freekick: [1.25, 0.55], chip: [1.25, 0.55], volley: [2.24, 1.85], header: [2.1, 0], bicycle: [0.4, 0.73] };
/** From the spot he stands on to where he meets the ball, in metres of the pitch. `size`: how much larger than life he is drawn. */
export function reachOf(move: StrikeMove, angle: number, size: number): { x: number; y: number } {
  const air = lifted(move, CONTACT);
  const [u, v] = MEETS[move].map((n) => n * (1 + air * 0.22)) as [number, number];
  return { x: (Math.cos(angle) * u - Math.sin(angle) * v) * size, y: (Math.sin(angle) * u + Math.cos(angle) * v - air * 1.1) * size };
}
/**
 * What man and ball lack so that he meets it, half of it each, or one of them would be seen sliding. `gap`: from his spot to the ball at
 * that moment. `man` and `ball`, 0 → 1: how far each has come towards the other.
 */
export function meeting(move: StrikeMove, angle: number, size: number, gap: { x: number; y: number }, man: number, ball: number) {
  const reach = reachOf(move, angle, size);
  const lacks = { x: (gap.x - reach.x) / 2, y: (gap.y - reach.y) / 2 };
  return { man: { x: lacks.x * man, y: lacks.y * man }, ball: { x: -lacks.x * ball, y: -lacks.y * ball } };
}
/** There and back: 1 when he meets the ball. */
export const closeTo = (k: number) => (k < CONTACT ? ease(clamp(k / CONTACT)) : 1 - ease(clamp((k - CONTACT) / (1 - CONTACT))));

export const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (k: number) => k * k * (3 - 2 * k);
/** 0 before he meets the ball → 1 then → 2 at the end of the movement. */
const phase = (k: number) => (k < CONTACT ? ease(clamp(k / CONTACT)) : 1 + ease(clamp((k - CONTACT) / (1 - CONTACT))));
/** What it is at the start, when he meets the ball, and at the end. */
const through = (at: number, start: number, hit: number, end: number) => (at < 1 ? mix(start, hit, at) : mix(hit, end, at - 1));

/** How high he is, 0 → 1. */
const lifted = (move: StrikeMove, k: number) => (move === 'bicycle' ? Math.sin(clamp(k / 0.86) * Math.PI) : move === 'header' ? Math.sin(clamp(k / 0.9) * Math.PI) : move === 'volley' ? Math.sin(k * Math.PI) * 0.3 : 0);

export function drawStrike(ctx: CanvasRenderingContext2D, x: number, y: number, look: { move: StrikeMove; k: number; /** Towards the goal. */ angle: number; kit: string; outline: string }) {
  const { move, k } = look;
  const at = phase(k);
  const air = lifted(move, k);
  ctx.save();
  ctx.translate(x, y);
  // The shadow stays on the grass, and slides away from under him while he is up.
  ctx.beginPath(); ctx.ellipse(0.25 + air * 1.1, 0.5 + air * 1.8, 1.3, 0.85, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(0,0,0,${0.3 - air * 0.1})`; ctx.fill();
  ctx.translate(0, -air * 1.1);
  ctx.rotate(look.angle);
  ctx.scale(1 + air * 0.22, 1 + air * 0.22);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  /** `high`: how far above the grass its end is, 0 → 1. What is nearer to whoever looks down is larger. */
  const limb = (from: [number, number], to: [number, number], width: number, color: string, end: string, r: number, high = 0) => {
    ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(...to);
    ctx.lineWidth = width * (1 + high * 0.3); ctx.strokeStyle = color; ctx.stroke();
    ctx.beginPath(); ctx.arc(to[0], to[1], r * (1 + high * 0.5), 0, Math.PI * 2); ctx.fillStyle = end; ctx.fill();
    ctx.lineWidth = 0.1; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke();
  };
  const leg = (from: [number, number], to: [number, number], high = 0) => limb(from, to, 0.54, '#FFFFFF', '#15181C', 0.42, high);
  const arm = (from: [number, number], to: [number, number], high = 0) => limb(from, to, 0.42, look.kit, SKIN, 0.33, high);
  const torso = (u: number, v: number, along: number, across: number, turn: number) => {
    ctx.save(); ctx.translate(u, v); ctx.rotate(turn);
    ctx.beginPath(); ctx.ellipse(0, 0, along, across, 0, 0, Math.PI * 2);
    ctx.fillStyle = look.kit; ctx.fill(); ctx.lineWidth = 0.24; ctx.strokeStyle = look.outline; ctx.stroke(); ctx.restore();
  };
  /** `back`: where the back of his head is. Lying on his back one sees his face. */
  const head = (u: number, v: number, back: number | null, size = 0.64) => {
    ctx.beginPath(); ctx.arc(u, v, size, 0, Math.PI * 2); ctx.fillStyle = SKIN; ctx.fill();
    ctx.lineWidth = 0.1; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.stroke();
    ctx.beginPath();
    if (back === null) ctx.arc(u, v, size, -Math.PI / 3, Math.PI / 3); else ctx.arc(u, v, size, back - Math.PI / 2, back + Math.PI / 2);
    ctx.fillStyle = '#3B2A1E'; ctx.fill();
  };
  /** The way his foot came, fading out. */
  const sweep = (foot: (at: number) => [number, number]) => {
    if (at < 0.55 || at > 1.75) return;
    const fade = at < 1 ? 1 : 1 - (at - 1) / 0.75;
    for (let i = 0; i < 9; i += 1) {
      const a = Math.max(0.2, at - 0.07 * (i + 1)), b = Math.max(0.2, at - 0.07 * i);
      ctx.beginPath(); ctx.moveTo(...foot(a)); ctx.lineTo(...foot(b));
      ctx.lineWidth = 0.62 * (1 - i / 10); ctx.strokeStyle = `rgba(255,229,0,${0.8 * fade * (1 - i / 9)})`; ctx.stroke();
    }
  };
  /** Where he met the ball. */
  const burst = (u: number, v: number) => {
    const b = (at - 1) / 0.5;
    if (b < 0 || b > 1) return;
    ctx.lineWidth = 0.15; ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - b)})`;
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4; const r = 0.75 + b * 1.1;
      ctx.beginPath(); ctx.moveTo(u + Math.cos(a) * r, v + Math.sin(a) * r); ctx.lineTo(u + Math.cos(a) * (r + 0.42), v + Math.sin(a) * (r + 0.42)); ctx.stroke();
    }
  };

  if (move === 'bicycle') {
    // His back to the goal he throws himself backwards: the head goes towards it, and the legs come up and over, one after the other.
    const lie = clamp(at * 1.15);
    const hips: [number, number] = [mix(0, -0.75, lie), 0];
    const swing = (turn: number, side: number): { to: [number, number]; high: number } => ({ to: [hips[0] - Math.cos(turn) * 2.5, side * (0.42 + 0.35 * Math.sin(turn))], high: Math.max(0, Math.sin(turn)) });
    const kicking = (a: number) => swing(through(a, 0.1, 2.05, 0.35), 1);
    const other = swing(through(at, 0.1, 0.65, 0.15) + (at < 1 ? Math.sin(at * Math.PI) * 0.9 : 0), -1);
    leg([hips[0], -0.4], other.to, other.high);
    arm([0.55, -0.8], [through(at, 0.5, 0.9, 1.2), through(at, -1.2, -2.5, -2.2)]);
    arm([0.55, 0.8], [through(at, 0.5, 0.9, 1.2), through(at, 1.2, 2.5, 2.2)]);
    torso(mix(0, 0.1, lie), 0, mix(0.82, 1.45, lie), mix(1.28, 0.98, lie), 0);
    head(mix(-0.1, 1.6, lie), 0, lie < 0.4 ? 0 : null);
    sweep((a) => kicking(a).to);
    const main = kicking(at);
    leg([hips[0], 0.4], main.to, main.high);
    burst(...kicking(1).to);
  } else if (move === 'volley') {
    // He leans away, and the leg comes round from the side, hip high.
    const foot = (a: number): [number, number] => { const turn = through(a, 2.45, 0.62, -0.75); return [Math.cos(turn) * 2.75, 0.25 + Math.sin(turn) * 2.75]; };
    const twist = through(at, 0.75, -0.25, -0.9);
    leg([0, -0.3], [0.25, -0.75]);
    arm([0, -1], [through(at, 1.1, -0.9, -1.5), through(at, -2, -2.5, -1.9)]);
    arm([0, 0.8], [through(at, -1.2, -1.3, 0.9), through(at, 1.9, 1.5, 2.1)]);
    torso(-0.1, -0.4, 0.85, 1.28, twist);
    head(0.05, -0.75, Math.PI + twist);
    sweep(foot);
    leg([0, 0.3], foot(at), 0.75 * Math.sin(clamp(k) * Math.PI));
    burst(...foot(1));
  } else if (move === 'header') {
    // Up with both feet off the grass, the neck drawn back, then the head goes through the ball.
    const nod = through(at, -0.5, 1.35, 0.5);
    leg([-0.2, -0.45], [through(at, -0.6, -2.3, -1), -0.75]);
    leg([-0.2, 0.45], [through(at, -0.6, -1.8, -0.8), 0.7]);
    arm([0, -1.05], [through(at, 0.9, -1.2, -0.2), through(at, -1.5, -2.1, -1.6)], 0.4);
    arm([0, 1.05], [through(at, 0.9, -1.2, -0.2), through(at, 1.5, 2.1, 1.6)], 0.4);
    torso(through(at, -0.15, 0.25, 0), 0, 0.85, 1.28, 0);
    head(nod, 0, Math.PI, 0.74);
    burst(2.1, 0);
  } else {
    // With the foot along the ground: a long way back and through. A free kick is hit across the ball, a chip is only dug out.
    const full = move === 'chip' ? 0.55 : 1;
    const round = move === 'freekick' ? 1.1 : 0.35;
    const foot = (a: number): [number, number] => [through(a, -2.5 * full, 1.25, 2.7 * full), 0.45 + through(a, 1.1 * round, 0.1, -1.7 * round)];
    leg([0, -0.4], [0.55, -0.65]);
    arm([0, -1.05], [through(at, 1.4, -0.5, -1.2), through(at, -1.7, -2.2, -1.6)]);
    arm([0, 1.05], [through(at, -1, 0.3, 1.2), through(at, 1.8, 2, 1.5)]);
    torso(through(at, 0.1, -0.2, 0.1), -0.1, 0.84, 1.28, through(at, 0.35, 0, -0.35));
    head(through(at, 0.25, -0.05, 0.25), -0.1, Math.PI);
    sweep(foot);
    leg([0, 0.4], foot(at), move === 'chip' && at > 1 ? 0.6 : 0);
    burst(...foot(1));
  }
  ctx.restore();
}

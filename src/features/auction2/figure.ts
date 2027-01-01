import type { Act } from './matchSim';

// One player from above, in metres of the pitch. The Auction match and Guess the Goal draw with it.

/** Where a player stands, where he looks, how far he is in his stride, and his last kick. */
export interface Body { x: number; y: number; heading: number; stride: number; kickAt: number; kickAngle: number }
export const SKIN = '#F1C9A5';

/** One player from above: boots, arms, shoulders in the kit colour, head. Everything hangs off where he is facing. */
export function drawFigure(ctx: CanvasRenderingContext2D, x: number, y: number, body: Body, look: {
  kit: string; outline: string; focus: boolean; keeper: boolean;
  /** 0 → 1 swing of a kick, or null. */
  kick: number | null; kickAngle: number;
  /** Arms thrown up: a goal. */
  joy: number;
  /** Arms flung wide towards a shot: the keeper. */
  dive: number;
  /** In the air. */
  air: number;
  speed: number;
  /** On the floor, lunging in, on his knees, or arms out like a plane. */
  act?: Act;
}) {
  if (look.act === 'down') { drawFallen(ctx, x, y, body.heading, look); return; }
  const fx = Math.cos(body.heading), fy = Math.sin(body.heading);
  const px = -fy, py = fx;
  const swing = Math.sin(body.stride) * Math.min(1, look.speed / 9);
  const lift = look.air * 0.9;
  // Shadow: further away when he is off the ground.
  ctx.beginPath(); ctx.ellipse(x + 0.25 + lift * 0.6, y + 0.5 + lift, 1.25, 0.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fill();
  const cy = y - lift;
  const size = 1 + look.air * 0.18;
  const limb = (fromX: number, fromY: number, toX: number, toY: number, width: number, color: string, end: string, endR: number) => {
    ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(toX, toY);
    ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.stroke();
    ctx.beginPath(); ctx.arc(toX, toY, endR, 0, Math.PI * 2); ctx.fillStyle = end; ctx.fill();
    ctx.lineWidth = 0.1; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke();
  };
  // Legs. Running: one forward, one back. Kicking: the kicking leg swings through towards the ball.
  for (const s of [-1, 1]) {
    let reach = 0.55 + s * swing * 1.15;
    let dirX = fx, dirY = fy;
    if (look.act === 'slide') reach = -1.25; // On his knees, his feet behind him.
    else if (look.act === 'tackle') reach = s === 1 ? 2.5 : -0.7;
    else if (look.kick !== null && s === 1) {
      const through = Math.sin(look.kick * Math.PI);
      reach = -0.6 + through * 2.6;
      dirX = Math.cos(look.kickAngle); dirY = Math.sin(look.kickAngle);
    }
    const hipX = x + px * s * 0.5 * size, hipY = cy + py * s * 0.5 * size;
    limb(hipX, hipY, hipX + dirX * reach * size, hipY + dirY * reach * size, 0.52, '#FFFFFF', '#15181C', 0.4);
  }
  // Arms: pump as he runs, go up for a goal, go wide for a save.
  for (const s of [-1, 1]) {
    const shoulderX = x + px * s * 1.05 * size, shoulderY = cy + py * s * 1.05 * size;
    const wide = look.act === 'plane' || look.act === 'slide' ? 1.15 : look.act === 'tackle' ? 0.6 : 0;
    const along = (wide > 0 ? -0.35 : -s * swing * 0.85) + (wide > 0 ? 0 : look.joy) * (1.1 + 0.25 * Math.sin(body.stride * 1.7 + s)) + look.air * 0.5;
    const out = 0.45 + wide + look.dive * 1.5 + (wide > 0 ? 0 : look.joy) * 0.5 + look.air * 0.5;
    limb(shoulderX, shoulderY, shoulderX + fx * along * size + px * s * out * size, shoulderY + fy * along * size + py * s * out * size, 0.42, look.kit, look.keeper ? look.outline : SKIN, 0.33);
  }
  // Shoulders, wider across than deep, then the head.
  ctx.save();
  ctx.translate(x, cy); ctx.rotate(body.heading);
  ctx.beginPath(); ctx.ellipse(0, 0, 0.82 * size, 1.28 * size, 0, 0, Math.PI * 2);
  ctx.fillStyle = look.kit; ctx.fill();
  ctx.lineWidth = look.focus ? 0.4 : 0.22; ctx.strokeStyle = look.outline; ctx.stroke();
  ctx.beginPath(); ctx.arc(0.12, 0, 0.62 * size, 0, Math.PI * 2);
  ctx.fillStyle = SKIN; ctx.fill();
  ctx.lineWidth = 0.1; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.stroke();
  // Hair: the back half of the head, so you can tell which way he is looking.
  ctx.beginPath(); ctx.arc(0.12, 0, 0.62 * size, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.fillStyle = '#3B2A1E'; ctx.fill();
  ctx.restore();
}

/** A man on the ground, holding his leg. */
function drawFallen(ctx: CanvasRenderingContext2D, x: number, y: number, heading: number, look: { kit: string; outline: string }) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(heading);
  ctx.beginPath(); ctx.ellipse(-0.3, 0.35, 2.6, 1.1, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
  const limb = (points: [number, number][], width: number, color: string, end: string) => {
    ctx.beginPath(); points.forEach(([px, py], index) => (index ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.stroke();
    const [ex, ey] = points[points.length - 1];
    ctx.beginPath(); ctx.arc(ex, ey, 0.38, 0, Math.PI * 2); ctx.fillStyle = end; ctx.fill();
  };
  limb([[-0.9, 0.35], [-2.9, 0.75]], 0.56, '#FFFFFF', '#15181C');
  limb([[-0.9, -0.35], [-1.7, -1.35], [-2.5, -0.5]], 0.56, '#FFFFFF', '#15181C');
  limb([[0.4, -0.8], [-0.5, -1.35], [-1.5, -1.15]], 0.42, look.kit, SKIN);
  limb([[0.4, 0.8], [0.9, 1.7]], 0.42, look.kit, SKIN);
  ctx.beginPath(); ctx.ellipse(0, 0, 1.35, 0.95, 0, 0, Math.PI * 2);
  ctx.fillStyle = look.kit; ctx.fill(); ctx.lineWidth = 0.24; ctx.strokeStyle = look.outline; ctx.stroke();
  ctx.beginPath(); ctx.arc(1.65, 0, 0.64, 0, Math.PI * 2); ctx.fillStyle = SKIN; ctx.fill();
  ctx.lineWidth = 0.1; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(1.65, 0, 0.64, -Math.PI / 2, Math.PI / 2); ctx.fillStyle = '#3B2A1E'; ctx.fill();
  ctx.restore();
}

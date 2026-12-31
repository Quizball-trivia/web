'use client';

import { useEffect, useMemo, useRef } from 'react';
import { formationSpots, frameAt, shootoutFrameAt, type Act, type MatchScript, type SimKick } from '../matchSim';

/**
 * Kit colours by seat order: readable against grass and against each other. The first four are the ranked table's;
 * a friendly table of up to ten takes the rest in order.
 */
export const TEAM_COLORS = ['#1CB0F6', '#FF4B4B', '#FFC800', '#CE82FF', '#FF9600', '#F5F7FA', '#FF6FB5', '#A8E61D', '#B07A4A', '#3346C9'] as const;

interface MatchPitchProps {
  script: MatchScript;
  colors: [string, string];
  /** Milliseconds into the stage, read every frame (server time, so all screens agree). */
  getElapsedMs: () => number;
  /** Set once the final has gone to penalties: the kicks are then played on this pitch. */
  shootout?: { kicks: SimKick[]; totalMs: number; getElapsedMs: () => number } | null;
  className?: string;
}

const W = 105;
const H = 68;

/** Trial: players drawn from above with arms and legs that run, strike, dive and celebrate. Off = the plain dots. */
export const pitchOptions = { limbs: true };
export function setPitchLimbs(on: boolean) { pitchOptions.limbs = on; }

interface Body { x: number; y: number; heading: number; stride: number; kickAt: number; kickAngle: number }
const SKIN = '#F1C9A5';

/** One player from above: boots, arms, shoulders in the kit colour, head. Everything hangs off where he is facing. */
function drawFigure(ctx: CanvasRenderingContext2D, x: number, y: number, body: Body, look: {
  kit: string; outline: string; focus: boolean; keeper: boolean;
  /** 0 → 1 swing of a kick, or null. */
  kick: number | null; kickAngle: number;
  /** Arms thrown up: a goal. */
  joy: number;
  /** Arms flung wide towards a shot: the keeper. */
  dive: number;
  /** In the air: for a header or a bicycle kick. */
  air: number;
  bicycle: number;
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
    else if (look.bicycle > 0) { reach = -1.9 * look.bicycle * (s === 1 ? 1 : 0.7); }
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

/** A card held up, or hanging over whoever was booked. */
function drawCard(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size: number) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.12);
  ctx.beginPath(); ctx.roundRect(-size * 0.36, -size * 0.5, size * 0.72, size, size * 0.1);
  ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = size * 0.07; ctx.strokeStyle = '#0B0F12'; ctx.stroke();
  ctx.restore();
}
const CARD = { red: '#E5322D', yellow: '#FFD84D' } as const;

function drawPitch(ctx: CanvasRenderingContext2D) {
  for (let stripe = 0; stripe < 10; stripe++) {
    ctx.fillStyle = stripe % 2 === 0 ? '#2F8F3A' : '#2A8334';
    ctx.fillRect((W / 10) * stripe, 0, W / 10 + 0.05, H);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 0.28;
  ctx.strokeRect(0, 0, W, H);
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, H / 2, 9.15, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, H / 2, 0.45, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.fill();
  for (const side of [0, 1]) {
    const x = side === 0 ? 0 : W;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? 0 : W - 16.5, H / 2 - 20.15, 16.5, 40.3);
    ctx.strokeRect(side === 0 ? 0 : W - 5.5, H / 2 - 9.16, 5.5, 18.32);
    ctx.beginPath(); ctx.arc(x + dir * 11, H / 2, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + dir * 11, H / 2, 9.15, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93); ctx.stroke();
    // Goal and net.
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(side === 0 ? -2.2 : W, H / 2 - 3.66, 2.2, 7.32);
    ctx.strokeRect(side === 0 ? -2.2 : W, H / 2 - 3.66, 2.2, 7.32);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
  }
}

/**
 * The match from above: 22 players and the ball, drawn every frame from the
 * script. During a highlight the view closes in on the move.
 */
export function MatchPitch({ script, colors, getElapsedMs, shootout = null, className = '' }: MatchPitchProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spots = useMemo(() => script.teams.map(formationSpots), [script]);
  const elapsedRef = useRef(getElapsedMs);
  const shootoutRef = useRef(shootout);
  useEffect(() => { elapsedRef.current = getElapsedMs; shootoutRef.current = shootout; }, [getElapsedMs, shootout]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let raf = 0;
    let zoom = 0;
    let close = 0;
    const trail: { x: number; y: number }[] = [];
    const bodies = new Map<string, Body>();
    let lastAt = performance.now();
    let lastBall = { x: 0, y: 0 };
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const draw = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      const pens = shootoutRef.current;
      const frame = pens
        ? shootoutFrameAt(script, spots, pens.kicks, pens.getElapsedMs(), pens.totalMs)
        : frameAt(script, spots, elapsedRef.current());
      const bx = (frame.ball.x / 100) * W;
      const by = (frame.ball.y / 100) * H;
      zoom += ((still ? 0 : frame.drama) - zoom) * 0.12;

      const margin = 3;
      const base = Math.min(canvas.width / (W + margin * 2), canvas.height / (H + margin * 2));
      close += ((still ? 0 : (frame.close ?? 0) * frame.drama) - close) * 0.08;
      const scale = base * (1 + zoom * 0.55 + close * 0.5);
      // What the picture is about: the ball, or the man who has just scored or been sent off.
      const lookX = frame.camera ? (frame.camera.x / 100) * W : bx;
      const lookY = frame.camera ? (frame.camera.y / 100) * H : by;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#143D1E';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Keep the whole pitch centred when wide, and the ball in view when close.
      const viewW = canvas.width / scale;
      const viewH = canvas.height / scale;
      const cx = (W / 2) * (1 - zoom) + Math.max(viewW / 2 - margin, Math.min(W + margin - viewW / 2, lookX)) * zoom;
      const cy = (H / 2) * (1 - zoom) + Math.max(viewH / 2 - margin, Math.min(H + margin - viewH / 2, lookY)) * zoom;
      ctx.setTransform(scale, 0, 0, scale, canvas.width / 2 - cx * scale, canvas.height / 2 - cy * scale);

      drawPitch(ctx);

      if (frame.goalSide !== null) {
        // The net lights up behind the keeper who was beaten. In a shootout both sides shoot at the right-hand goal.
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(pens || frame.goalSide === 0 ? W : -2.2, H / 2 - 3.66, 2.2, 7.32);
      }

      const at = performance.now();
      const dt = Math.max(0.001, Math.min(0.1, (at - lastAt) / 1000));
      lastAt = at;
      const ballSpeed = Math.hypot(bx - lastBall.x, by - lastBall.y) / dt;
      const ballAngle = Math.atan2(by - lastBall.y, bx - lastBall.x);
      lastBall = { x: bx, y: by };

      const radius = 1.45;
      frame.dots.forEach((dot, index) => {
        const x = (dot.x / 100) * W;
        const y = (dot.y / 100) * H;
        if (pitchOptions.limbs) {
          const key = `${dot.side}-${dot.index}`;
          const body = bodies.get(key) ?? { x, y, heading: dot.side === 0 ? 0 : Math.PI, stride: index, kickAt: -1, kickAngle: 0 };
          bodies.set(key, body);
          const vx = (x - body.x) / dt, vy = (y - body.y) / dt;
          const speed = Math.min(40, Math.hypot(vx, vy));
          body.x = x; body.y = y;
          // He looks where he is going; standing, he looks at the ball.
          const want = speed > 1.2 ? Math.atan2(vy, vx) : Math.atan2(by - y, bx - x);
          const turn = Math.atan2(Math.sin(want - body.heading), Math.cos(want - body.heading));
          body.heading += turn * Math.min(1, dt * 9);
          body.stride += dt * (3 + speed * 1.5);
          // A touch: the ball leaves his feet at pace.
          const near = Math.hypot(bx - x, by - y) < 2.6;
          if (near && ballSpeed > 16 && at - body.kickAt > 450 && frame.ball.height < 2) { body.kickAt = at; body.kickAngle = ballAngle; }
          const focused = index === frame.focus;
          const act = frame.acts?.[key];
          const strike = focused ? frame.strike ?? null : null;
          const sinceKick = (at - body.kickAt) / 260;
          const struck = strike?.kind === 'foot' || strike?.kind === 'volley';
          const kick = struck ? strike.k : sinceKick >= 0 && sinceKick < 1 ? sinceKick : null;
          // The goal the ball is struck at is the near one: his own, for an own goal.
          const goalX = x > W / 2 ? W : 0;
          // The keeper spreads himself when the ball is coming at his goal fast.
          const ownGoalX = dot.side === 0 ? 0 : W;
          const incoming = dot.keeper && ballSpeed > 14 && Math.abs(bx - ownGoalX) < 26 ? 1 : 0;
          drawFigure(ctx, x, y, body, {
            kit: dot.keeper ? '#1B1F23' : colors[dot.side],
            outline: dot.keeper ? colors[dot.side] : focused ? '#FFFFFF' : 'rgba(255,255,255,0.85)',
            focus: focused,
            keeper: dot.keeper,
            kick,
            kickAngle: struck ? Math.atan2(H / 2 - y, goalX - x) : body.kickAngle,
            joy: (frame.joySide ?? frame.goalSide) === dot.side && !dot.keeper ? 1 : 0,
            dive: incoming,
            air: strike && strike.kind !== 'foot' ? Math.sin(strike.k * Math.PI) * (strike.kind === 'volley' ? 0.45 : 1) : 0,
            bicycle: strike?.kind === 'bicycle' ? Math.sin(strike.k * Math.PI) : 0,
            speed,
            act,
          });
          if (act === 'yellow') drawCard(ctx, x, y - 3.6, CARD.yellow, 2.6);
          return;
        }
        ctx.beginPath(); ctx.ellipse(x + 0.25, y + 0.55, radius * 0.95, radius * 0.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = dot.keeper ? '#1B1F23' : colors[dot.side];
        ctx.fill();
        ctx.lineWidth = index === frame.focus ? 0.5 : 0.28;
        ctx.strokeStyle = dot.keeper ? colors[dot.side] : index === frame.focus ? '#FFFFFF' : 'rgba(255,255,255,0.85)';
        ctx.stroke();
      });

      if (frame.referee) {
        const x = (frame.referee.x / 100) * W, y = (frame.referee.y / 100) * H;
        const body = bodies.get('referee') ?? { x, y, heading: 0, stride: 0, kickAt: -1, kickAngle: 0 };
        bodies.set('referee', body);
        const speed = Math.min(40, Math.hypot(x - body.x, y - body.y) / dt);
        const turn = Math.atan2(by - y, bx - x);
        body.x = x; body.y = y; body.heading += Math.atan2(Math.sin(turn - body.heading), Math.cos(turn - body.heading)) * Math.min(1, dt * 9); body.stride += dt * (3 + speed * 1.5);
        drawFigure(ctx, x, y, body, { kit: '#0B0F12', outline: '#C8FF3D', focus: false, keeper: false, kick: null, kickAngle: 0, joy: 0, dive: 0, air: 0, bicycle: 0, speed });
        if (frame.referee.card) {
          ctx.beginPath(); ctx.moveTo(x + 0.7, y - 0.6); ctx.lineTo(x + 1.3, y - 2.6); ctx.lineWidth = 0.45; ctx.lineCap = 'round'; ctx.strokeStyle = '#0B0F12'; ctx.stroke();
          drawCard(ctx, x + 1.5, y - 4.1, CARD[frame.referee.card], 3);
        }
      }

      if (frame.focus !== null && zoom > 0.25) {
        const dot = frame.dots[frame.focus];
        const name = script.teams[dot.side].players[dot.index]?.name ?? '';
        const short = name.includes(' ') ? name.slice(name.lastIndexOf(' ') + 1) : name;
        ctx.font = '600 2.3px system-ui, sans-serif';
        ctx.textAlign = 'center';
        const tx = (dot.x / 100) * W;
        const ty = (dot.y / 100) * H - 2.6;
        const tw = ctx.measureText(short).width + 1.6;
        ctx.globalAlpha = Math.min(1, (zoom - 0.25) * 3);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(tx - tw / 2, ty - 2.2, tw, 2.9);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(short, tx, ty);
        ctx.globalAlpha = 1;
      }

      // Ball: shadow on the grass, the ball lifted by its height, a short trail when it is struck.
      trail.push({ x: bx, y: by - frame.ball.height * 0.35 });
      if (trail.length > 7) trail.shift();
      if (frame.drama > 0.5) {
        trail.forEach((point, index) => {
          ctx.beginPath(); ctx.arc(point.x, point.y, 0.5 * (index / trail.length), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${0.08 * index})`; ctx.fill();
        });
      }
      ctx.beginPath(); ctx.ellipse(bx + 0.2, by + 0.3, 0.75, 0.45, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
      ctx.beginPath(); ctx.arc(bx, by - frame.ball.height * 0.35, 0.78 + frame.ball.height * 0.03, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.lineWidth = 0.14; ctx.strokeStyle = '#1B1F23'; ctx.stroke();

      raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [colors, script, spots]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full rounded-2xl ${className}`}
      style={{ aspectRatio: `${W + 6} / ${H + 6}` }}
      role="img"
      aria-label="Match pitch"
    />
  );
}

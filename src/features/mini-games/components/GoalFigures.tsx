'use client';

/**
 * The players and the ball of a Guess the Goal replay, drawn as in the Auction match: seen from above, with arms and
 * legs that run, pass, strike, jump, dive and celebrate. It lies over the board's pitch and arrows. Where everybody is
 * comes from the replay time alone; only which way somebody turns and how far he is in his stride is carried along from
 * picture to picture, and after a jump in time it starts afresh.
 */

import { useEffect, useLayoutEffect, useRef } from 'react';
import { drawFigure, type Body } from '@/features/auction2/figure';
import { clamp, CONTACT, drawStrike, ease, meeting } from '@/features/auction2/strike';
import type { BoardView } from '../lib/boardView';
import { easeInOut, sampleTimeline, type TacticsGoalDef, type TacticsSample, type Timeline } from '../lib/tacticsEngine';

const L = 105;
const W = 68;
const KIT = { attack: '#E23C34', defense: '#1D3461', keeper: '#F2A900' } as const;
/** Larger than life, or nobody sees on a phone what he does. */
const SIZE = 1.5;
/** A jump in the replay longer than this is no movement. */
const JUMP_S = 0.5;
/** How long a strike takes from the first movement to the last, and how much larger the man who strikes is then. */
const STRIKE_S = 1.05;
const STRIKE_SIZE = 1.35;

/** A body, and how fast it was at the last picture: drawn again at the same moment, nobody stops running. */
type Man = Body & { speed: number };

/** Whoever runs out over the line is drawn on it: the board ends just behind, and he would be cut in two. */
const inside = (at: number, end: number) => Math.max(0, Math.min(end, at));

const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

function paint(ctx: CanvasRenderingContext2D, goal: TacticsGoalDef, timeline: Timeline, sample: TacticsSample, t: number, dt: number, bodies: Map<string, Man>) {
  const shot = timeline.steps.findLast((step) => step.kind === 'shot');
  // Everything here is along the pitch first: the board lies on its side.
  const strike = shot?.strike ?? 'foot';
  // He comes to the ball in the second before, and stays there; the ball comes to him only at the last moment, and flies straight on from there.
  const spot = shot ? sampleTimeline(goal, timeline, shot.start).players[shot.player] : null;
  const met = shot && spot ? meeting(strike, Math.atan2(W / 2 - spot[0], L - spot[1]), SIZE * STRIKE_SIZE, { x: shot.from[1] - spot[1], y: shot.from[0] - spot[0] },
    ease(clamp(t - shot.start + 1)), t < shot.start ? ease(clamp((t - shot.start) / 0.3 + 1)) : 1 - easeInOut(clamp((t - shot.start) / (shot.end - shot.start)))) : null;
  const ballX = sample.ball[1] + (met?.ball.x ?? 0), ballY = sample.ball[0] + (met?.ball.y ?? 0);
  const k = shot ? (t - shot.start) / STRIKE_S + CONTACT : -1;
  const striking = k >= 0 && k <= 1;
  const flying = shot !== undefined && t >= shot.start && t < shot.end + 0.5;
  const scored = shot !== undefined && t > shot.end + 0.1;
  // Whoever strikes the ball lies over the men round him.
  const over = (id: string) => (striking && id === shot?.player ? 1 : 0);
  const order = [...goal.players].sort((a, b) => over(a.id) - over(b.id) || sample.players[a.id][0] - sample.players[b.id][0]);
  for (const player of order) {
    const scorer = player.id === shot?.player;
    const [spotY, spotX] = sample.players[player.id];
    const drawnY = inside(spotY, W), drawnX = inside(spotX, L);
    const x = drawnX + (scorer && met ? met.man.x : 0), y = drawnY + (scorer && met ? met.man.y : 0);
    const known = bodies.get(player.id);
    const body = known ?? { x, y, heading: Math.atan2(ballY - y, ballX - x), stride: 0, kickAt: 0, kickAngle: 0, speed: 0 };
    bodies.set(player.id, body);
    const vx = dt > 0 ? (x - body.x) / dt : 0, vy = dt > 0 ? (y - body.y) / dt : 0;
    const speed = dt > 0 ? Math.min(12, Math.hypot(vx, vy)) * 1.6 : body.speed;
    body.speed = speed;
    body.x = x; body.y = y;
    const his = scorer && striking;
    const keeper = player.team === 'keeper';
    const atGoal = Math.atan2(W / 2 - drawnY, L - drawnX);
    // He looks where he runs; standing, he looks at the ball. For a bicycle kick his back is to the goal.
    let want = speed > 1.6 && !(keeper && flying) ? Math.atan2(vy, vx) : Math.atan2(ballY - y, ballX - x);
    if (his) want = strike === 'bicycle' ? atGoal + Math.PI : atGoal;
    body.heading += turnTo(body.heading, want) * Math.min(1, dt * (his ? 16 : 9));
    body.stride += dt * (2 + speed * 1.5);
    const pass = timeline.steps.find((step) => step.kind === 'pass' && step.player === player.id && t > step.start - 0.1 && t < step.start + 0.2);
    const grow = his ? 1 + (STRIKE_SIZE - 1) * Math.min(1, Math.sin(k * Math.PI) * 1.6) : 1;
    // The wall goes up as the free kick is hit.
    const wall = strike === 'freekick' && shot && player.team === 'defense' && Math.hypot(x - shot.from[1], y - shot.from[0]) < 13 && x > shot.from[1] ? Math.sin(clamp((t - shot.start) / 0.75) * Math.PI) : 0;
    ctx.save();
    ctx.translate(x, y); ctx.scale(SIZE * grow, SIZE * grow); ctx.translate(-x, -y);
    if (his) drawStrike(ctx, x, y, { move: strike, k, angle: atGoal, kit: KIT[player.team], outline: 'rgba(255,255,255,0.95)' });
    else drawFigure(ctx, x, y, body, {
      kit: KIT[player.team], outline: 'rgba(255,255,255,0.9)', focus: false, keeper,
      kick: pass ? (t - pass.start + 0.1) / 0.3 : null,
      kickAngle: pass ? Math.atan2(pass.to[0] - y, pass.to[1] - x) : atGoal,
      joy: scored && player.team === 'attack' ? 1 : 0,
      dive: keeper && flying ? 1 : 0,
      air: t < (shot?.end ?? 0) + 0.3 ? wall : 0, speed,
    });
    ctx.restore();
  }
  const h = sample.ballH;
  ctx.beginPath(); ctx.ellipse(ballX + 0.2 + h * 1.4, ballY + 0.5 + h * 2, 0.8, 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
  ctx.beginPath(); ctx.arc(ballX, ballY - h * 2.2, 0.85 + h * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 0.35; ctx.strokeStyle = '#111111'; ctx.stroke();
}

export function GoalFigures({ goal, timeline, t, view }: { goal: TacticsGoalDef; timeline: Timeline; t: number; view: BoardView }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const before = useRef<{ goal: TacticsGoalDef; t: number; bodies: Map<string, Man> } | null>(null);
  const redraw = useRef<() => void>(() => undefined);

  useLayoutEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return;
    const draw = () => {
      const width = Math.round(element.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      const height = Math.round(element.clientHeight * Math.min(2, window.devicePixelRatio || 1));
      if (width === 0) return;
      if (element.width !== width || element.height !== height) { element.width = width; element.height = height; }
      const scale = width / view.w;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale);
      let last = before.current;
      if (!last || last.goal !== goal || t < last.t || t - last.t > JUMP_S) {
        // So that nobody stands wrong after a jump, the moment before it is looked at first.
        const from = Math.max(0, t - 0.1);
        last = { goal, t: from, bodies: new Map(goal.players.map((player) => {
          const at = sampleTimeline(goal, timeline, from), now = sampleTimeline(goal, timeline, t);
          const [y, x] = at.players[player.id], [toY, toX] = now.players[player.id];
          const moves = Math.hypot(toX - x, toY - y) > 0.15;
          return [player.id, { x, y, heading: moves ? Math.atan2(toY - y, toX - x) : Math.atan2(at.ball[0] - y, at.ball[1] - x), stride: 0, kickAt: 0, kickAngle: 0, speed: 0 }];
        })) };
      }
      paint(ctx, goal, timeline, sampleTimeline(goal, timeline, t), t, t - last.t, last.bodies);
      before.current = { ...last, t };
    };
    redraw.current = draw;
    draw();
  }, [goal, timeline, t, view]);

  useEffect(() => {
    if (!canvas.current || typeof ResizeObserver === 'undefined') return;
    const resized = new ResizeObserver(() => redraw.current());
    resized.observe(canvas.current);
    return () => resized.disconnect();
  }, []);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}

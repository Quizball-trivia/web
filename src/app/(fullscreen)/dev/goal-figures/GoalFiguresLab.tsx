'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { drawFigure, type Body } from '@/features/auction2/figure';
import { CONTACT, drawStrike, type StrikeMove } from '@/features/auction2/strike';
import { aspectOf } from '@/features/mini-games/lib/boardView';
import { useBoardView } from '@/features/mini-games/lib/useBoardView';
import { TacticsBoard2D } from '@/features/mini-games/components/TacticsBoard2D';
import { buildTimeline, type TacticsGoalDef, type TacticsPlayerDef, type TacticsStepDef } from '@/features/mini-games/lib/tacticsEngine';

export interface LabGoal { slug: string; title: string; players: TacticsPlayerDef[]; steps: TacticsStepDef[] }
const MOVES: ReadonlyArray<[StrikeMove, string]> = [['foot', 'Shot'], ['volley', 'Volley'], ['header', 'Header'], ['bicycle', 'Bicycle kick'], ['freekick', 'Free kick'], ['chip', 'Chip']];
const SPEEDS = [['Normal', 1], ['Slow', 0.35]] as const;

function Move({ move, name, speed }: { move: StrikeMove; name: string; speed: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current; const ctx = element?.getContext('2d');
    if (!element || !ctx) return;
    let frame = 0; const from = performance.now();
    const draw = () => {
      const width = element.clientWidth * 2, height = element.clientHeight * 2;
      if (element.width !== width) { element.width = width; element.height = height; }
      const t = (((performance.now() - from) / 1000) * speed) % 1.9, k = Math.min(1, t / 1.05);
      ctx.setTransform(width / 20, 0, 0, width / 20, 0, 0);
      ctx.fillStyle = '#5da95b'; ctx.fillRect(0, 0, 20, 15);
      const X = 5.5, y = 7.8, past = Math.max(0, t - CONTACT * 1.05);
      const hit = { foot: [1.25, 0.5], volley: [2.3, 1.8], header: [2.1, 0], bicycle: [0.4, 0.75], freekick: [1.25, 0.5], chip: [1.25, 0.5] }[move];
      const ground = move === 'foot' || move === 'freekick' || move === 'chip';
      const before = ground ? 0 : Math.max(0, CONTACT - k) * 11;
      const over = move === 'chip' ? Math.max(0, Math.sin(Math.min(1, past / 0.8) * Math.PI)) * 2.4 : move === 'freekick' ? Math.sin(Math.min(1, past / 0.6) * Math.PI) * 0.9 : ground ? 0.1 : 0.8;
      const ballX = X + hit[0] * 1.35 + past * (move === 'chip' ? 11 : 20), ballY = y + hit[1] * 1.35 - before - (move === 'freekick' ? Math.sin(Math.min(1, past / 0.6) * Math.PI) * 1.8 : 0);
      const stand = (x: number, at: number, keeper: boolean, air: number, dive: number) => {
        const body: Body = { x, y: at, heading: Math.PI, stride: 0, kickAt: 0, kickAngle: 0 };
        ctx.save(); ctx.translate(x, at); ctx.scale(1.25, 1.25); ctx.translate(-x, -at);
        drawFigure(ctx, x, at, body, { kit: keeper ? '#F2A900' : '#1D3461', outline: '#FFFFFF', focus: false, keeper, kick: null, kickAngle: 0, joy: 0, dive, air, speed: 0 }); ctx.restore();
      };
      const jump = Math.max(0, Math.sin(Math.min(1, past / 0.7) * Math.PI));
      if (move === 'freekick') for (const at of [4.9, 8, 11.1]) stand(13.5, at, false, past > 0 ? jump : 0, 0);
      if (move === 'chip') stand(13, y + 0.6, true, 0, past > 0.05 ? 1 : 0);
      ctx.save(); ctx.translate(X, y); ctx.scale(1.35, 1.35); ctx.translate(-X, -y);
      drawStrike(ctx, X, y, { move, k, angle: 0, kit: '#E23C34', outline: '#FFFFFF' }); ctx.restore();
      ctx.beginPath(); ctx.ellipse(ballX + over * 0.5, ballY + 0.55 + over, 0.6, 0.42, 0, 0, 7); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fill();
      ctx.beginPath(); ctx.arc(ballX, ballY - over * 0.6, 0.62 * (1 + over * 0.22), 0, 7); ctx.fillStyle = '#FFF'; ctx.fill(); ctx.lineWidth = 0.16; ctx.strokeStyle = '#111'; ctx.stroke();
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [move, speed]);
  return <figure className="m-0"><canvas ref={canvas} className="block aspect-[4/3] w-full rounded-xl" /><figcaption className="mt-1.5 text-center text-sm font-bold text-white">{name}</figcaption></figure>;
}

function Replay({ goal, speed }: { goal: LabGoal; speed: number }) {
  const def = useMemo(() => ({ ...goal, id: goal.slug, options: [], answerIndex: 0, funFact: '', bonus: { question: '', options: [], answerIndex: 0 } }) as TacticsGoalDef, [goal]);
  const timeline = useMemo(() => buildTimeline(def), [def]);
  const view = useBoardView(def, timeline);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return;
    let frame = 0; let last = performance.now();
    const step = (now: number) => { const dt = ((now - last) / 1000) * speed; last = now; setT((was) => (was > timeline.duration + 1.6 ? 0 : was + dt)); frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, timeline]);
  return (
    <div>
      <div className="w-full overflow-hidden rounded-2xl" style={{ aspectRatio: aspectOf(view) }}><TacticsBoard2D goal={def} timeline={timeline} t={t} goalFlash={t >= timeline.duration - 0.05} /></div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={() => setPlaying((was) => !was)} className="h-11 w-24 shrink-0 rounded-xl bg-brand-yellow text-sm font-bold text-black">{playing ? 'Pause' : 'Play'}</button>
        <input aria-label="Time" type="range" min={0} max={timeline.duration + 1.6} step={0.01} value={t} onChange={(event) => { setPlaying(false); setT(Number(event.target.value)); }} className="w-full" />
      </div>
    </div>
  );
}

export function GoalFiguresLab({ goals }: { goals: LabGoal[] }) {
  const [at, setAt] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const goal = goals[at];
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 font-poppins text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">Guess the Goal: new players</h1>
        <div className="flex gap-2">{SPEEDS.map(([name, value]) => <button key={name} type="button" aria-pressed={speed === value} onClick={() => setSpeed(value)} className="h-11 rounded-xl border border-white/25 px-4 text-sm font-bold aria-pressed:bg-white aria-pressed:text-black">{name}</button>)}</div>
      </div>
      <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{MOVES.map(([move, name]) => <Move key={move} move={move} name={name} speed={speed} />)}</section>
      {goal ? (
        <section className="mt-8">
          <select aria-label="Goal" value={at} onChange={(event) => setAt(Number(event.target.value))} className="mb-3 h-11 w-full rounded-xl border border-white/25 bg-black px-3 text-sm font-bold text-white">
            {goals.map((g, i) => <option key={g.slug} value={i}>{g.title}{(() => { const strike = g.steps.findLast((s) => s.kind === 'shot')?.strike; return strike && strike !== 'foot' ? ` (${MOVES.find(([m]) => m === strike)![1].toLowerCase()})` : ''; })()}</option>)}
          </select>
          <Replay key={goal.slug} goal={goal} speed={speed} />
        </section>
      ) : <p className="mt-8 text-sm text-white/80">No local goals: put a pack at .dev-data/goal-figures.json.</p>}
    </main>
  );
}

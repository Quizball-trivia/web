'use client';

/**
 * /dev/quiz-match — the Quiz Match storyboard: every screen, animation and event in order, from the Play card to full
 * time, each rendered by the real component from fixture state. A step is shown inside an iframe of this same page
 * (`?step=<id>&embed=1[&as=opponent]`) so the components' own media queries see a real phone or desktop width; a
 * two-seat step shows you and your opponent side by side.
 */

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Monitor, RotateCcw, Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CHAPTERS, STEPS, stepNumber, type StepStatus, type StoryStep } from './storyboard.steps';
import { SEATS } from './storyboard.fixtures';
import type { As } from './StoryScenes';

type Device = 'phone' | 'desktop';

const DEVICE: Record<Device, { w: number; h: number }> = { phone: { w: 390, h: 844 }, desktop: { w: 1280, h: 800 } };

const STATUS: Record<StepStatus, { label: string; className: string }> = {
  live: { label: 'Live', className: 'bg-brand-green text-white' },
  prototype: { label: 'Prototype', className: 'bg-brand-yellow text-black' },
  missing: { label: 'Missing', className: 'bg-brand-red text-white' },
};

function StatusChip({ status, small = false }: { status: StepStatus; small?: boolean }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center rounded-full font-black uppercase tracking-wide', small ? 'px-1.5 text-[9px] leading-4' : 'px-2.5 py-0.5 text-[11px]', STATUS[status].className)}>
      {STATUS[status].label}
    </span>
  );
}

function readParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    embed: params.get('embed') === '1',
    step: params.get('step') ?? params.get('s'),
    as: (params.get('as') === 'opponent' ? 'opponent' : 'you') as As,
    device: (params.get('d') === 'desktop' ? 'desktop' : 'phone') as Device,
  };
}

export function QuizMatchStoryboard() {
  const [params] = useState(readParams);
  if (params.embed) {
    const step = STEPS.find((s) => s.id === params.step) ?? STEPS[0];
    return <StepHost step={step} as={params.as} />;
  }
  return <Board initialStep={params.step} initialDevice={params.device} />;
}

/** One step, full page (inside the iframe): restarted every `loop` ms, with its scripted taps. */
export function StepHost({ step, as }: { step: StoryStep; as: As }) {
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!step.loop) return;
    const id = window.setInterval(() => setRun((r) => r + 1), step.loop);
    return () => window.clearInterval(id);
  }, [step.loop]);
  useEffect(() => {
    const ids = (step.clicks ?? []).map(({ at, target }) =>
      window.setTimeout(() => (document.querySelector(target) as HTMLElement | null)?.click(), at),
    );
    return () => ids.forEach(window.clearTimeout);
  }, [step, run]);
  return <Fragment key={run}>{step.render(as)}</Fragment>;
}

function useBox(): [(el: HTMLDivElement | null) => void, { w: number; h: number }] {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    observer.current = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.current.observe(el);
  }, []);
  return [ref, size];
}

function Board({ initialStep, initialDevice }: { initialStep: string | null; initialDevice: Device }) {
  const [index, setIndex] = useState(() => Math.max(0, STEPS.findIndex((s) => s.id === initialStep)));
  const [device, setDevice] = useState<Device>(initialDevice);
  const [replay, setReplay] = useState(0);
  const step = STEPS[index];
  const go = useCallback((next: number) => setIndex(Math.min(STEPS.length - 1, Math.max(0, next))), []);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('s', step.id);
    url.searchParams.set('d', device);
    window.history.replaceState(null, '', url);
  }, [step.id, device]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (e.key === 'r') setReplay((n) => n + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index]);

  const railRef = useRef<HTMLElement>(null);
  useEffect(() => {
    railRef.current?.querySelector(`[data-story-step="${step.id}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [step.id]);

  const counts = useMemo(() => {
    const c = { live: 0, prototype: 0, missing: 0 };
    for (const s of STEPS) c[s.status] += 1;
    return c;
  }, []);

  return (
    <div className="flex h-dvh flex-col bg-surface-page font-poppins text-white md:flex-row" data-story-board>
      <aside ref={railRef} className="hidden w-[300px] shrink-0 flex-col overflow-y-auto border-r border-white/10 md:flex">
        <div className="sticky top-0 z-10 border-b border-white/10 bg-surface-page px-4 py-3">
          <div className="text-[10px] font-black uppercase tracking-[0.18em] text-brand-yellow">Dev · /dev/quiz-match</div>
          <h1 className="text-lg font-black uppercase leading-tight">Kick Off storyboard</h1>
          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] text-white/60">
            {(Object.keys(counts) as StepStatus[]).map((s) => (
              <span key={s} className="inline-flex items-center gap-1"><StatusChip status={s} small /> {counts[s]}</span>
            ))}
            <span className="text-white/40">· {STEPS.length} steps</span>
          </div>
        </div>
        <nav className="flex flex-col gap-3 p-2 pb-6">
          {CHAPTERS.map((chapter) => (
            <div key={chapter.id}>
              <div className="px-2 pb-1 text-[10px] font-black uppercase tracking-[0.14em] text-white/45">{chapter.id} · {chapter.title}</div>
              <ul>
                {STEPS.filter((s) => s.chapter === chapter.id).map((s) => {
                  const i = STEPS.indexOf(s);
                  return (
                    <li key={s.id}>
                      <button type="button" onClick={() => go(i)} data-story-step={s.id}
                        className={cn('flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] leading-tight', i === index ? 'bg-white/15 font-bold' : 'text-white/75 hover:bg-white/5')}>
                        <span className="w-8 shrink-0 tabular-nums text-white/40">{stepNumber(s)}</span>
                        <span className="min-w-0 flex-1">{s.title}</span>
                        {s.status !== 'live' && <span className={cn('size-2 shrink-0 rounded-full', s.status === 'prototype' ? 'bg-brand-yellow' : 'bg-brand-red')} />}
                        {s.dual && <span className="shrink-0 text-[9px] text-white/35">2×</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="shrink-0 border-b border-white/10 px-4 py-3">
          <div className="md:hidden">
            <label className="sr-only" htmlFor="story-step">Step</label>
            <select id="story-step" value={step.id} onChange={(e) => go(STEPS.findIndex((s) => s.id === e.target.value))}
              className="mb-2 h-10 w-full rounded-lg bg-white/10 px-2 text-[13px] font-bold text-white">
              {CHAPTERS.map((chapter) => (
                <optgroup key={chapter.id} label={`${chapter.id} · ${chapter.title}`} className="bg-neutral-900">
                  {STEPS.filter((s) => s.chapter === chapter.id).map((s) => (
                    <option key={s.id} value={s.id} className="bg-neutral-900">{stepNumber(s)} {s.title}{s.status === 'live' ? '' : ` (${STATUS[s.status].label})`}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="text-[12px] font-black tabular-nums text-white/45">{stepNumber(step)} · {index + 1}/{STEPS.length}</span>
            <h2 className="min-w-0 text-[15px] font-black uppercase leading-tight md:text-lg" data-story-title>{step.title}</h2>
            <StatusChip status={step.status} />
            {step.dual && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-white/70">You | Opponent</span>}
          </div>
          <p className="mt-1 max-w-4xl text-[12px] leading-snug text-white/70 md:text-[13px]" data-story-caption>{step.caption}</p>
          <p className="mt-0.5 truncate font-mono text-[10px] text-white/35">{step.file}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <ToolButton onClick={() => go(index - 1)} disabled={index === 0} label="Prev"><ChevronLeft className="size-4" /></ToolButton>
            <ToolButton onClick={() => go(index + 1)} disabled={index === STEPS.length - 1} label="Next"><ChevronRight className="size-4" /></ToolButton>
            <ToolButton onClick={() => setReplay((n) => n + 1)} label="Replay"><RotateCcw className="size-4" /></ToolButton>
            <div className="ml-auto flex rounded-full bg-white/10 p-0.5">
              {(['phone', 'desktop'] as const).map((d) => (
                <button key={d} type="button" onClick={() => setDevice(d)} data-story-device={d}
                  className={cn('inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-bold uppercase', device === d ? 'bg-white text-black' : 'text-white/70')}>
                  {d === 'phone' ? <Smartphone className="size-3.5" /> : <Monitor className="size-3.5" />}{d}
                </button>
              ))}
            </div>
          </div>
        </header>
        <Stage step={step} device={device} replay={replay} />
      </main>
    </div>
  );
}

function ToolButton({ onClick, disabled, label, children }: { onClick: () => void; disabled?: boolean; label: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} data-story-tool={label.toLowerCase()}
      className="inline-flex h-8 items-center gap-1 rounded-full bg-white/10 px-3 text-[11px] font-bold uppercase hover:bg-white/15 disabled:opacity-35">
      {children}{label}
    </button>
  );
}

const GAP = 16;
const LABEL_H = 22;

/** The step at the chosen device size, scaled down to fit; two seats side by side for a two-seat step. */
function Stage({ step, device, replay }: { step: StoryStep; device: Device; replay: number }) {
  const [ref, box] = useBox();
  const seats: As[] = step.dual ? ['you', 'opponent'] : ['you'];
  const { w, h } = DEVICE[device];
  const totalW = seats.length * w + (seats.length - 1) * GAP;
  const scale = box.w > 0 ? Math.min(1, (box.w - 8) / totalW, (box.h - LABEL_H - 8) / h) : 0;
  return (
    <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden bg-black/40 p-2">
      {scale > 0 && (
        <div className="flex justify-center" style={{ gap: GAP * scale }}>
          {seats.map((as) => (
            <div key={as} className="flex flex-col items-center">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-white/60" style={{ height: LABEL_H }}>
                <span className={cn('size-2 rounded-full', as === 'you' ? 'bg-brand-blue' : 'bg-brand-red')} />
                {as === 'you' ? `You · ${SEATS.player.name}` : `Opponent · ${SEATS.opponent.name}`}
              </div>
              <div className="overflow-hidden rounded-[14px] ring-1 ring-white/15" style={{ width: w * scale, height: h * scale }}>
                <iframe
                  key={`${step.id}-${as}-${device}-${replay}`}
                  title={`${step.title} — ${as}`}
                  src={`/dev/quiz-match?step=${encodeURIComponent(step.id)}&embed=1${as === 'opponent' ? '&as=opponent' : ''}`}
                  className="origin-top-left border-0 bg-surface-page"
                  style={{ width: w, height: h, transform: `scale(${scale})` }}
                  data-story-frame={as}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

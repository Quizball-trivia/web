'use client';

import { useState } from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { pickCell, pickName, type Seat, type TttState } from './ttt3d.game';
import type { useTttGame } from './useTttGame';

type Act = Parameters<ReturnType<typeof useTttGame>['act']>[0];

/** One beat of the tour: who must be on turn (or what must be true) and the action it fires. */
interface Step {
  label: string;
  ready: (s: TttState, live: boolean) => boolean;
  act: (s: TttState) => Act;
}

const turnOf = (seat: Seat) => (s: TttState, live: boolean) => live && s.turn === seat;
const right = (cell: number) => (s: TttState): Act => ({ type: 'answer', cell, name: pickName(s, cell, Math.random, 1) });
const wrong = (s: TttState): Act => {
  const cell = pickCell(s.cells, s.turn);
  return { type: 'answer', cell, name: pickName(s, cell, Math.random, 0) };
};
const over = (s: TttState) => s.status === 'won' || s.status === 'drawn';

/** Every moment the game has, in an order that plays out: a won board, a lost board, an agreed draw. */
const TOUR: Step[] = [
  { label: 'Walk-on (new match)', ready: () => true, act: () => ({ type: 'start' }) },
  { label: 'You claim the centre', ready: turnOf('you'), act: right(4) },
  { label: 'Rival gives a wrong name', ready: turnOf('rival'), act: wrong },
  { label: 'You give a wrong name', ready: turnOf('you'), act: wrong },
  { label: 'Rival claims a corner', ready: turnOf('rival'), act: right(0) },
  { label: 'Your clock runs out', ready: turnOf('you'), act: () => ({ type: 'timeout', force: true }) },
  { label: 'Rival skips', ready: turnOf('rival'), act: () => ({ type: 'skip' }) },
  { label: 'You claim the top right', ready: turnOf('you'), act: right(2) },
  { label: 'Rival claims the top middle', ready: turnOf('rival'), act: right(1) },
  { label: 'You offer a draw', ready: turnOf('you'), act: () => ({ type: 'requestDraw' }) },
  { label: 'Rival declines', ready: (s) => s.draw.pending === 'you', act: () => ({ type: 'answerDraw', accept: false }) },
  { label: 'You complete the line: win + celebration', ready: turnOf('you'), act: right(6) },
  { label: 'Next board (rival opens)', ready: over, act: () => ({ type: 'next' }) },
  { label: 'Rival claims the centre', ready: turnOf('rival'), act: right(4) },
  { label: 'You claim the top middle', ready: turnOf('you'), act: right(1) },
  { label: 'Rival claims a corner', ready: turnOf('rival'), act: right(0) },
  { label: 'You claim the top right', ready: turnOf('you'), act: right(2) },
  { label: 'Rival completes the line: you lose', ready: turnOf('rival'), act: right(8) },
  { label: 'Next board (you open)', ready: over, act: () => ({ type: 'next' }) },
  { label: 'You offer a draw', ready: turnOf('you'), act: () => ({ type: 'requestDraw' }) },
  { label: 'Rival accepts: board drawn, match over', ready: (s) => s.draw.pending === 'you', act: () => ({ type: 'answerDraw', accept: true }) },
];

const STATUS: Record<TttState['status'], string> = { intro: 'Walk-on', play: 'Playing', won: 'Board won', drawn: 'Board drawn' };

/**
 * The /dev/ttt-3d playground (owner 12-04): nobody moves on their own and the clock is off; every move and every
 * stage moment is a button, so each animation can be watched one at a time. The tour steps through all of them.
 */
export function TttPlayground({ state, live, act, onClose }: { state: TttState; live: boolean; act: (a: Act) => void; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const [cell, setCell] = useState<number | null>(null);
  const step = TOUR[at];
  const stepReady = !!step && step.ready(state, live);
  const who = state.turn === 'you' ? 'You' : 'Rival';
  const free = (i: number) => !state.cells[i];
  const target = cell !== null && free(cell) ? cell : pickCell(state.cells, state.turn);
  const busy = state.status === 'play' && !live && !state.draw.pending;
  const status = state.draw.pending ? 'Draw offered: rival to answer' : busy ? 'Animation playing…' : state.status === 'play' ? `${who} to move` : STATUS[state.status];

  const run = (a: Act) => {
    act(a);
    setCell(null);
  };

  return (
    <aside className="fixed left-3 top-16 z-[80] w-[300px] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl bg-[#0B1430]/95 p-4 font-poppins text-white shadow-xl ring-1 ring-white/10 backdrop-blur" data-ttt-playground>
      <div className="flex items-center justify-between">
        <div className="text-[13px] font-black uppercase tracking-wide">Playground</div>
        <button type="button" onClick={onClose} className="text-[11px] font-bold uppercase text-white/50 hover:text-white">Close</button>
      </div>
      <div className="mt-1 text-[12px] font-semibold text-white/60" data-ttt-pg-status>
        Board {state.series.game} · {status} · You {state.series.you}–{state.series.rival}
      </div>

      <section className="mt-4">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/50">Tour · {Math.min(at + 1, TOUR.length)}/{TOUR.length}</div>
          <button type="button" onClick={() => setAt(0)} className="flex items-center gap-1 text-[11px] font-bold text-white/50 hover:text-white"><RotateCcw className="size-3" />Restart</button>
        </div>
        <div className="mt-2 rounded-xl bg-white/[0.05] p-3">
          <div className="text-[13px] font-bold">{step ? step.label : 'Tour done'}</div>
          {step && !stepReady && <div className="mt-1 text-[11px] text-white/45">{busy ? 'Waiting for the animation…' : 'Not ready: the board is in another state (Restart, or use the buttons below).'}</div>}
          <button type="button" disabled={!stepReady} onClick={() => { run(step!.act(state)); setAt((n) => n + 1); }}
            className="mt-2.5 flex h-10 w-full items-center justify-center gap-1 rounded-[10px] bg-brand-yellow text-[13px] font-black uppercase text-black disabled:opacity-35" data-ttt-pg-next>
            Play this step <ChevronRight className="size-4" />
          </button>
        </div>
        <ol className="mt-2 space-y-0.5 text-[11px]">
          {TOUR.map((s, i) => (
            <li key={i}>
              <button type="button" onClick={() => setAt(i)} className={cn('w-full truncate rounded px-1.5 py-0.5 text-left', i === at ? 'bg-white/10 font-bold text-white' : i < at ? 'text-white/35' : 'text-white/60 hover:text-white')}>
                {i + 1}. {s.label}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-4">
        <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/50">Free play · {state.turn === 'you' ? 'your' : 'rival’s'} move</div>
        <div className="mt-2 grid w-[120px] grid-cols-3 gap-1">
          {state.cells.map((c, i) => (
            <button key={i} type="button" disabled={!!c} onClick={() => setCell(i)} aria-label={`Square ${i + 1}`}
              className={cn('h-9 rounded-md text-[10px] font-black', c ? (c.by === 'you' ? 'bg-brand-cyan/70 text-black' : 'bg-brand-red-soft/70 text-black') : target === i ? 'bg-brand-yellow text-black' : 'bg-white/10 hover:bg-white/20')}>
              {c ? (c.by === 'you' ? 'YOU' : 'RIV') : ''}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <PgButton disabled={!live} onClick={() => run(right(target)(state))}>✓ Right answer</PgButton>
          <PgButton disabled={!live} onClick={() => run(wrong(state))}>✗ Wrong answer</PgButton>
          <PgButton disabled={!live} onClick={() => run({ type: 'skip' })}>Skip</PgButton>
          <PgButton disabled={!live} onClick={() => run({ type: 'timeout', force: true })}>Time runs out</PgButton>
          <PgButton disabled={!live || state.turn !== 'you'} onClick={() => run({ type: 'requestDraw' })}>Offer draw</PgButton>
          <PgButton disabled={!state.draw.pending} onClick={() => run({ type: 'answerDraw', accept: true })}>Rival accepts</PgButton>
          <PgButton disabled={!state.draw.pending} onClick={() => run({ type: 'answerDraw', accept: false })}>Rival declines</PgButton>
          <PgButton disabled={!over(state)} onClick={() => run({ type: 'next' })}>Next board</PgButton>
        </div>
      </section>

      <section className="mt-4">
        <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/50">Moments</div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <PgButton onClick={() => run({ type: 'preview', what: 'intro' })}>Walk-on again</PgButton>
          <PgButton onClick={() => run({ type: 'start' })}>New match</PgButton>
          <PgButton onClick={() => run({ type: 'preview', what: 'celebrate', by: 'you' })}>Your celebration</PgButton>
          <PgButton onClick={() => run({ type: 'preview', what: 'celebrate', by: 'rival' })}>Rival celebration</PgButton>
        </div>
      </section>
    </aside>
  );
}

function PgButton({ disabled, onClick, children }: { disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="h-8 rounded-lg bg-white/[0.08] px-2 text-[11px] font-bold text-white/85 hover:bg-white/[0.14] disabled:opacity-30">
      {children}
    </button>
  );
}

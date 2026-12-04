'use client';

/**
 * The 3D Tic-Tac-Toe HUD: crisp 2D over the stage, never part of the 3D image — the two seats and the series score, the
 * turn clock, skip / request draw, the name input for the square you picked, and the result.
 */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Flag, SkipForward, Trophy, X } from 'lucide-react';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { suggest, type TttBoard } from './ttt3d.fixtures';
import { SERIES_WINS, TURN_MS, turnDeadline, usedNames, type Seat, type TttState } from './ttt3d.game';

function SeatChip({ name, look, color, wins, active, align }: { name: string; look: AvatarCustomization; color: string; wins: number; active: boolean; align: 'left' | 'right' }) {
  return (
    <div className={cn('flex min-w-0 flex-1 basis-0 items-center gap-2', align === 'right' && 'flex-row-reverse text-right')}>
      <span className={cn('grid size-9 shrink-0 sm:size-10 place-items-center overflow-hidden rounded-full border-[3px] bg-black/30 transition-shadow', active && 'shadow-[0_0_0_3px_rgba(255,255,255,0.35)]')} style={{ borderColor: color }}>
        <AvatarDisplay customization={look} size="xs" className="size-8 sm:size-9" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-xs font-extrabold uppercase leading-tight text-white sm:text-sm">{name}</span>
        <span className={cn('mt-0.5 flex gap-1', align === 'right' && 'justify-end')} aria-label={`${wins} won`}>
          {Array.from({ length: SERIES_WINS }, (_, i) => (
            <span key={i} className="block size-2 rounded-full border border-white/60" style={{ background: i < wins ? color : 'transparent' }} />
          ))}
        </span>
      </span>
    </div>
  );
}

/** The turn clock: its own 4 Hz re-render, nothing else ticks. */
function TurnClock({ state, color }: { state: TttState; color: string }) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 250);
    return () => window.clearInterval(id);
  }, []);
  const running = state.status === 'play' && !state.draw.pending && now >= state.lockedUntil;
  const left = running ? Math.min(TURN_MS, Math.max(0, turnDeadline(state) - now)) : TURN_MS;
  const k = left / TURN_MS;
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid size-10 place-items-center" role="timer" aria-label={`${Math.ceil(left / 1000)} seconds left`}>
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle cx="18" cy="18" r={r} fill="rgba(0,0,0,0.35)" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
        <circle cx="18" cy="18" r={r} fill="none" stroke={left < 5000 ? '#FF4B4B' : color} strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - k)} style={{ transition: 'stroke-dashoffset 0.25s linear' }} />
      </svg>
      <span className="relative text-sm font-black tabular-nums text-white">{Math.ceil(left / 1000)}</span>
    </span>
  );
}

export function TopBar({
  state,
  names,
  looks,
  colors,
  barRef,
}: {
  state: TttState;
  names: Record<Seat, string>;
  looks: Record<Seat, AvatarCustomization>;
  colors: Record<Seat, string>;
  barRef: (el: HTMLDivElement | null) => void;
}) {
  const turnText = state.status === 'intro' ? 'Walk-on…' : state.status === 'won' ? (state.winner === 'you' ? 'Three in a row!' : 'Rival got three') : state.status === 'drawn' ? 'Board drawn' : state.turn === 'you' ? 'Your turn' : "Rival's turn";
  return (
    <div ref={barRef} className="pointer-events-none absolute inset-x-0 top-0 z-20 px-3 pt-[max(10px,env(safe-area-inset-top))] font-poppins">
      <div className="pointer-events-auto mx-auto flex max-w-[720px] items-center justify-between gap-2 rounded-2xl border border-white/10 bg-surface-page/75 px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.35)] backdrop-blur-md">
        <SeatChip name={names.you} look={looks.you} color={colors.you} wins={state.series.you} active={state.turn === 'you' && state.status === 'play'} align="left" />
        <div className="flex shrink-0 flex-col items-center gap-0.5">
          <span className="text-[10px] font-bold uppercase tracking-wide text-brand-slate-light">Game {state.series.game} · best of 3</span>
          <div className="flex items-center gap-2">
            <span className="text-lg font-black tabular-nums text-white" aria-label="Series score">
              {state.series.you}–{state.series.rival}
            </span>
            <TurnClock state={state} color={colors[state.turn]} />
          </div>
          <span className="text-[10px] font-extrabold uppercase text-white" aria-live="polite">
            {turnText}
          </span>
        </div>
        <SeatChip name={names.rival} look={looks.rival} color={colors.rival} wins={state.series.rival} active={state.turn === 'rival' && state.status === 'play'} align="right" />
      </div>
    </div>
  );
}

/** A short line under the top bar (a miss, a skip, a declined draw). */
export function NoteToast({ note, top }: { note: TttState['note']; top: number }) {
  const [expired, setExpired] = useState<TttState['note']>(null);
  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(() => setExpired(note), 2600);
    return () => window.clearTimeout(id);
  }, [note]);
  const shown = note && note !== expired ? note : null;
  if (!shown) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 z-20 flex justify-center px-3 font-poppins" style={{ top }} role="status">
      <span className={cn('rounded-full px-3 py-1 text-xs font-bold text-white shadow-lg', shown.tone === 'bad' ? 'bg-brand-red-deep' : shown.tone === 'good' ? 'bg-brand-green' : 'bg-surface-page/85')}>{shown.text}</span>
    </div>
  );
}

function NameSheet({ board, cell, used, onSubmit, onCancel }: { board: TttBoard; cell: number; used: Set<string>; onSubmit: (name: string) => void; onCancel: () => void }) {
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, [cell]);
  const options = useMemo(() => suggest(text, used), [text, used]);
  const row = board.rows[Math.floor(cell / 3)];
  const col = board.cols[cell % 3];
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onSubmit(options[0] && !options.includes(text) && options.length === 1 ? options[0] : text);
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-white">
          Name a player: <span style={{ color: row.color }}>{row.label}</span> × <span style={{ color: col.color }}>{col.label}</span>
        </p>
        <button type="button" onClick={onCancel} className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Pick another square">
          <X className="size-4" />
        </button>
      </div>
      <div className="flex gap-2">
        <input
          ref={input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a name…"
          aria-label="Player name"
          autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-xl border-2 border-white/20 bg-black/40 px-3 text-sm font-semibold text-white outline-none placeholder:text-white/40 focus:border-brand-cyan"
        />
        <button type="submit" disabled={!text.trim()} className="h-11 shrink-0 rounded-xl bg-brand-green px-4 text-sm font-extrabold uppercase text-white disabled:opacity-40">
          Play
        </button>
      </div>
      {options.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Suggestions">
          {options.map((name) => (
            <button key={name} type="button" onClick={() => onSubmit(name)} className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20">
              {name}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}

export function BottomBar({
  state,
  live,
  selected,
  board,
  showResult,
  onSubmit,
  onCancel,
  onSkip,
  onDraw,
  onNext,
  barRef,
}: {
  state: TttState;
  live: boolean;
  selected: number | null;
  board: TttBoard;
  showResult: boolean;
  onSubmit: (name: string) => void;
  onCancel: () => void;
  onSkip: () => void;
  onDraw: () => void;
  onNext: () => void;
  barRef: (el: HTMLDivElement | null) => void;
}) {
  const used = useMemo(() => usedNames(state), [state]);
  const yours = live && state.turn === 'you';
  const done = state.status === 'won' || state.status === 'drawn';
  const drawCooling = state.turnNumber < state.draw.cooldownUntilTurn;
  let body: ReactNode;
  if (done && showResult) {
    const title = state.status === 'drawn' ? (state.note?.text === 'Draw agreed' ? 'Draw agreed' : 'Grid locked — a draw') : state.winner === 'you' ? `You win game ${state.series.game}!` : `Rival wins game ${state.series.game}`;
    const series = state.series.over ? (state.series.you > state.series.rival ? 'You take the series' : state.series.rival > state.series.you ? 'Rival takes the series' : 'Series drawn') : `Series ${state.series.you}–${state.series.rival}`;
    body = (
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Trophy className={cn('size-6 shrink-0', state.winner === 'you' ? 'text-brand-yellow' : 'text-brand-slate-light')} />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-white">{title}</p>
            <p className="text-xs font-semibold text-brand-slate-light">{series}</p>
          </div>
        </div>
        <button type="button" onClick={onNext} className="h-11 shrink-0 rounded-xl bg-brand-green px-4 text-sm font-extrabold uppercase text-white">
          {state.series.over ? 'Play again' : 'Next board'}
        </button>
      </div>
    );
  } else if (yours && selected !== null) {
    body = <NameSheet key={selected} board={board} cell={selected} used={used} onSubmit={onSubmit} onCancel={onCancel} />;
  } else {
    const hint = done ? (state.status === 'drawn' ? 'Board drawn' : state.winner === 'you' ? 'Three in a row!' : 'Rival got three in a row') : state.draw.pending ? 'Draw offered…' : state.status === 'intro' ? 'The teams walk out…' : yours ? 'Pick a square' : state.turn === 'rival' && state.status === 'play' ? 'Rival is thinking…' : 'Wait for your turn';
    body = (
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 text-sm font-bold text-white">{hint}</p>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={onSkip} disabled={!yours} className="flex h-10 items-center gap-1 rounded-xl bg-white/10 px-3 text-xs font-extrabold uppercase text-white hover:bg-white/20 disabled:opacity-35">
            <SkipForward className="size-4" /> Skip
          </button>
          <button type="button" onClick={onDraw} disabled={!yours || drawCooling} className="flex h-10 items-center gap-1 rounded-xl bg-white/10 px-3 text-xs font-extrabold uppercase text-white hover:bg-white/20 disabled:opacity-35">
            <Flag className="size-4" /> Draw
          </button>
        </div>
      </div>
    );
  }
  return (
    <div ref={barRef} className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3 pb-[max(12px,env(safe-area-inset-bottom))] font-poppins">
      <div className="pointer-events-auto mx-auto max-w-[720px] rounded-2xl border border-white/10 bg-surface-page/80 p-3 shadow-[0_-8px_24px_rgba(0,0,0,0.35)] backdrop-blur-md">{body}</div>
    </div>
  );
}

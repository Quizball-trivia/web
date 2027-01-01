'use client';

/**
 * The small live parts around a question: where each player is with it, whose answer is whose, the reading time, and
 * moving on early from what is only being shown.
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Eye, FastForward, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import type { AvatarCustomization } from '@/types/game';
import type { ZoneSide } from './zoneMatch.rules';
import { fill } from './zoneMatch.copy';
import { useZoneCopy } from './useZoneCopy';
import { isLongWord } from './zoneMatch.words';
import { SIDE_COLOR } from './zoneMatch3d.layout';

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

export interface StatusSeat {
  name: string;
  avatarCustomization: AvatarCustomization | null;
}
export type StatusSeats = Record<ZoneSide, StatusSeat>;

const NO_LOOK: AvatarCustomization = { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' };

/** A player's face in their side's colour. */
function Face({ seat, side, className }: { seat: StatusSeat; side: ZoneSide; className?: string }) {
  return (
    <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded-full', className)} style={{ background: SIDE_COLOR[side] }}>
      <AvatarDisplay customization={seat.avatarCustomization ?? NO_LOOK} size="xs" className="size-full" />
    </span>
  );
}

export type PickResult = 'right' | 'wrong' | null;

function ResultDot({ result }: { result: Exclude<PickResult, null> }) {
  return (
    <span className={cn('grid place-items-center rounded-full ring-2 ring-white', result === 'right' ? 'bg-brand-green text-surface-page' : 'bg-brand-red text-play-ink')}>
      {result === 'right' ? <Check className="size-3" strokeWidth={4} /> : <X className="size-3" strokeWidth={4} />}
    </span>
  );
}

/**
 * Who tapped this answer: a face on its corner, yours on the left and theirs on the right, half outside so the answer
 * itself is never covered. `faded`: an earlier try.
 */
export function PickMark({ seat, side, result, faded = false }: { seat: StatusSeat; side: ZoneSide; result: PickResult; faded?: boolean }) {
  const mine = side === 'player';
  return (
    <motion.span
      className={cn('pointer-events-none absolute -top-3 z-[12]', mine ? 'left-1' : 'right-1')}
      initial={{ scale: 0, y: -10 }}
      animate={{ scale: faded ? 0.8 : [0, 1.3, 1], y: 0, opacity: faded ? 0.75 : 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      title={seat.name}
      data-zm-pick={side}
      data-zm-pick-result={result ?? undefined}
    >
      <Face seat={seat} side={side} className="size-8 border-2 border-white shadow-lg" />
      {result && <span className={cn('absolute -bottom-1', mine ? '-right-2' : '-left-2')}><ResultDot result={result} /></span>}
    </motion.span>
  );
}

export type SideStatus = 'thinking' | 'typing' | 'in' | 'right' | 'wrong' | 'none';

const LOOK: Record<SideStatus, string> = {
  thinking: 'bg-line/40 text-white/70',
  typing: 'bg-line/60 text-white',
  in: 'bg-brand-yellow text-surface-page',
  right: 'bg-brand-green text-surface-page',
  wrong: 'bg-brand-red text-play-ink',
  none: 'bg-line/40 text-white/70',
};

function Sign({ of: Icon, word }: { of: typeof Check; word: string }) {
  return <span className="grid min-w-0 flex-1 place-items-center" data-zm-status-sign><Icon className="size-5" strokeWidth={4} aria-hidden /><span className="sr-only">{word}</span></span>;
}

/** Where one player is with the open question: the same size whatever it says, so nothing moves. */
export function StatusChip({ seat, side, status: now, time = null }: { seat: StatusSeat; side: ZoneSide; status: SideStatus; time?: string | null }) {
  const { c } = useZoneCopy();
  const words: Record<SideStatus, string> = { thinking: c.stage.thinking, typing: c.stage.typing, in: c.live.answered, right: c.live.right, wrong: c.live.wrong, none: c.sky.noAnswer };
  // A long word gives up its dots, and beside a time the whole word gives way to its sign (Georgian on a phone).
  const long = isLongWord(words[now], time ? 8 : 10);
  const sign = long && time ? (now === 'right' ? Check : now === 'wrong' ? X : null) : null;
  const done = now !== 'thinking' && now !== 'typing' && now !== 'none';
  return (
    <motion.div
      key={now}
      className={cn('flex h-9 min-w-0 items-center gap-1.5 rounded-full py-0.5 pl-0.5 pr-3 text-sm leading-none', side === 'opponent' && 'flex-row-reverse pl-3 pr-0.5', LOOK[now])}
      style={poppins}
      initial={done ? { scale: 0.86 } : false}
      animate={{ scale: done ? [0.86, 1.08, 1] : 1 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      data-zm-side-status={side}
      data-zm-status-now={now}
      aria-label={`${side === 'player' ? c.common.you : seat.name}: ${words[now]}${time ? ` ${time}` : ''}`}
    >
      <Face seat={seat} side={side} className="size-8" />
      {sign ? <Sign of={sign} word={words[now]} /> : <span className={cn('min-w-0 flex-1 truncate text-center', long && 'text-xs sm:text-sm')}>{long ? words[now].replace(/(…|\.{3})$/, '') : words[now]}</span>}
      {time && <span className="shrink-0 tabular-nums">{time}</span>}
    </motion.div>
  );
}

/** Both players, side by side: always there. */
export function StatusRow({ seats, status, times, className }: { seats: StatusSeats; status: Record<ZoneSide, SideStatus>; times?: Record<ZoneSide, string | null>; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-2.5', className)} data-zm-status>
      <StatusChip seat={seats.player} side="player" status={status.player} time={times?.player} />
      <StatusChip seat={seats.opponent} side="opponent" status={status.opponent} time={times?.opponent} />
    </div>
  );
}

/** While the question is read: how much of the reading time is gone, filling along the foot of its box. */
export function ReadingBar({ leftMs, totalMs }: { leftMs: number; totalMs: number }) {
  // From where it stood when it came up; it runs on by itself.
  const [from] = useState(() => ({ k: Math.min(1, Math.max(0, 1 - leftMs / totalMs)), s: Math.max(0, leftMs) / 1000 }));
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-2 h-1.5 overflow-hidden rounded-full bg-line/60" data-zm-reading aria-hidden>
      <motion.div className="h-full w-full origin-left rounded-full bg-brand-yellow" initial={{ scaleX: from.k }} animate={{ scaleX: 1 }} transition={{ duration: from.s, ease: 'linear' }} />
    </div>
  );
}

/** In the clock's place while the question is read: the time to answer has not started. */
export function ReadingClock() {
  return (
    <div className="grid place-items-center rounded-xl bg-brand-blue text-white" data-question-timer="reading">
      <Eye className="size-6 sm:size-7" aria-hidden />
    </div>
  );
}

/** What is on screen may be left early once both ask: whether each has, and how to ask. */
export interface SkipState {
  you: boolean;
  them: boolean;
  onSkip: () => void;
}

/**
 * Move on early: it goes as soon as both have tapped, and shows who has. `small`: in the clock's place (the picture
 * alone); otherwise a pill with the word.
 */
export function SkipButton({ skip, name, small = false, className }: { skip: SkipState; name: string; small?: boolean; className?: string }) {
  const { c } = useZoneCopy();
  const { you, them } = skip;
  return (
    <motion.button
      type="button"
      onClick={() => { if (!you) skip.onSkip(); }}
      disabled={you}
      aria-label={you ? fill(c.live.skipWaiting, { name }) : them ? fill(c.live.skipReady, { name }) : c.live.skip}
      className={cn(
        'pointer-events-auto flex items-center justify-center font-bold transition-colors',
        small ? 'size-full flex-col gap-1 rounded-xl' : 'h-10 gap-2.5 rounded-full px-5 text-sm',
        you ? 'bg-line text-white' : 'bg-brand-yellow text-surface-page hover:bg-brand-yellow-deep',
        className,
      )}
      style={poppins}
      animate={them && !you ? { scale: [1, 1.07, 1] } : { scale: 1 }}
      transition={them && !you ? { duration: 0.7, repeat: Infinity } : { duration: 0.15 }}
      whileTap={you ? undefined : { scale: 0.94 }}
      data-zm-skip={you ? 'waiting' : them ? 'ready' : 'open'}
    >
      {you ? <Check className="size-5" strokeWidth={3.5} /> : <FastForward className="size-5" fill="currentColor" />}
      {!small && <span className="leading-none">{c.live.skip}</span>}
      {/* Who has asked: you, then them. */}
      <span className="flex gap-1" aria-hidden>
        {([['player', you], ['opponent', them]] as const).map(([side, on]) => (
          <span key={side} className="size-2.5 rounded-full border border-white/80 transition-colors" style={{ background: on ? SIDE_COLOR[side] : 'rgba(9,18,27,0.35)' }} />
        ))}
      </span>
    </motion.button>
  );
}

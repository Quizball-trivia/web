'use client';

/**
 * The category draft before the match (engine v4): from a shared pool each player bans one category (together, the
 * rival's ban hidden until both are in) — a tap bans, no confirm — then they take turns until each holds five; a taken
 * card flies to its taker's row in the slim hands strip above the pool. Every card shows both players' record in it.
 * One banner above the hands always says whose move it is and what to do (ban / pick / wait), in the mover's colour.
 * The server runs the clock and picks for a player whose time runs out; this screen only sends taps (`onBan`, `onPick`).
 */

/* eslint-disable @next/next/no-img-element -- Category art is a remote image of unknown size. */

import { useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Ban, Check, Hourglass, Pointer, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import {
  CATEGORY_COUNT, DRAFT_ORDER, DRAFT_TURN_MS, draftAvailable, draftBest, draftPercent, draftTurnSide,
  type Category, type DraftState,
} from './zoneMatch.machine';
import { HIDDEN_BAN } from './zoneMatch.view';
import type { ZoneMatchSeat } from './ZoneMatchStage';
import { fill } from './zoneMatch.copy';
import { useZoneCopy } from './useZoneCopy';

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
const FLY = { type: 'spring', stiffness: 240, damping: 26 } as const;
const SIDE_TEXT: Record<DuelSide, string> = { player: 'text-brand-blue', opponent: 'text-brand-red-soft' };
const SIDE_RING: Record<DuelSide, string> = { player: 'ring-brand-blue', opponent: 'ring-brand-red-soft' };
const SIDE_BG: Record<DuelSide, string> = { player: 'bg-brand-blue', opponent: 'bg-brand-red-soft' };
const other = (side: DuelSide): DuelSide => (side === 'player' ? 'opponent' : 'player');

/** A long word (GUARDIANES, TRASFERIMENTI) does not fit a phone's category tile at the normal size: smaller instead of broken. */
const nameSize = (name: string) => {
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  return longest >= 11 ? 'text-[8.5px] tracking-tight' : longest >= 9 ? 'text-[10px]' : 'text-[12px]';
};

function Art({ category, className }: { category: Category; className?: string }) {
  if (category.imageUrl) return <img src={category.imageUrl} alt="" draggable={false} className={cn('object-cover', className)} />;
  return <span className={cn('flex items-center justify-center bg-white/[0.06] text-2xl leading-none', className)}>{category.icon ?? '⚽'}</span>;
}

/** The 8-second ring of whoever is choosing (both, during the ban). */
function TurnClock({ left, side }: { left: number; side: DuelSide | 'both' }) {
  const r = 19;
  const circumference = 2 * Math.PI * r;
  const share = Math.max(0, Math.min(1, left / DRAFT_TURN_MS));
  const seconds = Math.ceil(Math.min(left, DRAFT_TURN_MS) / 1000);
  const stroke = side === 'opponent' ? 'hsl(var(--brand-red-soft))' : side === 'player' ? 'hsl(var(--brand-blue))' : 'hsl(var(--brand-yellow))';
  return (
    <span className="relative grid size-11 shrink-0 place-items-center md:size-14" data-zm-draft-clock={seconds}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
        <circle cx="22" cy="22" r={r} fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - share)} style={{ transition: 'stroke-dashoffset 0.12s linear' }} />
      </svg>
      <span className={cn('text-[15px] tabular-nums text-white md:text-[19px]', seconds <= 3 && 'text-brand-red-soft')} style={poppins}>{seconds}</span>
    </span>
  );
}

/** Whose pick each of the ten turns is, filled as they are made. */
function OrderStrip({ draft, picking, label }: { draft: DraftState; picking: boolean; label: string }) {
  return (
    <div className="flex items-center gap-1" aria-hidden data-zm-draft-order>
      <span className="mr-1 hidden text-[10px] uppercase tracking-[0.12em] text-white/45 sm:inline" style={poppins}>{label}</span>
      {DRAFT_ORDER.map((slot, i) => {
        const side: DuelSide = slot === 0 ? draft.firstPick : other(draft.firstPick);
        const done = i < draft.turn || draft.step === 'done';
        const now = picking && i === draft.turn;
        return (
          <span key={i} className={cn('h-1.5 rounded-full transition-all md:h-2', now ? 'w-5 md:w-7' : 'w-2.5 md:w-3.5', SIDE_BG[side], done ? 'opacity-100' : now ? 'animate-pulse opacity-100' : 'opacity-25')} />
        );
      })}
    </div>
  );
}

/** The two steps of the draft, the open one lit: 1 Ban › 2 Pick. */
function Steps({ step }: { step: DraftState['step'] }) {
  const { c } = useZoneCopy();
  const at = step === 'ban' || step === 'banReveal' ? 0 : step === 'pick' ? 1 : 2;
  return (
    <ol className="flex items-center gap-1.5" data-zm-draft-steps={at}>
      {[c.draft.stepBan, c.draft.stepPick].map((label, i) => (
        <li key={label} aria-current={i === at ? 'step' : undefined}
          className={cn('flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] uppercase leading-none md:px-2.5 md:py-1 md:text-[12px]',
            i === at ? 'bg-brand-yellow text-black' : i < at ? 'bg-white/10 text-white/70' : 'bg-white/[0.04] text-white/35')} style={poppins}>
          {i < at ? <Check className="size-3" strokeWidth={4} aria-hidden /> : <span className="tabular-nums">{i + 1}</span>}
          {label}
        </li>
      ))}
    </ol>
  );
}

type CallTone = 'ban' | 'pick' | 'wait' | 'neutral';
const CALL_BOX: Record<CallTone, string> = {
  ban: 'bg-brand-red text-white ring-brand-red',
  pick: 'bg-brand-blue text-white ring-brand-blue',
  wait: 'bg-brand-red/10 text-brand-red-soft ring-brand-red-soft/50',
  neutral: 'bg-white/[0.06] text-white ring-white/15',
};
const CALL_ICON = { ban: Ban, pick: Pointer, wait: Hourglass, neutral: Check } as const;

/** The instruction of the moment: whose move it is and what to do, loud when it is this seat's move. */
function Call({ tone, head, sub }: { tone: CallTone; head: string; sub: string }) {
  const Icon = CALL_ICON[tone];
  const mine = tone === 'ban' || tone === 'pick';
  return (
    <div role="status" aria-live="polite" data-zm-draft-call={tone}
      className={cn('flex items-center gap-2.5 rounded-[14px] px-3 py-2 ring-2 transition-colors md:gap-4 md:px-5 md:py-3.5', CALL_BOX[tone])}>
      <span className={cn('grid size-8 shrink-0 place-items-center rounded-full md:size-11', mine ? 'bg-white/20' : 'bg-white/10')}>
        <Icon className={cn('size-4 md:size-6', mine && 'animate-pulse')} strokeWidth={3} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[14px] uppercase leading-tight md:text-[22px]" style={poppins} data-zm-draft-status>{head}</span>
        {sub && <span className={cn('text-[11px] leading-snug md:text-[14px]', mine ? 'text-white/90' : 'text-white/65')}>{sub}</span>}
      </span>
    </div>
  );
}

/** One slot of a hand in the strip: the category's art (the card flies in here) and its name on one line. */
function Slot({ category, side, auto }: { category: Category | undefined; side: DuelSide; auto: boolean }) {
  const { c } = useZoneCopy();
  return (
    <div className="flex min-w-0 flex-col gap-0.5" data-zm-draft-slot={category?.id ?? ''}>
      <span className={cn('relative block h-8 w-full overflow-hidden rounded-[7px] md:h-11 xl:h-14', category ? cn('ring-2', SIDE_RING[side]) : 'border border-dashed border-white/20 bg-white/[0.03]')}>
        {category && (
          <>
            <motion.div layoutId={`dcat-${category.id}`} transition={FLY} className="absolute inset-0 overflow-hidden rounded-[6px]">
              <Art category={category} className="size-full text-base" />
            </motion.div>
            <motion.span key={`burst-${category.id}`} className="pointer-events-none absolute inset-0 rounded-[6px] bg-brand-yellow"
              initial={{ opacity: 0 }} animate={{ opacity: [0, 0.6, 0] }} transition={{ duration: 0.6, delay: 0.35 }} aria-hidden />
            {auto && (
              <span className="absolute inset-x-0 bottom-0 bg-black/70 text-center text-[7px] uppercase leading-[11px] text-white/90 md:text-[8px] md:leading-[12px]" style={poppins}>{c.draft.auto}</span>
            )}
          </>
        )}
      </span>
      <span className={cn('w-full truncate text-center text-[8px] uppercase leading-[10px] md:text-[10px] md:leading-[12px] xl:text-[11px] xl:leading-[13px]', category ? 'text-white/85' : 'text-transparent')} style={poppins} title={category?.name}>
        {category?.name ?? '·'}
      </span>
    </div>
  );
}

/** One player's hand, one slim row: who, how many of five, the five slots. Glows in its colour on its turn. */
function HandRow({ side, seat, ids, auto, byId, active, className }: { side: DuelSide; seat: ZoneMatchSeat; ids: string[]; auto: string[]; byId: Map<string, Category>; active: boolean; className?: string }) {
  const { c } = useZoneCopy();
  return (
    <section
      className={cn('flex min-w-0 items-center gap-2 rounded-[12px] px-2 py-1.5 ring-1 transition-[box-shadow,background-color] md:px-3 md:py-2', active ? cn('ring-2', SIDE_RING[side], side === 'player' ? 'bg-brand-blue/15' : 'bg-brand-red/15') : 'bg-surface-page/80 ring-white/10', className)}
      data-zm-draft-hand={side} data-active={active || undefined}>
      <div className="flex w-[52px] shrink-0 flex-col gap-0.5 md:w-[80px] lg:w-[112px] xl:w-[150px]">
        <span dir="auto" className={cn('max-w-full self-start truncate text-[11px] uppercase leading-tight md:text-[13px] xl:text-[15px]', SIDE_TEXT[side])} style={poppins}>{side === 'player' ? c.common.you : seat.name}</span>
        <span className="flex items-center gap-1 text-[10px] tabular-nums leading-none text-white/55 md:text-[12px] xl:text-[13px]" style={poppins}>
          {ids.length}/{CATEGORY_COUNT}
          {active && <span className={cn('size-1.5 animate-pulse rounded-full', SIDE_BG[side])} aria-hidden />}
        </span>
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-5 gap-1 md:gap-1.5">
        {Array.from({ length: CATEGORY_COUNT }, (_, i) => (
          <Slot key={ids[i] ?? `empty-${i}`} category={ids[i] ? byId.get(ids[i]) : undefined} side={side} auto={!!ids[i] && auto.includes(ids[i])} />
        ))}
      </div>
    </section>
  );
}

type CardState = { kind: 'open' } | { kind: 'banned'; by: DuelSide[] } | { kind: 'taken'; by: DuelSide } | { kind: 'myBan' };

function Stat({ label, pct, side }: { label: string; pct: number | null; side: DuelSide }) {
  const { locale } = useZoneCopy();
  // "72 %" in French, "%72" in Turkish.
  const shown = pct === null ? '—' : new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(pct / 100);
  return (
    <span className="flex items-baseline gap-1 whitespace-nowrap">
      <span className="text-[9px] uppercase text-white/45 md:text-[10px] xl:text-[11px]" style={poppins}>{label}</span>
      <span className={cn('text-[12px] tabular-nums md:text-[14px] xl:text-[16px]', pct === null ? 'text-white/35' : SIDE_TEXT[side])} style={poppins}>{shown}</span>
    </span>
  );
}

function PoolCard({ category, draft, state, best, banning, disabled, index, takenBy, onTap }: {
  category: Category;
  draft: DraftState;
  state: CardState;
  best: DuelSide[];
  /** The ban step, this seat's ban not in yet: a tap bans at once, so the press shows it (shrink, red ring). */
  banning: boolean;
  disabled: boolean;
  index: number;
  /** Who holds a taken card ("You" or the rival's name). */
  takenBy: string;
  onTap: () => void;
}) {
  const { c } = useZoneCopy();
  const taken = state.kind === 'taken';
  const banned = state.kind === 'banned';
  const gone = taken || banned;
  const live = !disabled && !gone;
  return (
    <motion.button type="button" onClick={onTap} disabled={disabled || gone} data-zm-draft-card={category.id} data-state={state.kind}
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: gone ? 0.5 : 1, y: 0 }} transition={{ delay: Math.min(index * 0.025, 0.35) }}
      whileTap={live ? (banning ? { scale: 0.9 } : { scale: 0.95 }) : undefined}
      className={cn(
        'relative flex min-w-0 items-center gap-2 overflow-hidden rounded-[14px] p-1.5 text-left ring-2 transition-colors md:flex-col md:items-stretch md:gap-0 md:rounded-[16px] md:p-0',
        // A card this seat can tap now wears the colour of the move: red to ban, blue to take.
        state.kind === 'myBan' ? 'bg-brand-red/15 ring-brand-red' : live ? (banning ? 'bg-white/[0.07] ring-brand-red/45' : 'bg-white/[0.07] ring-brand-blue/55') : 'bg-white/[0.05] ring-white/10',
        live && (banning ? 'hover:ring-brand-red active:bg-brand-red/15 active:ring-brand-red' : 'hover:ring-brand-blue'),
      )}>
      <span className="relative block size-14 shrink-0 overflow-hidden rounded-[10px] md:aspect-[4/3] md:size-auto md:w-full md:rounded-none">
        {taken ? (
          <span className={cn('absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-1 text-center uppercase leading-tight', state.by === 'player' ? 'bg-brand-blue/25' : 'bg-brand-red/25')} style={poppins}>
            <span className="text-[8px] text-white/60 md:text-[11px]">{c.draft.taken}</span>
            <span className={cn('max-w-full truncate text-[10px] md:text-[15px]', SIDE_TEXT[state.by])}>{takenBy}</span>
          </span>
        ) : (
          <motion.div layoutId={`dcat-${category.id}`} transition={FLY} className={cn('absolute inset-0', banned && 'grayscale')}>
            <Art category={category} className="size-full" />
          </motion.div>
        )}
        <AnimatePresence>
          {(banned || state.kind === 'myBan') && (
            <motion.span key="x" className="absolute inset-0 grid place-items-center bg-black/35"
              initial={{ opacity: 0, scale: 2.2, rotate: -25 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 18 }}>
              <X className="size-10 text-brand-red drop-shadow md:size-16 xl:size-20" strokeWidth={4} />
            </motion.span>
          )}
        </AnimatePresence>
        {best.length > 0 && !gone && (
          <span className="absolute left-1.5 top-1.5 hidden flex-col items-start gap-1 md:flex">
            {best.map((side) => (
              <span key={side} className={cn('rounded-full px-2 py-1 text-[9px] uppercase leading-none text-white xl:text-[10px]', SIDE_BG[side])} style={poppins}>
                {side === 'player' ? c.draft.yourBest : c.draft.theirBest}
              </span>
            ))}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 md:gap-1 md:px-3 md:pb-3 md:pt-2">
        <span className={cn('line-clamp-2 uppercase text-white md:min-h-[2.4em] md:text-[14px] xl:text-[16px]', nameSize(category.name), 'leading-tight md:leading-tight md:tracking-normal xl:leading-tight')} style={poppins}>{category.name}</span>
        {banned && (
          <span className="text-[10px] uppercase text-brand-red-soft md:text-[12px]" style={poppins}>
            {state.by.length === 2 ? c.draft.banned : state.by[0] === 'player' ? c.draft.yourBan : c.draft.theirBan}
          </span>
        )}
        <span className="flex flex-wrap gap-x-2 gap-y-0 md:gap-x-3">
          <Stat label={c.draft.you} pct={draftPercent(draft, 'player', category.id)} side="player" />
          <Stat label={c.draft.rival} pct={draftPercent(draft, 'opponent', category.id)} side="opponent" />
        </span>
        {best.length > 0 && !gone && (
          <span className="flex gap-1 md:hidden">
            {best.map((side) => (
              <span key={side} className={cn('rounded-full px-1.5 py-0.5 text-[8px] uppercase leading-none text-white', SIDE_BG[side])} style={poppins}>
                {side === 'player' ? c.draft.yourBest : c.draft.theirBest}
              </span>
            ))}
          </span>
        )}
      </span>
    </motion.button>
  );
}

export interface ZoneMatchDraftProps {
  draft: DraftState;
  /** When the open step's clock runs out (the engine's advanceAt), server time. */
  deadline: number | null;
  now: number;
  categories: Category[];
  seats: Record<DuelSide, ZoneMatchSeat>;
  onBan: (categoryId: string) => void;
  onPick: (categoryId: string) => void;
  /** A pick of this seat is on its way (the next tap waits for it). */
  picking?: boolean;
}

export function ZoneMatchDraft({ draft, deadline, now, categories, seats, onBan, onPick, picking = false }: ZoneMatchDraftProps) {
  const { c } = useZoneCopy();
  const byId = useMemo(() => {
    const map = new Map(categories.map((cat) => [cat.id, cat]));
    for (const id of draft.pool) if (!map.has(id)) map.set(id, { id, name: id, imageUrl: null, icon: null });
    return map;
  }, [categories, draft.pool]);
  const left = deadline === null ? 0 : Math.max(0, deadline - now);
  // The lead-in before each clock: the screen comes in, a card lands. A tap then is a double tap, not a choice.
  const inLead = left > DRAFT_TURN_MS;
  const turnSide = draft.step === 'pick' ? draftTurnSide(draft) : null;
  const myTurn = turnSide === 'player' && !picking;
  const pickAgain = myTurn && draft.turn > 0 && draftTurnSide({ ...draft, turn: draft.turn - 1 }) === 'player';
  const banning = draft.step === 'ban' && draft.bans.player === null;
  const available = draftAvailable({ ...draft, bans: { ...draft.bans, opponent: draft.bans.opponent === HIDDEN_BAN ? null : draft.bans.opponent } });
  const best: Record<DuelSide, string | null> = {
    player: draftBest(draft, 'player', available),
    opponent: draftBest(draft, 'opponent', available),
  };

  // "Time's up" when the clock chose for this seat (not for choices it made before this screen opened).
  const autoCount = draft.auto.player.length;
  const [seenAuto, setSeenAuto] = useState(autoCount);
  const [autoNote, setAutoNote] = useState<{ kind: 'ban' | 'pick'; at: number } | null>(null);
  if (autoCount !== seenAuto) {
    setSeenAuto(autoCount);
    const last = draft.auto.player[autoCount - 1];
    if (autoCount > seenAuto) setAutoNote({ kind: draft.bans.player === last && !draft.picks.player.includes(last) ? 'ban' : 'pick', at: now });
  }
  const autoShown = autoNote && now - autoNote.at < 2600 ? autoNote.kind : null;

  const stateOf = (id: string): CardState => {
    const owner = draft.picks.player.includes(id) ? 'player' : draft.picks.opponent.includes(id) ? 'opponent' : null;
    if (owner) return { kind: 'taken', by: owner };
    if (draft.step === 'ban') return draft.bans.player === id ? { kind: 'myBan' } : { kind: 'open' };
    const by = (['player', 'opponent'] as const).filter((side) => draft.bans[side] === id);
    return by.length > 0 ? { kind: 'banned', by } : { kind: 'open' };
  };

  const tap = (id: string) => {
    if (inLead) return;
    // A ban is a tap, like a pick (no confirm): the card shrinks under the finger and the ✕ lands on it at once.
    if (banning) onBan(id);
    else if (myTurn && available.includes(id)) onPick(id);
  };

  // The one instruction on screen: whose move it is and what this seat does about it.
  const name = seats.opponent.name;
  let call: { tone: CallTone; head: string; sub: string };
  if (draft.step === 'ban') {
    call = draft.bans.player === null
      ? { tone: 'ban', head: c.draft.callBan, sub: fill(draft.bans.opponent !== null ? c.draft.callBanRivalIn : c.draft.callBanSub, { name }) }
      : { tone: 'wait', head: c.draft.youBanned, sub: fill(c.draft.callBanWaitSub, { name }) };
  } else if (draft.step === 'banReveal') {
    call = { tone: 'neutral', head: c.draft.bansIn, sub: c.draft.callRevealSub };
  } else if (draft.step === 'pick' && turnSide === 'player') {
    const n = Math.min(draft.picks.player.length + 1, CATEGORY_COUNT);
    call = { tone: 'pick', head: pickAgain ? c.draft.callPickAgain : c.draft.callPick, sub: fill(c.draft.callPickSub, { name, n, total: CATEGORY_COUNT }) };
  } else if (draft.step === 'pick' && turnSide === 'opponent') {
    const after = draftTurnSide({ ...draft, turn: draft.turn + 1 });
    const next = after === 'player' ? c.draft.youNext : after === 'opponent' ? fill(c.draft.theyAgain, { name }) : '';
    call = { tone: 'wait', head: fill(c.draft.theirTurn, { name }), sub: [c.draft.callWaitSub, next].filter(Boolean).join(' ') };
  } else {
    call = { tone: 'neutral', head: c.categories.drafted, sub: '' };
  }
  const clockOn = draft.step === 'ban' || draft.step === 'pick';

  return (
    <LayoutGroup>
      <div className="mx-auto flex max-w-[1560px] flex-col gap-2.5 pb-24 md:gap-3.5 md:pb-4" data-zm-draft={draft.step} data-zm-draft-turn={draft.turn}>
        {/* The steps, the instruction of the moment, then both hands in one slim band with the clock: sticky on a phone,
            so what to do and the hands stay in sight while the pool scrolls under them. */}
        <header className="sticky top-0 z-20 -mx-4 flex flex-col gap-1.5 bg-surface-page-alt/90 px-4 pb-2 pt-2 backdrop-blur md:static md:mx-0 md:gap-2.5 md:bg-transparent md:p-0 md:backdrop-blur-none" data-zm-draft-header>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-[10px] uppercase tracking-[0.18em] text-brand-yellow md:text-[13px]" style={poppins}>{c.draft.title}</h1>
            <Steps step={draft.step} />
            <span className="ml-auto">
              <OrderStrip draft={draft} picking={draft.step === 'pick'} label={c.draft.order} />
            </span>
          </div>
          <Call tone={call.tone} head={call.head} sub={call.sub} />
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-x-3" data-zm-draft-hands>
            <HandRow side="player" seat={seats.player} ids={draft.picks.player} auto={draft.auto.player} byId={byId} active={turnSide === 'player'}
              className="col-start-1 row-start-1" />
            <div className="col-start-2 row-span-2 row-start-1 grid place-items-center md:row-span-1">
              {clockOn ? <TurnClock left={left} side={draft.step === 'ban' ? 'both' : turnSide ?? 'both'} /> : <span className="size-11 md:size-14" aria-hidden />}
            </div>
            <HandRow side="opponent" seat={seats.opponent} ids={draft.picks.opponent} auto={draft.auto.opponent} byId={byId} active={turnSide === 'opponent'}
              className="col-start-1 row-start-2 md:col-start-3 md:row-start-1" />
          </div>
        </header>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3 lg:grid-cols-5 xl:grid-cols-7">
          {draft.pool.map((id, i) => {
            const cat = byId.get(id)!;
            const bestOf = (['player', 'opponent'] as const).filter((side) => best[side] === id);
            const actionable = banning || myTurn;
            return (
              <PoolCard key={id} category={cat} draft={draft} state={stateOf(id)} best={bestOf} banning={banning} index={i}
                takenBy={draft.picks.player.includes(id) ? c.common.you : name} disabled={!actionable} onTap={() => tap(id)} />
            );
          })}
        </div>
        <p className="text-center text-[10px] leading-snug text-white/45 md:text-[12px]" data-zm-draft-legend>{c.draft.statsLegend}</p>

        <AnimatePresence>
          {autoShown && (
            <motion.div key="auto" role="status" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}
              className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] z-40 flex justify-center px-4" data-zm-draft-auto>
              <span className="rounded-full bg-brand-orange px-4 py-2 text-[12px] uppercase text-white shadow-lg" style={poppins}>
                {autoShown === 'ban' ? c.draft.autoBan : c.draft.autoPick}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
}

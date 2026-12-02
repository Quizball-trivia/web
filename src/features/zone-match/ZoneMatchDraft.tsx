'use client';

/**
 * The category draft before the match (engine v4): from a shared pool each player bans one category (together, the
 * rival's ban hidden until both are in) — a tap bans, no confirm — then they take turns until each holds five; a taken
 * card flies to its taker's row in the slim hands strip above the pool. Every card shows both players' record in it.
 * The server runs the clock and picks for a player whose time runs out; this screen only sends taps (`onBan`, `onPick`).
 */

/* eslint-disable @next/next/no-img-element -- Category art is a remote image of unknown size. */

import { useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { X } from 'lucide-react';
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
    <span className="relative grid size-11 shrink-0 place-items-center md:size-12" data-zm-draft-clock={seconds}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
        <circle cx="22" cy="22" r={r} fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - share)} style={{ transition: 'stroke-dashoffset 0.12s linear' }} />
      </svg>
      <span className={cn('text-[15px] tabular-nums text-white', seconds <= 3 && 'text-brand-red-soft')} style={poppins}>{seconds}</span>
    </span>
  );
}

/** Whose pick each of the ten turns is, filled as they are made. */
function OrderStrip({ draft, picking }: { draft: DraftState; picking: boolean }) {
  return (
    <div className="flex items-center gap-1" aria-hidden data-zm-draft-order>
      {DRAFT_ORDER.map((slot, i) => {
        const side: DuelSide = slot === 0 ? draft.firstPick : other(draft.firstPick);
        const done = i < draft.turn || draft.step === 'done';
        const now = picking && i === draft.turn;
        return (
          <span key={i} className={cn('h-1.5 rounded-full transition-all', now ? 'w-5' : 'w-2.5', SIDE_BG[side], done ? 'opacity-100' : now ? 'animate-pulse opacity-100' : 'opacity-25')} />
        );
      })}
    </div>
  );
}

/** One slot of a hand in the strip: the category's art (the card flies in here) and its name on one line. */
function Slot({ category, side, auto }: { category: Category | undefined; side: DuelSide; auto: boolean }) {
  const { c } = useZoneCopy();
  return (
    <div className="flex min-w-0 flex-col gap-0.5" data-zm-draft-slot={category?.id ?? ''}>
      <span className={cn('relative block h-8 w-full overflow-hidden rounded-[7px] md:h-10', category ? cn('ring-2', SIDE_RING[side]) : 'border border-dashed border-white/20 bg-white/[0.03]')}>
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
      <span className={cn('w-full truncate text-center text-[8px] uppercase leading-[10px] md:text-[9px] md:leading-[11px]', category ? 'text-white/85' : 'text-transparent')} style={poppins} title={category?.name}>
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
      className={cn('flex min-w-0 items-center gap-2 rounded-[12px] px-2 py-1.5 ring-1 transition-[box-shadow,background-color]', active ? cn('ring-2', SIDE_RING[side], side === 'player' ? 'bg-brand-blue/15' : 'bg-brand-red/15') : 'bg-surface-page/80 ring-white/10', className)}
      data-zm-draft-hand={side} data-active={active || undefined}>
      <div className="flex w-[52px] shrink-0 flex-col gap-0.5 md:w-[72px]">
        <span className={cn('truncate text-[11px] uppercase leading-tight md:text-[12px]', SIDE_TEXT[side])} style={poppins}>{side === 'player' ? c.common.you : seat.name}</span>
        <span className="flex items-center gap-1 text-[10px] tabular-nums leading-none text-white/55 md:text-[11px]" style={poppins}>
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
      <span className="text-[9px] uppercase text-white/45" style={poppins}>{label}</span>
      <span className={cn('text-[12px] tabular-nums', pct === null ? 'text-white/35' : SIDE_TEXT[side])} style={poppins}>{shown}</span>
    </span>
  );
}

function PoolCard({ category, draft, state, best, banning, disabled, index, onTap }: {
  category: Category;
  draft: DraftState;
  state: CardState;
  best: DuelSide[];
  /** The ban step, this seat's ban not in yet: a tap bans at once, so the press shows it (shrink, red ring). */
  banning: boolean;
  disabled: boolean;
  index: number;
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
        'relative flex min-w-0 items-center gap-2 overflow-hidden rounded-[14px] p-1.5 text-left ring-2 transition-colors md:flex-col md:items-stretch md:gap-0 md:p-0',
        state.kind === 'myBan' ? 'bg-brand-red/15 ring-brand-red' : 'bg-white/[0.05] ring-white/10',
        live && (banning ? 'hover:ring-brand-red/60 active:bg-brand-red/15 active:ring-brand-red' : 'hover:ring-white/35'),
      )}>
      <span className="relative block size-12 shrink-0 overflow-hidden rounded-[10px] md:aspect-[4/3] md:size-auto md:w-full md:rounded-none">
        {taken ? (
          <span className={cn('absolute inset-0 grid place-items-center text-[9px] uppercase text-white/80 md:text-[10px]', state.by === 'player' ? 'bg-brand-blue/25' : 'bg-brand-red/25')} style={poppins}>
            {c.draft.taken}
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
              <X className="size-9 text-brand-red drop-shadow md:size-14" strokeWidth={4} />
            </motion.span>
          )}
        </AnimatePresence>
        {best.length > 0 && !gone && (
          <span className="absolute left-1 top-1 hidden flex-col gap-0.5 md:flex">
            {best.map((side) => (
              <span key={side} className={cn('rounded-full px-1.5 py-0.5 text-[8px] uppercase leading-none text-white', SIDE_BG[side])} style={poppins}>
                {side === 'player' ? c.draft.yourBest : c.draft.theirBest}
              </span>
            ))}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 md:px-2 md:pb-2 md:pt-1.5">
        <span className="line-clamp-2 text-[11px] uppercase leading-tight text-white md:min-h-[2.4em] md:text-[12px]" style={poppins}>{category.name}</span>
        {banned && (
          <span className="text-[10px] uppercase text-brand-red-soft" style={poppins}>
            {state.by.length === 2 ? c.draft.banned : state.by[0] === 'player' ? c.draft.yourBan : c.draft.theirBan}
          </span>
        )}
        <span className="flex flex-wrap gap-x-2 gap-y-0">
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

  const title = draft.step === 'ban' ? c.draft.banTitle : draft.step === 'banReveal' ? c.draft.bansIn : draft.step === 'done' ? c.categories.drafted : c.draft.pickTitle;
  const hint = draft.step === 'ban' || draft.step === 'banReveal' ? c.draft.banHint : c.draft.pickHint;
  let status: string;
  let statusSide: DuelSide | 'both' = 'both';
  if (draft.step === 'ban') {
    // Before your own ban the title says it all; that the rival has banned is worth knowing either way.
    const rivalIn = draft.bans.opponent !== null;
    status = rivalIn ? fill(c.draft.rivalBanned, { name: seats.opponent.name }) : draft.bans.player === null ? '' : fill(c.draft.rivalBanning, { name: seats.opponent.name });
    if (draft.bans.player !== null || rivalIn) statusSide = 'opponent';
  } else if (draft.step === 'pick' && turnSide) {
    statusSide = turnSide;
    status = turnSide === 'player' ? (pickAgain ? c.draft.pickAgain : c.draft.yourTurn) : fill(c.draft.theirTurn, { name: seats.opponent.name });
  } else {
    // The title already says it.
    status = '';
  }
  const clockOn = draft.step === 'ban' || draft.step === 'pick';

  return (
    <LayoutGroup>
      <div className="mx-auto flex max-w-5xl flex-col gap-2.5 pb-24 md:gap-3 md:pb-4" data-zm-draft={draft.step} data-zm-draft-turn={draft.turn}>
        {/* Title, then both hands in one slim band with the clock: sticky on a phone, so the hands stay in sight while
            the pool scrolls under them. */}
        <header className="sticky top-0 z-20 -mx-4 flex flex-col gap-1.5 bg-surface-page-alt/90 px-4 pb-2 pt-2 backdrop-blur md:static md:mx-0 md:gap-2.5 md:bg-transparent md:p-0 md:backdrop-blur-none" data-zm-draft-header>
          <div className="flex items-end gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[10px] uppercase tracking-[0.18em] text-brand-yellow" style={poppins}>{c.draft.title}</div>
              <h1 className="text-[18px] uppercase leading-tight text-white md:text-[28px]" style={poppins}>{title}</h1>
              <div className="mt-1">
                <OrderStrip draft={draft} picking={draft.step === 'pick'} />
              </div>
            </div>
            <span className={cn('min-w-0 max-w-[48%] text-right text-[11px] uppercase leading-tight md:text-[13px]', statusSide === 'both' ? 'text-white/80' : SIDE_TEXT[statusSide])} style={poppins} data-zm-draft-status>
              {status}
            </span>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-x-3" data-zm-draft-hands>
            <HandRow side="player" seat={seats.player} ids={draft.picks.player} auto={draft.auto.player} byId={byId} active={turnSide === 'player'}
              className="col-start-1 row-start-1" />
            <div className="col-start-2 row-span-2 row-start-1 grid place-items-center md:row-span-1">
              {clockOn ? <TurnClock left={left} side={draft.step === 'ban' ? 'both' : turnSide ?? 'both'} /> : <span className="size-11 md:size-12" aria-hidden />}
            </div>
            <HandRow side="opponent" seat={seats.opponent} ids={draft.picks.opponent} auto={draft.auto.opponent} byId={byId} active={turnSide === 'opponent'}
              className="col-start-1 row-start-2 md:col-start-3 md:row-start-1" />
          </div>
        </header>
        <p className="text-[11px] leading-snug text-white/55 md:text-[13px]">{hint}</p>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-5 md:gap-2.5 lg:grid-cols-7">
          {draft.pool.map((id, i) => {
            const cat = byId.get(id)!;
            const bestOf = (['player', 'opponent'] as const).filter((side) => best[side] === id);
            const actionable = banning || myTurn;
            return (
              <PoolCard key={id} category={cat} draft={draft} state={stateOf(id)} best={bestOf} banning={banning} index={i}
                disabled={!actionable} onTap={() => tap(id)} />
            );
          })}
        </div>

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

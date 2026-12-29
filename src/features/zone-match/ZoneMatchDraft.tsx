'use client';

/**
 * The category draft before the match: from a shared pool each player bans two categories (together, the rival's
 * bans hidden until every ban is shown) — a tap bans, no confirm — then what is left is gathered into a deck,
 * shuffled and dealt out on a card table: the deck in the middle, the rival's five across it, yours nearest you.
 * Nobody picks a category. Every card shows both players' record in it. One banner at the top always says what is
 * happening and what to do.
 * The server runs the clock, makes the deal and times it; this screen only sends ban taps (`onBan`) and plays the
 * shuffle and the deal against the server's clock.
 */

/* eslint-disable @next/next/no-img-element -- Category art is a remote image of unknown size. */

import { useMemo } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Ban, Check, Hourglass, Shuffle, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import {
  CATEGORY_COUNT, DRAFT_BAN_MS, DRAFT_BANS, DRAFT_DEAL_MS, draftBans, draftBest, draftDealOrder, draftPercent,
  type Category, type DraftState,
} from './zoneMatch.machine';
import type { ZoneMatchSeat } from './ZoneMatchStage';
import { fill } from './zoneMatch.copy';
import { useZoneCopy } from './useZoneCopy';

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
const FLY = { type: 'spring', stiffness: 240, damping: 26 } as const;
const SIDE_TEXT: Record<DuelSide, string> = { player: 'text-brand-blue', opponent: 'text-brand-red-soft' };
const SIDE_RING: Record<DuelSide, string> = { player: 'ring-brand-blue', opponent: 'ring-brand-red-soft' };
const SIDE_BG: Record<DuelSide, string> = { player: 'bg-brand-blue', opponent: 'bg-brand-red-soft' };

/** The deal, inside the engine's DRAFT_DEAL_MS: the cards gather into a deck, the deck is shuffled, then dealt out. */
export const DEAL_GATHER_MS = 700;
export const DEAL_SHUFFLE_MS = 1300;
/** One card leaves the deck this often: ten cards end 600 ms before the step does, so the last one lands in sight. */
export const DEAL_CARD_MS = 260;

/** How many cards have left the deck `elapsed` ms into the deal (0 while it gathers and shuffles). */
export function dealtCount(elapsed: number, total: number): number {
  const since = elapsed - DEAL_GATHER_MS - DEAL_SHUFFLE_MS;
  return since < 0 ? 0 : Math.min(total, Math.floor(since / DEAL_CARD_MS) + 1);
}

/** A long word (GUARDIANES, TRASFERIMENTI) does not fit a phone's category tile at the normal size: smaller instead of broken. */
const nameSize = (name: string) => {
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  return longest >= 11 ? 'text-[8.5px] tracking-tight' : longest >= 9 ? 'text-[10px]' : 'text-[12px]';
};

function Art({ category, className }: { category: Category; className?: string }) {
  if (category.imageUrl) return <img src={category.imageUrl} alt="" draggable={false} className={cn('object-cover', className)} />;
  return <span className={cn('flex items-center justify-center bg-white/[0.06] text-2xl leading-none', className)}>{category.icon ?? '⚽'}</span>;
}

/** The ban clock, the same for both players. */
function BanClock({ left }: { left: number }) {
  const r = 19;
  const circumference = 2 * Math.PI * r;
  const share = Math.max(0, Math.min(1, left / DRAFT_BAN_MS));
  const seconds = Math.ceil(Math.min(left, DRAFT_BAN_MS) / 1000);
  return (
    <span className="relative grid size-11 shrink-0 place-items-center tall:md:size-14" data-zm-draft-clock={seconds}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
        <circle cx="22" cy="22" r={r} fill="none" stroke="hsl(var(--brand-yellow))" strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - share)} style={{ transition: 'stroke-dashoffset 0.12s linear' }} />
      </svg>
      <span className={cn('text-[15px] tabular-nums text-white tall:md:text-[19px]', seconds <= 3 && 'text-brand-red-soft')} style={poppins}>{seconds}</span>
    </span>
  );
}

/** The two steps of the draft, the open one lit: 1 Ban › 2 Deal. */
function Steps({ at }: { at: number }) {
  const { c } = useZoneCopy();
  return (
    <ol className="flex items-center gap-1.5" data-zm-draft-steps={at}>
      {[c.draft.stepBan, c.draft.stepDeal].map((label, i) => (
        <li key={label} aria-current={i === at ? 'step' : undefined}
          className={cn('flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] uppercase leading-none tall:md:px-2.5 tall:md:py-1 tall:md:text-[12px]',
            i === at ? 'bg-brand-yellow text-black' : i < at ? 'bg-white/10 text-white/70' : 'bg-white/[0.04] text-white/35')} style={poppins}>
          {i < at ? <Check className="size-3" strokeWidth={4} aria-hidden /> : <span className="tabular-nums">{i + 1}</span>}
          {label}
        </li>
      ))}
    </ol>
  );
}

type CallTone = 'ban' | 'wait' | 'deal' | 'neutral';
const CALL_BOX: Record<CallTone, string> = {
  ban: 'bg-brand-red text-white ring-brand-red',
  wait: 'bg-brand-red/10 text-brand-red-soft ring-brand-red-soft/50',
  deal: 'bg-brand-yellow/15 text-brand-yellow ring-brand-yellow/60',
  neutral: 'bg-white/[0.06] text-white ring-white/15',
};
const CALL_ICON = { ban: Ban, wait: Hourglass, deal: Shuffle, neutral: Check } as const;

/** The instruction of the moment: what is happening and what to do, loud when it is this seat's move. */
function Call({ tone, head, sub }: { tone: CallTone; head: string; sub: string }) {
  const Icon = CALL_ICON[tone];
  const mine = tone === 'ban';
  return (
    <div role="status" aria-live="polite" data-zm-draft-call={tone}
      className={cn('flex items-center gap-2.5 rounded-[14px] px-3 py-2 ring-2 transition-colors tall:md:gap-4 tall:md:px-5 tall:md:py-3.5', CALL_BOX[tone])}>
      <span className={cn('grid size-8 shrink-0 place-items-center rounded-full tall:md:size-11', mine ? 'bg-white/20' : 'bg-white/10')}>
        <Icon className={cn('size-4 tall:md:size-6', (mine || tone === 'deal') && 'animate-pulse')} strokeWidth={3} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[14px] uppercase leading-tight tall:md:text-[22px]" style={poppins} data-zm-draft-status>{head}</span>
        {sub && <span className={cn('text-[11px] leading-snug tall:md:text-[14px]', mine ? 'text-white/90' : 'text-white/65')}>{sub}</span>}
      </span>
    </div>
  );
}

/**
 * One slot of a hand: the category's art (the dealt card flies in here) and its name. Slim in the strip above the
 * pool while the bans go in; `big` on the deal table, where the hands are what the screen is about.
 */
function Slot({ category, side, big = false }: { category: Category | undefined; side: DuelSide; big?: boolean }) {
  return (
    <div className={cn('flex min-w-0 flex-col', big ? 'gap-1' : 'gap-0.5')} data-zm-draft-slot={category?.id ?? ''}>
      <span className={cn('relative block w-full overflow-hidden', big ? 'aspect-[4/3] rounded-[10px] sideways:aspect-[2/1] tall:md:rounded-[14px]' : 'h-8 rounded-[7px] tall:md:h-11 tall:xl:h-14', category ? cn('ring-2', SIDE_RING[side]) : 'border border-dashed border-white/20 bg-white/[0.03]')}>
        {category && (
          <>
            <motion.div layoutId={`dcat-${category.id}`} transition={FLY} className="absolute inset-0 overflow-hidden rounded-[6px]">
              <Art category={category} className="size-full text-base" />
            </motion.div>
            <motion.span key={`burst-${category.id}`} className="pointer-events-none absolute inset-0 rounded-[6px] bg-brand-yellow"
              initial={{ opacity: 0 }} animate={{ opacity: [0, 0.6, 0] }} transition={{ duration: 0.6, delay: 0.3 }} aria-hidden />
          </>
        )}
      </span>
      <span className={cn('w-full text-center uppercase', big ? 'line-clamp-2 min-h-[2.4em] text-[8.5px] leading-[1.2] tall:md:text-[12px] tall:xl:text-[13px]' : 'truncate text-[8px] leading-[10px] tall:md:text-[10px] tall:md:leading-[12px] tall:xl:text-[11px] tall:xl:leading-[13px]', category ? 'text-white/85' : 'text-transparent')} style={poppins} title={category?.name}>
        {category?.name ?? '·'}
      </span>
    </div>
  );
}

/**
 * One player's hand. While the bans go in: one slim row — who, their bans (how many, never which) and five empty
 * slots; it glows in its colour while it still has a ban to make. On the deal table (`big`): who and how many of five
 * above five large slots that fill as the deal reaches them.
 */
function HandRow({ side, seat, ids, bans, banning, byId, active, big = false, className }: {
  side: DuelSide; seat: ZoneMatchSeat; ids: string[]; bans: number; banning: boolean; byId: Map<string, Category>; active: boolean; big?: boolean; className?: string;
}) {
  const { c } = useZoneCopy();
  const who = (
    <span dir="auto" className={cn('max-w-full self-start truncate uppercase leading-tight', big ? 'text-[13px] tall:md:text-[16px]' : 'text-[11px] tall:md:text-[13px] tall:xl:text-[15px]', SIDE_TEXT[side])} style={poppins}>{side === 'player' ? c.common.you : seat.name}</span>
  );
  const slots = (
    <div className={cn('grid min-w-0 flex-1 grid-cols-5', big ? 'gap-1.5 tall:md:gap-3' : 'gap-1 tall:md:gap-1.5')}>
      {Array.from({ length: CATEGORY_COUNT }, (_, i) => (
        <Slot key={ids[i] ?? `empty-${i}`} category={ids[i] ? byId.get(ids[i]) : undefined} side={side} big={big} />
      ))}
    </div>
  );
  if (big) {
    return (
      <section className={cn('flex w-full min-w-0 flex-col gap-1.5 rounded-[16px] bg-surface-page/80 p-2.5 ring-1 tall:md:gap-2.5 tall:md:p-4', side === 'player' ? 'ring-brand-blue/40' : 'ring-brand-red-soft/40', className)}
        data-zm-draft-hand={side} data-dealt={ids.length}>
        <div className="flex items-baseline justify-between gap-2">
          {who}
          <span className="text-[11px] tabular-nums leading-none text-white/55 tall:md:text-[13px]" style={poppins}>{ids.length}/{CATEGORY_COUNT}</span>
        </div>
        {slots}
      </section>
    );
  }
  return (
    <section
      className={cn('flex min-w-0 items-center gap-2 rounded-[12px] px-2 py-1.5 ring-1 transition-[box-shadow,background-color] tall:md:px-3 tall:md:py-2', active ? cn('ring-2', SIDE_RING[side], side === 'player' ? 'bg-brand-blue/15' : 'bg-brand-red/15') : 'bg-surface-page/80 ring-white/10', className)}
      data-zm-draft-hand={side} data-active={active || undefined} data-bans={bans}>
      <div className="flex w-[52px] shrink-0 flex-col gap-0.5 tall:md:w-[80px] tall:lg:w-[112px] tall:xl:w-[150px]">
        {who}
        {banning ? (
          <span className="flex items-center gap-1 text-[9px] uppercase leading-none text-white/55 tall:md:text-[11px] tall:xl:text-[12px]" style={poppins}>
            <span className="hidden truncate tall:lg:inline">{c.draft.banCount}</span>
            {Array.from({ length: DRAFT_BANS }, (_, i) => (
              <span key={i} className={cn('grid size-3.5 place-items-center rounded-full tall:md:size-4', i < bans ? 'bg-brand-red text-white' : 'bg-white/10 text-transparent')}>
                <X className="size-2.5 tall:md:size-3" strokeWidth={4} aria-hidden />
              </span>
            ))}
          </span>
        ) : (
          <span className="text-[10px] tabular-nums leading-none text-white/55 tall:md:text-[12px] tall:xl:text-[13px]" style={poppins}>{ids.length}/{CATEGORY_COUNT}</span>
        )}
      </div>
      {slots}
    </section>
  );
}

type CardState = { kind: 'open' } | { kind: 'banned'; by: DuelSide[] } | { kind: 'myBan' };

function Stat({ label, pct, side }: { label: string; pct: number | null; side: DuelSide }) {
  const { locale } = useZoneCopy();
  // "72 %" in French, "%72" in Turkish.
  const shown = pct === null ? '—' : new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(pct / 100);
  return (
    <span className="flex items-baseline gap-1 whitespace-nowrap">
      <span className="text-[9px] uppercase text-white/45 tall:md:text-[10px] tall:xl:text-[11px]" style={poppins}>{label}</span>
      <span className={cn('text-[12px] tabular-nums tall:md:text-[14px] tall:xl:text-[16px]', pct === null ? 'text-white/35' : SIDE_TEXT[side])} style={poppins}>{shown}</span>
    </span>
  );
}

function PoolCard({ category, draft, state, best, banning, index, onTap }: {
  category: Category;
  draft: DraftState;
  state: CardState;
  best: DuelSide[];
  /** This seat still has a ban to make: a tap bans at once, so the press shows it (shrink, red ring). */
  banning: boolean;
  index: number;
  onTap: () => void;
}) {
  const { c } = useZoneCopy();
  const banned = state.kind === 'banned';
  const gone = banned || state.kind === 'myBan';
  const live = banning && !gone;
  return (
    <motion.button type="button" onClick={onTap} disabled={!live} data-zm-draft-card={category.id} data-state={state.kind}
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: banned ? 0.5 : 1, y: 0 }} transition={{ delay: Math.min(index * 0.025, 0.35) }}
      whileTap={live ? { scale: 0.9 } : undefined}
      className={cn(
        'relative flex min-w-0 items-center gap-2 overflow-hidden rounded-[14px] p-1.5 text-left ring-2 transition-colors tall:md:flex-col tall:md:items-stretch tall:md:gap-0 tall:md:rounded-[16px] tall:md:p-0',
        state.kind === 'myBan' ? 'bg-brand-red/15 ring-brand-red' : live ? 'bg-white/[0.07] ring-brand-red/45 hover:ring-brand-red active:bg-brand-red/15 active:ring-brand-red' : 'bg-white/[0.05] ring-white/10',
      )}>
      <span className="relative block size-14 shrink-0 sideways:size-10 overflow-hidden rounded-[10px] tall:md:aspect-[4/3] tall:md:size-auto tall:md:w-full tall:md:rounded-none">
        <motion.div layoutId={`dcat-${category.id}`} transition={FLY} className={cn('absolute inset-0', banned && 'grayscale')}>
          <Art category={category} className="size-full" />
        </motion.div>
        <AnimatePresence>
          {gone && (
            <motion.span key="x" className="absolute inset-0 grid place-items-center bg-black/35"
              initial={{ opacity: 0, scale: 2.2, rotate: -25 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 18 }}>
              <X className="size-10 text-brand-red drop-shadow tall:md:size-16 tall:xl:size-20" strokeWidth={4} />
            </motion.span>
          )}
        </AnimatePresence>
        {best.length > 0 && !gone && (
          <span className="absolute left-1.5 top-1.5 hidden flex-col items-start gap-1 tall:md:flex">
            {best.map((side) => (
              <span key={side} className={cn('rounded-full px-2 py-1 text-[9px] uppercase leading-none text-white tall:xl:text-[10px]', SIDE_BG[side])} style={poppins}>
                {side === 'player' ? c.draft.yourBest : c.draft.theirBest}
              </span>
            ))}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 tall:md:gap-1 tall:md:px-3 tall:md:pb-3 tall:md:pt-2">
        <span className={cn('line-clamp-2 uppercase text-white tall:md:min-h-[2.4em] tall:md:text-[14px] tall:xl:text-[16px]', nameSize(category.name), 'leading-tight tall:md:leading-tight tall:md:tracking-normal tall:xl:leading-tight')} style={poppins}>{category.name}</span>
        {gone && (
          <span className="text-[10px] uppercase text-brand-red-soft tall:md:text-[12px]" style={poppins} data-zm-draft-ban-by={banned ? state.by.join('+') : 'player'}>
            {banned ? (state.by.length === 2 ? c.draft.banned : state.by[0] === 'player' ? c.draft.yourBan : c.draft.theirBan) : c.draft.yourBan}
          </span>
        )}
        <span className="flex flex-wrap gap-x-2 gap-y-0 tall:md:gap-x-3">
          <Stat label={c.draft.you} pct={draftPercent(draft, 'player', category.id)} side="player" />
          <Stat label={c.draft.rival} pct={draftPercent(draft, 'opponent', category.id)} side="opponent" />
        </span>
        {best.length > 0 && !gone && (
          <span className="flex gap-1 tall:md:hidden">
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

/** A banned category during the deal: a small grey chip with its ✕, ringed in the colour of whoever banned it. */
function BannedChip({ category, by }: { category: Category; by: DuelSide[] }) {
  return (
    <motion.span layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
      className={cn('flex max-w-[46%] items-center gap-1.5 rounded-full bg-white/[0.05] py-1 pl-1 pr-2.5 ring-1 tall:md:max-w-none', by.length === 2 ? 'ring-white/30' : by[0] === 'player' ? 'ring-brand-blue/60' : 'ring-brand-red-soft/60')}
      data-zm-draft-out={category.id}>
      <span className="relative block size-6 shrink-0 overflow-hidden rounded-full grayscale tall:md:size-7">
        <Art category={category} className="size-full text-xs" />
        <span className="absolute inset-0 grid place-items-center bg-black/45"><X className="size-4 text-brand-red" strokeWidth={4} aria-hidden /></span>
      </span>
      <span className="truncate text-[9px] uppercase leading-none text-white/60 tall:md:text-[11px]" style={poppins}>{category.name}</span>
    </motion.span>
  );
}

/**
 * The deck in the middle of the table: every card that is not banned and not dealt yet, stacked (the next one to be
 * dealt on top). It riffles while `shuffling`; each card leaves for its hand slot when the deal reaches it (the art is
 * the same shared element as the pool card's and the slot's, so it flies there). Cards the deal has no room for stay.
 */
function Deck({ ids, byId, shuffling, leftOut }: { ids: string[]; byId: Map<string, Category>; shuffling: boolean; leftOut: boolean }) {
  const { c } = useZoneCopy();
  return (
    <div className="relative mx-auto h-[104px] w-full sideways:h-[80px] max-w-[420px] tall:md:h-[150px]" data-zm-draft-deck={ids.length} data-shuffling={shuffling || undefined}>
      {ids.map((id, i) => {
        const category = byId.get(id)!;
        // Odd and even cards part to either side and fold back in: two riffles.
        const dir = i % 2 === 0 ? -1 : 1;
        const rest = { x: (i - ids.length / 2) * 1.2, y: -i * 1.6, rotate: ((i * 37) % 7) - 3 };
        return (
          <motion.div key={id} className="absolute left-1/2 top-1/2" style={{ zIndex: i }}
            initial={false}
            animate={shuffling
              ? { x: [rest.x, dir * 64, rest.x, dir * -46, rest.x], y: [rest.y, rest.y - 10, rest.y, rest.y - 6, rest.y], rotate: [rest.rotate, dir * 9, rest.rotate, dir * -7, rest.rotate] }
              : { ...rest, opacity: leftOut ? 0.45 : 1 }}
            transition={shuffling ? { duration: DEAL_SHUFFLE_MS / 1000, ease: 'easeInOut', times: [0, 0.25, 0.5, 0.75, 1] } : { duration: 0.25 }}>
            <span className="relative -ml-[48px] -mt-[34px] block h-[68px] w-[96px] overflow-hidden rounded-[10px] bg-surface-page shadow-[0_6px_18px_rgba(0,0,0,0.55)] ring-2 ring-white/25 tall:md:-ml-[75px] tall:md:-mt-[52px] tall:md:h-[104px] tall:md:w-[150px] tall:md:rounded-[14px]">
              <motion.div layoutId={`dcat-${id}`} transition={FLY} className={cn('absolute inset-0', leftOut && 'grayscale')}>
                <Art category={category} className="size-full" />
              </motion.div>
            </span>
          </motion.div>
        );
      })}
      {leftOut && ids.length > 0 && (
        <span className="absolute inset-x-0 -bottom-1 text-center text-[10px] uppercase tracking-[0.12em] text-white/45 tall:md:text-[12px]" style={poppins}>{c.draft.leftOut}</span>
      )}
    </div>
  );
}

export interface ZoneMatchDraftProps {
  draft: DraftState;
  /** When the open step ends (the engine's advanceAt), server time. */
  deadline: number | null;
  now: number;
  categories: Category[];
  seats: Record<DuelSide, ZoneMatchSeat>;
  onBan: (categoryId: string) => void;
}

export function ZoneMatchDraft({ draft, deadline, now, categories, seats, onBan }: ZoneMatchDraftProps) {
  const { c } = useZoneCopy();
  const byId = useMemo(() => {
    const map = new Map(categories.map((cat) => [cat.id, cat]));
    for (const id of draft.pool) if (!map.has(id)) map.set(id, { id, name: id, imageUrl: null, icon: null });
    return map;
  }, [categories, draft.pool]);
  const left = deadline === null ? 0 : Math.max(0, deadline - now);
  const dealing = draft.step === 'deal';
  const banStep = draft.step === 'ban';
  // The lead-in before the clock: the screen comes in. A tap then is a double tap, not a choice.
  const inLead = left > DRAFT_BAN_MS;
  const mine = draftBans(draft, 'player');
  // While the bans go in, theirs are placeholders: how many, never which.
  const theirs = draftBans(draft, 'opponent');
  const banning = banStep && mine.length < DRAFT_BANS;
  const best: Record<DuelSide, string | null> = {
    player: draftBest(draft, 'player', draft.pool),
    opponent: draftBest(draft, 'opponent', draft.pool),
  };

  // The deal, read off the server's clock: which cards have left the deck for which hand. The order is the engine's
  // (the same card to the same player on both screens), never "this seat first".
  const order = draftDealOrder(draft);
  const total = order.length;
  const elapsed = dealing ? (deadline === null ? DRAFT_DEAL_MS : DRAFT_DEAL_MS - left) : 0;
  const dealt = dealing ? dealtCount(elapsed, total) : 0;
  const shown: Record<DuelSide, string[]> = { player: [], opponent: [] };
  for (const card of order.slice(0, dealt)) shown[card.side].push(card.id);
  const bannedBy = (id: string) => (['player', 'opponent'] as const).filter((side) => draftBans(draft, side).includes(id));
  const out = draft.pool.filter((id) => bannedBy(id).length > 0);
  // The deck, bottom to top: the cards nobody gets, then the hands' cards in reverse deal order (the next one on top).
  const dealtIds = order.map((card) => card.id);
  const extras = draft.pool.filter((id) => !out.includes(id) && !dealtIds.includes(id));
  const deck = [...extras, ...dealtIds.slice(dealt).reverse()];
  const shuffling = dealing && elapsed >= DEAL_GATHER_MS && elapsed < DEAL_GATHER_MS + DEAL_SHUFFLE_MS;
  const dealDone = dealing && dealt >= total;

  const stateOf = (id: string): CardState => {
    if (banStep) return mine.includes(id) ? { kind: 'myBan' } : { kind: 'open' };
    const by = bannedBy(id);
    return by.length > 0 ? { kind: 'banned', by } : { kind: 'open' };
  };

  // The one instruction on screen: what is happening and what this seat does about it.
  const name = seats.opponent.name;
  let call: { tone: CallTone; head: string; sub: string };
  if (banStep) {
    call = banning
      ? { tone: 'ban', head: mine.length === 0 ? c.draft.callBan : c.draft.callBanMore, sub: fill(c.draft.callBanSub, { name }) }
      : { tone: 'wait', head: c.draft.youBanned, sub: fill(c.draft.callBanWaitSub, { name }) };
  } else if (draft.step === 'banReveal') {
    call = { tone: 'neutral', head: c.draft.bansIn, sub: c.draft.callRevealSub };
  } else if (dealing && !dealDone) {
    call = { tone: 'deal', head: c.draft.callDeal, sub: fill(c.draft.callDealSub, { n: CATEGORY_COUNT }) };
  } else {
    call = { tone: 'neutral', head: c.draft.callDealt, sub: '' };
  }

  return (
    <LayoutGroup>
      <div className="mx-auto flex max-w-[1560px] flex-col gap-2.5 pb-24 sideways:grid sideways:grid-cols-[17rem_minmax(0,1fr)] sideways:items-start sideways:gap-3 sideways:pb-3 tall:md:gap-3.5 tall:md:pb-4" data-zm-draft={draft.step} data-zm-draft-dealt={dealt}>
        {/* The steps, the instruction of the moment, then both hands in one slim band with the clock: sticky on a phone,
            so what to do and the hands stay in sight while the pool scrolls under them. */}
        <header className="sticky top-0 z-20 -mx-4 flex flex-col gap-1.5 bg-surface-page-alt/90 px-4 pb-2 pt-2 backdrop-blur sideways:mx-0 sideways:bg-transparent sideways:px-0 sideways:backdrop-blur-none tall:md:static tall:md:mx-0 tall:md:gap-2.5 tall:md:bg-transparent tall:md:p-0 tall:md:backdrop-blur-none" data-zm-draft-header>
          {/* (On a phone the speaker and the emotes lie in the corner beside it.) */}
          <div className="flex min-h-10 flex-wrap content-center items-center gap-x-3 gap-y-0.5 pl-[86px] tall:md:min-h-0 tall:md:gap-y-1 tall:md:pl-0">
            <h1 className="text-[10px] uppercase tracking-[0.18em] text-brand-yellow tall:md:text-[13px]" style={poppins}>{c.draft.title}</h1>
            <Steps at={dealing ? 1 : 0} />
          </div>
          <Call tone={call.tone} head={call.head} sub={call.sub} />
          {/* While the bans go in: both hands (still empty) in one slim band with the clock. The deal has its own table. */}
          {!dealing && (
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 tall:md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] tall:md:gap-x-3" data-zm-draft-hands>
              <HandRow side="player" seat={seats.player} ids={[]} bans={mine.length} banning byId={byId} active={banning}
                className="col-start-1 row-start-1" />
              <div className="col-start-2 row-span-2 row-start-1 grid place-items-center tall:md:row-span-1">
                {banStep ? <BanClock left={left} /> : <span className="size-11 tall:md:size-14" aria-hidden />}
              </div>
              <HandRow side="opponent" seat={seats.opponent} ids={[]} bans={theirs.length} banning byId={byId} active={banStep && theirs.length < DRAFT_BANS}
                className="col-start-1 row-start-2 tall:md:col-start-3 tall:md:row-start-1" />
            </div>
          )}
        </header>
        {dealing ? (
          // The card table: the rival's hand across it, the deck in the middle, yours nearest you.
          <div className="mx-auto flex w-full max-w-[980px] flex-col items-center gap-2.5 tall:md:gap-4" data-zm-draft-table>
            {out.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-1.5 tall:md:gap-2">
                {out.map((id) => <BannedChip key={id} category={byId.get(id)!} by={bannedBy(id)} />)}
              </div>
            )}
            <HandRow big side="opponent" seat={seats.opponent} ids={shown.opponent} bans={theirs.length} banning={false} byId={byId} active={false} />
            <Deck ids={deck} byId={byId} shuffling={shuffling} leftOut={dealDone} />
            <HandRow big side="player" seat={seats.player} ids={shown.player} bans={mine.length} banning={false} byId={byId} active={false} />
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 sideways:pt-2 tall:md:gap-3.5">
            <div className="grid grid-cols-2 gap-2 sideways:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] tall:md:grid-cols-4 tall:md:gap-3 tall:lg:grid-cols-5 tall:xl:grid-cols-7">
              {draft.pool.map((id, i) => (
                <PoolCard key={id} category={byId.get(id)!} draft={draft} state={stateOf(id)} banning={banning} index={i}
                  best={(['player', 'opponent'] as const).filter((side) => best[side] === id)}
                  onTap={() => { if (!inLead && banning && !mine.includes(id)) onBan(id); }} />
              ))}
            </div>
            <p className="text-center text-[10px] leading-snug text-white/45 tall:md:text-[12px]" data-zm-draft-legend>{c.draft.statsLegend}</p>
          </div>
        )}
      </div>
    </LayoutGroup>
  );
}

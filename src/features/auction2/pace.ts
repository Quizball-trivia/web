import type { MessageKey } from '@/lib/i18n/messages';
import type { Auction2Footballer, Auction2Lot, Auction2PriceBand, Auction2ReactionKind, Auction2Seat, Auction2State } from './types';

/**
 * The 2026-12-24 rules of the room, client side: pure helpers, no React. The numbers mirror the backend's
 * (auction2.constants.ts, auction2.rules.ts, auction2.bot.ts); the Game Studio's table plays by these same functions.
 */

const M = 1_000_000;

/** How long a settled lot stays on screen before the next one opens. */
export const LOT_RESULT_MS = { sold: 2_000, assigned: 2_000, unsold: 1_800 } as const;
/** The opening clock, the clock a bid restarts, and the clock once two managers are left in the lot (ranked). */
export const BID_CLOCK_MS = 10_000;
export const RAISE_CLOCK_MS = 6_000;
export const DUEL_CLOCK_MS = 4_000;
/** A manager whose connection is gone: his seat folds this soon after a lot opens. */
export const AWAY_FOLD_MS = 1_500;
/** One reaction per manager in this long, and how long one stays at his seat. */
export const REACTION_EVERY_MS = 2_000;
export const REACTION_SHOWN_MS = 2_200;
/** The league's timetable since 2026-12-24 (team talk 10 s, no hold before the closing screen's buttons). */
export const TIMELINE = {
  introMs: 26_000, marketMs: 12_000, matchdayMs: 40_000, tableMs: 7_000, changeAfterMatchday: 1, changeEvery: true, changeMs: 10_000,
  transferMs: 30_000, semiMs: 40_000, finalMs: 60_000, shootoutMs: 40_000, awardsMs: 0,
} as const;

/** The server speaks the 2026-12-24 rules (it sends the duel clock): guesses, reactions and the fast forward have someone to go to. */
export const paceServer = (state: Pick<Auction2State, 'rules'>): boolean => typeof state.rules.duelClockMs === 'number';

/** The full length of the clock now running on a lot. */
export function clockTotalMs(rules: Auction2State['rules'], lot: Pick<Auction2Lot, 'highestBidderSeatId' | 'clockMs'>): number {
  return lot.clockMs ?? (lot.highestBidderSeatId ? rules.raiseClockMs ?? rules.bidClockMs : rules.bidClockMs);
}

// ── Guess the price ──────────────────────────────────────────────────────────

const BAND_ROUND = 5 * M;

/**
 * The four answers offered to a manager who cannot bid, from the standing bid when he is asked (0: nobody has bid).
 * From the price alone, never from the player: a band must not give his hidden rating away.
 */
export function priceBands(standingBid: number): Auction2PriceBand[] {
  if (standingBid < 10 * M) {
    return [{ min: 0, max: 10 * M }, { min: 10 * M, max: 25 * M }, { min: 25 * M, max: 45 * M }, { min: 45 * M, max: null }];
  }
  const step = Math.max(BAND_ROUND, Math.round((standingBid * 0.25) / BAND_ROUND) * BAND_ROUND);
  const cuts = [standingBid + step, standingBid + 2.5 * step, standingBid + 4.5 * step].map((cut) => Math.round(cut / M) * M);
  return [{ min: standingBid, max: cuts[0] }, { min: cuts[0], max: cuts[1] }, { min: cuts[1], max: cuts[2] }, { min: cuts[2], max: null }];
}

export const priceInBand = (price: number, band: Auction2PriceBand): boolean => price >= band.min && (band.max === null || price < band.max);

/** May this seat guess on the open lot? Only a manager who cannot bid on it: his line is full, or he is out of the lot. */
export function canGuess(seat: Auction2Seat | null, lot: Auction2Lot | null): boolean {
  if (!seat || !lot || seat.forfeited || lot.resolution !== null) return false;
  return !lot.eligibleSeatIds.includes(seat.seatId) || lot.outSeatIds.includes(seat.seatId);
}

/** The best scouts of the auction: the seats with the most right guesses (more than one when level), and how many. */
export function bestScouts(scout: Record<string, number> | undefined): { seatIds: string[]; points: number } | null {
  const entries = Object.entries(scout ?? {}).filter(([, points]) => points > 0);
  if (entries.length === 0) return null;
  const points = Math.max(...entries.map(([, value]) => value));
  return { seatIds: entries.filter(([, value]) => value === points).map(([seatId]) => seatId), points };
}

// ── What a sale was worth ────────────────────────────────────────────────────

export type SaleVerdict = 'steal' | 'fair' | 'overpaid';

/** A player anyone can sign for the minimum, and what a rating point above him goes for (the bots' own yardstick). */
const REPLACEMENT_RATING = 81;
const POINT_PRICE = 5_200_000;

interface Signing { rating: number; price: number }

function picksOf(state: Pick<Auction2State, 'seats'>): Signing[] {
  const picks: Signing[] = [];
  for (const seat of state.seats) {
    for (const line of Object.values(seat.squad)) {
      for (const footballer of line) {
        const price = seat.paid[footballer.id] ?? 0;
        if (price > 0 && typeof footballer.rating === 'number' && !footballer.academy) picks.push({ rating: footballer.rating, price });
      }
    }
  }
  return picks;
}

/**
 * The stamp on a sale. With enough signings on the table it is the market report's own measure (how far his rating
 * stands above the field, less how far his price does); for the first few, the going rate of a rating point.
 * `assigned` lots and managers get none: nobody chose that price.
 */
export function saleVerdict(state: Pick<Auction2State, 'seats'>, lot: Pick<Auction2Lot, 'resolution' | 'winningBid' | 'positionGroup'> & { footballer: Pick<Auction2Footballer, 'rating'> }): SaleVerdict | null {
  const rating = lot.footballer.rating;
  if (lot.resolution !== 'sold' || lot.positionGroup === 'MGR' || typeof rating !== 'number' || lot.winningBid <= 0) return null;
  const price = lot.winningBid;
  const picks = picksOf(state);
  if (picks.length >= 8) {
    const spread = (values: number[]) => {
      const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
      const sd = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length) || 1;
      return (value: number) => (value - mean) / sd;
    };
    const value = spread(picks.map((pick) => pick.rating))(rating) - spread(picks.map((pick) => pick.price))(price);
    return value >= 0.9 ? 'steal' : value <= -0.9 ? 'overpaid' : 'fair';
  }
  const expected = 3 * M + Math.max(0, rating - REPLACEMENT_RATING) * POINT_PRICE;
  if (price <= expected * 0.6 && expected - price >= 6 * M) return 'steal';
  if (price >= expected * 1.5 && price - expected >= 6 * M) return 'overpaid';
  return 'fair';
}

// ── Folding, and why a bid was refused ───────────────────────────────────────

/**
 * What folding can cost while nobody has bid: if the whole table passes, everyone who needed the player pays the
 * minimum price out of the money above his reserve (`pay`). A manager with nothing above it cannot pass: the player
 * is his for the minimum (`forced`). Null once somebody has bid: folding is then free.
 */
export function foldCost(seat: Auction2Seat, lot: Pick<Auction2Lot, 'highestBidderSeatId'>, minPlayerCost: number): { pay: number } | { forced: number } | null {
  if (lot.highestBidderSeatId || minPlayerCost <= 0) return null;
  // maxBid = budget − reserve for the other empty places, so what is spare above the whole reserve is maxBid − one minimum.
  const spare = seat.maxBid - minPlayerCost;
  return spare >= minPlayerCost ? { pay: minPlayerCost } : spare > 0 ? { pay: spare } : { forced: minPlayerCost };
}

/** The line shown for a refused action, from the server's code (and the numbers it sent with it). */
export function refusalLine(error: { code: string; meta?: Record<string, unknown> } | null): { key: MessageKey; amount?: number } {
  const amount = (name: string) => (typeof error?.meta?.[name] === 'number' ? (error.meta[name] as number) : undefined);
  switch (error?.code) {
    case 'auction2_bid_leader': return { key: 'auction2.refusedLeader' };
    case 'auction2_bid_too_high': return { key: 'auction2.refusedTooHigh', amount: amount('max') };
    case 'auction2_bid_too_low': return { key: 'auction2.refusedTooLow', amount: amount('min') };
    case 'auction2_bid_priced_out': return { key: 'auction2.refusedPricedOut', amount: amount('max') };
    case 'auction2_bid_folded': return { key: 'auction2.refusedFolded' };
    case 'auction2_bid_not_needed': return { key: 'auction2.refusedNotNeeded' };
    case 'auction2_fold_leader': return { key: 'auction2.refusedFoldLeader' };
    case 'auction2_lot_closed': return { key: 'auction2.refusedTooLate' };
    default: return { key: 'auction2.bidRejected' };
  }
}

// ── Reactions ────────────────────────────────────────────────────────────────

/** The four faces are pictures the whole world reads; the two calls are words, in the manager's own language. */
export const REACTION_FACE: Record<Auction2ReactionKind, string | null> = { applause: '👏', laugh: '😂', shock: '😱', fire: '🔥', overpaid: null, steal: null };
export const REACTION_LABEL: Record<Auction2ReactionKind, MessageKey> = {
  applause: 'auction2.reactApplause', laugh: 'auction2.reactLaugh', shock: 'auction2.reactShock', fire: 'auction2.reactFire', overpaid: 'auction2.reactOverpaid', steal: 'auction2.reactSteal',
};

const MUTE_KEY = 'auction2:reactions-muted';
export function reactionsMuted(): boolean {
  try { return window.localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}
export function setReactionsMuted(muted: boolean): void {
  try { if (muted) window.localStorage.setItem(MUTE_KEY, '1'); else window.localStorage.removeItem(MUTE_KEY); } catch { /* storage unavailable */ }
}

// ── First-time one-liners ────────────────────────────────────────────────────

export type HintId = 'lines' | 'coach' | 'leftover' | 'tactic' | 'guess';
const HINT_KEY = 'auction2:hints-seen';

export function hintSeen(id: HintId): boolean {
  try { return (window.localStorage.getItem(HINT_KEY) ?? '').split(',').includes(id); } catch { return true; }
}
export function markHintSeen(id: HintId): void {
  try {
    const seen = new Set((window.localStorage.getItem(HINT_KEY) ?? '').split(',').filter(Boolean));
    seen.add(id);
    window.localStorage.setItem(HINT_KEY, [...seen].join(','));
  } catch { /* storage unavailable */ }
}

// ── The result of a league that was left ─────────────────────────────────────

const PENDING_KEY = 'auction2:awaiting-result';
/** Remembered when a manager leaves the league for his result, so the result's arrival can be told apart from any other. */
export function awaitResultOf(matchId: string): void {
  try { window.localStorage.setItem(PENDING_KEY, JSON.stringify({ matchId, at: Date.now() })); } catch { /* storage unavailable */ }
}
export function awaitedResult(): string | null {
  try {
    const kept = JSON.parse(window.localStorage.getItem(PENDING_KEY) ?? 'null') as { matchId?: string; at?: number } | null;
    // A league lasts minutes: one asked for hours ago is not coming.
    return kept?.matchId && typeof kept.at === 'number' && Date.now() - kept.at < 2 * 60 * 60_000 ? kept.matchId : null;
  } catch { return null; }
}
export function clearAwaitedResult(): void {
  try { window.localStorage.removeItem(PENDING_KEY); } catch { /* storage unavailable */ }
}

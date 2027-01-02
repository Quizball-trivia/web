import type { Auction2Fixture, Auction2Lot, Auction2State } from '../types';
import type { TournamentStage } from '../logic';

/**
 * What the auction's host says, worked out from what changed on the table. The voice that plays these lines
 * lives in ./voice. An id is either one recording (a bid call, a matchday) or a pool of them ("sold-steal-you"
 * is "sold-steal-you-1…6" in hostLines.<locale>.json): the voice picks from a pool so that he does not repeat
 * himself. Recordings are in public/sounds/auction/host/<locale>/.
 */
export interface HostCue {
  id: string;
  /** Stops whatever he is saying and drops what he had lined up: the match has moved on. */
  cut?: boolean;
  /** Lines of one kind: a newer one replaces an older one still waiting its turn. */
  slot?: string;
  /** Stops the line he is saying if it is of this kind. */
  cutSlot?: string;
  /** Not started within this long, the line is dropped: a late call is worse than none. */
  ttlMs?: number;
}

const M = 1_000_000;
/** The bid amounts (in millions) he has a recording for. Must match the recording script. */
export const HOST_BID_MIN_M = 3;
export const HOST_BID_MAX_M = 200;
/** The budget the price guide below is written for; a friendly table with another budget scales it. */
export const GUIDE_BUDGET = 300 * M;

export type HostPreMatchStage = 'lineup' | 'showdown' | 'countdown' | 'done' | null;

export interface HostTableSnapshot {
  matchId: string;
  phase: Auction2State['phase'];
  stage: HostPreMatchStage;
  lotId: string | null;
  lotGroup: string | null;
  bids: number;
  highestBid: number;
  highestBidderSeatId: string | null;
}

export function hostTableSnapshot(state: Auction2State, stage: HostPreMatchStage): HostTableSnapshot {
  const lot = state.currentLot;
  return {
    matchId: state.matchId,
    phase: state.phase,
    stage,
    lotId: lot?.lotId ?? null,
    lotGroup: lot?.positionGroup ?? null,
    bids: lot?.bids.length ?? 0,
    highestBid: lot?.highestBid ?? 0,
    highestBidderSeatId: lot?.highestBidderSeatId ?? null,
  };
}

/** What he remembers from one change to the next, so that a remark is made once and not on every bid. */
export interface HostMemory {
  lotId: string | null;
  /** The kinds of remark already made about this lot. */
  said: Set<string>;
  /** The bid count at his last remark: he calls a few amounts before the next one. */
  remarkAtBid: number;
  /** The manager now being handed the players nobody else needs: the run is introduced once. */
  loneSeatId: string | null;
  /** The position this manager was last told he is sitting out. */
  sitOutGroup: string | null;
}

export const newHostMemory = (): HostMemory => ({ lotId: null, said: new Set(), remarkAtBid: -10, loneSeatId: null, sitOutGroup: null });

/** Roughly what a player of this rating goes for at a ranked table, in millions. */
const PRICE_GUIDE: [number, number][] = [[70, 3], [75, 5], [78, 8], [80, 11], [82, 15], [84, 21], [86, 29], [88, 40], [90, 54], [92, 70], [95, 95]];

export function fairPrice(rating: number, budget = GUIDE_BUDGET): number {
  const scale = budget / GUIDE_BUDGET;
  const first = PRICE_GUIDE[0];
  const last = PRICE_GUIDE[PRICE_GUIDE.length - 1];
  if (rating <= first[0]) return first[1] * M * scale;
  if (rating >= last[0]) return last[1] * M * scale;
  const upper = PRICE_GUIDE.findIndex(([r]) => r >= rating);
  const [r0, p0] = PRICE_GUIDE[upper - 1];
  const [r1, p1] = PRICE_GUIDE[upper];
  return (p0 + ((p1 - p0) * (rating - r0)) / (r1 - r0)) * M * scale;
}

export type HostVerdict = 'steal' | 'bargain' | 'fair' | 'pricey' | 'overpay' | 'star' | 'record' | 'filler';

/** His opinion of a sale: the price against what a player of that rating usually costs. */
export function saleVerdict(rating: number | undefined, price: number, budget = GUIDE_BUDGET): HostVerdict {
  if (rating === undefined) return 'fair';
  const scale = budget / GUIDE_BUDGET;
  const ratio = price / fairPrice(rating, budget);
  if (ratio <= 0.5 && rating >= 80) return 'steal';
  if (price >= 100 * M * scale) return 'record';
  if (ratio > 1.9) return 'overpay';
  if (rating >= 90 && ratio <= 1.3) return 'star';
  if (rating < 76 && price <= 6 * M * scale) return 'filler';
  if (ratio <= 0.8) return 'bargain';
  if (ratio <= 1.3) return 'fair';
  return 'pricey';
}

/** The budgets a table can start with. */
const TABLE_BUDGETS = [150 * M, 300 * M, 500 * M];

/**
 * What every manager started with, read off the table: what a seat still has plus what it has spent, taken to
 * the nearest budget a table can have (fines are not in what a seat has paid for players, so the sum runs low).
 */
export function tableBudget(state: Pick<Auction2State, 'seats'>): number {
  const totals = state.seats.map((seat) => seat.budget + Object.values(seat.paid).reduce((sum, paid) => sum + paid, 0));
  if (totals.length === 0) return GUIDE_BUDGET;
  const most = Math.max(...totals);
  return TABLE_BUDGETS.reduce((best, budget) => (Math.abs(budget - most) < Math.abs(best - most) ? budget : best));
}

function squadComplete(state: Auction2State, seatId: string | null): boolean {
  const seat = state.seats.find((candidate) => candidate.seatId === seatId);
  if (!seat) return false;
  const required = seat.required ?? state.required;
  return (['GK', 'DEF', 'MID', 'FWD'] as const).every((group) => seat.squad[group].length >= required[group]);
}

export function bidCue(amount: number): HostCue {
  const millions = amount / M;
  const exact = Number.isInteger(millions) && millions >= HOST_BID_MIN_M && millions <= HOST_BID_MAX_M;
  return { id: exact ? `bid-${millions}` : 'bid-high', slot: 'bid', cutSlot: 'going', ttlMs: 1_500 };
}

/** A remark in place of the amount, when the bidding has earned one and he has not just made one. */
function bidRemark(before: HostTableSnapshot, lot: Auction2Lot, selfSeatId: string | null, memory: HostMemory): string | null {
  const once = (kind: string) => (memory.said.has(kind) ? null : kind);
  const count = lot.bids.length;
  // His own bid being beaten is news to this manager whenever it first happens.
  if (selfSeatId !== null && before.highestBidderSeatId === selfSeatId && lot.highestBidderSeatId !== selfSeatId && once('outbid')) return 'outbid';
  if (count - memory.remarkAtBid < 3) return null;
  if (before.highestBid < 100 * M && lot.highestBid >= 100 * M && once('pass-100')) return 'pass-100';
  if (before.highestBid < 50 * M && lot.highestBid >= 50 * M && once('pass-50')) return 'pass-50';
  if (before.highestBid > 0 && lot.highestBid - before.highestBid >= 10 * M && once('jump')) return 'jump';
  const lastFour = lot.bids.slice(-4).map((bid) => bid.seatId);
  if (count >= 6 && new Set(lastFour).size === 2 && lastFour[0] !== lastFour[1] && once('war')) return 'war';
  if (selfSeatId !== null && lot.highestBidderSeatId === selfSeatId && count >= 3 && once('lead-you')) return 'lead-you';
  return null;
}

/** The lines for one change of the auction table. `before` is null the first time this screen sees the match. */
export function auctionCues(
  before: HostTableSnapshot | null,
  state: Auction2State,
  stage: HostPreMatchStage,
  selfSeatId: string | null,
  memory: HostMemory = newHostMemory(),
): HostCue[] {
  const lot = state.currentLot;
  if (!before || before.matchId !== state.matchId) {
    // A screen that opens on a match under way says nothing about what it missed; one that opens at the very start greets.
    return state.phase === 'created' && (stage === 'lineup' || stage === 'showdown') ? [{ id: 'welcome', ttlMs: 6_000 }] : [];
  }
  if (lot && lot.lotId !== memory.lotId) {
    memory.lotId = lot.lotId;
    memory.said = new Set();
    memory.remarkAtBid = -10;
  }

  if (state.phase === 'created') {
    if (stage === 'done' && before.stage !== 'done' && before.stage !== null) return [{ id: 'formation', ttlMs: 5_000 }];
    return [];
  }

  if (state.phase === 'bidding' && lot && (lot.lotId !== before.lotId || before.phase !== 'bidding')) {
    memory.loneSeatId = null;
    const cues: HostCue[] = [];
    const newBlock = before.phase === 'created' || lot.positionGroup !== before.lotGroup;
    if (before.phase === 'created') cues.push({ id: 'auction-open', cut: true, ttlMs: 2_500 });
    // He finishes what he was saying about the last sale first; if that runs long, the new lot goes unannounced.
    if (newBlock) cues.push({ id: `block-${lot.positionGroup}`, slot: 'lot', ttlMs: 3_500 });
    const self = state.seats.find((seat) => seat.seatId === selfSeatId);
    const watching = Boolean(self && !self.forfeited && !lot.eligibleSeatIds.includes(self.seatId));
    if (!watching) memory.sitOutGroup = null;
    if (watching && memory.sitOutGroup !== lot.positionGroup) {
      // A manager whose line is full is told so once, not on every lot he watches.
      memory.sitOutGroup = lot.positionGroup;
      cues.push({ id: 'sit-out', slot: 'lot-extra', ttlMs: 4_500 });
    } else if (!newBlock) {
      cues.push({ id: state.lotsRemaining === 0 ? 'lot-last' : lot.positionGroup === 'MGR' ? 'mgr-next' : 'lot-next', slot: 'lot', ttlMs: 2_500 });
    }
    return cues;
  }

  if (state.phase === 'bidding' && lot && lot.bids.length > before.bids) {
    const remark = bidRemark(before, lot, selfSeatId, memory);
    if (!remark) return [bidCue(lot.highestBid)];
    memory.said.add(remark);
    memory.remarkAtBid = lot.bids.length;
    return [{ id: remark, slot: 'bid', cutSlot: 'going', ttlMs: 1_500 }];
  }

  if (state.phase === 'lot_result' && lot && (before.phase !== 'lot_result' || before.lotId !== lot.lotId)) {
    const mine = selfSeatId !== null && lot.winnerSeatId === selfSeatId;
    const who = mine ? 'you' : 'rival';
    const manager = lot.positionGroup === 'MGR';
    // Read off the lot itself, not off what this screen happened to see of it (a reconnect can skip the bidding):
    // only a lot with a single manager left needing the position, or an academy player, is handed over without bids.
    const wasBidOn = lot.eligibleSeatIds.length > 1 && !lot.footballer.academy;
    const done: HostCue[] = mine && !manager && squadComplete(state, selfSeatId) ? [{ id: 'squad-done-you', ttlMs: 4_000 }] : [];

    if (lot.resolution === 'sold') {
      memory.loneSeatId = null;
      const hammer: HostCue = { id: 'sold', cut: true, ttlMs: 2_000 };
      if (manager) return [hammer, { id: `mgr-sold-${who}`, ttlMs: 3_000 }];
      // The last player of his squad: that is the news, more than the price.
      if (done.length) return [hammer, ...done];
      return [hammer, { id: `sold-${saleVerdict(lot.footballer.rating, lot.winningBid, tableBudget(state))}-${who}`, ttlMs: 3_000 }];
    }

    if (lot.resolution === 'unsold') {
      memory.loneSeatId = null;
      const fined = selfSeatId !== null && lot.penalties.some((penalty) => penalty.seatId === selfSeatId);
      return [{ id: 'unsold', cut: true, ttlMs: 2_000 }, ...(fined ? [{ id: 'penalty-you', ttlMs: 4_000 }] : [])];
    }

    if (lot.resolution === 'assigned') {
      // Bidding was open and nobody bid: the player goes to a manager who can no longer afford to pass.
      if (wasBidOn) {
        memory.loneSeatId = null;
        return [{ id: `forced-${who}`, cut: true, ttlMs: 2_500 }, ...done];
      }
      // No bidding at all: one manager is left needing this position, and takes whoever comes up.
      const firstOfRun = memory.loneSeatId !== lot.winnerSeatId;
      memory.loneSeatId = lot.winnerSeatId;
      if (manager) return mine ? [{ id: 'mgr-lone-you', cut: true, ttlMs: 2_500 }] : [];
      if (lot.footballer.academy) return mine || firstOfRun ? [{ id: `academy-${who}`, cut: firstOfRun, ttlMs: 2_500 }, ...done] : [];
      const rating = lot.footballer.rating;
      if (!mine) {
        if (firstOfRun) return [{ id: 'lone-intro-rival', cut: true, ttlMs: 2_500 }];
        return rating !== undefined && rating >= 88 ? [{ id: 'lone-star-rival', ttlMs: 2_000 }] : [];
      }
      const luck = rating === undefined || (rating >= 78 && rating < 86) ? 'ok' : rating >= 86 ? 'lucky' : 'unlucky';
      return [
        ...(firstOfRun ? [{ id: 'lone-intro-you', cut: true, ttlMs: 2_500 }] : []),
        // Each player gets his own verdict; one that cannot start before the next player arrives is dropped.
        { id: `lone-${luck}-you`, slot: 'lone', ttlMs: firstOfRun ? 4_000 : 2_000 },
        ...done,
      ];
    }
    return [];
  }

  if (state.phase === 'tactics' && before.phase !== 'tactics') return [{ id: 'tactics', cut: true, ttlMs: 4_000 }];
  return [];
}

export interface HostLeagueSnapshot {
  key: string;
  kind: TournamentStage['kind'];
  matchday: number | null;
  fixtureId: string | null;
  home: number;
  away: number;
}

export interface HostLeagueContext {
  matchdays: number;
  selfSeatId: string | null;
  /** The game on screen this matchday (this manager's own, or another when his squad rests), or the final. */
  watching: Auction2Fixture | null;
  resting: boolean;
  final: Auction2Fixture;
  championSeatId: string;
  /** The first matchday after which the managers may change tactic; null when they never may. */
  firstChangeMatchday: number | null;
  /** Where this manager stands in the table shown now, and how many squads are in it; null for a spectator. */
  selfPosition: number | null;
  seatCount: number;
}

const plays = (fixture: Auction2Fixture | null, seatId: string | null) => Boolean(fixture && seatId && (fixture.homeSeatId === seatId || fixture.awaySeatId === seatId));

function tableLine(context: HostLeagueContext): string {
  const position = context.selfPosition;
  if (position === null) return 'table';
  if (position === 1) return 'table-first';
  if (position === 2) return 'table-second';
  return position === context.seatCount ? 'table-last' : 'table-mid';
}

/** The lines for one step of the league replay. `before` is null the first time the league screen is seen. */
export function leagueCues(before: HostLeagueSnapshot | null, next: HostLeagueSnapshot, context: HostLeagueContext, previousGame: Auction2Fixture | null): HostCue[] {
  const self = context.selfSeatId;
  if (!before) return next.kind === 'intro' ? [{ id: 'league-intro', cut: true, ttlMs: 4_000 }] : [];

  if (before.key === next.key) {
    // A goal in the game on screen. The score only ever counts goals that stood.
    if ((next.kind !== 'matchday' && next.kind !== 'final') || next.fixtureId === null || next.fixtureId !== before.fixtureId) return [];
    const game = context.watching;
    if (!game || game.fixtureId !== next.fixtureId) return [];
    // One goal at a time. A bigger jump is a screen catching up (a reload mid-match), not a goal to shout about.
    if (next.home + next.away - (before.home + before.away) !== 1) return [];
    const scorer = next.home > before.home ? game.homeSeatId : game.awaySeatId;
    return [{ id: !plays(game, self) ? 'goal' : scorer === self ? 'goal-you' : 'goal-rival', slot: 'goal', ttlMs: 2_500 }];
  }

  switch (next.kind) {
    case 'matchday': {
      const matchday = next.matchday ?? 0;
      const id = matchday === context.matchdays && context.matchdays > 1 ? 'matchday-last' : matchday >= 1 && matchday <= 9 ? `matchday-${matchday}` : 'matchday-next';
      return [{ id, cut: true, ttlMs: 3_000 }, ...(context.resting ? [{ id: 'rest', ttlMs: 5_000 }] : [])];
    }
    case 'table': {
      const cues: HostCue[] = [];
      if (before.kind === 'matchday' && previousGame && self && plays(previousGame, self)) {
        const own = previousGame.homeSeatId === self ? previousGame.homeGoals : previousGame.awayGoals;
        const theirs = previousGame.homeSeatId === self ? previousGame.awayGoals : previousGame.homeGoals;
        const margin = own - theirs;
        cues.push({ id: margin >= 3 ? 'ft-bigwin' : margin > 0 ? 'ft-win' : margin === 0 ? 'ft-draw' : margin > -3 ? 'ft-loss' : 'ft-bigloss', cut: true, ttlMs: 3_000 });
      }
      if (next.matchday === context.matchdays) {
        cues.push({ id: 'league-over', cut: cues.length === 0, ttlMs: 6_000 });
        if (self !== null && context.selfPosition !== null) cues.push({ id: plays(context.final, self) ? 'final-you' : 'final-miss', ttlMs: 9_000 });
      } else {
        cues.push({ id: tableLine(context), cut: cues.length === 0, ttlMs: 5_000 });
      }
      return cues;
    }
    case 'change': {
      const beforeFinal = next.matchday === context.matchdays;
      if (beforeFinal ? !plays(context.final, self) : next.matchday !== context.firstChangeMatchday) return [];
      return [{ id: beforeFinal ? 'change-final' : 'change-first', ttlMs: 4_000 }];
    }
    case 'final':
      return [{ id: 'final', cut: true, ttlMs: 3_000 }];
    case 'shootout':
      return [{ id: 'shootout', cut: true, ttlMs: 3_000 }];
    case 'awards':
    case 'done': {
      if (before.kind !== 'final' && before.kind !== 'shootout') return [];
      const id = self !== null && context.championSeatId === self ? 'champion-you' : plays(context.final, self) ? 'runner-up-you' : 'champion-other';
      const champion: HostCue = { id, cut: true, ttlMs: 4_000 };
      return next.kind === 'awards' ? [champion, { id: 'awards', ttlMs: 9_000 }] : [champion];
    }
    default:
      return [];
  }
}

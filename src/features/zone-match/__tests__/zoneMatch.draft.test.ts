import { describe, expect, it } from 'vitest';
import {
  CATEGORY_COUNT, DRAFT_BAN_MS, DRAFT_BAN_REVEAL_MS, DRAFT_BANS, DRAFT_DEAL_MS, DRAFT_LEAD_MS, IDLE, LINEUP_MS, SHOWDOWN_MS, draftAvailable, draftBans, draftDealOrder,
  reducer, type Category, type DraftState, type MatchState,
} from '../zoneMatch.machine';
import { HIDDEN_BAN, seatView } from '../zoneMatch.view';
import { withRandom } from '../zoneMatch.random';
import { zoneMatchRoomRules, type ZoneMatchServerView } from '../ZoneMatchRoom';
import { DEAL_CARD_MS, DEAL_GATHER_MS, DEAL_SHUFFLE_MS, dealtCount } from '../ZoneMatchDraft';

// Invented categories only.
const POOL: Category[] = Array.from({ length: 14 }, (_, i) => ({ id: `inv-${i}`, name: `Invented ${i}`, imageUrl: null, icon: null }));
const ids = POOL.map((c) => c.id);
const CONTENT = { mcqByCategory: {}, fallbackMcqs: [], numerics: [] };
/** The ban clock is open from here (the lead-in is over). */
const OPEN = SHOWDOWN_MS + DRAFT_LEAD_MS + 100;

function draftStart(): MatchState {
  const s = withRandom(3, () => reducer(IDLE, {
    type: 'RESTART', categoryPool: POOL, decks: { player: [], opponent: [] }, windowMode: 'question', now: 0,
    draft: { pool: ids, stats: { player: { [ids[0]]: [10, 9], [ids[1]]: [2, 2] }, opponent: { [ids[2]]: [4, 1] } } },
  }));
  return withRandom(4, () => reducer(s, { type: 'ADVANCE', content: CONTENT, now: SHOWDOWN_MS }));
}

const ban = (s: MatchState, side: 'player' | 'opponent', index: number, now = OPEN) => reducer(s, { type: 'DRAFT_BAN', side, categoryId: ids[index], now });
const advance = (s: MatchState, seed = 7) => withRandom(seed, () => reducer(s, { type: 'ADVANCE', content: CONTENT, now: s.advanceAt! }));
const view = (match: MatchState) => ({ phase: 'match', match }) as unknown as ZoneMatchServerView;

describe('zone match draft: two bans each, then the deal', () => {
  it('opens on the bans with the lead-in and the ban clock, nothing banned and nothing dealt', () => {
    const s = draftStart();
    expect(s.stage).toBe('draft');
    expect(s.draft).toMatchObject({ step: 'ban', bans: { player: [], opponent: [] }, hands: null });
    expect(s.advanceAt).toBe(SHOWDOWN_MS + DRAFT_LEAD_MS + DRAFT_BAN_MS);
  });

  it('takes no ban in the lead-in, none twice, none outside the pool and no third one', () => {
    const s = draftStart();
    expect(ban(s, 'player', 1, SHOWDOWN_MS + 100)).toBe(s);
    const one = ban(s, 'player', 1);
    expect(one.draft!.bans.player).toEqual([ids[1]]);
    expect(ban(one, 'player', 1)).toBe(one);
    expect(reducer(one, { type: 'DRAFT_BAN', side: 'player', categoryId: 'not-in-pool', now: OPEN })).toBe(one);
    const two = ban(one, 'player', 5);
    expect(two.draft!.bans.player).toEqual([ids[1], ids[5]]);
    expect(two.draft!.step).toBe('ban');
    expect(ban(two, 'player', 7)).toBe(two);
  });

  it('shows the bans as soon as both sides have made theirs, then deals what is left: five each, all different', () => {
    let s = ban(ban(draftStart(), 'player', 0), 'player', 1);
    s = ban(s, 'opponent', 2);
    expect(s.draft!.step).toBe('ban');
    s = ban(s, 'opponent', 3, OPEN + 500);
    expect(s.draft!.step).toBe('banReveal');
    expect(s.advanceAt).toBe(OPEN + 500 + DRAFT_BAN_REVEAL_MS);

    const dealing = advance(s);
    expect(dealing.stage).toBe('draft');
    expect(dealing.draft!.step).toBe('deal');
    expect(dealing.advanceAt).toBe(s.advanceAt! + DRAFT_DEAL_MS);
    const hands = dealing.draft!.hands!;
    const dealt = [...hands.player, ...hands.opponent];
    expect(hands.player).toHaveLength(CATEGORY_COUNT);
    expect(hands.opponent).toHaveLength(CATEGORY_COUNT);
    expect(new Set(dealt).size).toBe(2 * CATEGORY_COUNT);
    // Exactly the ten nobody banned.
    expect([...dealt].sort()).toEqual(ids.slice(4).sort());

    const done = advance(dealing);
    // Both hands have just been shown: straight to the coin toss.
    expect(done.stage).toBe('lineup');
    expect(done.categories.player.map((c) => c.id)).toEqual(hands.player);
    expect(done.categories.opponent.map((c) => c.id)).toEqual(hands.opponent);
    expect(done.advanceAt).toBe(dealing.advanceAt! + LINEUP_MS);
  });

  it('shuffles: the hands differ from deal to deal', () => {
    let s = draftStart();
    for (const [side, index] of [['player', 0], ['player', 1], ['opponent', 2], ['opponent', 3]] as const) s = ban(s, side, index);
    const deals = new Set([1, 2, 3, 4, 5, 6].map((seed) => JSON.stringify(advance(s, seed).draft!.hands)));
    expect(deals.size).toBeGreaterThan(1);
  });

  it('loses a ban that was not made: the clock bans nothing, and the extra categories are left out of the deal', () => {
    // One ban by one side, none by the other, then the clock.
    const s = ban(draftStart(), 'player', 6);
    const revealed = advance(s);
    expect(revealed.draft!.step).toBe('banReveal');
    expect(revealed.draft!.bans).toEqual({ player: [ids[6]], opponent: [] });
    const dealing = advance(revealed);
    const dealt = [...dealing.draft!.hands!.player, ...dealing.draft!.hands!.opponent];
    expect(dealt).toHaveLength(2 * CATEGORY_COUNT);
    expect(dealt).not.toContain(ids[6]);
    // 13 were open: three stay out.
    expect(draftAvailable(dealing.draft!).filter((id) => !dealt.includes(id))).toHaveLength(3);
  });

  it('goes straight to the deal when nobody banned anything', () => {
    const dealing = advance(draftStart());
    expect(dealing.draft!.step).toBe('deal');
    expect(dealing.draft!.hands!.player).toHaveLength(CATEGORY_COUNT);
  });

  it('removes one category when both sides ban the same one', () => {
    let s = draftStart();
    for (const [side, index] of [['player', 0], ['player', 1], ['opponent', 1], ['opponent', 2]] as const) s = ban(s, side, index);
    expect(s.draft!.step).toBe('banReveal');
    const dealing = advance(advance(s));
    const dealt = [...dealing.draft!.hands!.player, ...dealing.draft!.hands!.opponent];
    expect(dealt.filter((id) => [ids[0], ids[1], ids[2]].includes(id))).toEqual([]);
    expect(new Set(dealt).size).toBe(2 * CATEGORY_COUNT);
  });

  it('finishes a match stored mid-way through the old turn-by-turn draft with a random deal that keeps its ban out', () => {
    const stored = { ...draftStart().draft!, step: 'pick', bans: { player: ids[0], opponent: null }, picks: { player: [ids[1]], opponent: [] }, turn: 1 } as unknown as DraftState;
    expect(draftBans(stored, 'player')).toEqual([ids[0]]);
    expect(draftBans(stored, 'opponent')).toEqual([]);
    const s: MatchState = { ...draftStart(), draft: stored };
    // A ban sent by an old tab changes nothing.
    expect(ban(s, 'opponent', 4)).toBe(s);
    const done = advance(s);
    expect(done.stage).toBe('categories');
    const dealt = [...done.categories.player, ...done.categories.opponent].map((c) => c.id);
    expect(new Set(dealt).size).toBe(2 * CATEGORY_COUNT);
    expect(dealt).not.toContain(ids[0]);
  });

  it("shows the other side only how many bans it has made, and its record only where the card shows one", () => {
    const s = ban(ban(draftStart(), 'player', 4), 'player', 8);
    const theirs = seatView(s, 'opponent').state.draft!;
    expect(theirs.bans.opponent).toEqual([HIDDEN_BAN, HIDDEN_BAN]);
    expect(theirs.bans.player).toEqual([]);
    // Seat 1 sees seat 0's record (turned round): 10 answers shows, 2 doesn't.
    expect(theirs.stats.opponent).toEqual({ [ids[0]]: [10, 9] });
    expect(seatView(s, 'player').state.draft!.bans.player).toEqual([ids[4], ids[8]]);
    // Once the bans are shown, both sides see every one of them, each from its own side.
    let all = ban(s, 'opponent', 2);
    all = ban(all, 'opponent', 3);
    expect(seatView(all, 'opponent').state.draft!.bans).toEqual({ player: [ids[2], ids[3]], opponent: [ids[4], ids[8]] });
    // And the deal is the same for both, turned round: the same card leaves the deck for the same player on both screens.
    const dealing = advance(all);
    const hands = dealing.draft!.hands!;
    const theirDraft = seatView(dealing, 'opponent').state.draft!;
    expect(theirDraft.hands).toEqual({ player: hands.opponent, opponent: hands.player });
    const mineOrder = draftDealOrder(seatView(dealing, 'player').state.draft!);
    const theirOrder = draftDealOrder(theirDraft);
    expect(mineOrder).toHaveLength(2 * CATEGORY_COUNT);
    expect(mineOrder.slice(0, 3)).toEqual([{ id: hands.player[0], side: 'player' }, { id: hands.opponent[0], side: 'opponent' }, { id: hands.player[1], side: 'player' }]);
    expect(theirOrder.map((card) => card.id)).toEqual(mineOrder.map((card) => card.id));
    expect(theirOrder.map((card) => card.side)).toEqual(mineOrder.map((card) => (card.side === 'player' ? 'opponent' : 'player')));
  });

  it('keeps each ban as its own command, settled once this seat has banned that category (or the bans are closed)', () => {
    const s = draftStart();
    const first = { type: 'ban', categoryId: ids[1] } as const;
    const second = { type: 'ban', categoryId: ids[2] } as const;
    expect(zoneMatchRoomRules.slot(first)).toBe(`ban:${ids[1]}`);
    expect(zoneMatchRoomRules.slot(second)).not.toBe(zoneMatchRoomRules.slot(first));
    expect(zoneMatchRoomRules.settled(view(s), first)).toBe(false);
    const banned = ban(s, 'player', 1);
    expect(zoneMatchRoomRules.settled(view(banned), first)).toBe(true);
    expect(zoneMatchRoomRules.settled(view(banned), second)).toBe(false);
    expect(zoneMatchRoomRules.settled(view(advance(banned)), second)).toBe(true);
  });

  it('times the deal on the clock: nothing leaves the deck while it gathers and shuffles, then a card at a time, all out before the step ends', () => {
    const start = DEAL_GATHER_MS + DEAL_SHUFFLE_MS;
    expect(dealtCount(0, 10)).toBe(0);
    expect(dealtCount(start - 1, 10)).toBe(0);
    expect(dealtCount(start, 10)).toBe(1);
    expect(dealtCount(start + 4 * DEAL_CARD_MS, 10)).toBe(5);
    expect(dealtCount(DRAFT_DEAL_MS, 10)).toBe(10);
    expect(start + 2 * CATEGORY_COUNT * DEAL_CARD_MS).toBeLessThan(DRAFT_DEAL_MS);
    expect(DRAFT_BANS).toBe(2);
  });
});

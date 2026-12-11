import { describe, expect, it } from 'vitest';
import { DRAFT_LEAD_MS, DRAFT_TURN_MS, IDLE, SHOWDOWN_MS, reducer, type Category, type MatchState } from '../zoneMatch.machine';
import { HIDDEN_BAN, seatView } from '../zoneMatch.view';
import { withRandom } from '../zoneMatch.random';
import { zoneMatchRoomRules, type ZoneMatchServerView } from '../ZoneMatchRoom';

// Invented categories only.
const POOL: Category[] = Array.from({ length: 14 }, (_, i) => ({ id: `inv-${i}`, name: `Invented ${i}`, imageUrl: null, icon: null }));
const ids = POOL.map((c) => c.id);

function draftStart(): MatchState {
  const s = withRandom(3, () => reducer(IDLE, {
    type: 'RESTART', categoryPool: POOL, decks: { player: [], opponent: [] }, windowMode: 'question', now: 0,
    draft: { pool: ids, stats: { player: { [ids[0]]: [10, 9], [ids[1]]: [2, 2] }, opponent: { [ids[2]]: [4, 1] } } },
  }));
  return withRandom(4, () => reducer(s, { type: 'ADVANCE', content: { mcqByCategory: {}, fallbackMcqs: [], numerics: [] }, now: SHOWDOWN_MS }));
}

const view = (match: MatchState) => ({ phase: 'match', match }) as unknown as ZoneMatchServerView;

describe('zone match draft (client side)', () => {
  it('opens on the ban with the lead-in and the 8 s clock', () => {
    const s = draftStart();
    expect(s.stage).toBe('draft');
    expect(s.draft?.step).toBe('ban');
    expect(s.advanceAt).toBe(SHOWDOWN_MS + DRAFT_LEAD_MS + DRAFT_TURN_MS);
  });

  it("shows the other side only that it has banned, and its record only where the card shows one", () => {
    const s = reducer(draftStart(), { type: 'DRAFT_BAN', side: 'player', categoryId: ids[4], now: 6000 });
    const theirs = seatView(s, 'opponent').state.draft!;
    expect(theirs.bans.opponent).toBe(HIDDEN_BAN);
    expect(theirs.bans.player).toBeNull();
    // Seat 1 sees seat 0's record (turned round): 10 answers shows, 2 doesn't.
    expect(theirs.stats.opponent).toEqual({ [ids[0]]: [10, 9] });
    expect(seatView(s, 'player').state.draft!.bans.player).toBe(ids[4]);
  });

  it('settles a ban once this seat has one, and a pick once its turn has moved on', () => {
    const s = draftStart();
    const ban = { type: 'ban', categoryId: ids[1] } as const;
    expect(zoneMatchRoomRules.slot(ban)).toBe('ban');
    expect(zoneMatchRoomRules.settled(view(s), ban)).toBe(false);
    const banned = reducer(s, { type: 'DRAFT_BAN', side: 'player', categoryId: ids[1], now: 6000 });
    expect(zoneMatchRoomRules.settled(view(banned), ban)).toBe(true);
    const pick = { type: 'draftPick', turn: 0, categoryId: ids[3] } as const;
    expect(zoneMatchRoomRules.slot(pick)).toBe('draftPick:0');
    const picking = { ...s, draft: { ...s.draft!, step: 'pick' as const, turn: 0 } };
    expect(zoneMatchRoomRules.settled(view(picking), pick)).toBe(false);
    expect(zoneMatchRoomRules.settled(view({ ...picking, draft: { ...picking.draft, turn: 1 } }), pick)).toBe(true);
  });
});

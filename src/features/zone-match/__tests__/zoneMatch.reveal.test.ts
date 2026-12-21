import { describe, expect, it } from 'vitest';
import { CARDS, type CardId } from '../zoneMatch.cards';
import { ZONE_MATCH_COPY } from '../zoneMatch.copy';
import { revealSchedule } from '../zoneMatch.reveal';
import { movedOrder } from '../ZoneMatchStage';

describe('playstyle reveal', () => {
  const three: CardId[] = ['fog', 'nutmeg', 'second-ball'];

  it('lands both sides together, slot by slot', () => {
    const { landAt } = revealSchedule({ player: three, opponent: ['tiki-taka', 'fifty-fifty', 'var-review'] });
    expect(landAt.player).toEqual(landAt.opponent);
    expect(landAt.player[1]).toBeGreaterThan(landAt.player[0]);
  });

  it('waits for the longer reaction of a pair, and stays well under the old 26 s', () => {
    const { landAt, total } = revealSchedule({ player: three, opponent: ['tiki-taka', 'tiki-taka', 'tiki-taka'] });
    expect(landAt.player[1] - landAt.player[0]).toBeGreaterThanOrEqual(2900);
    expect(total).toBeLessThan(13_000);
  });

  it('handles uneven loadouts', () => {
    const { landAt } = revealSchedule({ player: three, opponent: ['fog'] });
    expect(landAt.player).toHaveLength(3);
    expect(landAt.opponent).toHaveLength(1);
    expect(landAt.opponent[0]).toBe(landAt.player[0]);
  });
});

describe('card impact copy', () => {
  it.each(Object.keys(ZONE_MATCH_COPY) as (keyof typeof ZONE_MATCH_COPY)[])('%s says what every card does from both seats', (locale) => {
    for (const card of CARDS) {
      expect(ZONE_MATCH_COPY[locale].impact[card.id].mine.length).toBeGreaterThan(0);
      expect(ZONE_MATCH_COPY[locale].impact[card.id].theirs.length).toBeGreaterThan(0);
    }
  });
});

describe('Muddy Pitch', () => {
  it('moves every answer each time', () => {
    for (let run = 0; run < 50; run += 1) {
      const start = [0, 1, 2, 3];
      const moved = movedOrder(start);
      expect([...moved].sort()).toEqual(start);
      moved.forEach((answer, i) => expect(answer).not.toBe(start[i]));
    }
  });
});

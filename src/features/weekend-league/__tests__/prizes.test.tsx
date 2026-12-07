import { describe, expect, it } from 'vitest';
import { WEEKEND_COIN_REWARDS } from '../prizes';

describe('Weekend League prizes', () => {
  it('advertises exactly the coin ladder the server pays (backend wl-reward-policy.ts)', () => {
    expect(WEEKEND_COIN_REWARDS.map((tier) => [tier.id, tier.coins])).toEqual([
      ['winner', 40_000], ['second', 25_000], ['third', 15_000], ['top10', 8_000], ['finalist', 4_000], ['participant', 1_500],
    ]);
  });
});

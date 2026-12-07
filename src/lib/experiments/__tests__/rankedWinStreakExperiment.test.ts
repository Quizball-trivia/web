import { describe, expect, it } from 'vitest';

import { getPostMatchWinStreakCount } from '../rankedWinStreakExperiment';

describe('ranked win-streak experiment', () => {
  it('only returns a count for a ranked winner continuing an existing streak', () => {
    expect(getPostMatchWinStreakCount({
      matchType: 'ranked',
      winnerId: 'self',
      selfUserId: 'self',
      cancelledNoContest: false,
      preMatchWinStreak: 2,
    })).toBe(3);

    expect(getPostMatchWinStreakCount({
      matchType: 'ranked',
      winnerId: 'opponent',
      selfUserId: 'self',
      cancelledNoContest: false,
      preMatchWinStreak: 2,
    })).toBeNull();

    expect(getPostMatchWinStreakCount({
      matchType: 'ranked',
      winnerId: 'self',
      selfUserId: 'self',
      cancelledNoContest: false,
      preMatchWinStreak: 0,
    })).toBeNull();
  });
});

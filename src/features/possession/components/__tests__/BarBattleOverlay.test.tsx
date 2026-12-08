import { render, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarBattleOverlay, type BarBattleState } from '../BarBattleOverlay';
import { useBarBattleViewModel } from '../bar-battle/useBarBattleViewModel';

function rankedBattle(overrides: Partial<BarBattleState> = {}): BarBattleState {
  return {
    key: 1,
    phase: 'both-score',
    playerBars: 10,
    opponentBars: 0,
    playerPoints: 100,
    opponentPoints: 0,
    remainingDelta: 10,
    dividerX: 250,
    ...overrides,
  };
}

describe('BarBattleOverlay — penalty anchored layout', () => {
  it('keeps a right-side penalty shooter row inside the visible pitch', () => {
    const { result } = renderHook(() => useBarBattleViewModel({
      battle: rankedBattle({
        phase: 'bars',
        playerBars: 0,
        opponentBars: 10,
        playerPoints: 0,
        opponentPoints: 100,
        remainingDelta: -10,
      }),
      mirrored: false,
      playerAvatarX: 140,
      opponentAvatarX: 360,
      isPortrait: false,
      matchVariant: 'ranked_sim',
      isPenalty: true,
    }));

    const xs = Array.from({ length: 10 }, (_, index) => result.current.opponentBarStartX(index));
    const rightEdges = xs.map((x) => x + result.current.barW);
    expect(result.current.opponentLayout.compact).toBe(false);
    expect(xs[0]).toBeLessThan(401);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(4);
    expect(Math.max(...rightEdges)).toBeLessThanOrEqual(496);
  });
});

describe('BarBattleOverlay — edge cases', () => {
  it('falls back to no anchored mode if avatar X positions are missing (variant ranked_sim, no avatars)', () => {
    const { container } = render(
      <svg>
        <BarBattleOverlay
          battle={rankedBattle()}
          mirrored={false}
          variant="ranked_sim"
        />
      </svg>,
    );
    expect(container.querySelector('[data-testid="bar-target-player"]')).toBeNull();
  });
});

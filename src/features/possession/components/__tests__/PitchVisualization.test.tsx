import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// AvatarDisplay loads SVG/Image components that vitest doesn't resolve well.
// Stub it to a div so each PitchVisualization render is cheap and deterministic.
vi.mock('@/components/AvatarDisplay', () => ({
  AvatarDisplay: ({ className }: { className?: string }) => (
    <div data-testid="avatar" className={className} />
  ),
}));

// BarBattleOverlay reads from the realtime match store. We're not asserting
// anything about its internals here — just verifying PitchVisualization
// passes the `battle` prop through when it's set. Render to a marker node.
vi.mock('../BarBattleOverlay', () => ({
  BarBattleOverlay: () => <g data-testid="bar-battle" />,
}));

import { PitchVisualization } from '../PitchVisualization';

// ---------------------------------------------------------------------------
// Render helper — defaults are tuned to the most common production call.
// ---------------------------------------------------------------------------

type Props = Parameters<typeof PitchVisualization>[0];

function renderPitch(overrides: Partial<Props> = {}) {
  const props: Props = {
    playerPosition: 50,
    playerAvatarUrl: '',
    opponentAvatarUrl: '',
    playerName: 'P',
    opponentName: 'O',
    ...overrides,
  };
  const utils = render(<PitchVisualization {...props} />);
  return { ...utils, container: utils.container as HTMLElement };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('PitchVisualization — penalty branches', () => {
  const penaltyBase = {
    penaltyMode: { isPlayerShooter: true, result: null, phase: 'setup' as const },
    zoomToGoal: true,
    targetGoal: 'right' as const,
  };

  it('mounts the bar-battle slot in penalties but still omits the possession track', () => {
    const { container } = renderPitch({
      ...penaltyBase,
      barBattle: {
        key: 1,
        phase: 'both-score',
        playerBars: 10,
        opponentBars: 0,
        playerPoints: 100,
        opponentPoints: 0,
        remainingDelta: 10,
        dividerX: 250,
      },
      barBattleVariant: 'ranked_sim',
    });
    // Bar battle renders over the penalty pitch...
    expect(container.querySelector('[data-testid="bar-battle"]')).not.toBeNull();
    // ...but the open-play possession-track background must NOT (it's meaningless
    // over a penalty pitch — we render BarBattleOverlay directly, not the scene).
    expect(container.querySelector('rect[x="15"][y="70"][width="470"][height="90"]')).toBeNull();
  });
});

describe('PitchVisualization — scoped SVG ids', () => {
  it('uses an explicit SVG id prefix when provided', () => {
    const { container } = renderPitch({ svgIdPrefix: 'test-pitch' });

    expect(container.querySelector('#test-pitch-fieldClip')).toBeInTheDocument();
    // The stadium bitmap lives in its own background svg layer with a locally
    // defined clip (see the PERF note in PitchVisualization).
    expect(container.querySelector('#test-pitch-fieldClipBg')).toBeInTheDocument();
    expect(container.querySelector('image')?.getAttribute('clip-path')).toBe('url(#test-pitch-fieldClipBg)');
  });

  it('uses unique scoped ids per instance so multiple pitches do not clash', () => {
    const { container } = render(
      <>
        <PitchVisualization
          playerPosition={50}
          playerAvatarUrl=""
          opponentAvatarUrl=""
        />
        <PitchVisualization
          playerPosition={50}
          playerAvatarUrl=""
          opponentAvatarUrl=""
        />
      </>,
    );
    const ids = Array.from(container.querySelectorAll('filter'))
      .map((el) => el.id)
      .filter(Boolean);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });
});

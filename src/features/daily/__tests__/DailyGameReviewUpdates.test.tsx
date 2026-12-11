import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PassChainGame } from '../PassChainGame';
import { StatSniperGame } from '../StatSniperGame';
import type {
  PassChainLinkResult,
  PassChainPlayer,
  PassChainSession,
  StatSniperSession,
} from '@/lib/domain/dailyChallenge';

vi.mock('@/lib/sounds/gameSounds', () => ({ playSfx: vi.fn(), preloadSfx: vi.fn() }));
vi.mock('@/features/aproximado/PlayRoomWithFriendsButton', () => ({ PlayRoomWithFriendsButton: () => null }));
vi.mock('@/features/daily/StatSniperLeaderboard', () => ({ StatSniperLeaderboard: () => null }));
// The completion modal has its own tests; here it shows exactly what each game hands it.
vi.mock('../components/DailyChallengeCompleteModal', () => ({
  DailyChallengeCompleteModal: ({ open, scoreLabel, scoreValue, details }: { open: boolean; scoreLabel?: string; scoreValue?: string; details?: ReactNode }) =>
    open ? (
      <div data-testid="complete-modal">
        <p data-testid="score-label">{scoreLabel}</p>
        <p data-testid="score-value">{scoreValue}</p>
        {details}
      </div>
    ) : null,
}));

afterEach(() => {
  vi.useRealTimers();
});

describe('Stat Sniper start screen, scoring explanation and personal best', () => {
  const session = (personalBest?: number | null): StatSniperSession => ({
    challengeType: 'statSniper',
    title: 'Closest Wins',
    description: '',
    questionCount: 1,
    secondsPerQuestion: 20,
    ...(personalBest !== undefined ? { personalBest } : {}),
    questions: [{ id: 'q1', difficulty: 'easy', kind: 'goals', prompt: 'How many goals?', unit: 'goals', value: 60, min: 0, max: 100, step: 1 }],
  });

  it('does not start the clock until Start is tapped', () => {
    vi.useFakeTimers();
    render(<StatSniperGame session={session(40)} demo practice onBack={vi.fn()} onComplete={vi.fn()} />);
    expect(screen.getByTestId('stat-sniper-start')).toBeInTheDocument();
    expect(screen.getByText('Target: beat 40%')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(60_000); });
    // Nothing locked in while waiting on the start screen.
    expect(screen.queryByText(/Answer:/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^start$/i }));
    expect(screen.getByText('How many goals?')).toBeInTheDocument();
    for (let second = 0; second < 21; second += 1) act(() => { vi.advanceTimersByTime(1000); });
    act(() => { vi.advanceTimersByTime(10); });
    expect(screen.getByText(/Answer: 60 goals/)).toBeInTheDocument();
  });

  it('explains distance → points after each guess and celebrates a new personal best', async () => {
    render(<StatSniperGame session={session(40)} demo onBack={vi.fn()} onComplete={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /^start$/i }));
    // The slider starts at the midpoint (50): 10 off on a 0–100 range → 10% → 60 points.
    fireEvent.click(screen.getByRole('button', { name: /lock it in/i }));
    expect(screen.getByText('You: 50')).toBeInTheDocument();
    expect(screen.getByText('Off by 10 (10% of the range)')).toBeInTheDocument();
    expect(screen.getByText('60 points')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /see results/i }));
    await waitFor(() => expect(screen.getByTestId('complete-modal')).toBeInTheDocument());
    expect(screen.getByTestId('score-label')).toHaveTextContent('Average accuracy');
    expect(screen.getByTestId('score-value')).toHaveTextContent('60%');
    expect(screen.getByTestId('personal-best-new')).toHaveTextContent('Previous best: 40%');
  });
});

describe('Pass Chain route efficiency', () => {
  const player = (id: string, name: string): PassChainPlayer => ({ id, name, clubs: [], imageUrl: null });
  const start = player('p-start', 'Alan Start');
  const target = player('p-target', 'Tom Target');
  const session: PassChainSession = {
    challengeType: 'passChain',
    title: 'Pass Chain',
    description: '',
    puzzleCount: 1,
    secondsPerPuzzle: 120,
    puzzles: [{
      id: 'z1',
      difficulty: 'easy',
      par: 2,
      start,
      target,
      solution: [
        { player: player('p-bridge', 'Ben Bridge'), via: 'Club X', kind: 'club' },
        { player: target, via: 'Club Y', kind: 'club' },
      ],
    }],
  };
  const linked = (p: PassChainPlayer, reachesTarget: boolean): PassChainLinkResult => ({
    status: 'linked', player: p, viaClub: 'Club', viaKind: 'club', reachesTarget, targetClub: reachesTarget ? 'Club T' : null, targetKind: reachesTarget ? 'club' : null,
  });

  it('headlines route length against the shortest route and shows both routes', async () => {
    const answers: Record<string, PassChainLinkResult> = {
      dan: linked(player('p-dan', 'Dan One'), false),
      eve: linked(player('p-eve', 'Eve Two'), true),
    };
    render(<PassChainGame session={session} onBack={vi.fn()} onComplete={vi.fn()} resolveLink={async (_from, text) => answers[text]} />);

    for (const text of ['dan', 'eve']) {
      fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
      fireEvent.click(screen.getByRole('button', { name: /^submit$/i }));
      await screen.findByText(text === 'dan' ? 'Dan One' : 'Eve Two');
    }
    // 3 links against a shortest of 2: one shortest route is shown at once.
    expect(screen.getByText('A shortest route: Start → Bridge → Target')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /see results/i }));
    expect(screen.getByTestId('score-label')).toHaveTextContent('Route length');
    expect(screen.getByTestId('score-value')).toHaveTextContent('3 links');
    const summary = within(screen.getByTestId('pass-chain-route-summary'));
    expect(summary.getByText('Shortest possible: 2 links')).toBeInTheDocument();
    expect(summary.getByText('+1 over the shortest')).toBeInTheDocument();
    expect(summary.getByText('Start → One → Two → Target')).toBeInTheDocument();
    expect(summary.getByText('Start → Bridge → Target')).toBeInTheDocument();
    expect(summary.getByText('1/1 chains linked')).toBeInTheDocument();
  });
});

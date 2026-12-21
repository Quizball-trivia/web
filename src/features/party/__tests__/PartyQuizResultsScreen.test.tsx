import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { MatchFinalResultsPayload, MatchParticipant } from '@/lib/realtime/socket.types';

import { PartyQuizResultsScreen } from '../PartyQuizResultsScreen';

vi.mock('@/components/AvatarDisplay', () => ({
  AvatarDisplay: ({ className }: { className?: string }) => (
    <div data-testid="avatar" className={className} />
  ),
}));

const participants: MatchParticipant[] = [
  { userId: 'low-score', username: 'Low Score', avatarUrl: null, seat: 1 },
  { userId: 'high-score', username: 'High Score', avatarUrl: null, seat: 2 },
  { userId: 'mid-score', username: 'Mid Score', avatarUrl: null, seat: 3 },
];

function makeFinalResults(): MatchFinalResultsPayload {
  return {
    matchId: 'party-match-1',
    winnerId: 'high-score',
    players: {
      'low-score': { totalPoints: 80, correctAnswers: 1, avgTimeMs: 4_000 },
      'high-score': { totalPoints: 260, correctAnswers: 3, avgTimeMs: 5_000 },
      'mid-score': { totalPoints: 160, correctAnswers: 2, avgTimeMs: 3_000 },
    },
    // Intentionally wrong payload ranks. The results screen must recompute
    // display ranks from score so the podium cannot render inverted.
    standings: [
      { userId: 'low-score', rank: 1, totalPoints: 80, correctAnswers: 1, avgTimeMs: 4_000 },
      { userId: 'high-score', rank: 3, totalPoints: 260, correctAnswers: 3, avgTimeMs: 5_000 },
      { userId: 'mid-score', rank: 2, totalPoints: 160, correctAnswers: 2, avgTimeMs: 3_000 },
    ],
    totalQuestions: 8,
    durationMs: 180_000,
    resultVersion: 1,
  };
}

describe('PartyQuizResultsScreen', () => {
  afterEach(() => { cleanup(); });
  it('does not reuse a receipt from a different match and does not call a failed job saving', () => {
    const props = { finalResults: makeFinalResults(), participants, selfUserId: 'high-score', onPlayAgain: vi.fn(), onMainMenu: vi.fn() };
    const { rerender } = render(<PartyQuizResultsScreen {...props} rewards={{ matchId: 'old-match', status: 'complete', xpEarned: 70 }} />);
    expect(screen.queryByText('+70')).not.toBeInTheDocument();
    rerender(<PartyQuizResultsScreen {...props} rewards={{ matchId: 'party-match-1', status: 'failed', xpEarned: 37 }} />);
    expect(screen.getByText('+37')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Some rewards could not be saved. Please contact support.');
  });
  it('keeps the table and replay controls scrollable in a short flex stage', () => {
    const { container } = render(<PartyQuizResultsScreen finalResults={makeFinalResults()} participants={participants}
      selfUserId="high-score" onPlayAgain={vi.fn()} onMainMenu={vi.fn()} />);
    expect(container.firstElementChild).toHaveClass('shrink-0');
    expect(container.firstElementChild).not.toHaveClass('overflow-hidden');
  });

  it('shows the full standings instead of a lone winner block when the others leave', () => {
    render(<PartyQuizResultsScreen finalResults={makeFinalResults()} participants={participants} useGivenRanks
      notOnPodium={['mid-score', 'low-score']} selfUserId="high-score" onPlayAgain={vi.fn()} onMainMenu={vi.fn()} />);
    expect(screen.queryByTestId(/party-podium-block/)).toBeNull();
    for (const player of participants) expect(screen.getByText(player.username)).toBeInTheDocument();
  });

  it('renders the highest score as the tallest first-place podium block', () => {
    render(
      <PartyQuizResultsScreen
        finalResults={makeFinalResults()}
        participants={participants}
        selfUserId="low-score"
        onPlayAgain={vi.fn()}
        onMainMenu={vi.fn()}
      />,
    );

    const firstPlace = screen.getByTestId('party-podium-block-1');
    const secondPlace = screen.getByTestId('party-podium-block-2');
    const thirdPlace = screen.getByTestId('party-podium-block-3');

    expect(within(firstPlace).getByText('High Score')).toBeInTheDocument();
    expect(within(secondPlace).getByText('Mid Score')).toBeInTheDocument();
    expect(within(thirdPlace).getByText('Low Score')).toBeInTheDocument();

    // The cards share one grid row (same content height); each rank rises above it by a fixed lift, so gold stays
    // tallest whatever its contents.
    expect(firstPlace).toHaveClass('row-start-2', 'self-stretch', '-mt-12');
    expect(secondPlace).toHaveClass('row-start-2', 'self-stretch', '-mt-4');
    expect(thirdPlace).toHaveClass('row-start-2', 'self-stretch');
    expect(thirdPlace.className).not.toMatch(/-mt-/);
    expect(firstPlace).toHaveStyle({ backgroundColor: '#FFD700' }); // gold
    expect(secondPlace).toHaveStyle({ backgroundColor: '#C7CBD1' }); // silver
    expect(thirdPlace).toHaveStyle({ backgroundColor: '#CD7F32' }); // bronze

    expect(firstPlace).toHaveClass('col-start-2');
    expect(secondPlace).toHaveClass('col-start-1');
    expect(thirdPlace).toHaveClass('col-start-3');
  });
});

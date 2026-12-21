import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FORMATIONS, createEmptyTeam } from '../../data';
import type { AuctionGameState, AuctionPlayer } from '../../types';
import { AuctionResultsScreen } from '../AuctionResultsScreen';

const formation = FORMATIONS[0];

function player(id: string, username: string): AuctionPlayer {
  return {
    id,
    username,
    avatarSeed: id,
    budget: 80_000_000,
    isBot: false,
    isEliminated: false,
    team: createEmptyTeam(formation),
  };
}

function state(rankings?: string[]): AuctionGameState {
  return {
    phase: 'results',
    players: [player('seat-human', 'Human'), player('seat-bot-1', 'Bot One'), player('seat-bot-2', 'Bot Two')],
    formation,
    currentRound: null,
    roundIndex: 0,
    totalRounds: 1,
    completedRounds: [],
    soloPick: null,
    rankings: rankings ?? null,
  };
}

function renderScreen(props: Partial<React.ComponentProps<typeof AuctionResultsScreen>> = {}) {
  return render(
    <AuctionResultsScreen
      state={state(['seat-human', 'seat-bot-1', 'seat-bot-2'])}
      humanPlayerId="seat-human"
      onPlayAgain={() => {}}
      onExit={() => {}}
      {...props}
    />,
  );
}

describe('AuctionResultsScreen — Auction Points', () => {
  it('reveals the AP earned as plain text (no pill, no caption)', () => {
    renderScreen({ apEarned: 50 });

    expect(screen.getAllByText('+50 AP').length).toBeGreaterThan(0);
    expect(screen.queryByText('Auction Points')).not.toBeInTheDocument();
  });

  it('hides AP when the server awards zero', () => {
    renderScreen({ apEarned: 0 });

    expect(screen.queryByText('+0 AP')).not.toBeInTheDocument();
    expect(screen.queryByText('Auction Points')).not.toBeInTheDocument();
  });

  it('never shows AP to a forfeiter', () => {
    renderScreen({ apEarned: 50, forfeited: true });

    expect(screen.queryByText('+50 AP')).not.toBeInTheDocument();
    expect(screen.queryByText('Auction Points')).not.toBeInTheDocument();
  });
});

describe('AuctionResultsScreen — forfeit hides the ongoing match', () => {
  it('shows only the leaver’s own outcome, never rival standings', () => {
    renderScreen({ forfeited: true });

    // Own outcome: guaranteed last place, stated plainly.
    expect(screen.getByText('You Forfeited')).toBeInTheDocument();
    expect(screen.getByText('You finish 3rd')).toBeInTheDocument();
    expect(screen.getByText('Your squad')).toBeInTheDocument();

    // The other two are still bidding — none of their state may leak.
    expect(screen.queryByText('Bot One')).not.toBeInTheDocument();
    expect(screen.queryByText('Bot Two')).not.toBeInTheDocument();
    expect(screen.getAllByText('Human')).toHaveLength(1);
  });

  it('counts against the training formation in the guided auction', () => {
    const training = { ...formation, name: '1-1-1', required: { GK: 1, DEF: 0, MID: 1, FWD: 1 } } as typeof formation;
    const trainingState = state(['seat-human', 'seat-bot-1', 'seat-bot-2']);
    trainingState.formation = training;
    trainingState.players = trainingState.players.map((p) => ({ ...p, team: createEmptyTeam(training) }));
    renderScreen({ state: trainingState });
    expect(screen.getAllByText('Players: 0/3').length).toBeGreaterThan(0);
  });
});

const sendFriend = vi.hoisted(() => vi.fn().mockResolvedValue({ status: 'pending' }));
vi.mock('@/lib/repositories/social.repo', () => ({
  getFriends: async () => ({ friends: [] }),
  getFriendRequests: async () => ({ incoming: [], outgoing: [], incomingCount: 0 }),
  createFriendRequest: sendFriend,
}));

it('sends to the eligible rival account on the three-seat podium', async () => {
  const result = state();
  result.players[1].friendTargetId = 'rival-account';
  render(<QueryClientProvider client={new QueryClient()}>
    <AuctionResultsScreen state={result} humanPlayerId="seat-human" onPlayAgain={vi.fn()} onExit={vi.fn()} />
  </QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: /add friend/i }));
  await waitFor(() => expect(sendFriend).toHaveBeenCalledWith({ targetUserId: 'rival-account' }));
});

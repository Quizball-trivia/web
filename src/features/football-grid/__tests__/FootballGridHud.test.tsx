import type { Locale } from '@/lib/i18n/messages';
import { claimedPlayerName } from '@/lib/football-grid/playerName';
import { ALREADY_USED_NAME } from '../stage/gridStage.copy';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { FootballGridState } from '@/lib/realtime/socket.types';
import { FOOTBALL_GRID_COPY, FootballGridTurnPanel, GridHud, GridRematchOffer, GridResultHero, gridFriendTarget, rivalWins, usedCellOf } from '../FootballGridFlowScreen';

vi.mock('@/components/AvatarDisplay', () => ({ AvatarDisplay: () => <div data-testid="avatar" /> }));
vi.mock('@/features/possession/components/MatchHudPrimitives', () => ({ MatchHudAvatar: () => <div data-testid="avatar" /> }));
vi.mock('@/lib/football-grid/assets', () => ({
  footballGridClubLogoUrl: () => null,
  footballGridAssetUrl: (path: string) => path,
  resolveGridAvatarAsset: (key: string) => key,
  FOOTBALL_GRID_CDN_BASE_URL: '',
}));

const copy = FOOTBALL_GRID_COPY.en;
const criterion = (id: string) => ({ id, key: id, family: 'club' as const, labelEn: id, labelKa: id, assetKey: null, difficulty: 'normal' as const });

function turnState(overrides: Partial<FootballGridState> = {}): FootballGridState {
  return {
    matchId: 'm1',
    status: 'active',
    phase: 'turn',
    board: { boardId: 'b1', boardVersion: 1, checksum: 'c', rows: [criterion('r1'), criterion('r2'), criterion('r3')], columns: [criterion('c1'), criterion('c2'), criterion('c3')] },
    players: [
      { userId: 'me', seat: 1, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 60_000, drawOfferLockedUntilTurn: 0 },
      { userId: 'opp', seat: 2, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 60_000, drawOfferLockedUntilTurn: 0 },
    ],
    openerUserId: 'me',
    currentPlayerUserId: 'me',
    winnerUserId: null,
    turnNumber: 3,
    stateVersion: 7,
    claims: [],
    phaseDeadlineAt: null,
    turnDeadlineAt: null,
    turnRemainingMs: 40_000,
    pausedAt: null,
    pausedFromPhase: null,
    reconnectDeadlineAt: null,
    completionReason: null,
    drawOffer: null,
    ...overrides,
  };
}

const series = { seriesId: 's1', format: 'bo3' as const, gameIndex: 2, targetWins: 2, wins: { me: 1, opp: 0 }, draws: 0, winnerUserId: null, finished: false };
const opponent = { id: 'opp', username: 'Rival', avatarUrl: null };

describe('GridHud', () => {
  it("disables Skip on the opponent's turn and shows the pending draw request", () => {
    render(
      <GridHud state={turnState({ currentPlayerUserId: 'opp', drawOffer: { byUserId: 'me', turnNumber: 3, offeredAt: 'x' } })} series={series}
        selfUserId="me" selfName="Me" selfCustomization={{ base: 'a' }} opponent={opponent} remaining={10_000} isMyTurn={false} copy={copy}
        pendingCommand={false} myOfferPending onSkip={vi.fn()} onOfferDraw={vi.fn()} />,
    );
    expect(screen.getByText("Opponent's turn")).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Skip turn' }) as HTMLButtonElement).disabled).toBe(true);
    const draw = screen.getByRole('button', { name: 'Draw requested…' }) as HTMLButtonElement;
    expect(draw.disabled).toBe(true);
  });

  it('locks Request draw after a declined offer and explains why', () => {
    const state = turnState();
    state.players[0].drawOfferLockedUntilTurn = 7;
    render(
      <GridHud state={state} series={series} selfUserId="me" selfName="Me" selfCustomization={{ base: 'a' }} opponent={opponent}
        remaining={20_000} isMyTurn copy={copy} pendingCommand={false} myOfferPending={false} onSkip={vi.fn()} onOfferDraw={vi.fn()} />,
    );
    expect((screen.getByRole('button', { name: 'Request draw' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Declined — try again in a few turns')).toBeTruthy();
  });
});

const sendFriend = vi.hoisted(() => vi.fn().mockResolvedValue({ status: 'pending' }));
vi.mock('@/lib/repositories/social.repo', () => ({
  getFriends: async () => ({ friends: [] }),
  getFriendRequests: async () => ({ incoming: [], outgoing: [], incomingCount: 0 }),
  createFriendRequest: sendFriend,
}));

describe('matchmade grid results', () => {
  const completed = turnState({ status: 'completed', phase: 'terminal', completionReason: 'line' });

  it('sends to the opponent account and disables repeat requests', async () => {
    render(<QueryClientProvider client={new QueryClient()}>
      <GridResultHero copy={copy} title="Win" tone="win" selfName="Me" selfCustomization={{ base: 'a' }}
        opponentName="Rival" opponentCustomization={{ base: 'b' }} myScore={3} theirScore={2}
        friendTargetId={gridFriendTarget(completed, opponent, 'me', true)} />
    </QueryClientProvider>);
    fireEvent.click(screen.getByRole('button', { name: /add friend rival/i }));
    await waitFor(() => expect(sendFriend).toHaveBeenCalledWith({ targetUserId: 'opp' }));
    expect(screen.getByRole('button', { name: /request sent/i })).toBeDisabled();
  });

  it('puts what comes next before Add friend', () => {
    render(<QueryClientProvider client={new QueryClient()}>
      <GridResultHero copy={copy} title="Win" tone="win" selfName="Me" selfCustomization={{ base: 'a' }}
        opponentName="Rival" opponentCustomization={{ base: 'b' }} myScore={3} theirScore={2} friendTargetId="opp">
        <button type="button">Again</button>
      </GridResultHero>
    </QueryClientProvider>);
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Again', expect.stringMatching(/add friend/i)]);
  });

  it('requires permission, a played match and a matching opponent', () => {
    expect(gridFriendTarget(completed, opponent, 'me', false)).toBeUndefined();
    expect(gridFriendTarget(completed, null, 'me', true)).toBeUndefined();
    for (const id of ['me', 'stale']) {
      expect(gridFriendTarget(completed, { ...opponent, id }, 'me', true)).toBeUndefined();
    }
    for (const state of [
      turnState(),
      { ...completed, status: 'cancelled' as const },
      { ...completed, completionReason: 'loading_no_show' as const },
    ]) expect(gridFriendTarget(state, opponent, 'me', true)).toBeUndefined();
  });

  it('offers add friend for computer opponents too, so the button gives nothing away', () => {
    const vsBot = { ...completed, players: [completed.players[0], { ...completed.players[1], isBot: true }] as FootballGridState['players'] };
    expect(gridFriendTarget(vsBot, opponent, 'me', true)).toBe('opp');
  });
});

it('only shows the typing field even on a legacy choice board', async () => {
  const state = turnState({ settings: { answerMode: 'choice', turnMs: 40000, boardDifficulty: null } });
  render(<FootballGridTurnPanel state={state} locale="en" isMyTurn selectedCell={0} roster={[]}
    answer="" onAnswerChange={vi.fn()} onSubmit={vi.fn()} />);
  await waitFor(() => expect(document.querySelector('[data-grid-anchor="answer-input"]')).toBeVisible());
  expect(document.querySelector('[data-grid-anchor="options"]')).toBeNull();
  expect(screen.queryByText(/show four|pick from four/i)).toBeNull();
});

describe('a refused answer after the turn has passed', () => {
  const panel = (refusal: 'wrong' | 'already_used' | null) => render(
    <FootballGridTurnPanel state={turnState({ currentPlayerUserId: 'opp' })} locale="en" isMyTurn={false} selectedCell={null} roster={[]}
      answer="" onAnswerChange={vi.fn()} onSubmit={vi.fn()} refusal={refusal} />,
  );

  it('says the footballer was already used, not just that the turn is the rival’s', () => {
    panel('already_used');
    expect(screen.getByRole('status').textContent).toBe(copy.alreadyUsed);
    expect(document.querySelector('[data-grid-refusal="already_used"]')).not.toBeNull();
  });

  it.each(Object.keys(ALREADY_USED_NAME) as Locale[])('names the footballer when it is known (%s)', (locale) => {
    render(<FootballGridTurnPanel state={turnState({ currentPlayerUserId: 'opp' })} locale={locale} isMyTurn={false} selectedCell={null} roster={[]}
      answer="" onAnswerChange={vi.fn()} onSubmit={vi.fn()} refusal="already_used" usedName="Niko Vale" />);
    expect(screen.getByRole('status').textContent).toBe(ALREADY_USED_NAME[locale]('Niko Vale'));
    expect(screen.getByRole('status').textContent).toContain('Niko Vale');
  });

  it('says a wrong answer did not match, and nothing when there was no refusal', () => {
    const wrong = panel('wrong');
    expect(screen.getByRole('status').textContent).toBe(copy.wrong);
    wrong.unmount();
    panel(null);
    expect(document.querySelector('[data-grid-refusal]')).toBeNull();
  });
});

describe('usedCellOf', () => {
  const claim = (cellIndex: number, footballPlayerId: string) => ({ cellIndex, footballPlayerId, claimantUserId: 'opp', turnNumber: 1 });
  const state = turnState({ claims: [claim(4, 'xavi'), claim(7, 'busquets')] });
  const result = (overrides: Partial<Parameters<typeof usedCellOf>[1] & object> = {}) => ({ matchId: 'm1', outcome: 'already_used' as const, resolvedPlayerId: 'busquets', ...overrides });

  it('finds the square that already holds the footballer the answer named', () => {
    expect(usedCellOf(state, result())).toBe(7);
  });

  it('names no square for another outcome, another match, an unknown footballer or the rival’s answer', () => {
    expect(usedCellOf(state, result({ outcome: 'wrong' }))).toBeNull();
    expect(usedCellOf(state, result({ matchId: 'm2' }))).toBeNull();
    expect(usedCellOf(state, result({ resolvedPlayerId: 'iniesta' }))).toBeNull();
    expect(usedCellOf(state, result({ resolvedPlayerId: null }))).toBeNull();
    expect(usedCellOf(state, null)).toBeNull();
  });
});

it('reads the footballer in a square the way the player reads names', () => {
  const claims = [{ cellIndex: 4, displayName: 'Niko Vale', nameKa: 'ნიკო ვალე' }, { cellIndex: 7 }];
  expect(claimedPlayerName(claims, 4, 'ka')).toBe('ნიკო ვალე');
  expect(claimedPlayerName(claims, 4, 'es')).toBe('Niko Vale');
  for (const cell of [7, 1, null]) expect(claimedPlayerName(claims, cell, 'ka')).toBeNull();
});

it('the rival\'s series score needs no opponent card (a tab that missed the handoff has none)', () => {
  const wins = { me: 1, someone: 2 };
  expect(rivalWins({ wins }, 'me')).toBe(2);
  expect(rivalWins({ wins: { me: 1 } }, 'me')).toBe(0);
});

describe('the rematch offer', () => {
  const copy = FOOTBALL_GRID_COPY.en;
  const offer = (accepted: boolean, left = 24_500) => {
    const onAccept = vi.fn();
    const onDecline = vi.fn();
    render(<GridRematchOffer accepted={accepted} copy={copy} locale="en" onAccept={onAccept} onDecline={onDecline}
      clock={{ deadlineAt: new Date(Date.now() + left).toISOString(), serverTimeOffsetMs: 0 }} />);
    return { onAccept, onDecline };
  };

  it('says how long is left and takes either answer', () => {
    const { onAccept, onDecline } = offer(false);
    const rematch = screen.getByRole('button', { name: new RegExp(`^${copy.rematch}`) });
    expect(rematch).toHaveAccessibleName(/2[45] s$/);
    fireEvent.click(rematch);
    fireEvent.click(screen.getByRole('button', { name: copy.declineRematch }));
    expect(onAccept).toHaveBeenCalledOnce();
    expect(onDecline).toHaveBeenCalledOnce();
  });

  it('cannot be accepted once the time is up', () => {
    vi.useFakeTimers();
    try {
      const { onAccept } = offer(false, 1_000);
      act(() => { vi.advanceTimersByTime(1_200); });
      const rematch = screen.getByRole('button', { name: new RegExp(`^${copy.rematch}`) });
      expect(rematch).toBeDisabled();
      fireEvent.click(rematch);
      expect(onAccept).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('waits for the rival once accepted', () => {
    offer(true);
    expect(screen.getByRole('button', { name: new RegExp(copy.waitingRematch) })).toBeDisabled();
    expect(screen.queryByRole('button', { name: copy.declineRematch })).toBeNull();
  });
});

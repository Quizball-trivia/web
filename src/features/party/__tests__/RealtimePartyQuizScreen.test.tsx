import { answerTag } from '@/features/zone-match/zoneMatch.instant';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  MatchAnswerAckPayload,
  MatchParticipant,
  MatchPartyStatePayload,
  MatchRoundResultPayload,
  ResolvedMatchQuestionPayload,
} from '@/lib/realtime/socket.types';

// ---------------------------------------------------------------------------
// Mocks
//
// The party screen pulls from `useRealtimeMatchStore`, `useRealtimeGameLogic`,
// `usePossessionFirstQuestionIntro`, BGM helpers, and a handful of
// presentational components. Stub them all so render is fast, deterministic,
// and doesn't drag in socket.io / framer-motion measurement quirks.
// ---------------------------------------------------------------------------

const toggleMuteMock = vi.fn(() => false);

vi.mock('@/lib/sounds/useGameSounds', async (importOriginal) => ({ ...(await importOriginal<object>()),
  useGameSounds: () => ({
    playBgm: vi.fn(),
    stopBgm: vi.fn(),
    toggleMute: toggleMuteMock,
    isMuted: () => false,
    playSfx: vi.fn(),
    setBgmVolume: vi.fn(),
  }),
}));

vi.mock('@/features/possession/hooks/usePossessionRoundTransition', () => ({
  usePossessionFirstQuestionIntro: () => false,
}));

vi.mock('@/components/AvatarDisplay', () => ({
  AvatarDisplay: ({ className }: { className?: string }) => (
    <div data-testid="avatar" className={className} />
  ),
}));

// Capture the latest props the screen forwards to PossessionQuestionPanel so
// tests can verify the answer hand-off + party-pick chip mapping.
const possessionPanelProps = vi.hoisted(() => ({
  current: null as null | {
    onAnswer?: (index: number) => void;
    partyPicks?: unknown;
    answerStates?: string[];
    partyMatchHeader?: { onQuit: () => void };
  },
}));
vi.mock('@/components/game/PossessionQuestionPanel', () => ({
  PossessionQuestionPanel: (props: {
    onAnswer?: (index: number) => void;
    partyPicks?: unknown;
    answerStates?: string[];
    partyMatchHeader?: { onQuit: () => void };
  }) => {
    possessionPanelProps.current = {
      onAnswer: props.onAnswer,
      partyPicks: props.partyPicks,
      answerStates: props.answerStates,
      partyMatchHeader: props.partyMatchHeader,
    };
    return (
      <>
        {props.partyMatchHeader ? (
          <button
            type="button"
            data-testid="party-match-quit"
            onClick={props.partyMatchHeader.onQuit}
          >
            quit
          </button>
        ) : null}
        <button
          type="button"
          data-testid="possession-panel"
          onClick={() => props.onAnswer?.(2)}
        >
          possession-panel
        </button>
      </>
    );
  },
}));

// QuitMatchModal — we only care about the open/close + button wiring.
vi.mock('@/components/match/QuitMatchModal', () => ({
  QuitMatchModal: ({
    open,
    onOpenChange,
    onConfirm,
    onSecondaryConfirm,
    confirmLabel,
    secondaryConfirmLabel,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
    onSecondaryConfirm?: () => void;
    confirmLabel?: string;
    secondaryConfirmLabel?: string;
  }) =>
    open ? (
      <div data-testid="quit-modal">
        <button type="button" data-testid="quit-confirm" onClick={onConfirm}>
          {confirmLabel ?? 'Forfeit'}
        </button>
        <button type="button" data-testid="quit-secondary" onClick={onSecondaryConfirm}>
          {secondaryConfirmLabel ?? 'Leave'}
        </button>
        <button
          type="button"
          data-testid="quit-close"
          onClick={() => onOpenChange(false)}
        >
          Close
        </button>
      </div>
    ) : null,
}));

// `useRealtimeMatchStore(selector)` — provide a per-test store snapshot and
// run every selector against it.
const storeSnapshot = vi.hoisted(() => ({
  current: {} as Record<string, unknown>,
}));
vi.mock('@/stores/realtimeMatch.store', () => ({
  useRealtimeMatchStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector(storeSnapshot.current),
}));

// `useRealtimeGameLogic` returns { state, actions }. Tests poke `state` and
// observe what gets sent into `actions.submitAnswer`.
const gameLogic = vi.hoisted(() => ({
  state: {
    selectedAnswer: null as number | null,
    selectedAnswerQIndex: undefined as number | undefined,
    correctIndex: undefined as number | undefined,
    timeRemaining: 10,
    showOptions: true,
    questionPhase: 'playing' as 'reveal' | 'playing' | 'resolved',
    roundResolved: false,
    roundResult: null as MatchRoundResultPayload | null,
    roundResultHoldDone: false,
    answerAck: null as MatchAnswerAckPayload | null,
    startCountdownActive: false,
    countdownSeconds: 3,
    countdownReason: 'kickoff' as 'kickoff' | 'resume',
    matchPaused: false,
    pauseUntil: null as number | null,
  },
  actions: {
    submitAnswer: vi.fn(),
  },
}));

vi.mock('@/lib/match/useRealtimeGameLogic', () => ({
  useRealtimeGameLogic: () => gameLogic,
}));

import { RealtimePartyQuizScreen } from '../RealtimePartyQuizScreen';

// ---------------------------------------------------------------------------
// Fixture builders
// ---------------------------------------------------------------------------

const SELF_ID = 'self-user';
const OPP_ID = 'opp-user';
const THIRD_ID = 'third-user';

function buildParticipants(): MatchParticipant[] {
  return [
    { userId: SELF_ID, username: 'You', avatarUrl: null, seat: 1 },
    { userId: OPP_ID, username: 'Opponent', avatarUrl: null, seat: 2 },
    { userId: THIRD_ID, username: 'Third', avatarUrl: null, seat: 3 },
  ];
}

function buildPartyState(
  overrides: Partial<MatchPartyStatePayload> = {},
): MatchPartyStatePayload {
  return {
    matchId: 'party-match',
    totalQuestions: 10,
    currentQuestionIndex: 0,
    leaderUserId: OPP_ID,
    rankingOrder: [OPP_ID, SELF_ID, THIRD_ID],
    players: [
      { userId: OPP_ID, totalPoints: 200, correctAnswers: 2, answered: true, rank: 1, avgTimeMs: 4500 },
      { userId: SELF_ID, totalPoints: 150, correctAnswers: 1, answered: false, rank: 2, avgTimeMs: 5000 },
      { userId: THIRD_ID, totalPoints: 90, correctAnswers: 1, answered: false, rank: 3, avgTimeMs: 5200 },
    ],
    stateVersion: 1,
    ...overrides,
  };
}

function buildQuestion(
  overrides: Partial<ResolvedMatchQuestionPayload> = {},
): ResolvedMatchQuestionPayload {
  const now = Date.now();
  return {
    matchId: 'party-match',
    qIndex: 0,
    total: 10,
    playableAt: new Date(now).toISOString(),
    deadlineAt: new Date(now + 10_000).toISOString(),
    phaseKind: 'normal',
    phaseRound: 1,
    question: {
      kind: 'multipleChoice',
      id: 'q1',
      prompt: 'Test prompt?',
      options: ['A', 'B', 'C', 'D'],
      categoryId: 'cat',
      categoryName: 'Cat',
      difficulty: 'medium',
    },
    ...overrides,
  };
}

interface StoreSnapshot {
  partyState: MatchPartyStatePayload | null;
  participants: MatchParticipant[];
  currentQuestion: ResolvedMatchQuestionPayload | null;
  answerAck: MatchAnswerAckPayload | null;
  finalResults: unknown;
  selfUserId: string | null;
  forfeitPending: { matchId: string; reason: string; message: string } | null;
  countdownEndsAt: number | null;
  matchCategoryName: Record<string, string> | null;
}

function makeStore(overrides: Partial<StoreSnapshot> = {}): Record<string, unknown> {
  const snapshot: StoreSnapshot = {
    partyState: buildPartyState(),
    participants: buildParticipants(),
    currentQuestion: buildQuestion(),
    answerAck: null,
    finalResults: null,
    selfUserId: SELF_ID,
    forfeitPending: null,
    countdownEndsAt: null,
    matchCategoryName: null,
    ...overrides,
  };
  // The component reads through chained accessors like `store.match?.partyState`.
  // Build a `match` object that exposes the right fields when those selectors run.
  return {
    match: snapshot.partyState
      ? {
          partyState: snapshot.partyState,
          participants: snapshot.participants,
          categoryName: snapshot.matchCategoryName,
          currentQuestion: snapshot.currentQuestion,
          answerAck: snapshot.answerAck,
          finalResults: snapshot.finalResults,
          countdownEndsAt: snapshot.countdownEndsAt,
        }
      : null,
    selfUserId: snapshot.selfUserId,
    forfeitPending: snapshot.forfeitPending,
  };
}

function resetGameLogic() {
  gameLogic.state = {
    selectedAnswer: null,
    selectedAnswerQIndex: undefined,
    correctIndex: undefined,
    timeRemaining: 10,
    showOptions: true,
    questionPhase: 'playing',
    roundResolved: false,
    roundResult: null,
    roundResultHoldDone: false,
    answerAck: null,
    startCountdownActive: false,
    countdownSeconds: 3,
    countdownReason: 'kickoff',
    matchPaused: false,
    pauseUntil: null,
  };
  gameLogic.actions.submitAnswer = vi.fn();
}

beforeEach(() => {
  resetGameLogic();
  storeSnapshot.current = makeStore();
  possessionPanelProps.current = null;
});

function renderScreen(
  props: Partial<Parameters<typeof RealtimePartyQuizScreen>[0]> = {},
) {
  const onQuit = vi.fn();
  const onForfeit = vi.fn();
  const utils = render(
    <RealtimePartyQuizScreen
      onQuit={onQuit}
      onForfeit={onForfeit}
      mobileStandingsPlacement="bottom-bar"
      disableBgm
      {...props}
    />,
  );
  return { ...utils, onQuit, onForfeit };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('RealtimePartyQuizScreen — quit modal wiring', () => {
  it('invokes onForfeit and closes the modal when the primary action is confirmed', () => {
    const { onForfeit } = renderScreen();
    fireEvent.click(screen.getByTestId('party-match-quit'));
    fireEvent.click(screen.getByTestId('quit-confirm'));
    expect(onForfeit).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('quit-modal')).not.toBeInTheDocument();
  });
});

describe('RealtimePartyQuizScreen — answer hand-off', () => {
  it('wires PossessionQuestionPanel.onAnswer through to useRealtimeGameLogic.actions.submitAnswer', () => {
    renderScreen();
    expect(possessionPanelProps.current?.onAnswer).toBe(gameLogic.actions.submitAnswer);
    // Simulating a click on our stub button calls onAnswer(2)
    fireEvent.click(screen.getByTestId('possession-panel'));
    expect(gameLogic.actions.submitAnswer).toHaveBeenCalledTimes(1);
    expect(gameLogic.actions.submitAnswer).toHaveBeenCalledWith(2);
  });

  it.each([[2, ['disabled', 'disabled', 'correct', 'disabled']], [0, ['wrong', 'disabled', 'disabled', 'disabled']]])(
    'colours a tap on option %i at once, before the server has replied',
    (tapped, states) => {
      const match = storeSnapshot.current.match as { currentQuestion: Record<string, unknown> };
      storeSnapshot.current = {
        ...storeSnapshot.current,
        match: { ...match, currentQuestion: { ...match.currentQuestion, tapCheck: { key: 0, salt: 'made-up', tag: answerTag('made-up', 2) } } },
      };
      gameLogic.state.selectedAnswer = tapped;
      gameLogic.state.selectedAnswerQIndex = 0;
      renderScreen();
      expect(possessionPanelProps.current?.answerStates).toEqual(states);
    },
  );

  it('passes party pick chips for every other player once the round resolves', () => {
    gameLogic.state.roundResult = {
      matchId: 'party-match',
      qIndex: 0,
      questionKind: 'multipleChoice',
      reveal: { kind: 'multipleChoice', correctIndex: 1 },
      players: {
        [SELF_ID]: {
          selectedIndex: 0,
          isCorrect: false,
          timeMs: 4000,
          pointsEarned: 0,
          totalPoints: 150,
          submittedOrderIds: [],
        },
        [OPP_ID]: {
          selectedIndex: 1,
          isCorrect: true,
          timeMs: 4500,
          pointsEarned: 80,
          totalPoints: 280,
          submittedOrderIds: [],
        },
        [THIRD_ID]: {
          selectedIndex: 2,
          isCorrect: false,
          timeMs: 5000,
          pointsEarned: 0,
          totalPoints: 90,
          submittedOrderIds: [],
        },
      },
      rankingOrder: [OPP_ID, SELF_ID, THIRD_ID],
      phaseKind: 'normal',
      phaseRound: 1,
    } as unknown as MatchRoundResultPayload;
    gameLogic.state.roundResolved = true;

    renderScreen();
    const picks = possessionPanelProps.current?.partyPicks as
      | undefined
      | Array<{ userId: string; selectedIndex: number; isCorrect: boolean }>;
    expect(picks).toBeDefined();
    expect(picks).toHaveLength(2);
    const ids = picks!.map((p) => p.userId).sort();
    expect(ids).toEqual([OPP_ID, THIRD_ID].sort());
  });
});

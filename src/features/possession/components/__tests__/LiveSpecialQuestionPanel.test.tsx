import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LiveSpecialQuestionPanel } from '../LiveSpecialQuestionPanel';
import type {
  ResolvedCluesQuestion,
  ResolvedCountdownQuestion,
  ResolvedPutInOrderQuestion,
} from '@/lib/realtime/socket.types';

const emitMock = vi.fn();

vi.mock('@/lib/realtime/socket-client', () => ({
  getSocket: () => ({
    emit: emitMock,
  }),
}));

const putInOrderQuestion: ResolvedPutInOrderQuestion = {
  kind: 'putInOrder',
  id: 'put-order-1',
  prompt: 'Order these players from oldest to newest',
  instruction: 'oldest to newest',
  direction: 'asc',
  categoryName: 'Timeline',
  items: [
    { id: 'pele', label: 'Pele debut', details: '1956', emoji: '🇧🇷' },
    { id: 'maradona', label: 'Maradona debut', details: '1976', emoji: '🇦🇷' },
    { id: 'ronaldo', label: 'Ronaldo debut', details: '1993', emoji: '🇧🇷' },
  ],
};

const fourItemPutInOrderQuestion: ResolvedPutInOrderQuestion = {
  ...putInOrderQuestion,
  items: [
    ...putInOrderQuestion.items,
    { id: 'messi', label: 'Messi debut', details: '2004', emoji: '🇦🇷' },
  ],
};

const countdownQuestion: ResolvedCountdownQuestion = {
  kind: 'countdown',
  id: 'countdown-1',
  prompt: 'Name clubs',
  answerSlotCount: 3,
  categoryName: 'Clubs',
};

const cluesQuestion: ResolvedCluesQuestion = {
  kind: 'clues',
  id: 'clues-1',
  prompt: 'Who Am I?',
  categoryName: 'Dortmund',
  resolvedLocale: 'en',
  clues: [
    { type: 'text', content: 'Swiss goalkeeper' },
    { type: 'text', content: 'Played for Dortmund' },
    { type: 'text', content: 'Wore number 1' },
    { type: 'text', content: 'Joined in 2015' },
    { type: 'text', content: 'Left in 2022' },
  ],
};

function renderPutInOrder(overrides: Partial<Parameters<typeof LiveSpecialQuestionPanel>[0]> = {}) {
  return render(
    <LiveSpecialQuestionPanel
      matchId="match-1"
      qIndex={2}
      totalQuestions={12}
      question={putInOrderQuestion}
      showOptions
      timeRemaining={10}
      questionDurationSeconds={30}
      roundResolved={false}
      answerAck={null}
      roundResult={null}
      myRound={null}
      opponentRound={null}
      countdownGuessAck={null}
      cluesGuessAck={null}
      {...overrides}
    />
  );
}

describe('LiveSpecialQuestionPanel put-in-order submission', () => {
  beforeEach(() => {
    emitMock.mockClear();
  });

  it('does not auto-submit from an initial zero timer before the round has been playable', async () => {
    renderPutInOrder({ timeRemaining: 0 });

    await new Promise<void>((resolve) => queueMicrotask(() => resolve()));

    expect(emitMock).not.toHaveBeenCalled();
  });

  it('auto-submits the current order after a playable timer reaches zero', async () => {
    const { rerender } = renderPutInOrder({ timeRemaining: 5 });

    rerender(
      <LiveSpecialQuestionPanel
        matchId="match-1"
        qIndex={2}
      totalQuestions={12}
        question={putInOrderQuestion}
        showOptions
        timeRemaining={0}
        questionDurationSeconds={30}
        roundResolved={false}
        answerAck={null}
        roundResult={null}
        myRound={null}
        opponentRound={null}
        countdownGuessAck={null}
        cluesGuessAck={null}
      />
    );

    await waitFor(() => {
      expect(emitMock).toHaveBeenCalledWith('match:put_in_order_answer', {
        matchId: 'match-1',
        qIndex: 2,
        orderedItemIds: ['pele', 'maradona', 'ronaldo'],
        timeMs: 30000,
      });
    });
  });

  it('restores submitted state from a replayed answer ack', async () => {
    renderPutInOrder({
      answerAck: {
        matchId: 'match-1',
        qIndex: 2,
        questionKind: 'putInOrder',
        selectedIndex: null,
        isCorrect: false,
        myTotalPoints: 40,
        oppAnswered: false,
        pointsEarned: 40,
        foundCount: 2,
        submittedOrderIds: ['ronaldo', 'pele', 'maradona'],
      },
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /submitted/i })).toBeDisabled();
    });
  });

  it('uses a verified perfect submission when the correct-order reveal is unavailable', async () => {
    const perfectOrderIds = fourItemPutInOrderQuestion.items.map((item) => item.id);
    renderPutInOrder({
      question: fourItemPutInOrderQuestion,
      roundResolved: true,
      roundResult: {
        matchId: 'match-1',
        qIndex: 2,
        questionKind: 'putInOrder',
        // Defensive regression case: a stale/malformed reveal used to leave
        // correctById empty and paint every server-verified row red.
        reveal: { kind: 'multipleChoice', correctIndex: 0 },
        players: {},
        phaseKind: 'normal',
        phaseRound: 1,
        deltas: { possessionDelta: 0, goalScoredBySeat: null, penaltyOutcome: null },
      } as never,
      myRound: {
        totalPoints: 100,
        pointsEarned: 0,
        isCorrect: true,
        timeMs: 700,
        selectedIndex: null,
        foundCount: 4,
        submittedOrderIds: perfectOrderIds,
      },
      opponentRound: {
        totalPoints: 100,
        pointsEarned: 0,
        isCorrect: true,
        timeMs: 900,
        selectedIndex: null,
        foundCount: 4,
        submittedOrderIds: perfectOrderIds,
      },
    });

    await waitFor(() => {
      expect(screen.getAllByText('4/4')).toHaveLength(2);
      expect(screen.getAllByText('Right')).toHaveLength(8);
      expect(screen.queryByText(/Should be/i)).not.toBeInTheDocument();
      expect(screen.getAllByText('+100 PTS')).toHaveLength(2);
    });
  });
});

describe('LiveSpecialQuestionPanel countdown auto-submit', () => {
  beforeEach(() => {
    emitMock.mockClear();
  });

  it('auto-submits typed guesses after the short debounce', async () => {
    render(
      <LiveSpecialQuestionPanel
        matchId="match-1"
        qIndex={3}
        totalQuestions={12}
        question={countdownQuestion}
        showOptions
        timeRemaining={10}
        questionDurationSeconds={30}
        roundResolved={false}
        answerAck={null}
        roundResult={null}
        myRound={null}
        opponentRound={null}
        countdownGuessAck={null}
        cluesGuessAck={null}
      />
    );

    await new Promise<void>((resolve) => queueMicrotask(resolve));

    fireEvent.change(screen.getByPlaceholderText('TYPE YOUR ANSWER'), {
      target: { value: 'ars' },
    });

    expect(emitMock).not.toHaveBeenCalledWith('match:countdown_guess', expect.anything());

    await waitFor(() => {
      expect(emitMock).toHaveBeenCalledWith('match:countdown_guess', {
        matchId: 'match-1',
        qIndex: 3,
        guess: 'ars',
      });
    }, { timeout: 350 });
  });
});

// Pre-split regression coverage for clues + put-in-order to pin behavior
// that the existing suite doesn't already cover. Added before the Tier 2 #8
// split of LiveSpecialQuestionPanel into per-kind sub-panels — these stay
// green through the extraction.
describe('LiveSpecialQuestionPanel clues input (pre-split regression)', () => {
  beforeEach(() => {
    emitMock.mockClear();
  });

  function renderClues(overrides: Partial<Parameters<typeof LiveSpecialQuestionPanel>[0]> = {}) {
    return render(
      <LiveSpecialQuestionPanel
        matchId="match-1"
        qIndex={4}
        totalQuestions={12}
        question={cluesQuestion}
        showOptions
        timeRemaining={50}
        questionDurationSeconds={50}
        roundResolved={false}
        answerAck={null}
        roundResult={null}
        myRound={null}
        opponentRound={null}
        countdownGuessAck={null}
        cluesGuessAck={null}
        {...overrides}
      />
    );
  }

  it('emits a guess on submit-button click with the typed answer and timeMs', async () => {
    renderClues({ timeRemaining: 38 });

    fireEvent.change(screen.getByPlaceholderText('TYPE YOUR ANSWER'), {
      target: { value: 'Roman Bürki' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit answer/i }));

    await waitFor(() => {
      expect(emitMock).toHaveBeenCalledWith('match:clues_answer', {
        kind: 'guess',
        matchId: 'match-1',
        qIndex: 4,
        guess: 'Roman Bürki',
        timeMs: 12000,
      });
    });
  });

  it('locks input and submit once a clues answerAck arrives', async () => {
    renderClues({
      answerAck: {
        matchId: 'match-1',
        qIndex: 4,
        questionKind: 'clues',
        selectedIndex: null,
        isCorrect: false,
        myTotalPoints: 80,
        oppAnswered: false,
        pointsEarned: 0,
        cluesDisplayAnswer: { en: 'Roman Burki' },
      } as never,
    });

    // The submit-answer button + the text input both become disabled.
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /submit answer/i })).toBeDisabled();
      expect(screen.getByPlaceholderText('TYPE YOUR ANSWER')).toBeDisabled();
    });

    expect(screen.getByText('Roman Burki')).toBeInTheDocument();
    expect(screen.getByText('Left in 2022')).toBeInTheDocument();
    expect(screen.queryByText('???')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /submit answer/i }));
    expect(emitMock).not.toHaveBeenCalledWith('match:clues_answer', expect.anything());
  });
});

// Freeze guards added after the Jun 2026 prod audit: clue_chain (Who Am I)
// rounds died at ~4× the MCQ rate. Root cause on the client: `pendingGuess`
// was only ever cleared by a server event, so one lost guess-ack disabled the
// input + Submit + Give Up forever; and clues (unlike put-in-order) had no
// deadline auto-submit, so a frozen/idle player contributed no answer at all.
describe('LiveCluesPanel freeze guards (whoami)', () => {
  beforeEach(() => {
    emitMock.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function renderClues(overrides: Partial<Parameters<typeof LiveSpecialQuestionPanel>[0]> = {}) {
    return render(
      <LiveSpecialQuestionPanel
        matchId="match-1"
        qIndex={4}
        totalQuestions={12}
        question={cluesQuestion}
        showOptions
        timeRemaining={50}
        questionDurationSeconds={50}
        roundResolved={false}
        answerAck={null}
        roundResult={null}
        myRound={null}
        opponentRound={null}
        countdownGuessAck={null}
        cluesGuessAck={null}
        {...overrides}
      />
    );
  }

  it('unlocks the input again when a guess ack never arrives (pendingGuess watchdog)', () => {
    vi.useFakeTimers();
    renderClues({ timeRemaining: 38 });

    fireEvent.change(screen.getByPlaceholderText('TYPE YOUR ANSWER'), {
      target: { value: 'Ake' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit answer/i }));

    // Guess emitted; panel locks while the ack is pending.
    expect(emitMock).toHaveBeenCalledTimes(1);
    expect(screen.getByPlaceholderText('TYPE YOUR ANSWER')).toBeDisabled();
    expect(screen.getByRole('button', { name: /give up/i })).toBeDisabled();

    // No ack ever arrives — the watchdog must unlock so the player can retry
    // instead of staring at a dead panel until the round times out.
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(screen.getByPlaceholderText('TYPE YOUR ANSWER')).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /give up/i })).not.toBeDisabled();
  });

  it('auto-gives-up exactly once when the timer hits zero with no submission', () => {
    vi.useFakeTimers();
    renderClues({ timeRemaining: 0 });

    expect(emitMock).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(emitMock).toHaveBeenCalledWith('match:clues_answer', {
      kind: 'giveUp',
      matchId: 'match-1',
      qIndex: 4,
      giveUp: true,
      timeMs: 50000,
    });

    // Further time at zero must not double-fire the give-up.
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    const cluesEmits = emitMock.mock.calls.filter(([event]) => event === 'match:clues_answer');
    expect(cluesEmits).toHaveLength(1);
  });

  it('does not auto-give-up when the answer was already submitted', () => {
    vi.useFakeTimers();
    renderClues({
      timeRemaining: 0,
      answerAck: {
        matchId: 'match-1',
        qIndex: 4,
        questionKind: 'clues',
        selectedIndex: null,
        isCorrect: true,
        myTotalPoints: 100,
        oppAnswered: false,
        pointsEarned: 100,
        cluesDisplayAnswer: { en: 'Roman Burki' },
      } as never,
    });

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(emitMock).not.toHaveBeenCalledWith('match:clues_answer', expect.anything());
  });
});

describe('LiveSpecialQuestionPanel put-in-order duplicate-submit guard', () => {
  beforeEach(() => {
    emitMock.mockClear();
  });

  it('does not double-emit on rapid double-click of submit', async () => {
    renderPutInOrder({ timeRemaining: 8 });

    const submitBtn = screen.getByRole('button', { name: /submit order/i });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(emitMock).toHaveBeenCalledWith(
        'match:put_in_order_answer',
        expect.objectContaining({ matchId: 'match-1', qIndex: 2 }),
      );
    });
    // Total emits should be exactly one, regardless of how many clicks landed.
    const emits = emitMock.mock.calls.filter(([event]) => event === 'match:put_in_order_answer');
    expect(emits).toHaveLength(1);
  });
});

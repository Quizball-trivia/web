import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FootballGridChallenge, FootballGridState } from '@/lib/realtime/socket.types';
import { challengeOptionLabel, copyFor, GridChallengeOverlay, GridChallengeResult, ProveItButton, questionMarks, questionShown } from '../components/GridChallenge';
import { useFootballGridStore } from '@/stores/footballGrid.store';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ t: (key: string) => key, locale: 'en' }) }));

const QUESTIONS: FootballGridChallenge['questions'] = [
  { kind: 'nationality', options: ['Lumenia', 'Quillstan', 'Vesperia', 'Ivoria'] },
  { kind: 'birth_decade', options: ['1980', '1990', '1970', '2000'] },
];

function challenge(over: Partial<FootballGridChallenge> = {}): FootballGridChallenge {
  return { status: 'quiz', byUserId: 'rival', targetUserId: 'me', cellIndex: 4, playerName: 'Ivo Lumen', pendingWin: false, questions: QUESTIONS, ...over };
}

function state(c: FootballGridChallenge | null, version = 10): FootballGridState {
  return {
    matchId: 'm1', status: 'active', phase: 'turn',
    board: { boardId: 'b', boardVersion: 1, checksum: 'c', rows: [], columns: [] } as unknown as FootballGridState['board'],
    players: [
      { userId: 'me', seat: 1, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 0, challengeAvailable: true },
      { userId: 'rival', seat: 2, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 0, challengeAvailable: false },
    ],
    openerUserId: 'me', currentPlayerUserId: 'rival', winnerUserId: null, turnNumber: 3, stateVersion: version,
    claims: [{ cellIndex: 4, footballPlayerId: 'p', displayName: 'Ivo Lumen', claimantUserId: 'me', turnNumber: 2 }],
    phaseDeadlineAt: null, turnDeadlineAt: null, turnRemainingMs: null, pausedAt: null, reconnectDeadlineAt: null, completionReason: null,
    challenge: c,
  };
}

const option = (label: RegExp) => screen.getByRole('button', { name: label });

describe('"Prove it" one answer at a time: what each question shows', () => {
  it('a local pick shows before the server judges it, and the server marks replace it', () => {
    expect(questionMarks(challenge(), 0, 2)).toEqual({ pick: 2, correct: null, judged: false });
    expect(questionMarks(challenge({ picks: [0], correct: [0] }), 0, null)).toEqual({ pick: 0, correct: 0, judged: true });
    expect(questionMarks(challenge({ picks: [0], correct: [0] }), 1, null)).toEqual({ pick: null, correct: null, judged: false });
  });

  it('moves on after a right answer and stays on the question a decided quiz was decided on', () => {
    expect(questionShown(challenge())).toBe(0);
    expect(questionShown(challenge({ picks: [0], correct: [0] }))).toBe(1);
    expect(questionShown(challenge({ status: 'resolved', outcome: 'failed', picks: [3, null], correct: [0, 1] }))).toBe(0);
    expect(questionShown(challenge({ status: 'resolved', outcome: 'failed', picks: [0, 2], correct: [0, 1] }))).toBe(1);
    expect(questionShown(challenge({ status: 'resolved', outcome: 'timeout', picks: [0, null], correct: [0, 1] }))).toBe(1);
    expect(questionShown(challenge({ status: 'resolved', outcome: 'passed', picks: [0, 1], correct: [0, 1] }))).toBe(1);
  });

  it('a quiz that ran out with no answer at all stays on the first question', () => {
    expect(questionShown(challenge({ status: 'resolved', outcome: 'timeout', picks: null, correct: [0, 1] }))).toBe(0);
    expect(questionShown(challenge({ status: 'resolved', outcome: 'timeout', picks: [null, null], correct: [0, 1] }))).toBe(0);
  });
});

describe('"Prove it" in the player\'s language', () => {
  it('names countries, positions and decades in the player\'s language', () => {
    const nation = { kind: 'nationality' as const, options: ['Germany', 'England', 'Lumenia', 'Japan'] };
    const es = copyFor('es');
    expect(nation.options.map((o) => challengeOptionLabel(nation, o, es))).toEqual(['Alemania', 'Inglaterra', 'Lumenia', 'Japón']);
    expect(challengeOptionLabel({ kind: 'position', options: ['GK', 'DEF', 'MID', 'FWD'] }, 'MID', copyFor('de'))).toBe('Mittelfeldspieler');
    const decade = { kind: 'birth_decade' as const, options: ['1970', '1990', '2000', '2010'] };
    expect(decade.options.map((o) => challengeOptionLabel(decade, o, copyFor('tr')))).toEqual(["1970'ler", "1990'lar", "2000'ler", "2010'lar"]);
    expect(copyFor('pt-BR').call).toBe('Prove');
    expect(copyFor('xx').call).toBe('Prove it');
  });
});

describe('"Prove it" one answer at a time: the screens', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const overlay = (s: FootballGridState, self: string, onPick = vi.fn(() => true), pending = false, remaining = 9_000) => (
    <div className="relative">
      <GridChallengeOverlay state={s} selfUserId={self} rivalName="Rival Nine" remaining={remaining} locale="en" pending={pending} onCall={vi.fn()} onWaive={vi.fn()} onPick={onPick} />
      <GridChallengeResult state={s} locale="en" />
    </div>
  );

  it('the challenged player answers one question, sees it judged at once, then gets the next', () => {
    const onPick = vi.fn(() => true);
    const view = render(overlay(state(challenge()), 'me', onPick));
    expect(screen.getByText('Prove it · 1/2')).toBeTruthy();
    fireEvent.click(option(/Lumenia/));
    expect(onPick).toHaveBeenCalledWith(0, 0);
    fireEvent.click(option(/Quillstan/));
    expect(onPick).toHaveBeenCalledTimes(1);
    view.rerender(overlay(state(challenge(), 10), 'me', onPick, true));
    expect(screen.getByText('Checking…')).toBeTruthy();
    view.rerender(overlay(state(challenge({ picks: [0], correct: [0] }), 11), 'me', onPick));
    expect(screen.queryByText('Checking…')).toBeNull();
    expect((option(/Lumenia/) as HTMLElement).style.backgroundColor).toBe('rgb(75, 200, 30)');
    expect(screen.getByText('Prove it · 1/2')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(800); });
    expect(screen.getByText('Prove it · 2/2')).toBeTruthy();
    fireEvent.click(option(/1990/));
    expect(onPick).toHaveBeenLastCalledWith(1, 1);
  });

  it('a refused pick opens the question again', () => {
    const onPick = vi.fn(() => true);
    const view = render(overlay(state(challenge()), 'me', onPick));
    fireEvent.click(option(/Vesperia/));
    view.rerender(overlay(state(challenge()), 'me', onPick, true));
    view.rerender(overlay(state(challenge()), 'me', onPick, false));
    fireEvent.click(option(/Lumenia/));
    expect(onPick).toHaveBeenLastCalledWith(0, 0);
    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it('a wrong answer stays up in red with the right one in green, then the result card says not proved', () => {
    const view = render(overlay(state(challenge()), 'me'));
    view.rerender(overlay(state(challenge({ status: 'resolved', outcome: 'failed', picks: [2, null], correct: [0, 1] }), 11), 'me'));
    expect((option(/Vesperia/) as HTMLElement).style.color).toBe('rgb(255, 102, 96)');
    expect((option(/Lumenia/) as HTMLElement).style.backgroundColor).toBe('rgb(75, 200, 30)');
    expect(screen.queryByText('Not proved')).toBeNull();
    act(() => { vi.advanceTimersByTime(1_400); });
    expect(screen.getByText('Not proved')).toBeTruthy();
    expect(screen.getByText('Ivo Lumen is off the board')).toBeTruthy();
    expect(screen.getByText('No answer')).toBeTruthy();
  });

  it('the challenger watches the same question, cannot answer it, and sees the rival\'s answer land', () => {
    const watching = challenge({ byUserId: 'me', targetUserId: 'rival' });
    const onPick = vi.fn(() => true);
    const view = render(overlay(state(watching), 'me', onPick));
    expect(screen.getByText('Rival Nine is answering about Ivo Lumen')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Rival Nine is answering about Ivo Lumen' })).toBeTruthy();
    fireEvent.click(option(/Lumenia/));
    expect(onPick).not.toHaveBeenCalled();
    view.rerender(overlay(state({ ...watching, picks: [0], correct: [0] }, 11), 'me', onPick));
    expect((option(/Lumenia/) as HTMLElement).style.backgroundColor).toBe('rgb(75, 200, 30)');
    act(() => { vi.advanceTimersByTime(800); });
    expect(screen.getByText('Prove it · 2/2')).toBeTruthy();
    view.rerender(overlay(state({ ...watching, status: 'resolved', outcome: 'passed', picks: [0, 1], correct: [0, 1] }, 12), 'me', onPick));
    act(() => { vi.advanceTimersByTime(1_400); });
    expect(screen.getByText('Proved')).toBeTruthy();
    expect(screen.getByText('Ivo Lumen stays on the board')).toBeTruthy();
  });

  it('a single-question quiz says one question, and a quiz that jumps to decided shows the deciding question at once', () => {
    const one = challenge({ questions: [QUESTIONS![1]] });
    const view = render(overlay(state(one), 'me'));
    expect(screen.getByText('One question about Ivo Lumen')).toBeTruthy();
    view.rerender(overlay(state(challenge()), 'me'));
    view.rerender(overlay(state(challenge({ status: 'resolved', outcome: 'failed', picks: [0, 2], correct: [0, 1] }), 12), 'me'));
    expect(screen.getByText('Prove it · 2/2')).toBeTruthy();
    expect((option(/1970/) as HTMLElement).style.color).toBe('rgb(255, 102, 96)');
  });

  it.each([[60_000, 3_000, false], [-60_000, 30_000, true]] as const)(
    'uses server time for the result when the server offset is %i ms',
    (offset, left, visible) => {
      const done = state(challenge({ status: 'resolved', outcome: 'failed', picks: [2, null], correct: [0, 1] }));
      done.turnDeadlineAt = new Date(Date.now() + offset + left).toISOString();
      render(<GridChallengeResult state={done} locale="en" serverTimeOffsetMs={offset} />);
      act(() => { vi.advanceTimersByTime(1_400); });
      expect(Boolean(screen.queryByText('Not proved'))).toBe(visible);
    },
  );

  it('a result first seen late in the turn (a reload) does not cover the last seconds', () => {
    const late = state(challenge({ status: 'resolved', outcome: 'failed', picks: [2, null], correct: [0, 1] }));
    late.turnDeadlineAt = new Date(Date.now() + 3_000).toISOString();
    render(overlay(late, 'me'));
    act(() => { vi.advanceTimersByTime(1_400); });
    expect(screen.queryByText('Not proved')).toBeNull();
  });

  it('a result that lands while the old quiz clock is low still shows: the new turn\'s deadline counts', () => {
    const view = render(overlay(state(challenge()), 'me', vi.fn(() => true), false, 3_000));
    const done = state(challenge({ status: 'resolved', outcome: 'failed', picks: [2, null], correct: [0, 1] }), 11);
    done.turnDeadlineAt = new Date(Date.now() + 44_500).toISOString();
    view.rerender(overlay(done, 'me', vi.fn(() => true), false, 3_000));
    act(() => { vi.advanceTimersByTime(1_400); });
    expect(screen.getByText('Not proved')).toBeTruthy();
  });

  it('a result first seen while paused waits for the resume to decide', () => {
    const paused = state(challenge({ status: 'resolved', outcome: 'failed', picks: [2, null], correct: [0, 1] }));
    paused.phase = 'paused';
    const view = render(overlay(paused, 'me'));
    const resumed = { ...paused, phase: 'turn' as const, stateVersion: 11, turnDeadlineAt: new Date(Date.now() + 3_000).toISOString() };
    view.rerender(overlay(resumed, 'me'));
    act(() => { vi.advanceTimersByTime(1_400); });
    expect(screen.queryByText('Not proved')).toBeNull();
  });

  it('near the end of the clock the next question comes at once, and nothing can be picked at zero', () => {
    const onPick = vi.fn(() => true);
    const late = (s: FootballGridState, remaining: number) => (
      <GridChallengeOverlay state={s} selfUserId="me" rivalName="Rival Nine" remaining={remaining} locale="en" pending={false} onCall={vi.fn()} onWaive={vi.fn()} onPick={onPick} />
    );
    const view = render(late(state(challenge()), 1_500));
    view.rerender(late(state(challenge({ picks: [0], correct: [0] }), 11), 1_400));
    expect(screen.getByText('Prove it · 2/2')).toBeTruthy();
    view.rerender(late(state(challenge({ picks: [0], correct: [0] }), 11), 0));
    fireEvent.click(option(/1990/));
    expect(onPick).not.toHaveBeenCalled();
  });

  it('a screen reader hears the answer and the verdict, and "no answer" when the clock ran out', () => {
    const view = render(overlay(state(challenge()), 'me'));
    view.rerender(overlay(state(challenge({ picks: [0], correct: [0] }), 11), 'me'));
    expect(screen.getByText('Lumenia: Right')).toBeTruthy();
    view.rerender(overlay(state(challenge({ status: 'resolved', outcome: 'timeout', picks: [0, null], correct: [0, 1] }), 12), 'me'));
    expect(screen.getAllByText('No answer').length).toBeGreaterThan(0);
    expect(screen.queryByText(/: Wrong/)).toBeNull();
  });

  it('the quiz takes focus when it opens', () => {
    render(overlay(state(challenge()), 'me'));
    expect(document.activeElement?.getAttribute('tabindex')).toBe('-1');
  });

  it('a result seen on reload, with no quiz before it, still shows the card once', () => {
    render(overlay(state(challenge({ status: 'resolved', outcome: 'timeout', picks: null, correct: [0, 1] })), 'me'));
    expect(screen.queryByText('Out of time')).toBeNull();
    act(() => { vi.advanceTimersByTime(1_400); });
    expect(screen.getByText('Out of time')).toBeTruthy();
  });
});

describe('"Prove it" button', () => {
  it('goes away for an answer the server says cannot be challenged', () => {
    const s = state(null);
    s.currentPlayerUserId = 'me';
    s.claims = [{ cellIndex: 4, footballPlayerId: 'p', displayName: 'Ivo Lumen', claimantUserId: 'rival', turnNumber: 2 }];
    useFootballGridStore.getState().setError(null);
    render(<ProveItButton state={s} selfUserId="me" locale="en" pending={false} onCall={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Prove it' })).toBeTruthy();
    act(() => { useFootballGridStore.getState().setError({ code: 'CONFLICT', message: 'x', meta: { gridCode: 'CHALLENGE_UNAVAILABLE' } } as never); });
    expect(screen.queryByRole('button', { name: 'Prove it' })).toBeNull();
  });
});

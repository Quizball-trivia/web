import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FootballGridState } from '@/lib/realtime/socket.types';
import { LOCALES } from '@/lib/i18n/messages';
import { prepareGridPlayers, searchGridPlayers } from '@/lib/football-grid/typeahead';
import { useFootballGridStore } from '@/stores/footballGrid.store';
import {
  FOOTBALL_GRID_COPY, FootballGridTurnPanel, GridHud, GridRewards, completionNote, gridErrorText, gridOpenAnswers, gridTurnPill, gridVerdictText,
  type GridVerdict,
} from '../FootballGridFlowScreen';
import { GRID_FEEDBACK_COPY, rewardReasonText } from '../gridFeedback.copy';
import { nationFlag } from '../nationFlag';

vi.mock('@/components/AvatarDisplay', () => ({ AvatarDisplay: () => <div data-testid="avatar" /> }));
vi.mock('@/features/possession/components/MatchHudPrimitives', () => ({ MatchHudAvatar: () => <div data-testid="avatar" /> }));

const copy = FOOTBALL_GRID_COPY.en;
const fb = GRID_FEEDBACK_COPY.en;
const criterion = (id: string) => ({ id, key: id, family: 'club' as const, labelEn: id, labelKa: id, assetKey: null, difficulty: 'normal' as const });

function turnState(overrides: Partial<FootballGridState> = {}): FootballGridState {
  return {
    matchId: 'm1', status: 'active', phase: 'turn',
    board: { boardId: 'b1', boardVersion: 1, checksum: 'c', rows: [criterion('Arsenal'), criterion('r2'), criterion('r3')], columns: [criterion('France'), criterion('c2'), criterion('c3')] },
    players: [
      { userId: 'me', seat: 1, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 60_000, drawOfferLockedUntilTurn: 0 },
      { userId: 'opp', seat: 2, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 60_000, drawOfferLockedUntilTurn: 0 },
    ],
    openerUserId: 'me', currentPlayerUserId: 'me', winnerUserId: null, turnNumber: 3, stateVersion: 7, claims: [],
    phaseDeadlineAt: null, turnDeadlineAt: null, turnRemainingMs: 40_000, pausedAt: null, pausedFromPhase: null, reconnectDeadlineAt: null,
    completionReason: null, drawOffer: null, settings: { turnMs: 40_000, answerMode: 'type', boardDifficulty: null },
    ...overrides,
  };
}

const series = { seriesId: 's1', format: 'bo3' as const, gameIndex: 3, targetWins: 2, wins: { me: 1, opp: 0 }, draws: 1, winnerUserId: null, finished: false };
const opponent = { id: 'opp', username: 'Rival', avatarUrl: null };
const hud = (state: FootballGridState, extra: Partial<Parameters<typeof GridHud>[0]> = {}) => render(
  <GridHud state={state} series={series} selfUserId="me" selfName="Me" selfCustomization={{ base: 'a' }} opponent={opponent} remaining={20_000}
    isMyTurn={state.phase === 'turn' && state.currentPlayerUserId === 'me'} copy={copy} pendingCommand={false} myOfferPending={false} onSkip={vi.fn()} onOfferDraw={vi.fn()} {...extra} />,
);

describe('the match HUD', () => {
  it('asks "Skip your turn?" the first time in a series, and never again in it', async () => {
    const onSkip = vi.fn();
    const first = hud(turnState(), { onSkip, skipConfirmKey: 'series-a' });
    fireEvent.click(screen.getByRole('button', { name: fb.skipTurn }));
    expect(onSkip).not.toHaveBeenCalled();
    const ask = await screen.findByRole('alertdialog', { name: fb.skipConfirmTitle });
    fireEvent.click(within(ask).getByRole('button', { name: fb.skipConfirmYes }));
    expect(onSkip).toHaveBeenCalledTimes(1);
    first.unmount();
    // The next board of the same series: one tap.
    hud(turnState(), { onSkip, skipConfirmKey: 'series-a' });
    fireEvent.click(screen.getByRole('button', { name: fb.skipTurn }));
    expect(onSkip).toHaveBeenCalledTimes(2);
  });

  it('keeps the turn when the player backs out of the question, and skips at once where nobody asks (training)', async () => {
    const onSkip = vi.fn();
    const asked = hud(turnState(), { onSkip, skipConfirmKey: 'series-b' });
    fireEvent.click(screen.getByRole('button', { name: fb.skipTurn }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: fb.skipConfirmNo }));
    expect(onSkip).not.toHaveBeenCalled();
    asked.unmount();
    hud(turnState(), { onSkip });
    fireEvent.click(screen.getByRole('button', { name: fb.skipTurn }));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('puts the skip and the draw at the two ends of their row, the skip first and neither as a full-width button', () => {
    hud(turnState());
    const row = document.querySelector('[data-grid-anchor="hud-actions"]')!;
    expect(row.className).toContain('justify-between');
    expect([...row.querySelectorAll('button')].map((button) => button.getAttribute('data-grid-anchor'))).toEqual(['skip', 'draw']);
    for (const button of row.querySelectorAll('button')) expect(button.className).not.toContain('flex-1');
  });

  it('shows drawn boards beside the score', () => {
    hud(turnState());
    expect(document.querySelector('[data-grid-anchor="draws"]')?.textContent).toBe('Draws: 1');
  });

  it('reads the full turn while the seconds of the last ball are still on the clock', () => {
    hud(turnState(), { remaining: 42_300 });
    expect(document.querySelector('[data-grid-anchor="turn-timer"]')?.textContent).toBe('40');
  });

  it('says how a held board ended where the turn and the clock were', () => {
    hud(turnState({ phase: 'terminal', status: 'completed', currentPlayerUserId: null }), { result: { title: 'Game 2 drawn', note: fb.noteTurnLimit, next: 'Rival starts', tone: 'draw' } });
    expect(document.querySelector('[data-grid-anchor="board-result"]')?.textContent).toBe(`Game 2 drawn${fb.noteTurnLimit} · Rival starts`);
    expect(document.querySelector('[data-grid-anchor="hud-actions"]')).toBeNull();
  });
});

describe('the turn label', () => {
  const pill = (state: FootballGridState) => gridTurnPill(state, 'me', 'Rival', copy, fb);

  it('names whose move it is only in a live turn', () => {
    expect(pill(turnState())).toEqual({ text: copy.turnPillYou, mine: true });
    expect(pill(turnState({ currentPlayerUserId: 'opp' }))).toEqual({ text: copy.turnPillOpponent, mine: false });
  });

  it('says who starts while the board comes in', () => {
    expect(pill(turnState({ phase: 'countdown', status: 'countdown', currentPlayerUserId: null }))).toEqual({ text: 'You start', mine: true });
    expect(pill(turnState({ phase: 'countdown', status: 'countdown', currentPlayerUserId: null, openerUserId: 'opp' }))).toEqual({ text: 'Rival starts', mine: false });
  });

  it('has its own word for a pause and for a challenge, never "Opponent\'s turn"', () => {
    expect(pill(turnState({ phase: 'paused', status: 'paused' })).text).toBe(fb.pillPaused);
    expect(pill(turnState({ challenge: { status: 'quiz', byUserId: 'me', targetUserId: 'opp', cellIndex: 1, playerName: 'X', pendingWin: false } })).text).toBe(fb.pillChallenge);
  });
});

const roster = prepareGridPlayers([
  { id: 'g1', nameEn: 'Gabriel', nameKa: null, born: 1997, nat: 'Brazil', pos: 'DEF', twin: true },
  { id: 'g2', nameEn: 'Gabriel', nameKa: null, born: 1990, nat: 'Brazil', pos: 'DEF', twin: true },
  { id: 'gj', nameEn: 'Gabriel Jesus', nameKa: null, born: 1997, nat: 'Brazil', pos: 'FWD' },
]);
const sheetPanel = (extra: Partial<Parameters<typeof FootballGridTurnPanel>[0]> = {}) => render(
  <FootballGridTurnPanel state={turnState()} locale="en" isMyTurn selectedCell={0} roster={roster} answer="gab" onAnswerChange={vi.fn()} onSubmit={vi.fn()} {...extra} />,
);
const sheet = () => document.querySelector<HTMLElement>('[data-grid-anchor="answer-sheet"]')!;

describe('the answer sheet', () => {
  it('says "be more specific" inside the sheet, under a field that still holds the name', async () => {
    sheetPanel({ answer: 'Gabriel', feedback: 'ambiguous', onPick: vi.fn() });
    await waitFor(() => expect(sheet()).toBeVisible());
    expect(within(sheet()).getByRole('alert').textContent).toBe(fb.beSpecific);
    expect((within(sheet()).getByRole('combobox') as HTMLInputElement).value).toBe('Gabriel');
    // Not also behind the sheet.
    expect(screen.queryByText(copy.ambiguous)).toBeNull();
  });

  it('gives two footballers of one name a line each, with what tells them apart', async () => {
    sheetPanel();
    const lines = await waitFor(() => { const found = within(sheet()).getAllByRole('option'); expect(found).toHaveLength(3); return found; });
    expect(lines[0].textContent).toContain('b. 1997');
    expect(lines[1].textContent).toContain('b. 1990');
    expect(lines[0].textContent).toContain('Brazil');
    expect(lines[0].textContent).toContain(fb.posDEF);
  });

  it('answers at once with the tapped footballer, and still takes a typed name with Submit', async () => {
    const onPick = vi.fn();
    const onSubmit = vi.fn((event) => event.preventDefault());
    sheetPanel({ onPick, onSubmit });
    const lines = await waitFor(() => within(sheet()).getAllByRole('option'));
    fireEvent.click(within(lines[1]).getByRole('button'));
    expect(onPick).toHaveBeenCalledWith('Gabriel', expect.objectContaining({ id: 'g2' }));
    fireEvent.click(within(sheet()).getByRole('button', { name: copy.submit }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('only fills the field where a tap is not an answer (the daily, training, same phone)', async () => {
    const onAnswerChange = vi.fn();
    sheetPanel({ onAnswerChange });
    const lines = await waitFor(() => within(sheet()).getAllByRole('option'));
    fireEvent.click(within(lines[2]).getByRole('button'));
    expect(onAnswerChange).toHaveBeenCalledWith('Gabriel Jesus');
    expect(screen.queryByText(fb.tapToAnswer)).toBeNull();
  });

  it('keeps a footballer\'s country, age and position out of the lines in a "Prove it" match, except for namesakes', async () => {
    sheetPanel({ suggestionFacts: false });
    const lines = await waitFor(() => within(sheet()).getAllByRole('option'));
    expect(lines[0].textContent).toContain('b. 1997');
    expect(lines[2].textContent).toBe('Gabriel Jesus');
  });
});

describe('a refusal that ended the turn', () => {
  const verdict = (overrides: Partial<GridVerdict> = {}): GridVerdict => ({ key: 'v1', kind: 'no_fit', cell: 0, text: 'Neymar', attemptId: 'a1', ...overrides });
  const refused = (given: GridVerdict, extra: Partial<Parameters<typeof FootballGridTurnPanel>[0]> = {}) => render(
    <FootballGridTurnPanel state={turnState({ currentPlayerUserId: 'opp', claims: [{ cellIndex: 4, footballPlayerId: 'p', displayName: 'Thierry Henry', claimantUserId: 'me', turnNumber: 1 }] })}
      locale="en" isMyTurn={false} selectedCell={null} roster={[]} answer="" onAnswerChange={vi.fn()} onSubmit={vi.fn()} verdict={given} {...extra} />,
  );

  it('is said in the sheet, with what was typed and a report button, after the turn has passed', async () => {
    const onReport = vi.fn();
    const onVerdictClose = vi.fn();
    refused(verdict(), { onReport, onVerdictClose, reportedAttemptIds: [] });
    await waitFor(() => expect(sheet()).toBeVisible());
    expect(sheet().getAttribute('data-grid-verdict')).toBe('no_fit');
    expect(within(sheet()).getByText('Neymar').className).toContain('line-through');
    expect(within(sheet()).getByText(fb.noFit)).toBeTruthy();
    fireEvent.click(within(sheet()).getByRole('button', { name: copy.report }));
    expect(onReport).toHaveBeenCalledWith('a1');
    fireEvent.click(within(sheet()).getAllByRole('button', { name: fb.gotIt }).at(-1)!);
    expect(onVerdictClose).toHaveBeenCalled();
  });

  it('tells a name the game does not know from a footballer who does not fit', () => {
    const board = turnState().board;
    expect(gridVerdictText(verdict({ kind: 'unknown_name' }), board, 'en')).toBe(fb.unknownName);
    expect(gridVerdictText(verdict({ kind: 'no_fit' }), board, 'en')).toBe(fb.noFit);
    // An older server does not say which: the old line stands.
    expect(gridVerdictText(verdict({ kind: 'wrong' }), board, 'en')).toBe(copy.wrong);
  });

  it('says where on the board an already used footballer is', () => {
    const board = turnState().board;
    expect(gridVerdictText(verdict({ kind: 'already_used', usedName: 'Thierry Henry', usedCell: 0 }), board, 'en')).toBe('Thierry Henry is already on the board: Arsenal × France.');
    expect(gridVerdictText(verdict({ kind: 'already_used', usedName: null }), board, 'en')).toBe(copy.alreadyUsed);
  });

  it('says "Time\'s up" in the sheet with what was typed, and under the board when no square was picked', async () => {
    const open = refused(verdict({ kind: 'timeout', text: 'Santi Caz', attemptId: null }), { onReport: vi.fn() });
    await waitFor(() => expect(sheet()).toBeVisible());
    expect(within(sheet()).getByText('Santi Caz').className).not.toContain('line-through');
    expect(within(sheet()).getByText(fb.timesUp)).toBeTruthy();
    expect(within(sheet()).getByText(fb.timesUpKept)).toBeTruthy();
    expect(within(sheet()).queryByRole('button', { name: copy.report })).toBeNull();
    open.unmount();
    refused(verdict({ kind: 'timeout', cell: null, text: '' }));
    expect(document.querySelector('[data-grid-anchor="answer-sheet"]')).toBeNull();
    expect(document.querySelector('[data-grid-refusal="timeout"]')?.textContent).toBe(fb.timesUp);
  });
});

describe('under the board', () => {
  const panel = (extra: Partial<Parameters<typeof FootballGridTurnPanel>[0]>, state = turnState({ currentPlayerUserId: 'opp' })) => render(
    <FootballGridTurnPanel state={state} locale="en" isMyTurn={false} selectedCell={null} roster={[]} answer="" onAnswerChange={vi.fn()} onSubmit={vi.fn()} {...extra} />,
  );
  const status = () => document.querySelector('[data-grid-anchor="turn-status"]')?.textContent;

  it('says the opponent is thinking only when that is what is happening', () => {
    const thinking = panel({});
    expect(status()).toContain('Opponent is thinking');
    thinking.unmount();
    const paused = panel({ waiting: { text: copy.paused } });
    expect(status()).toBe(copy.paused);
    paused.unmount();
    panel({ waiting: { text: fb.youStart, mine: true } });
    expect(status()).toBe('You start');
  });

  it('warns that one more missed turn forfeits, and says what the rival just did', () => {
    panel({ warning: fb.idleWarning, event: { key: 'e1', text: 'Rival skipped', tone: 'info' } });
    expect(screen.getByRole('alert').textContent).toBe('Miss one more turn and you forfeit the series.');
    expect(document.querySelector('[data-grid-anchor="turn-event"]')?.textContent).toBe('Rival skipped');
  });
});

describe('what a finished board and a result say', () => {
  it('says which kind of draw it was', () => {
    expect(completionNote('board_full', false, true, copy)).toBe(fb.noteBoardFull);
    expect(completionNote('turn_limit', false, true, copy)).toBe(fb.noteTurnLimit);
    expect(completionNote('board_dead', false, true, copy)).toBe(copy.noteBoardDead);
    expect(completionNote('board_full', false, true, FOOTBALL_GRID_COPY.ka)).toBe(GRID_FEEDBACK_COPY.ka.noteBoardFull);
  });

  it('writes up to three answers into each square that stayed open, none of them a footballer on the board', () => {
    const player = (playerId: string) => ({ playerId, name: playerId, imageUrl: null, imageAssetKey: null });
    const answers = gridOpenAnswers(
      { claims: [{ cellIndex: 0, footballPlayerId: 'a', claimantUserId: 'me', turnNumber: 1 }] },
      [{ cellIndex: 0, players: [player('a'), player('b')] }, { cellIndex: 1, players: [player('a'), player('c'), player('d'), player('e'), player('f')] }, { cellIndex: 2, players: [] }],
    );
    expect([...answers.keys()]).toEqual([1]);
    expect(answers.get(1)!.map((entry) => entry.playerId)).toEqual(['c', 'd', 'e']);
  });

  it('names every reward and says why one is zero', () => {
    render(<GridRewards locale="en" rewards={{ xp: 70, tp: 0, coins: 0, tpEligibilityReason: 'friend_match_no_points', coinEligibilityReason: 'friend_match_no_coins' }} />);
    const block = document.querySelector('[data-grid-anchor="rewards"]')!;
    expect(block.textContent).toContain(fb.rewardTp);
    expect(block.textContent).toContain(fb.rewardCoins);
    expect(block.textContent).toContain(`${fb.rewardTp}, ${fb.rewardCoins}: ${fb.whyFriend}`);
  });

  it('leaves out a value that is paid elsewhere, and one with nothing to explain', () => {
    const { container } = render(<GridRewards locale="en" rewards={{ xp: 70, tp: 50, coins: 0, coinEligibilityReason: 'ranked_layer_pays' }} showTp={false} />);
    expect(container.textContent).not.toContain(fb.rewardCoins);
    expect(container.textContent).not.toContain(fb.rewardTp);
  });

  it('never says what kind of opponent a daily limit was about', () => {
    expect(rewardReasonText('bot_match_cap', fb)).toBe(fb.whyDailyCap);
    expect(rewardReasonText('risk_ineligible:velocity', fb)).toBe(fb.whyOther);
    expect(rewardReasonText('risk_hold:new_device', fb)).toBe(fb.whyPending);
    expect(rewardReasonText('eligible', fb)).toBeNull();
  });
});

describe('errors and the end of a search', () => {
  it('reads an error by its code, in the player\'s language', () => {
    expect(gridErrorText({ code: 'GRID_BOT_UNAVAILABLE' }, 'ka')).toBe(GRID_FEEDBACK_COPY.ka.errNoOpponent);
    expect(gridErrorText({ code: 'GRID_RATE_LIMITED' }, 'de')).toBe(GRID_FEEDBACK_COPY.de.errRateLimited);
    expect(gridErrorText({ code: 'CONFLICT', meta: { gridCode: 'LATE_COMMAND' } }, 'en')).toBe(fb.errTooLate);
    expect(gridErrorText({ code: 'SOMETHING_NEW' }, 'es')).toBe(GRID_FEEDBACK_COPY.es.errGeneric);
    expect(gridErrorText(null, 'en')).toBeNull();
  });

  describe('a search that ran out', () => {
    beforeEach(() => act(() => useFootballGridStore.getState().clear()));

    it('keeps its reason when the end is told a second time without one', () => {
      const store = useFootballGridStore.getState();
      act(() => store.setSearchState({ state: 'searching', searchId: 's1', queuedAt: new Date().toISOString() }));
      act(() => store.setSearchState({ state: 'idle', searchId: 's1', reason: 'expired' }));
      act(() => store.setSearchState({ state: 'idle', searchId: 's1' }));
      expect(useFootballGridStore.getState().search.reason).toBe('expired');
      act(() => store.setSearchState({ state: 'searching', searchId: 's2', queuedAt: new Date().toISOString() }));
      expect(useFootballGridStore.getState().search.reason).toBeUndefined();
    });
  });
});

describe('a footballer\'s country in the suggestions', () => {
  it('finds the flag by the country\'s name, the home nations included, and names it in the reader\'s language', () => {
    expect(nationFlag({ nat: 'Brazil', natCode: 'BR' }, 'en')).toMatchObject({ label: 'Brazil' });
    expect(nationFlag({ nat: 'Brazil' }, 'en')?.src).toContain('flags/br.svg');
    expect(nationFlag({ nat: 'England', natCode: 'GB' }, 'en')?.src).toContain('flags/gb-eng.svg');
    expect(nationFlag({ nat: 'Turkey' }, 'en')?.src).toContain('flags/tr.svg');
    expect(nationFlag({ nat: 'Georgia' }, 'ka')?.label).toBe('საქართველო');
    expect(nationFlag({ natCode: 'fr' }, 'en')?.src).toContain('flags/fr.svg');
  });

  it('shows the name alone for a country it has no flag for, and nothing when nothing is known', () => {
    expect(nationFlag({ nat: 'Atlantis' }, 'en')).toEqual({ src: null, label: 'Atlantis' });
    expect(nationFlag({}, 'en')).toBeNull();
  });
});

describe('a fixed list of names (training, the studio)', () => {
  it('keeps a line for each of two footballers marked as namesakes, and one line otherwise', () => {
    expect(searchGridPlayers(roster, 'gab', 'en').map((player) => player.id)).toEqual(['g1', 'g2', 'gj']);
    const plain = prepareGridPlayers([{ id: 'a', nameEn: 'Ivo Quill', nameKa: null }, { id: 'b', nameEn: 'Ivo Quill', nameKa: null }]);
    expect(searchGridPlayers(plain, 'ivo', 'en').map((player) => player.id)).toEqual(['a']);
  });
});

describe('the feedback copy', () => {
  it('has every line in every language, with the same blanks to fill as the English', () => {
    const blanks = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
    for (const { code: locale } of LOCALES) {
      const lines = GRID_FEEDBACK_COPY[locale];
      for (const key of Object.keys(fb) as Array<keyof typeof fb>) {
        expect(lines[key], `${locale}.${key}`).toBeTruthy();
        expect(blanks(lines[key]), `${locale}.${key}`).toBe(blanks(fb[key]));
      }
    }
  });
});

describe('the pack a search asks for', () => {
  it('puts the chosen pack into the game page\'s link, and leaves other links alone', async () => {
    const { withGridPack, isGridPack, GRID_PACKS } = await import('../gridPacks');
    expect(withGridPack('/tic-tac-toe?source=matchmaking&pack=european', 'england')).toBe('/tic-tac-toe?source=matchmaking&pack=england');
    expect(withGridPack('/friend/room/new?game=football_grid', 'england')).toBe('/friend/room/new?game=football_grid');
    expect(GRID_PACKS[0]).toBe('european');
    expect(isGridPack('netherlands')).toBe(true);
    expect(isGridPack('atlantis')).toBe(false);
    expect(isGridPack(null)).toBe(false);
  });
});

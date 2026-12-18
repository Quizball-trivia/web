import { useState } from 'react';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCALES, messages, type Locale } from '@/lib/i18n/messages';
import type { FootballGridState } from '@/lib/realtime/socket.types';
import { FootballGridTurnPanel } from '@/features/football-grid/FootballGridFlowScreen';
import { GRID_TRAINING_BOARD } from '@/features/grid-training/data/gridTrainingFixtures';
import { LiveCountdownPanel } from '@/features/possession/components/live-special/LiveCountdownPanel';
import { LiveCluesPanel } from '@/features/possession/components/live-special/LiveCluesPanel';
import { DailyAnswerInput } from '@/features/daily/components/DailyAnswerInput';

const emit = vi.hoisted(() => vi.fn());
vi.mock('@/lib/realtime/socket-client', async (original) => ({
  ...(await original<typeof import('@/lib/realtime/socket-client')>()),
  getSocket: () => ({ emit }),
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  emit.mockClear();
});

const turn: FootballGridState = {
  matchId: 'test', status: 'active', phase: 'turn', board: GRID_TRAINING_BOARD,
  players: [
    { userId: 'test', seat: 1, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 30000 },
    { userId: 'other', seat: 2, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 30000 },
  ],
  openerUserId: 'test', currentPlayerUserId: 'test', winnerUserId: null, turnNumber: 1,
  stateVersion: 1, claims: [], phaseDeadlineAt: null, turnDeadlineAt: null, turnRemainingMs: 40000,
  pausedAt: null, pausedFromPhase: null, reconnectDeadlineAt: null, completionReason: null, drawOffer: null,
};

describe('Ranked grid answer keyboard', () => {
  const player = {
    id: 'example', nameEn: 'Ferran Moss', nameKa: 'ფერან მოსი', nameAr: 'فيران موس', nameRu: 'Ферран Мосс', nameEl: 'Φεράν Μος',
    wordsEn: ['ferran', 'moss'], wordsKa: ['ფერან', 'მოსი'], wordsAr: ['فيران', 'موس'],
    wordsRu: ['ферран', 'мосс'], wordsEl: ['φεραν', 'μοσ'],
  };

  function setup(locale: Locale) {
    const submit = vi.fn();
    const cancel = vi.fn();
    function Panel() {
      const [answer, setAnswer] = useState('');
      return <FootballGridTurnPanel state={turn} locale={locale} selectedCell={0} answer={answer}
        onAnswerChange={setAnswer} isMyTurn roster={[player]} onCancel={cancel}
        onSubmit={(event) => { event.preventDefault(); submit(answer); }} />;
    }
    render(<Panel />);
    return { input: screen.getByRole('combobox'), submit, cancel };
  }

  it.each(LOCALES)('preserves edits and requires confirmation after selecting a suggestion in $code', ({ code }) => {
    const { input, submit } = setup(code);
    expect(input).toHaveAttribute('dir', 'auto');
    const names: Partial<Record<Locale, string>> = { ka: player.nameKa, ru: player.nameRu, ar: player.nameAr, el: player.nameEl };
    const name = names[code] ?? player.nameEn;
    for (const value of ['Messi', 'Mess', '', 'Fer', 'Ferr', 'Ferran', name.slice(0, 3)]) {
      fireEvent.change(input, { target: { value } });
      expect(input).toHaveValue(value);
      if (code === 'ar') expect(input).toHaveStyle({ textAlign: 'right' });
    }
    // VoiceOver and TalkBack can activate a suggestion without a mouse-down.
    fireEvent.click(screen.getByRole('option').querySelector('button')!);
    expect(input).toHaveValue(name);
    expect(submit).not.toHaveBeenCalled();
    fireEvent.submit(screen.getByRole('dialog'));
    expect(submit).toHaveBeenCalledExactlyOnceWith(name);
  });

  it('handles Gboard Send once while the word still has a composition underline', () => {
    vi.stubGlobal('quizball', { platform: 'android' });
    const { input, submit } = setup('en');
    fireEvent.change(input, { target: { value: 'Ferran' } });
    fireEvent.keyDown(input, { key: 'Unidentified', keyCode: 229, isComposing: true });
    expect(submit).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 13, isComposing: true });
    expect(submit).toHaveBeenCalledExactlyOnceWith('Ferran');
  });

  it('leaves the IME in control of arrows, Enter and Escape while composing', () => {
    const { input, submit, cancel } = setup('en');
    fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
    expect(cancel).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: 'Ferr' } });
    fireEvent.keyDown(input, { key: 'ArrowDown', isComposing: true });
    expect(screen.getByRole('option')).toHaveAttribute('aria-selected', 'false');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    expect(input).toHaveValue('Ferr');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input).toHaveValue(player.nameEn);
    expect(submit).not.toHaveBeenCalled();
  });
});

const live = {
  matchId: 'test', qIndex: 1, showOptions: true, roundResolved: false,
  answerAck: null, roundResult: null, myRound: null, opponentRound: null,
};

it('waits for the keyboard to finish before the ranked countdown debounce sends an answer', async () => {
  vi.useFakeTimers();
  render(<LiveCountdownPanel {...live} countdownGuessAck={null}
    question={{ kind: 'countdown', id: '1', prompt: 'Clubs', categoryName: 'Clubs', answerSlotCount: 5 }} />);
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
  const input = screen.getByRole('textbox');
  fireEvent.compositionStart(input);
  fireEvent.change(input, { target: { value: 'Férr' } });
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  expect(emit).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: 'Férran' } });
  fireEvent.compositionEnd(input);
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  expect(emit).toHaveBeenCalledExactlyOnceWith('match:countdown_guess', { matchId: 'test', qIndex: 1, guess: 'Férran' });
});

it('keeps a ranked clues guess local until the player sends it', async () => {
  render(<LiveCluesPanel {...live} cluesGuessAck={null} timeRemaining={25} questionDurationSeconds={30}
    question={{ kind: 'clues', id: '1', prompt: 'Name', categoryName: 'Players', clues: [{ type: 'text', content: 'Forward' }] }} />);
  await act(async () => {});
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: 'ფერრან' } });
  fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
  expect(emit).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(emit).toHaveBeenCalledExactlyOnceWith('match:clues_answer', expect.objectContaining({ guess: 'ფერრან' }));
});

it('does not spend a daily attempt on a composition confirmation', () => {
  const submit = vi.fn();
  render(<DailyAnswerInput value="موس" onChange={vi.fn()} onSubmit={submit} placeholder="Name" submitLabel="Send" />);
  const input = screen.getByRole('textbox');
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  expect(submit).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(submit).toHaveBeenCalledTimes(1);
});

// Read raw strings. translate() falls back to English, which can hide missing
// text in a successful device smoke test.
function catalog(tree: object, prefix = "", out = new Map<string, string>()) {
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out.set(path, value);
    else if (value && typeof value === "object") catalog(value, path, out);
  }
  return out;
}

const placeholders = (value: string) => [...new Set(value.match(/\{\w+\}/g))].sort().join(",");
const english = catalog(messages.en);
describe("Season 3 mobile catalog", () => {
  it.each(LOCALES)("has every shared label and interpolation for $code", ({ code }) => {
    const translated = catalog(messages[code]);
    const missing = [];
    const mismatched = [];
    for (const [key, source] of english) {
      const value = translated.get(key);
      if (!value?.trim()) missing.push(key);
      else if (placeholders(source) !== placeholders(value)) mismatched.push(key);
    }
    expect({ missing, mismatched }).toEqual({ missing: [], mismatched: [] });
  });
});


describe('native game navigation', () => {
  it('opens native settings without replacing the current game URL on supported apps', async () => {
    const { router } = await import('../../../mobile/navigation.jsx');
    const send = vi.fn();
    vi.stubGlobal('quizball', { token: 'test', nativeSettings: true, send });
    const before = location.href;
    router.push('/settings');
    expect(send).toHaveBeenCalledWith({ type: 'settings' });
    expect(location.href).toBe(before);
    router.push('https://example.test/settings');
    expect(send).toHaveBeenLastCalledWith({ type: 'external', url: 'https://example.test/settings' });
  });

  it('prefers a static sibling under a locale parameter and recovers malformed links', async () => {
    const { routePriority, decodePath } = await import('../../../mobile/navigation.jsx');
    const routes = [['/[locale]/football-games/[slug]'], ['/[locale]/football-games/daily-challenges']];
    expect(routes.sort(routePriority)[0][0]).toBe('/[locale]/football-games/daily-challenges');
    expect(decodePath('/play/%E0%A4%A')).toBeNull();
    expect(decodePath('/profile/Zo%C3%AB')).toBe('/profile/Zoë');
  });

  it('updates the guest-room gate when the host changes the session in place', async () => {
    const { useSignedIn } = await import('../../../mobile/navigation.jsx');
    const session = { token: '' };
    vi.stubGlobal('quizball', session);
    const view = renderHook(useSignedIn);
    expect(view.result.current).toBe(false);
    for (const token of ['signed-in', '']) {
      session.token = token;
      act(() => { window.dispatchEvent(new Event('quizball-session')); });
      expect(view.result.current).toBe(Boolean(token));
    }
    view.unmount();
  });
});

describe('guest progress when the native settings screen replaces the game', () => {
  afterEach(() => localStorage.clear());
  it('does not claim an unmarked WebView credential for a member on upgrade', async () => {
    const { prepareGuestHandoff } = await import('../../../mobile/guestHandoff.js');
    localStorage.setItem('qb_guest_token', 'unknown-owner');
    prepareGuestHandoff('new-member');
    expect(localStorage.getItem('qb_guest_token')).toBeNull();
  });
  it('continues an anonymous upgrade and keeps its credential through a same-member link retry', async () => {
    const { prepareGuestHandoff } = await import('../../../mobile/guestHandoff.js');
    localStorage.setItem('qb_guest_token', 'anonymous-visit');
    prepareGuestHandoff(null);
    prepareGuestHandoff('member');
    prepareGuestHandoff('member');
    expect(localStorage.getItem('qb_guest_token')).toBe('anonymous-visit');
  });
  it.each([null, 'other-player'])('retires an unlinked credential on a return as %s', async (next) => {
    const { prepareGuestHandoff } = await import('../../../mobile/guestHandoff.js');
    prepareGuestHandoff(null);
    localStorage.setItem('qb_guest_token', 'example');
    prepareGuestHandoff('first-player');
    prepareGuestHandoff('first-player');
    expect(localStorage.getItem('qb_guest_token')).toBe('example');
    prepareGuestHandoff(next);
    expect(localStorage.getItem('qb_guest_token')).toBeNull();
  });
});

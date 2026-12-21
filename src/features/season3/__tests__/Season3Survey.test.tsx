import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import en from '@/messages/en.json';
import { Season3Survey } from '../Season3Survey';

const api = vi.hoisted(() => ({ claimSurvey: vi.fn(), submitSurvey: vi.fn() }));
vi.mock('../season3.repo', () => ({ ...api, surveyKey: () => 'survey', dismissSurvey: vi.fn() }));
vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (select: (s: unknown) => unknown) => select({ user: { id: 'member' } }),
}));
vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'en', t: (key: string) => en.season3[key.split('.')[1] as keyof typeof en.season3] }),
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function openSurvey(kind: string) {
  vi.useFakeTimers();
  vi.stubGlobal('sessionStorage', {
    getItem: () => JSON.stringify({ matchId: 'match', at: Date.now() }),
    removeItem: vi.fn(),
  });
  vi.stubGlobal('localStorage', { getItem: () => null });
  api.claimSurvey.mockResolvedValue({ kind });
  render(<Season3Survey />);
  await act(async () => { await vi.advanceTimersByTimeAsync(1100); });
}

it('asks for Season 3 feedback and sends a trimmed response', async () => {
  await openSurvey('idea');
  expect(screen.getByRole('heading').textContent).toBe(en.season3.ideaQuestion);
  expect(screen.getByText(en.season3.update)).toBeTruthy();
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '  Great season  ' } });
  await act(async () => { fireEvent.click(screen.getByText(en.season3.send)); });
  expect(api.submitSurvey).toHaveBeenCalledWith('match', 'en', { kind: 'idea', idea: 'Great season' });
  expect(screen.getByRole('heading').textContent).toBe(en.season3.thanks);
});

it('ignores legacy round votes', async () => {
  await openSurvey('vote');
  expect(screen.queryByRole('dialog')).toBeNull();
});

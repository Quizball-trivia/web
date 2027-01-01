import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/api';
import type { PodcastQuizOverview, PodcastQuizQuestion, PodcastQuizResult } from '@/lib/api/endpoints';
import { typedNumber } from '../quizFormat';
import { PodcastQuizScreen, type QuizApi } from '../PodcastQuizScreen';

vi.mock('@/features/live-show/views/HostScreen', () => ({ StudioBackdrop: () => null }));
vi.mock('@/features/orshabatoba/fonts', () => ({ orshabatobaDisplay: { className: '' } }));

const you = (results: boolean[], total: number): NonNullable<PodcastQuizOverview['you']> => ({
  answered: results.length, correct: results.filter(Boolean).length, time_ms: 9_000, done: results.length === total, results, rank: results.length === total ? 3 : null,
});
const choice: PodcastQuizQuestion = { index: 0, total: 2, kind: 'choice', prompt: 'პირველი კითხვა', options: ['ა', 'ბ'], clues: null, unit: null, left_ms: 30_000 };
const typed: PodcastQuizQuestion = { ...choice, index: 1, kind: 'typed', prompt: 'მეორე კითხვა', options: null };
const result = (index: number, correct: boolean): PodcastQuizResult => ({
  index, correct, timed_out: false, answer: 0, right_share: 0.25, you: you(index ? [false, correct] : [correct], 2),
  solution: { text: 'სწორი ტექსტი', right: index ? null : 1, order: null, episode: 12, clip: { youtube: 'aaaaaaaaaaa', start: 61.5, end: 70 } },
});

function setup(over: Partial<QuizApi> = {}, signedOut = false) {
  const api = {
    overview: vi.fn(async (): Promise<PodcastQuizOverview> => ({ slug: 's', title: 'ქვიზი', total: 2, seconds: 30, players: 1, you: null })),
    question: vi.fn(async (i: number) => (i === 0 ? choice : typed)),
    answer: vi.fn(async (i: number) => result(i, i === 1)),
    board: vi.fn(async () => ({ players: 1, rows: [], me: null })),
    ...over,
  };
  const onSignIn = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PodcastQuizScreen slug="s" api={api} userId="u" signedOut={signedOut} onSignIn={onSignIn} onExit={() => {}} />
    </QueryClientProvider>,
  );
  return { api, onSignIn };
}
const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const tap = async (name: RegExp | string) => { await act(async () => { fireEvent.click(screen.getByRole('button', { name })); }); await pass(10); };

describe('podcast quiz', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.scrollTo = vi.fn() as never;
    window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as never;
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('judges an answer at once, shows the clip from its moment, and ends on the place', async () => {
    const { api } = setup();
    await pass(10);
    await tap('დაწყება');
    await tap('ა');
    expect(api.answer).toHaveBeenCalledExactlyOnceWith(0, 0);
    expect(screen.getByRole('status').textContent).toContain('სწორი პასუხი: სწორი ტექსტი');
    expect(screen.getByText('25%-მა')).toBeTruthy();
    expect(screen.getByTitle(/ორშაბათობა #12/).getAttribute('src')).toMatch(/embed\/aaaaaaaaaaa\?.*start=61&end=70/);
    await tap('შემდეგი კითხვა');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: ' პასუხი ' } });
    await tap('პასუხი');
    expect(api.answer).toHaveBeenLastCalledWith(1, 'პასუხი');
    await tap('შედეგის ნახვა');
    expect(screen.getByText('#3 ადგილი ·')).toBeTruthy();
  });

  it('sends one answer when the time runs out: what is typed, or nothing', async () => {
    const { api } = setup();
    await pass(10);
    await tap('დაწყება');
    await pass(31_000);
    expect(api.answer).toHaveBeenCalledExactlyOnceWith(0, null);
    await tap('შემდეგი კითხვა');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'ნახევარი' } });
    await pass(31_000);
    expect(api.answer).toHaveBeenCalledTimes(2);
    expect(api.answer).toHaveBeenLastCalledWith(1, 'ნახევარი');
  });

  it('repeats a lost answer by itself, then offers to send the same one again', async () => {
    let up = false;
    const answer = vi.fn(async (i: number) => { if (!up) throw new TypeError('offline'); return result(i, true); });
    setup({ answer });
    await pass(10);
    await tap('დაწყება');
    await tap('ბ');
    await pass(6_000);
    expect(answer).toHaveBeenCalledTimes(4);
    up = true;
    await tap('თავიდან გაგზავნა');
    expect(answer).toHaveBeenLastCalledWith(0, 1);
    expect(screen.getByRole('status').textContent).toContain('სწორია!');
  });

  it('goes back to where the attempt is when the server refuses', async () => {
    const question = vi.fn(async () => { throw new ApiError('no', 409, null); });
    const { api } = setup({ question });
    await pass(10);
    await tap('დაწყება');
    expect(question).toHaveBeenCalledTimes(1);
    expect(api.overview).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('asks a visitor to sign in instead of starting', async () => {
    const { api, onSignIn } = setup({}, true);
    await pass(10);
    await tap('შედი და ითამაშე');
    expect(onSignIn).toHaveBeenCalledOnce();
    expect(api.question).not.toHaveBeenCalled();
  });

  it('reads whole numbers however they are grouped', () => {
    expect(['1500', '1 500', '1,500', '1.500', '0'].map(typedNumber)).toEqual([1500, 1500, 1500, 1500, 0]);
    expect(['', '1.5', '12a', '-3', '9999999999'].map(typedNumber)).toEqual([null, null, null, null, null]);
  });
});

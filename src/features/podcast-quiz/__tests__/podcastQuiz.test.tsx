import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/api';
import type { PodcastQuizOverview, PodcastQuizQuestion, PodcastQuizResult } from '@/lib/api/endpoints';
import { typedNumber } from '../quizFormat';
import { PodcastQuizScreen, quizApi, type QuizApi } from '../PodcastQuizScreen';

vi.mock('@/features/live-show/views/HostScreen', () => ({ StudioBackdrop: () => null }));
vi.mock('@/lib/auth/supabase', () => ({ getSupabaseAccessToken: async () => 'token' }));
const sounds = vi.hoisted(() => ({ playSfx: vi.fn() }));
vi.mock('@/lib/sounds/useGameSounds', () => ({ useGameSounds: () => sounds }));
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

function setup(over: Partial<QuizApi> = {}, signedOut = false, client = new QueryClient()) {
  const api = {
    overview: vi.fn(async (): Promise<PodcastQuizOverview> => ({ slug: 's', title: 'ქვიზი', total: 2, seconds: 30, players: 1, you: null })),
    question: vi.fn(async (i: number) => (i === 0 ? choice : typed)),
    answer: vi.fn(async (i: number) => result(i, i === 1)),
    board: vi.fn(async () => ({ players: 1, rows: [], me: null })),
    ...over,
  };
  const onSignIn = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <PodcastQuizScreen slug="s" api={api} userId="u" signedOut={signedOut} onSignIn={onSignIn} onExit={() => {}} />
    </QueryClientProvider>,
  );
  return { api, onSignIn };
}
const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const tap = async (name: RegExp | string) => { await act(async () => { fireEvent.click(screen.getByRole('button', { name })); }); await pass(10); };
const player = () => screen.getByTitle<HTMLIFrameElement>(/ორშაბათობა #12/);
/** The YouTube player reports a state (1 playing, 2 paused, 0 ended), or what is given. */
const says = (info: unknown, event = typeof info === 'number' ? 'onStateChange' : 'infoDelivery') => act(async () => {
  window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source: player().contentWindow, data: JSON.stringify({ event, info }) }));
});
const watch = async () => { await says(1); await says(0); };

describe('podcast quiz', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sounds.playSfx.mockClear();
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.scrollTo = vi.fn() as never;
    window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as never;
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('lets the clip tell the answer, then shows the verdict, and ends on the place', async () => {
    const { api } = setup();
    await pass(10);
    await tap('დაწყება');
    await tap('ა');
    expect(api.answer).toHaveBeenCalledExactlyOnceWith(0, 0);
    // The clip is on: nothing on the page says yet how it went.
    const clip = screen.getByTitle<HTMLIFrameElement>(/ორშაბათობა #12/);
    expect(clip.getAttribute('src')).toMatch(/embed\/aaaaaaaaaaa\?.*start=61&end=70/);
    expect(screen.getByText('შენი პასუხი: ა')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/სწორი ტექსტი/)).toBeNull();
    await says(0);
    expect(screen.queryByRole('status')).toBeNull();
    await says(1);
    // No way past a clip that plays, however long it is.
    await pass(40_000);
    expect(screen.queryByRole('button', { name: /პასუხის ნახვა|შემდეგი/ })).toBeNull();
    expect(document.querySelector('[data-verdict]')).toBeNull();
    expect(sounds.playSfx).not.toHaveBeenCalled();
    await says(0);
    expect(document.querySelector('[data-verdict=wrong]')).toBeTruthy();
    expect(sounds.playSfx).toHaveBeenCalledExactlyOnceWith('wrongAnswer');
    expect(screen.getByTitle(/ორშაბათობა #12/)).toBe(clip);
    expect(screen.getByRole('status').textContent).toContain('სწორი პასუხი: სწორი ტექსტი');
    expect(screen.getByText('25%-მა')).toBeTruthy();
    await tap('შემდეგი კითხვა');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: ' პასუხი ' } });
    await tap('პასუხი');
    expect(api.answer).toHaveBeenLastCalledWith(1, 'პასუხი');
    await watch();
    await tap('შედეგის ნახვა');
    expect(screen.getByText('#3 ადგილი ·')).toBeTruthy();
  });

  it('keeps one player for the whole quiz, and asks for a tap only when a clip does not start', async () => {
    setup();
    await pass(10);
    await tap('დაწყება');
    await tap('ა');
    const clip = screen.getByTitle<HTMLIFrameElement>(/ორშაბათობა #12/);
    const post = vi.spyOn(clip.contentWindow!, 'postMessage').mockImplementation(() => {});
    const sent = () => post.mock.calls.map(([m]) => JSON.parse(String(m)) as { func?: string; args?: unknown[] });
    expect(screen.queryByRole('note')).toBeNull();
    await pass(3_100);
    expect(screen.getByRole('note')).toBeTruthy();
    await says(1);
    expect(screen.queryByRole('note')).toBeNull();
    await watch();
    await tap('შემდეგი კითხვა');
    expect(sent().at(-1)?.func).toBe('pauseVideo');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'პასუხი' } });
    await tap('პასუხი');
    expect(screen.getByTitle(/ორშაბათობა #12/)).toBe(clip);
    expect(sent().find((m) => m.func === 'loadVideoById')?.args).toEqual([{ videoId: 'aaaaaaaaaaa', startSeconds: 61, endSeconds: 70 }]);
    // The end of the clip before is not the end of this one.
    await says(0);
    expect(screen.queryByRole('status')).toBeNull();
    await says(1);
    await says(0);
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('gives a player that was still loading the clip of the question it is on now', async () => {
    const answer = vi.fn(async (i: number) => { const r = result(i, true); return i ? { ...r, solution: { ...r.solution, clip: { youtube: 'bbbbbbbbbbb', start: 5, end: 9 } } } : r; });
    setup({ answer });
    await pass(10);
    await tap('დაწყება');
    await tap('ა');
    const clip = screen.getByTitle<HTMLIFrameElement>(/ორშაბათობა #12/);
    const post = vi.spyOn(clip.contentWindow!, 'postMessage').mockImplementation(() => {});
    await pass(8_100);
    await tap(/პასუხის ნახვა/);
    await tap('შემდეგი კითხვა');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'პასუხი' } });
    await tap('პასუხი');
    const loads = () => post.mock.calls.map(([m]) => JSON.parse(String(m)) as { func?: string; args?: unknown[] }).filter((m) => m.func === 'loadVideoById');
    expect(loads()).toEqual([]);
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source: clip.contentWindow, data: JSON.stringify({ event: 'onReady', info: null }) }));
    });
    expect(loads().map((m) => m.args)).toEqual([[{ videoId: 'bbbbbbbbbbb', startSeconds: 5, endSeconds: 9 }]]);
  });

  it('offers the answer without the clip only when the clip stands still', async () => {
    setup();
    await pass(10);
    await tap('დაწყება');
    await tap('ა');
    const skip = () => screen.queryByRole('button', { name: /პასუხის ნახვა/ });
    await pass(7_000);
    expect(skip()).toBeNull();
    await pass(1_100);
    expect(skip()).toBeTruthy();
    await says(1);
    expect(skip()).toBeNull();
    await says(2);
    await pass(8_100);
    await tap(/პასუხის ნახვა/);
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('ends the clip where it ends, also after somebody drags past it, and plays it again on request', async () => {
    setup();
    await pass(10);
    await tap('დაწყება');
    await tap('ა');
    const post = vi.spyOn(player().contentWindow!, 'postMessage').mockImplementation(() => {});
    const sent = () => post.mock.calls.map(([m]) => (JSON.parse(String(m)) as { func?: string }).func);
    // A time left over from the clip before.
    await says({ playerState: 1, currentTime: 900 });
    expect(screen.queryByRole('status')).toBeNull();
    await says({ playerState: 3, currentTime: 900 });
    await pass(1_500);
    await says({ currentTime: 900 });
    expect(screen.queryByRole('status')).toBeNull();
    await says({ playerState: 1, currentTime: 300 });
    expect(screen.queryByRole('status')).toBeNull();
    await says({ currentTime: 301.2 });
    expect(screen.getByRole('status')).toBeTruthy();
    expect(sent().at(-1)).toBe('pauseVideo');
    await tap('კიდევ ერთხელ');
    expect(sent().at(-1)).toBe('loadVideoById');
    expect(document.querySelector('[data-verdict]')).toBeNull();
    await watch();
    expect(document.querySelector('[data-verdict]')).toBeTruthy();
    expect(sounds.playSfx).toHaveBeenCalledOnce();
  });

  it('stops a player that starts by itself under the next question', async () => {
    setup();
    await pass(10);
    await tap('დაწყება');
    await tap('ა');
    await watch();
    const clip = player().contentWindow!;
    const post = vi.spyOn(clip, 'postMessage').mockImplementation(() => {});
    await tap('შემდეგი კითხვა');
    post.mockClear();
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source: clip, data: JSON.stringify({ event: 'onStateChange', info: 1 }) }));
    });
    expect(post.mock.calls.map(([m]) => (JSON.parse(String(m)) as { func?: string }).func)).toEqual(['pauseVideo']);
  });

  it('sends one answer when the time runs out: what is typed, or nothing', async () => {
    const { api } = setup();
    await pass(10);
    await tap('დაწყება');
    await pass(31_000);
    expect(api.answer).toHaveBeenCalledExactlyOnceWith(0, null);
    await watch();
    await tap('შემდეგი კითხვა');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'ნახევარი' } });
    await pass(31_000);
    expect(api.answer).toHaveBeenCalledTimes(2);
    expect(api.answer).toHaveBeenLastCalledWith(1, 'ნახევარი');
  });

  it('sends true or false, a number, and an order the way the server reads them', async () => {
    const ask = async (q: Partial<PodcastQuizQuestion>) => {
      cleanup();
      const { api } = setup({ question: vi.fn(async () => ({ ...choice, ...q })) });
      await pass(10);
      await tap('დაწყება');
      return api.answer;
    };
    const truth = await ask({ kind: 'true_false', options: null });
    await tap('ტყუილია');
    expect(truth).toHaveBeenCalledExactlyOnceWith(0, false);
    const number = await ask({ kind: 'number', options: null, unit: 'ლარი' });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '1 500' } });
    await tap('პასუხი');
    expect(number).toHaveBeenCalledExactlyOnceWith(0, 1500);
    const order = await ask({ kind: 'order', options: ['ა', 'ბ', 'გ'] });
    await pass(31_000);
    expect(order).toHaveBeenCalledExactlyOnceWith(0, [0, 1, 2]);
  });

  it('names its player with every question and answer', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({}));
    await quizApi('s', 'a').question(0);
    await quizApi('s', 'a').answer(0, 1);
    expect(fetched.mock.calls.map(([, init]) => new Headers(init?.headers).get('X-Expected-User'))).toEqual(['a', 'a']);
    fetched.mockRestore();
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
    await watch();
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

  it('keeps the new score when an older reply arrives late', async () => {
    const client = new QueryClient();
    const old: PodcastQuizOverview = { slug: 's', title: 'ქვიზი', total: 1, seconds: 30, players: 1, you: null };
    client.setQueryData(['podcastQuiz', 'overview', 's', 'u'], old);
    const overview = vi.fn(() => new Promise<PodcastQuizOverview>((resolve) => { setTimeout(() => resolve(old), 5_000); }));
    setup({ overview, answer: vi.fn(async () => ({ ...result(0, true), you: you([true], 1) })) }, false, client);
    await pass(10);
    await tap('დაწყება');
    await tap('ბ');
    await watch();
    await pass(6_000);
    await tap('შედეგის ნახვა');
    expect(screen.getByText('შენი შედეგი')).toBeTruthy();
  });

  it('does not let a background refresh give the answer away under the clip', async () => {
    const client = new QueryClient();
    setup({ answer: vi.fn(async () => result(0, true)) }, false, client);
    await pass(10);
    await tap('დაწყება');
    await tap('ბ');
    await act(async () => { client.setQueryData(['podcastQuiz', 'overview', 's', 'u'], { slug: 's', title: 'ქვიზი', total: 2, seconds: 30, players: 1, you: you([true], 2) }); });
    const header = () => screen.getByRole('banner').textContent;
    expect(header()).toContain('0');
    await watch();
    expect(header()).toContain('1');
  });

  it('says so when a quiz it remembers has been closed', async () => {
    const client = new QueryClient();
    client.setQueryData(['podcastQuiz', 'overview', 's', 'u'], { slug: 's', title: 'ქვიზი', total: 1, seconds: 30, players: 1, you: null });
    setup({ overview: vi.fn(async () => { throw new ApiError('no', 404, null); }) }, false, client);
    await pass(10);
    expect(screen.getByText('ქვიზი ახლა დახურულია.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'დაწყება' })).toBeNull();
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

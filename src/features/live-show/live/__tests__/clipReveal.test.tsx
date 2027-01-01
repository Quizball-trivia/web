import { act, render, screen as page } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WlBoardRow, WlDispatchEventPayload, WlRevealEventPayload } from '@/lib/realtime/socket.types';
import type { WlLiveScreen } from '@/features/weekend-league/live/useWlLive';

vi.mock('@/hooks/usePlayerAvatar', () => ({ usePlayerAvatar: () => ({ avatarCustomization: null }) }));
vi.mock('next/dynamic', () => ({ default: () => () => null }));
vi.mock('../../views/HostScreen', () => ({ HostScreen: () => null }));
vi.mock('../SkyShotShowStage', () => ({ SkyShotShowStage: () => null, skyShotHeightOf: () => '' }));

import { ClipReveal } from '../ClipReveal';
import { LiveShowStage } from '../LiveShowStage';
import { awaitsClip, clipOf } from '../showLive.adapter';

const T = 1_000_000;
const clip = { youtube: 'Vu-N7uoVY6U', start: 120, end: 130 };
const row = (points: number): WlBoardRow => ({ user_id: 'me', nickname: 'me', points, time_ms_total: 0, rank: 1 });
const mcq = {
  type: 'dispatch', tournamentId: 't', seq: 1, serverNowAtEmit: T, attempt_id: 'a1', game_index: 0, round_index: 0, question_index: 1,
  kind: 'mcq', evaluation: {}, playableAt: T, deadlineAt: T + 20_000,
  question: { prompt: { ka: 'ვინ მოიგო?' }, show: { kind: 'mcq', clip: true }, options: [{ id: 'a', text: { ka: 'ერთი' } }, { id: 'b', text: { ka: 'მეორე' } }] },
} as unknown as WlDispatchEventPayload;
const typed = { ...mcq, kind: 'career_path', question: { prompt: { ka: 'რამდენი კლუბი?' }, show: { kind: 'typed', clip: true } } } as unknown as WlDispatchEventPayload;
const revealOf = (a: WlDispatchEventPayload, evaluation: Record<string, unknown>) => ({
  ...a, type: 'reveal', evaluation, answered: 1, distribution: { b: 1 }, board: [row(190)],
}) as unknown as WlRevealEventPayload;
const ack = { accepted: true as const, correct: true, points: 90, elapsedMs: 900, answer_id: 'b' };

const stage = (screen: WlLiveScreen, now: number, score: number, board: WlBoardRow[]) => (
  <LiveShowStage locale="ka" title="t" phase="game" now={now} kickoffMs={T} registered={1} screen={screen} board={board} score={score} selfUserId="me"
    canAnswer onAnswer={() => {}} retryNonce={0} pregamePanel={null} countdownPanel={null} lobbyLine="" onExit={() => {}} fullPage
    rounds={[{ kind: 'mcq', count: 2 }]} />
);
/** The YouTube player says it is playing. */
const play = (root: HTMLElement) => act(() => {
  window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source: root.querySelector('iframe')!.contentWindow, data: JSON.stringify({ event: 'onStateChange', info: 1 }) }));
});
const green = (el: HTMLElement) => el.closest('button')!.className.includes('border-brand-green');

beforeEach(() => { vi.useFakeTimers(); Element.prototype.scrollTo = () => {}; });
afterEach(() => { vi.useRealTimers(); });

describe('a reveal that opens with a clip from the show', () => {
  it('says nothing about who was right until the clip has played, then lights the answer', () => {
    const view = render(stage({ kind: 'question', attempt: mcq, answer: null } as WlLiveScreen, T + 500, 100, [row(100)]));
    view.rerender(stage({ kind: 'question', attempt: mcq, answer: ack } as WlLiveScreen, T + 1_000, 190, [row(100)]));
    expect(green(page.getByText('მეორე'))).toBe(false);
    expect(view.container.textContent).not.toContain('190');

    const reveal = { kind: 'reveal', attempt: mcq, reveal: revealOf(mcq, { correct_id: 'b', clip }), answer: ack } as WlLiveScreen;
    view.rerender(stage(reveal, T + 20_500, 190, [row(190)]));
    const src = view.container.querySelector('iframe')!.src;
    expect(src).toContain('/embed/Vu-N7uoVY6U?');
    expect(src).toContain('start=120');
    expect(src).toContain('end=130');
    expect(view.container.textContent).not.toContain('190');
    expect(page.queryByText('მეორე')).toBeNull();

    play(view.container);
    act(() => { vi.advanceTimersByTime(15_100); });
    expect(view.container.querySelector('iframe')).toBeNull();
    expect(green(page.getByText('მეორე'))).toBe(true);
    expect(view.container.textContent).toContain('190');
  });

  it('goes straight to the answer when the video cannot be played', () => {
    const reveal = { kind: 'reveal', attempt: mcq, reveal: revealOf(mcq, { correct_id: 'b', clip }), answer: null } as WlLiveScreen;
    const view = render(stage(reveal, T + 20_500, 100, [row(100)]));
    const source = view.container.querySelector('iframe')!.contentWindow;
    act(() => { window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source, data: JSON.stringify({ event: 'onError', info: 150 }) })); });
    expect(green(page.getByText('მეორე'))).toBe(true);
  });

  it('asks a typed question in its own words and writes the answer after the clip', () => {
    const view = render(stage({ kind: 'question', attempt: typed, answer: null } as WlLiveScreen, T + 500, 0, []));
    expect(view.container.textContent).toContain('რამდენი კლუბი?');
    expect(view.container.querySelector('input')).not.toBeNull();
    const reveal = { kind: 'reveal', attempt: typed, reveal: revealOf(typed, { accepted_answers: ['12'], display_answer: { ka: '12 კლუბი' }, clip }), answer: null } as WlLiveScreen;
    view.rerender(stage(reveal, T + 20_500, 0, []));
    expect(view.container.textContent).not.toContain('12 კლუბი');
    play(view.container);
    act(() => { vi.advanceTimersByTime(15_100); });
    expect(view.container.textContent).toContain('12 კლუბი');
  });

  it('does not leave a black box up when the clip never starts', () => {
    const reveal = { kind: 'reveal', attempt: mcq, reveal: revealOf(mcq, { correct_id: 'b', clip }), answer: null } as WlLiveScreen;
    const view = render(stage(reveal, T + 20_500, 100, [row(100)]));
    act(() => { vi.advanceTimersByTime(4_900); });
    expect(view.container.querySelector('iframe')).not.toBeNull();
    act(() => { vi.advanceTimersByTime(200); });
    expect(green(page.getByText('მეორე'))).toBe(true);
  });

  it('lets a clip that started late reach its end', () => {
    const reveal = { kind: 'reveal', attempt: mcq, reveal: revealOf(mcq, { correct_id: 'b', clip }), answer: null } as WlLiveScreen;
    const view = render(stage(reveal, T + 20_500, 100, [row(100)]));
    act(() => { vi.advanceTimersByTime(4_000); });
    play(view.container);
    act(() => { vi.advanceTimersByTime(9_900); });
    const source = view.container.querySelector('iframe')!.contentWindow;
    act(() => { window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source, data: JSON.stringify({ event: 'onStateChange', info: 0 }) })); });
    expect(green(page.getByText('მეორე'))).toBe(true);
  });

  it('writes the answer for someone who typed it right too', () => {
    const reveal = { kind: 'reveal', attempt: typed, reveal: revealOf(typed, { accepted_answers: ['12'], display_answer: { ka: '12 კლუბი' }, clip }), answer: ack } as WlLiveScreen;
    const view = render(stage({ kind: 'question', attempt: typed, answer: ack } as WlLiveScreen, T + 1_000, 90, []));
    expect(view.container.textContent).toContain('პასუხი მიღებულია');
    view.rerender(stage(reveal, T + 20_500, 90, []));
    play(view.container);
    expect(view.container.textContent).not.toContain('12 კლუბი');
    act(() => { vi.advanceTimersByTime(15_100); });
    expect(view.container.textContent).toContain('12 კლუბი');
  });

  it('shows no scores to someone who arrives while the clip plays', () => {
    const reveal = { kind: 'reveal', attempt: mcq, reveal: revealOf(mcq, { correct_id: 'b', clip }), answer: ack } as WlLiveScreen;
    const view = render(stage(reveal, T + 20_500, 190, [row(190)]));
    expect(view.container.querySelector('iframe')).not.toBeNull();
    expect(view.container.textContent).not.toContain('190');
    play(view.container);
    act(() => { vi.advanceTimersByTime(15_100); });
    expect(view.container.textContent).toContain('190');
  });

  it('starts without sound when the browser refuses it, once the player can hear', () => {
    const view = render(<ClipReveal clip={clip} locale="ka" soundOn onSound={() => {}} onDone={() => {}} />);
    const player = view.container.querySelector('iframe')!.contentWindow!;
    const sent: string[] = [];
    vi.spyOn(player, 'postMessage').mockImplementation(((m: string) => { sent.push(m); }) as never);
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(sent.join()).not.toContain('playVideo');
    act(() => { window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source: player, data: JSON.stringify({ event: 'onReady', info: null }) })); });
    act(() => { vi.advanceTimersByTime(1_300); });
    expect(sent.join()).toContain('"mute"');
    expect(sent.join()).toContain('playVideo');
  });

  it('plays a video file without sound when the browser refuses it', async () => {
    const plays = vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValueOnce(new Error('NotAllowedError')).mockResolvedValue(undefined);
    const view = render(<ClipReveal clip={{ url: 'https://example.com/a.mp4', start: 0, end: 5 }} locale="ka" soundOn onSound={() => {}} onDone={() => {}} />);
    await act(async () => { view.container.querySelector('video')!.dispatchEvent(new Event('canplay')); });
    expect(plays).toHaveBeenCalledTimes(2);
    expect(view.container.querySelector('video')!.muted).toBe(true);
    plays.mockRestore();
  });

  it('a question without a clip shows its verdict at once, as before', () => {
    const plain = { ...mcq, question: { ...mcq.question, show: { kind: 'mcq' } } } as WlDispatchEventPayload;
    render(stage({ kind: 'question', attempt: plain, answer: ack } as WlLiveScreen, T + 1_000, 190, [row(100)]));
    expect(green(page.getByText('მეორე'))).toBe(true);
  });

  it('reads only a well-formed clip', () => {
    expect(awaitsClip(mcq)).toBe(true);
    expect(clipOf({ evaluation: { clip } } as never)).toEqual(clip);
    for (const bad of [null, { youtube: 'x', start: 0, end: 5 }, { ...clip, end: 100 }, { url: 'javascript:1', start: 0, end: 5 }]) {
      expect(clipOf({ evaluation: { clip: bad } } as never)).toBeNull();
    }
  });
});

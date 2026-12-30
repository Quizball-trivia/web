import { act, fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { WlAnswerAck, WlDispatchEventPayload, WlSkyLatePayload } from '@/lib/realtime/socket.types';

vi.mock('@/hooks/usePlayerAvatar', () => ({ usePlayerAvatar: () => ({ avatarCustomization: null }) }));
vi.mock('next/dynamic', () => ({ default: () => () => null }));
vi.mock('@/features/sky-shot/SkyShotScene', () => ({ default: () => null, SkyShotScene: () => null }));

import { SkyShotShowStage } from '../SkyShotShowStage';
import { skyShotCopy } from '@/features/sky-shot/skyShot.copy';

const miss = skyShotCopy('ka').missLine;
const now = 1_000_000;
const attempt: WlDispatchEventPayload = {
  type: 'dispatch', tournamentId: 't', seq: 1, serverNowAtEmit: now, attempt_id: 'a1', game_index: 0, round_index: 0, question_index: 0,
  kind: 'sky_shot', question: { prompt: { ka: 'Q' } }, evaluation: {}, playableAt: now - 26_000, deadlineAt: now - 1_000,
};
const stage = (over: { recovering?: boolean; ack?: WlAnswerAck | null }) => (
  <SkyShotShowStage attempt={attempt} total={10} now={now} intro={false} revealed canAnswer eliminated={false} ack={over.ack ?? null} lastAck={over.ack ?? null}
    recovering={over.recovering} retryNonce={0} onAnswer={() => {}} score={0} rank={1} alive={2} selfUserId="me" board={null} onExit={() => {}} />
);

describe('SkyShotShowStage at the reveal', () => {
  it('does not call an answer a miss while its lost verdict is being asked for', () => {
    const { container, rerender } = render(stage({ recovering: true }));
    expect(container.textContent).not.toContain(miss);
    rerender(stage({ ack: { accepted: true, correct: true, points: 60, elapsedMs: 900 } }));
    expect(container.textContent).not.toContain(miss);
    expect(container.textContent).toContain('შენი პასუხი ჩაითვალა');
  });

  it('is a miss when there is no verdict to wait for', () => {
    const { container } = render(stage({}));
    expect(container.textContent).toContain(miss);
  });
});

describe('SkyShotShowStage and an answer that is checked later', () => {
  const g = skyShotCopy('ka');
  const first = { ...attempt, playableAt: now - 5_000, deadlineAt: now + 20_000 };
  const second = { ...first, attempt_id: 'a2', question_index: 1, playableAt: now + 25_000, deadlineAt: now + 50_000 };
  const said = (over: Partial<WlSkyLatePayload> = {}): WlSkyLatePayload => ({ tournamentId: 't', attempt_id: 'a1', typed: 'Naro Fintz', result: 'right', points: 85, added: 85, elapsedMs: 900, sky: { name: { en: 'Naro Fintz' }, tier: 3 }, ...over });
  type Over = { on?: WlDispatchEventPayload; at?: number; revealed?: boolean; ack?: WlAnswerAck | null; lastAck?: WlAnswerAck | null; late?: WlSkyLatePayload[] };
  const show = ({ on = first, at = now, revealed = false, ack = null, lastAck = null, late = [] }: Over) => (
    <SkyShotShowStage attempt={on} total={10} now={at} intro={false} revealed={revealed} canAnswer eliminated={false} ack={ack} lastAck={lastAck}
      late={late} retryNonce={0} onAnswer={() => {}} score={0} rank={1} alive={2} selfUserId="me" board={null} onExit={() => {}} />
  );
  const later: WlAnswerAck = { accepted: false, reason: 'later', lock_ms: 0 };
  const typed = () => {
    const view = render(show({}));
    const box = view.container.querySelector('input')!;
    act(() => { fireEvent.change(box, { target: { value: 'Naro Fintz' } }); });
    act(() => { fireEvent.submit(box.closest('form')!); });
    view.rerender(show({ lastAck: later }));
    return view;
  };

  it('says so, lets the player type on, and is no miss at the reveal', () => {
    const { container, rerender } = typed();
    expect(container.textContent).toContain(g.checkingLater('Naro Fintz'));
    expect(container.querySelector('input')!.readOnly).toBe(false);
    rerender(show({ lastAck: later, revealed: true, at: now + 22_000 }));
    expect(container.textContent).toContain(g.checkingLater('Naro Fintz'));
    expect(container.textContent).not.toContain(g.missLine);
    rerender(show({ lastAck: later, revealed: true, at: now + 23_000, late: [said({ result: 'wrong', points: 0, added: 0 })] }));
    expect(container.textContent).toContain(g.missLine);
  });

  it('names its points during a later question, below the question', () => {
    const { container, rerender } = typed();
    rerender(show({ on: second, at: now + 26_000 }));
    rerender(show({ on: second, at: now + 26_000, late: [said()] }));
    const note = container.querySelector('[data-sky-shot-late]')!;
    expect(note.textContent).toBe(`${g.wasRight('Naro Fintz')}+85`);
    expect(container.querySelector('[data-sky-shot-prompt]')!.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(note.className).not.toContain('absolute');
  });

  it('an answer nobody could settle stops waiting by itself', () => {
    const { container, rerender } = typed();
    rerender(show({ lastAck: later, revealed: true, at: now + 46_000 }));
    expect(container.textContent).toContain(g.missLine);
  });
});

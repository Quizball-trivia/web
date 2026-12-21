import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { WlAnswerAck, WlDispatchEventPayload } from '@/lib/realtime/socket.types';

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

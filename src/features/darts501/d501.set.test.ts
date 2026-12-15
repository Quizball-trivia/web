import { describe, expect, it, vi } from 'vitest';
import type { RoomCue } from '@/features/wordgames/RoomStage';
import { d501Cues } from './d501.cues';
import type { Dart, D501View } from './d501.view';

const view = (over: Partial<D501View>) => ({ phase: 'turn', leg: 0, legs: 3, darts: [], seats: [{ seat: 0, remaining: 501 }, { seat: 1, remaining: 501 }], turn: 0, mySeat: 0, standings: null, legEnd: null, final: false, ...over }) as unknown as D501View;
const dart = (over: Partial<Dart>) => ({ id: 1, by: 0, verdict: 'score', stat: 60, ...over }) as unknown as Dart;

function cueOnSet() {
  const order: string[] = [];
  const log = (name: string) => vi.fn(() => void order.push(name));
  const pending: { ms: number; run: () => void }[] = [];
  const shoot = vi.fn((_seat: number, _at: unknown, kind: string) => (kind === 'in' || kind === 'off' ? 1300 : 2300));
  const cue = { me: 0, onIntro: log('intro'), onTurn: log('turn'), onCorrect: log('correct'), onMiss: log('miss'), onScore: log('score'), onWin: log('win'), onCelebrate: log('celebrate'), onReset: log('reset'), setBoard: log('board'),
    set: { locale: 'en', shoot, say: vi.fn(), after: (ms: number, run: () => void) => void pending.push({ ms, run }) } };
  return { cue: cue as unknown as RoomCue, raw: cue, shoot, pending };
}

describe('Darts 501 on the show set', () => {
  it('kicks a ball for every dart, with the size of the moment', () => {
    const { cue, raw, shoot } = cueOnSet();
    d501Cues(view({}), view({ darts: [dart({}), dart({ id: 2, by: 1, stat: 140 })] }), cue);
    expect(shoot.mock.calls.map((c) => [c[0], c[2]])).toEqual([[0, 'in'], [1, 'big']]);
    expect(raw.onScore).not.toHaveBeenCalled();
  });
  it('groans once the ball has bounced off, not before', () => {
    const { cue, raw, shoot, pending } = cueOnSet();
    d501Cues(view({}), view({ darts: [dart({ verdict: 'bust' })] }), cue);
    expect(shoot.mock.calls[0][2]).toBe('off');
    expect(raw.onMiss).not.toHaveBeenCalled();
    pending.forEach((p) => p.run());
    expect(raw.onMiss).toHaveBeenCalledWith(0);
  });
  it('celebrates the match after the winning ball lands', () => {
    const { cue, raw, shoot, pending } = cueOnSet();
    d501Cues(view({}), view({ phase: 'over', darts: [dart({ verdict: 'checkout' })], standings: [{ seat: 0, place: 1 }, { seat: 1, place: 2 }] } as unknown as Partial<D501View>), cue);
    expect(shoot.mock.calls[0][2]).toBe('win');
    expect(raw.onWin).not.toHaveBeenCalled();
    expect(pending.at(-1)!.ms).toBeGreaterThan(2300);
    pending.at(-1)!.run();
    expect(raw.onWin).toHaveBeenCalledWith(0);
  });
});

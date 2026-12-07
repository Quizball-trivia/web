import { describe, expect, it } from 'vitest';
import { correctIdOf, showKindOf, toRevealStats, toShowQuestion } from '../showLive.adapter';
import { phaseOf } from '@/features/live-event/OrshabatobaShow';

const ka = (t: string) => ({ en: t, ka: t });

describe('showLive adapter', () => {
  it('presents a dispatch by its show.kind, else by the WL kind', () => {
    expect(showKindOf({ kind: 'mcq', question: { show: { kind: 'zoom_out' } } })).toBe('zoom_out');
    expect(showKindOf({ kind: 'true_false', question: {} })).toBe('true_false');
    expect(showKindOf({ kind: 'mcq', question: { show: { kind: 'mines' } } })).toBe('mcq');
  });

  it('builds true/false with fixed true/false option ids', () => {
    const q = toShowQuestion({ attempt_id: 'x', kind: 'true_false', question: { prompt: ka('?') } }, 'true');
    expect(q.kind).toBe('true_false');
    expect('options' in q && q.options.map((o) => o.id)).toEqual(['true', 'false']);
    expect('correctId' in q && q.correctId).toBe('true');
  });

  it('turns the reveal distribution into shares and the correct share', () => {
    const r = toRevealStats({ answered: 4, distribution: { a: 3, b: 1 }, evaluation: { correct_id: 'a' } });
    expect(r.shares).toEqual({ a: 0.75, b: 0.25 });
    expect(r.correctShare).toBe(0.75);
    expect(correctIdOf({ evaluation: { correct_id: true } })).toBe('true');
  });
});

describe('phaseOf', () => {
  it('lobby before Start, countdown after it, game once the stream shows anything', () => {
    expect(phaseOf('entry_open', null, 'waiting')).toBe('pregame');
    expect(phaseOf('checkin', 123, 'waiting')).toBe('countdown');
    expect(phaseOf('entry_closed', 123, 'waiting')).toBe('countdown');
    expect(phaseOf('game_live', 123, 'waiting')).toBe('game');
    expect(phaseOf('checkin', 123, 'question')).toBe('game');
    expect(phaseOf(null, null, 'waiting')).toBe('pregame');
  });
});

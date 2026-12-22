import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const seen = vi.hoisted(() => ({ kind: 'guest', source: 'rejoin', options: [] as Array<Record<string, unknown>> }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(`source=${seen.source}`),
}));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));
vi.mock('@/contexts/PlayerContext', () => ({ usePlayer: () => ({ player: null }) }));
vi.mock('@/lib/realtime/realtime-principal', () => ({
  useRealtimePrincipal: () => ({ kind: seen.kind, userId: 'user-1' }),
  useEnsureGuestPrincipal: () => 'ready',
}));
vi.mock('../realtime/useRealtimeFootballGrid', () => ({
  useRealtimeFootballGrid: (options: Record<string, unknown>) => {
    seen.options.push(options);
    throw new Error('seen');
  },
}));

import { FootballGridFlowScreen } from '../FootballGridFlowScreen';

describe('who a Tic Tac Toe screen searches as', () => {
  it.each([
    ['guest', 'rejoin', 'practice_bot', false],
    ['guest', 'practice_bot', 'practice_bot', true],
    ['member', 'rejoin', 'queue', false],
    ['member', 'practice_bot', 'queue', true],
  ])('a %s arriving with %s', (kind, source, startMode, autoStart) => {
    Object.assign(seen, { kind, source, options: [] });
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<FootballGridFlowScreen />)).toThrow('seen');
    quiet.mockRestore();
    expect(seen.options.at(-1)).toMatchObject({ startMode, autoStart });
  });
});

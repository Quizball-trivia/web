import { act, renderHook } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { useDuelStakes } from './useDuelStakes';

const handlers = new Map<string, (payload: unknown) => void>();
const emit = vi.fn();
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ t: (key: string) => key }) }));
vi.mock('@/lib/realtime/socket-client', () => ({
  getSocket: () => ({ connected: true, emit, on: (e: string, f: (p: unknown) => void) => handlers.set(e, f), off: (e: string) => handlers.delete(e) }),
}));

it('keeps rating changes scoped to the current ranked match and hides them in placement', () => {
  const { result, rerender, unmount } = renderHook((id: string | null) => useDuelStakes('room', id), { initialProps: 'one' as string | null });
  expect(emit).toHaveBeenCalledWith('rank:preview_get', { source: 'room', matchId: 'one' });
  const preview = { source: 'room', matchId: 'one', game: 'pistas', deltas: { win: 18, loss: -14 } };
  act(() => handlers.get('rank:preview')!({ ...preview, source: 'grid' }));
  expect(result.current.game).toBeNull();
  act(() => handlers.get('rank:preview')!(preview));
  expect(renderToStaticMarkup(result.current.stakes)).toContain('+18');
  expect(renderToStaticMarkup(result.current.stakes)).toContain('−14');
  rerender('two');
  act(() => handlers.get('rank:preview')!(preview));
  expect(result.current.game).toBeNull();
  act(() => handlers.get('rank:preview')!({ ...preview, matchId: 'two', deltas: undefined }));
  expect(result.current).toEqual({ game: 'pistas', stakes: null });
  rerender(null);
  expect(result.current.game).toBeNull();
  expect(handlers.size).toBe(0);
  unmount();
});

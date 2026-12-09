import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TttStagedLab } from '../TttStagedLab';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'] });
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('staged Tic Tac Toe (the real 2D board in front of the stage)', () => {
  it('plays on the real board without WebGL: pick a square, name a player, the square is yours', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TttStagedLab tier="2d" />
      </QueryClientProvider>,
    );
    expect(screen.getByText('Atlético Aurora')).toBeTruthy();
    const centre = () => document.querySelector('[data-grid-anchor="cell-4"]') as HTMLButtonElement;
    expect(centre().disabled).toBe(true);
    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(centre().disabled).toBe(false);
    fireEvent.click(centre());
    const input = document.querySelector('form input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Iker Montañés' } });
    act(() => {
      fireEvent.submit(input.closest('form')!);
    });
    expect(centre().textContent).toContain('Iker Montañés');
  });
});

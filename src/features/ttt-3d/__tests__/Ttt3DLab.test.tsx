import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { Ttt3DLab } from '../Ttt3DLab';
import { INTRO_MS } from '../ttt3d.game';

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

describe('3D Tic-Tac-Toe prototype', () => {
  it('plays on the 2D board (no WebGL): pick a square, name a player, the square is yours', () => {
    render(<Ttt3DLab tier="2d" />);
    // The 2D board is up at once, headers and all (invented categories).
    expect(screen.getByText('Atlético Aurora')).toBeTruthy();
    expect(screen.getByText('Wore the No. 10')).toBeTruthy();
    const centre = () => document.querySelector('[data-ttt-cell2d="4"]') as HTMLButtonElement;
    // During the walk-on the squares are locked.
    expect(centre().disabled).toBe(true);
    act(() => {
      vi.advanceTimersByTime(INTRO_MS + 50);
    });
    expect(centre().disabled).toBe(false);
    fireEvent.click(centre());
    const input = screen.getByLabelText('Player name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Iker Montañés' } });
    fireEvent.submit(input.closest('form')!);
    expect(centre().textContent).toContain('Iker Montañés');
    expect(screen.getByText("Rival's turn")).toBeTruthy();
  });

  it('opens the locker panel with the quality tiers and the store items', () => {
    render(<Ttt3DLab tier="2d" panel />);
    expect(screen.getByRole('radiogroup', { name: 'Quality tier' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: '2d' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('Leap and Spin')).toBeTruthy();
    expect(screen.getByText('Roaring Lion')).toBeTruthy();
  });
});

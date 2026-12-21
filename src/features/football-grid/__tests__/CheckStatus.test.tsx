import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CheckStatus } from '../CheckStatus';

afterEach(() => { vi.useRealTimers(); });

it('announces only checks that outlast the card delay', () => {
  vi.useFakeTimers();
  const view = render(<CheckStatus message="Looking it up…" />);
  const region = screen.getByRole('status');
  act(() => { vi.advanceTimersByTime(349); });
  expect(region.textContent).toBe('');
  act(() => { vi.advanceTimersByTime(1); });
  expect(region.textContent).toBe('Looking it up…');
  view.unmount();
});

import { fireEvent, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { GridRoomOptions } from '../GridRoomOptions';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ t: (key: string) => key }) }));

it('hides answer choices and normalizes old rooms without resetting the other settings', () => {
  const onChange = vi.fn();
  const { container } = render(<GridRoomOptions canEdit onChange={onChange}
    options={{ answers: 'choice', rounds: 'bo5', turnSeconds: 20, difficulty: 'easy' }} />);
  expect(container.querySelector('[data-grid-option^="answers:"]')).toBeNull();
  fireEvent.click(container.querySelector('[data-grid-option="turnSeconds:60"]')!);
  expect(onChange).toHaveBeenCalledWith({ answers: 'type', rounds: 'bo5', turnSeconds: 60, difficulty: 'easy' });
});

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NumericPad } from '../NumericPad';

const renderPad = (onSubmit = vi.fn()) => {
  render(<NumericPad precision={0} unit="goals" locked={false} onSubmit={onSubmit} />);
  return onSubmit;
};

describe('NumericPad', () => {
  it('locks in a guess tapped on the pad when Enter is pressed', async () => {
    const user = userEvent.setup();
    const onSubmit = renderPad();
    await user.click(screen.getByRole('button', { name: '1' }));
    await user.click(screen.getByRole('button', { name: '6' }));
    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledWith(16);
  });

  it('locks in a guess typed on the keyboard', async () => {
    const user = userEvent.setup();
    const onSubmit = renderPad();
    await user.keyboard('742{Backspace}5{Enter}');
    expect(onSubmit).toHaveBeenCalledWith(745);
  });

  it('does not lock in an empty guess', async () => {
    const user = userEvent.setup();
    const onSubmit = renderPad();
    await user.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('writes a year without a separator, and any other number with one', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<NumericPad precision={0} unit="" locked={false} onSubmit={vi.fn()} />);
    await user.keyboard('1987');
    expect(screen.getByText('1987')).toBeInTheDocument();
    await user.keyboard('5');
    expect(screen.getByText('19,875')).toBeInTheDocument();
    await user.keyboard('{Backspace}');
    rerender(<NumericPad precision={0} unit="goals" locked={false} onSubmit={vi.fn()} />);
    expect(screen.getByText('1,987')).toBeInTheDocument();
  });

  it('ignores keys once the guess is locked', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<NumericPad precision={0} unit="goals" locked onSubmit={onSubmit} />);
    await user.keyboard('5{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('?')).toBeInTheDocument();
  });
});

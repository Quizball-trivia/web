import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StageLabel } from './StageLabel';

describe('fixed stage labels', () => {
  it('scales a wide surname as a whole on the Odd One Out podium', () => {
    const view = render(<StageLabel keepWords className="h-full">Dace</StageLabel>);
    const text = screen.getByText('Dace');
    Object.defineProperties(text.parentElement!, { clientWidth: { value: 200 }, clientHeight: { value: 120 } });
    Object.defineProperties(text, { offsetWidth: { value: 250 }, offsetHeight: { value: 90 } });
    view.rerender(<StageLabel keepWords className="h-full">Dace Thornwick</StageLabel>);
    expect(text.style.transform).toBe('scale(0.8)');
  });

  it('keeps the complete name when a label wraps and restores scale for a shorter name', () => {
    const view = render(<StageLabel className="h-full">Lionel Messi</StageLabel>);
    const text = screen.getByText('Lionel Messi');
    const frame = text.parentElement!;
    let height = 100;
    Object.defineProperty(frame, 'clientHeight', { value: 50 });
    Object.defineProperty(text, 'offsetHeight', { get: () => height });
    const name = 'عبد الرحمن بن محمد بن عبد الله';
    view.rerender(<StageLabel className="h-full">{name}</StageLabel>);
    expect(screen.getByText(name)).toBe(text);
    expect(text.dir).toBe('auto');
    expect(frame.title).toBe(name);
    expect(text.style.transform).toBe('scale(0.5)');
    height = 30;
    view.rerender(<StageLabel className="h-full">ميسي</StageLabel>);
    expect(text.style.transform).toBe('');
  });
});

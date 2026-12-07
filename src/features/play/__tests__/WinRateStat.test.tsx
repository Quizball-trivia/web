import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WinRateStat } from '../WinRateStat';

const highlights = (container: HTMLElement) => [...container.querySelectorAll('.text-brand-yellow')].map((el) => el.textContent);

describe('WinRateStat', () => {
  it('highlights the leading number of each half in every locale', () => {
    expect(highlights(render(<WinRateStat text="13% win rate · 104 ranked games" />).container)).toEqual(['13%', '104']);
    expect(highlights(render(<WinRateStat text="13% de victorias · 104 partidos clasificatorios" />).container)).toEqual(['13%', '104']);
    expect(highlights(render(<WinRateStat text="13% მოგება · 104 რეიტინგული თამაში" />).container)).toEqual(['13%', '104']);
    // Turkish writes the percent sign first.
    expect(highlights(render(<WinRateStat text="% 13 kazanma oranı · 104 sıralama maçı" />).container)).toEqual(['% 13', '104']);
  });

  it('renders text without numbers as it is, with or without a separator', () => {
    const plain = render(<WinRateStat text="No games yet" />).container;
    expect(plain.textContent).toBe('No games yet');
    expect(highlights(plain)).toHaveLength(0);
    const mixed = render(<WinRateStat text="New · 3 ranked games" />).container;
    expect(mixed.textContent).toBe('New · 3 ranked games');
    expect(highlights(mixed)).toEqual(['3']);
  });
});

import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RivalResultPop } from '../RivalResultPop';

const pop = () => document.querySelector('[data-zm-rival-pop]');
const wrong = { right: false, ms: 2340 };
const settle = () => act(async () => { await Promise.resolve(); });

describe("the other player's answer, over their player", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.insertAdjacentHTML('beforeend', '<div data-pitch-avatar="opponent"></div>');
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('pops once when it arrives, with its time, and not again for the same question', async () => {
    const { rerender } = render(<RivalResultPop result={null} questionKey={7} />);
    expect(pop()).toBeNull();
    rerender(<RivalResultPop result={wrong} questionKey={7} />);
    await settle();
    expect(pop()?.getAttribute('data-zm-rival-pop')).toBe('wrong');
    expect(pop()?.textContent).toContain('2.3');
    // The state that follows the signal says the same again.
    rerender(<RivalResultPop result={{ ...wrong }} questionKey={7} />);
    await settle();
    expect(document.querySelectorAll('[data-zm-rival-pop]')).toHaveLength(1);
  });

  it('stays quiet on a screen that opens on an answer already in', async () => {
    render(<RivalResultPop result={wrong} questionKey={7} />);
    await settle();
    expect(pop()).toBeNull();
  });

  it('pops again for the next question', async () => {
    const { rerender } = render(<RivalResultPop result={wrong} questionKey={7} />);
    rerender(<RivalResultPop result={null} questionKey={8} />);
    rerender(<RivalResultPop result={{ right: true, ms: 900 }} questionKey={8} />);
    await settle();
    expect(pop()?.getAttribute('data-zm-rival-pop')).toBe('right');
  });
});

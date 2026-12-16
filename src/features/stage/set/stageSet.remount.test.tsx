import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createStageCue } from '../stageCue';
import { SHOW_LAYOUT } from './show';

let paint: (() => void) | null = null;
vi.mock('next/dynamic', () => ({ default: () => function Scene({ onPainted }: { onPainted: () => void }) { paint = onPainted; return null; } }));
vi.mock('../stageTier', async (original) => ({ ...(await original<object>()), useCadenceReady: () => true, useStageTier: () => ({ tier: 'low', onSlow: () => undefined, stepped: 0 }) }));

describe('a game on a set', () => {
  it('keeps what the player typed while the scene was loading', async () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 390, height: 800, left: 0, top: 0 } as DOMRect);
    const { MatchStage } = await import('../MatchStage');
    const modes: string[] = [];
    const seat = { name: 'A', look: {}, items: { celebration: 'classic', ball: 'classic', tifo: null } } as never;
    render(<MatchStage seats={[seat, seat]} cue={createStageCue()} onMode={(m) => void modes.push(m)} set={{ layout: () => SHOW_LAYOUT, dock: 'side' }}><input aria-label="answer" /></MatchStage>);
    const input = screen.getByLabelText('answer') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Mod' } });
    act(() => paint?.());
    expect(modes.at(-1)).toBe('set');
    expect(screen.getByLabelText('answer')).toBe(input);
    expect(input.value).toBe('Mod');
  });
});

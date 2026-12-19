import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));
vi.mock('@/features/zone-match/zoneMatch3d.webgl', () => ({ useWebGL: () => false }));
vi.mock('@/lib/sounds/useGameSounds', () => ({ useGameSounds: () => ({ playSfx: () => {} }) }));
vi.mock('@/lib/preferences/userPreferences', () => ({ useUserPreferences: () => ({ soundEnabled: false }) }));
vi.mock('@/features/play-redesign/helplines/quizMatchItems', () => ({ useMyCosmetics: () => ({ ball: null }) }));
vi.mock('../components/AuctionSearchScene', () => ({ default: () => null }));

import { Auction2Search } from '../components/Auction2Search';

const table = ['a', 'b', 'c', 'd'].map((userId) => ({ userId, displayName: userId }));
const screenFor = (players: typeof table, key: string) => (
  <Auction2Search key={key} joined={players.length} total={4} players={players} selfUserId="a" selfDisplayName="a" />
);
/** The number on the board: how many managers have reached their spot. */
const onBoard = (root: HTMLElement) => root.querySelector('.bg-brand-blue\\/40')?.textContent;
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('walking in to the search room', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] });
  });
  afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('does not walk anyone in again when the full-table lineup takes over', () => {
    const { container, rerender, unmount } = render(screenFor(table, 'search'));
    expect(onBoard(container)).toBe('0');
    pass(2000);
    rerender(screenFor(table, 'lineup'));
    expect(onBoard(container)).toBe('4');
    unmount();
  });

  it('starts over for a new search', () => {
    const first = render(screenFor(table, 'search'));
    pass(2000);
    first.unmount();
    pass(6000);
    const { container } = render(screenFor(table.slice(0, 1), 'search'));
    expect(onBoard(container)).toBe('0');
  });
});

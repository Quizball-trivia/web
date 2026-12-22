// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('next/dynamic', () => ({ default: () => () => null }));
vi.mock('@/lib/sounds/useGameSounds', () => ({ useGameSounds: () => ({ playSfx: () => {} }) }));
vi.mock('@/lib/preferences/userPreferences', () => ({ useUserPreferences: () => ({ soundEnabled: false }) }));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ t: (key: string) => key, locale: 'en' }) }));
vi.mock('@/features/play-redesign/cosmetics/quizMatchItems', () => ({ useMyCosmetics: () => ({ ball: null }) }));

import { Auction2Search } from '../Auction2Search';

afterEach(() => { vi.useRealTimers(); });

it('the server draws the same waiting room for every visitor, whoever came before', () => {
  vi.useFakeTimers();
  const draw = () => renderToString(<Auction2Search joined={1} total={3} />);
  const first = draw();
  vi.advanceTimersByTime(60_000);
  expect(draw()).toBe(first);
});

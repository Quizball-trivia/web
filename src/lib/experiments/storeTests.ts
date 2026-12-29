import { useEffect, createContext, useContext } from 'react';
import { SEASON_3_ENABLED } from '@/lib/config';
import { nativeStore } from '@/features/store/nativeBilling';
import { trackStoreTestSeen } from '@/lib/analytics/game-events';

export type StoreTest = 'dress_up' | 'save_shirt' | 'store_news';
export type StoreTestGroup = 'control' | 'test';

/** Off: nobody is in the test, everybody gets the page without it. The two shirt tests are off (owner 12-29): only the news card is tried. */
export const RUNNING: Record<StoreTest, boolean> = { dress_up: false, save_shirt: false, store_news: true };

/** Half and half by account, the same on every device; being in one test says nothing about the other. */
export function storeTestGroup(test: StoreTest, userId: string): StoreTestGroup {
  let h = 0x811c9dc5;
  for (const c of `${test}:${userId}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  // FNV's low bit is only the parity of its input: mixed first, or two tests would split the players the same way.
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) % 2 === 0 ? 'control' : 'test';
}

/** Where the player met it: a test may show itself in two places, and each is counted. */
export type StoreTestPlace = 'play' | 'result';

/** Dev pages choose the group themselves. */
export const StoreTestContext = createContext<Partial<Record<StoreTest, StoreTestGroup>>>({});

const seen = new Set<string>();

/** The member's group, or null outside the test. Mount it where both groups would meet the change: that is what gets recorded, once `onScreen`. */
export function useStoreTest(test: StoreTest, userId: string | null | undefined, onScreen = true, place: StoreTestPlace = 'play'): StoreTestGroup | null {
  const forced = useContext(StoreTestContext)[test];
  const group = SEASON_3_ENABLED && !nativeStore && userId ? forced ?? (RUNNING[test] ? storeTestGroup(test, userId) : null) : null;
  useEffect(() => {
    // Once a day per open tab: the next visit to the page on another day counts as coming back.
    const key = `${test}:${place}:${userId}:${new Date().toDateString()}`;
    if (!group || !onScreen || seen.has(key)) return;
    seen.add(key);
    trackStoreTestSeen(test, group, place);
  }, [test, group, userId, onScreen, place]);
  return group;
}

'use client';

import { useEffect, useState } from 'react';

const LONG_DISCONNECT_MS = 3_000;
/** In a game a real drop has to show sooner than in a menu. */
export const GAME_DISCONNECT_NOTICE_MS = 1_500;

/**
 * True once the connection has been gone for a few seconds. For notices only: when the servers are updated, players
 * between games change servers in about a second, and nobody needs to hear of that.
 */
export function useLongDisconnect(connected: boolean, delayMs = LONG_DISCONNECT_MS): boolean {
  const [long, setLong] = useState(false);
  // While rendering, not in the effect: a second drop right after must start its wait anew.
  if (connected && long) setLong(false);
  useEffect(() => {
    if (connected) return;
    const timer = window.setTimeout(() => setLong(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [connected, delayMs]);
  return long && !connected;
}

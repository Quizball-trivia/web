'use client';

import { useEffect, useState } from 'react';

const LONG_DISCONNECT_MS = 3_000;

/**
 * True once the connection has been gone for a few seconds. For notices only: when the servers are updated, players
 * between games change servers in about a second, and nobody needs to hear of that.
 */
export function useLongDisconnect(connected: boolean, delayMs = LONG_DISCONNECT_MS): boolean {
  const [long, setLong] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLong(!connected), connected ? 0 : delayMs);
    return () => window.clearTimeout(timer);
  }, [connected, delayMs]);
  return long && !connected;
}

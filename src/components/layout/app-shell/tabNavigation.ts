'use client';

import { markStoreSource } from "@/lib/analytics/storeSource";
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import { isGuestAllowedPath } from '@/lib/routes/publicHub';

type Connection = { saveData?: boolean; effectiveType?: string };

const STEP_MS = 400;

/**
 * How many tabs may be loaded ahead by now: none until the page has loaded and gone quiet, then one more at a time, so
 * they never compete with the page itself. Always none on a data-saving or very slow connection.
 */
function useQuietSteps(enabled: boolean, steps: number): number {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!enabled || step >= steps) return;
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    if (connection?.saveData || connection?.effectiveType?.includes('2g')) return;
    let timer: number | undefined;
    let idle: number | undefined;
    const next = () => setStep(step + 1);
    const whenIdle = () => {
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(next, { timeout: 4_000 });
      else next();
    };
    const schedule = () => { timer = window.setTimeout(whenIdle, STEP_MS); };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      window.removeEventListener('load', schedule);
      window.clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
    };
  }, [enabled, step, steps]);
  return step;
}

/** Inside a tab's link: says when its navigation is over, arrived or given up for another one. */
export function TabSettled({ path, onSettled }: { path: string; onSettled: (path: string) => void }) {
  const { pending } = useLinkStatus();
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending) onSettled(path);
    wasPending.current = pending;
  }, [pending, path, onSettled]);
  return null;
}

/**
 * The main tabs: what their links load ahead, and `tapped`, the tab just chosen, which lights up at once instead of
 * when its page has arrived.
 */
export function useTabNavigation(isMember: boolean, tabCount: number) {
  const pathname = usePathname();
  const quietSteps = useQuietSteps(isMember, tabCount);
  const [tap, setTap] = useState<{ path: string; from: string | null } | null>(null);
  // Any arrival ends it, whichever page that is.
  if (tap && tap.from !== pathname) setTap(null);

  const settled = useCallback((path: string) => setTap((current) => (current?.path === path ? null : current)), []);
  const onNavigate = useCallback((path: string) => setTap({ path, from: pathname }), [pathname]);
  // Guests load nothing ahead until they reach for a tab, and never the pages behind the sign-in guard.
  const [reached, setReached] = useState<string | null>(null);
  const onIntent = isMember ? undefined : setReached;

  return {
    tapped: tap?.path ?? null,
    settled,
    linkProps: (path: string, href: string, index: number) => ({
      // Members: the route alone first, then the whole tab once its turn comes.
      prefetch: isMember ? (index < quietSteps ? true : undefined) : reached === href && isGuestAllowedPath(href),
      onNavigate: () => {
        if (path === "/store") markStoreSource("menu");
        onNavigate(path);
      },
      onPointerEnter: onIntent && (() => onIntent(href)),
      onTouchStart: onIntent && (() => onIntent(href)),
    }),
  };
}

"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useStoreTest } from "@/lib/experiments/storeTests";
import { useAuthStore } from "@/stores/auth.store";

/** No word from the server by then: the usual offer. */
const UNKNOWN_MS = 8_000;

const Card = dynamic(() => import("./SaveForShirtCard").then((m) => m.SaveForShirtCard), { ssr: false });

/** True for good once the element has been on screen: whoever never scrolled to it was not in the test. */
function useSeen(): [(element: HTMLElement | null) => void, boolean] {
  const [seen, setSeen] = useState(false);
  const watch = useRef<IntersectionObserver | null>(null);
  const ref = useCallback((element: HTMLElement | null) => {
    watch.current?.disconnect();
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    watch.current = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); watch.current?.disconnect(); } });
    watch.current.observe(element);
  }, []);
  return [ref, seen];
}

/** What a result screen shows instead of the shirt, at its own place: to the other half of the test, guests, and matches that pay nothing. */
export function WithoutShirt({ ranked, children }: { ranked: boolean | undefined; children: ReactNode }) {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const group = useStoreTest("save_shirt", ranked ? userId : undefined, false);
  const waiting = useWaiting(ranked === undefined);
  return (SEASON_3_ENABLED && userId && waiting) || group === "test" ? null : children;
}

/** Nothing yet while the server has not said whether the match is rated, for a while. */
function useWaiting(unknown: boolean): boolean {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!unknown) return;
    const timer = window.setTimeout(() => setLate(true), UNKNOWN_MS);
    return () => window.clearTimeout(timer);
  }, [unknown]);
  return unknown && !late;
}

/** On a result screen: the shirt the member saves for. The other half of the test, guests and matches that pay nothing get `otherwise`. */
export function SaveForShirt({ ranked, paying, className, otherwise = null }: {
  /** A rated match: only these are in the test. Undefined until the server has said so. */
  ranked: boolean | undefined;
  /** Its coins are still on their way. */
  paying: boolean;
  className?: string;
  otherwise?: ReactNode;
}) {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const [place, seen] = useSeen();
  const group = useStoreTest("save_shirt", ranked ? userId : undefined, seen);
  const waiting = useWaiting(ranked === undefined);
  // Neither of the two for a moment, rather than one that turns into the other.
  if (SEASON_3_ENABLED && userId && waiting) return null;
  return (
    <>
      {/* The same point of the screen in both halves. */}
      {group && <span ref={place} aria-hidden className="pointer-events-none absolute size-px" data-shirt-place />}
      {group === "test" && userId ? <Card key={userId} userId={userId} paying={paying} className={className} /> : otherwise}
    </>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useStoreTest, type StoreTestGroup } from "@/lib/experiments/storeTests";
import { useAuthStore } from "@/stores/auth.store";
import { useShirts } from "./useShirts";

/** No word from the server by then: the usual offer. */
const UNKNOWN_MS = 8_000;

const loadCard = () => import("./SaveForShirtCard").then((m) => m.SaveForShirtCard);
type Card = Awaited<ReturnType<typeof loadCard>>;

/** True for good once the element has been on screen: whoever never scrolled to it was not in the test. */
function useSeen(): [(element: HTMLElement | null) => void, boolean] {
  const [seen, setSeen] = useState(false);
  const watch = useRef<IntersectionObserver | null>(null);
  const ref = useCallback((element: HTMLElement | null) => {
    watch.current?.disconnect();
    // A browser that cannot say is left out, in both halves.
    if (!element || typeof IntersectionObserver === "undefined") return;
    watch.current = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { setSeen(true); watch.current?.disconnect(); } });
    watch.current.observe(element);
  }, []);
  return [ref, seen];
}

/** What a result screen shows instead of the shirt, at its own place: to the other half of the test, guests, and matches that pay nothing. */
export function WithoutShirt({ ranked, children }: { ranked: boolean | undefined; children: ReactNode }) {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const group = useStoreTest("save_shirt", ranked ? userId : undefined, false);
  const waiting = useWaiting(ranked === undefined);
  if (SEASON_3_ENABLED && userId && waiting) return null;
  return group ? <Instead group={group}>{children}</Instead> : children;
}

/** Both halves wait for the same thing; then only a member who has a shirt in its place goes without this. */
function Instead({ group, children }: { group: StoreTestGroup; children: ReactNode }) {
  const { Card, known } = useStrip();
  const waiting = useWaiting(!known);
  if (waiting) return null;
  return group === "test" && Card ? null : children;
}

/** The card, once there is something for it to show: its code, the shirts and the balance have come. Asked alike in both halves. */
function useStrip(): { Card: Card | null; /** Whatever the answer is, it is here. */ known: boolean } {
  const { shirts, coins } = useShirts(true);
  const [code, setCode] = useState<{ Card: Card | null } | null>(null);
  useEffect(() => {
    let left = false;
    loadCard().then((Card) => { if (!left) setCode({ Card }); }, () => { if (!left) setCode({ Card: null }); });
    return () => { left = true; };
  }, []);
  const known = code !== null && shirts !== null && coins !== undefined;
  return { known, Card: known && shirts.length > 0 ? code.Card : null };
}

/** Nothing yet while something is not known, for a while. */
function useWaiting(unknown: boolean): boolean {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!unknown) return;
    const timer = window.setTimeout(() => setLate(true), UNKNOWN_MS);
    return () => window.clearTimeout(timer);
  }, [unknown]);
  return unknown && !late;
}

interface Props {
  /** A rated match: only these are in the test. Undefined until the server has said so. */
  ranked: boolean | undefined;
  /** Its coins are still on their way. */
  paying: boolean;
  className?: string;
  otherwise?: ReactNode;
}

/** On a result screen: the shirt the member saves for. The other half of the test, guests and matches that pay nothing get `otherwise`. */
export function SaveForShirt({ ranked, paying, className, otherwise = null }: Props) {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const group = useStoreTest("save_shirt", ranked ? userId : undefined, false);
  const waiting = useWaiting(ranked === undefined);
  // Neither of the two for a moment, rather than one that turns into the other.
  if (SEASON_3_ENABLED && userId && waiting) return null;
  if (!group || !userId) return otherwise;
  // By account: what one has seen says nothing about the next one on this screen.
  return <InTest key={userId} userId={userId} paying={paying} className={className} otherwise={otherwise} />;
}

function InTest({ userId, paying, className, otherwise }: Omit<Props, "ranked"> & { userId: string }) {
  const [place, seen] = useSeen();
  const group = useStoreTest("save_shirt", userId, seen, "result");
  const strip = useStrip();
  const [Card, setCard] = useState<Card | null>(null);
  // For good: the last shirt being bought must not take its own window away.
  if (!Card && strip.Card) setCard(() => strip.Card);
  return (
    <>
      {/* The same point of the screen in both halves: the middle of the strip. Its parent must be a block, not a flex column. */}
      {Card && <span ref={place} aria-hidden className="pointer-events-none absolute mt-10 size-px" data-shirt-place />}
      {group === "test" ? Card && <Card userId={userId} paying={paying} seen={seen} className={className} /> : otherwise}
    </>
  );
}

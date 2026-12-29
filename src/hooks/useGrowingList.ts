import { useEffect, useRef, useState } from "react";

/** Rows drawn at first and added each time the end of the list comes near: a cheap phone never draws them all at once. */
const STEP = 40;

/**
 * How many of `total` rows to draw. `scroller` goes on the scrolling box, `end` on an empty element after the last row
 * (only while `more`). Another `key` (a new search) starts from the top again.
 */
export function useGrowingList(total: number, key: string) {
  const [shown, setShown] = useState({ key, count: STEP });
  const [end, setEnd] = useState<HTMLElement | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const count = shown.key === key ? shown.count : STEP;
  const more = count < total;

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [key]);
  useEffect(() => {
    if (!more || !end) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setShown({ key, count: count + STEP }); },
      { root: scroller.current, rootMargin: "600px" },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [more, end, count, key]);

  return { count, more, scroller, end: setEnd };
}

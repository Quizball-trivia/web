"use client";

import { useEffect, useRef, useState } from "react";
import { PublicGameArt } from "./PublicGameArt";

/**
 * Keep decorative, below-the-fold related artwork off the critical network path: its images are asked for only near the
 * viewport. The art's code and styles come with the page. Loaded as a separate chunk (as it was until 2026-12-25) its
 * stylesheet arrived in the same moment the page came alive on a wide screen, React failed on it ("Cannot read
 * properties of null (reading 'querySelector')") and the whole page stayed dead: no "Play now" for a guest.
 */
export function DeferredCardArt({ slug, sizes, className }: { slug: string; sizes: string; className?: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [nearViewport, setNearViewport] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => setNearViewport(true), 0);
      return () => window.clearTimeout(timer);
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setNearViewport(true);
        observer.disconnect();
      }
    }, { rootMargin: "200px" });
    if (container.current) observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} className="size-full">
      {nearViewport && <PublicGameArt slug={slug} sizes={sizes} className={className} />}
    </div>
  );
}

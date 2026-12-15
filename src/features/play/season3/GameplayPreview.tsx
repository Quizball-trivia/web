"use client";

import { useEffect, useRef, useState } from "react";
import { SnippetStage } from "@/features/play-redesign/v2/Snippets";

// Posters and clips use the same 4:3 layout as the card. Keep the whole frame visible.
const recordings = new Set([
  "auction",
  "buscaminas",
  "conexiones-futboleras",
  "daily-cardDetective",
  "daily-careerPath",
  "daily-countdown",
  "daily-moneyDrop",
  "daily-passChain",
  "daily-statSniper",
  "dato-falso-futbolero",
  "football-chess",
  "football-codenames",
  "football-darts-501",
  "football-draft",
  "football-horserace",
  "football-treble",
  "lab-missing-xi",
  "match",
  "mini-football-grid",
  "mini-guess-the-goal",
  "minuto",
  "name-chain",
  "pistas",
  "shared-player",
  "sky-shot",
  "tenable",
]);

export function GameplayPreview({ slug, glow }: { slug: string; glow: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const path = `/assets/play-previews/v5/${slug}`;

  useEffect(() => {
    const video = ref.current;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!video || connection?.saveData || !window.IntersectionObserver) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: number | undefined;
    function syncPlayback() {
      if (!video) return;
      window.clearTimeout(timer);
      if (!visible || document.hidden || motion.matches) {
        video.pause();
        return;
      }
      // Moving down the list can briefly select several games in succession.
      timer = window.setTimeout(() => {
        if (!video.src) video.src = path + ".mp4";
        video.muted = true;
        void video.play().catch(() => {
          // Some browsers block autoplay even when muted. Keep the poster.
        });
      }, 150);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(video);
    document.addEventListener("visibilitychange", syncPlayback);
    motion.addEventListener("change", syncPlayback);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      motion.removeEventListener("change", syncPlayback);
      video.pause();
    };
  }, [path, failed]);

  if (failed || !recordings.has(slug)) {
    return <SnippetStage slug={slug} glow={glow} frame="still" />;
  }
  return (
    <video
      key={path}
      ref={ref}
      width={800}
      height={600}
      className="absolute inset-0 size-full"
      style={{ objectFit: "contain" }}
      aria-hidden="true"
      muted
      playsInline
      loop
      disablePictureInPicture
      preload="none"
      poster={path + ".webp"}
      onError={() => setFailed(true)}
    />
  );
}

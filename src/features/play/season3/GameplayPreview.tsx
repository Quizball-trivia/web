"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import updatedPreviews from "./previewVersions.json";

const SnippetStage = dynamic(() => import("@/features/play-redesign/v2/Snippets").then(m => m.SnippetStage));
const ExtraPreview = dynamic(() => import("./gamePage/ExtraPreview"));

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
  "ultimo",
]);

// Re-recorded in the 3D match stage; the rest still play their v5 clip.
const v6 = new Set(updatedPreviews);

// A clip that changed after release needs a new file name: posters are cached for a year under the old one.
const clipNames: Record<string, string> = { "football-codenames": "football-codenames-wordboard", pistas: "pistas-who-am-i" };

const aliases: Record<string, string> = {
  "dato-falso": "dato-falso-futbolero",
  "daily-missingXi": "lab-missing-xi",
  "guess-the-goal": "mini-guess-the-goal",
};

export function GameDetailPreview({ slug }: { slug: string }) {
  const game = aliases[slug] ?? slug;
  return (
    <div data-game-preview={game} className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-play-ink">
      <GameplayPreview key={game} slug={game} glow="#1645ff" detail />
    </div>
  );
}

export function GameplayPreview({ slug, glow, detail = false }: { slug: string; glow: string; detail?: boolean }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const clip = clipNames[slug] ?? slug;
  const path = `/assets/play-previews/${v6.has(clip) ? "v6" : "v5"}/${clip}`;

  useEffect(() => {
    const video = ref.current;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!video) return;
    if (detail && !video.src) video.src = path + ".mp4";
    if (connection?.saveData || !window.IntersectionObserver) {
      if (detail) video.controls = true;
      return;
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: number | undefined;
    function syncPlayback() {
      if (!video) return;
      window.clearTimeout(timer);
      if (detail && motion.matches) video.controls = true;
      if (!visible || document.hidden || motion.matches) {
        video.pause();
        return;
      }
      // Moving down the list can briefly select several games in succession.
      const play = () => {
        if (!video.src) video.src = path + ".mp4";
        video.muted = true;
        void video.play().catch(() => {
          // Let the viewer start playback if the WebView blocks autoplay.
          if (detail && ref.current === video && visible && !document.hidden) video.controls = true;
        });
      };
      if (detail) play();
      else timer = window.setTimeout(play, 150);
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
  }, [path, failed, detail]);

  if (detail && !recordings.has(slug)) return <ExtraPreview slug={slug} />;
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
      controls={detail && process.env.NEXT_PUBLIC_NATIVE_APP !== "1"}
      aria-hidden={detail ? undefined : true}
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

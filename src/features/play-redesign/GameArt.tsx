import Image from "next/image";

import { cn } from "@/lib/utils";

// New transparent game art (2026-11-17). Fixture slug → file in public/assets/play-redesign/art.
const ART_FILE: Record<string, string> = {
  match: "quiz-match",
  "football-draft": "football-draft",
  "mini-football-grid": "mini-football-grid",
  auction: "auction",
  "football-codenames": "football-codenames",
  "shared-player": "shared-player",
  pistas: "pistas",
  "daily-careerPath": "career-path",
  "daily-cardDetective": "card-detective",
  "lab-missing-xi": "missing-xi",
  "daily-passChain": "pass-chain",
  "mini-guess-the-goal": "guess-the-goal",
  "conexiones-futboleras": "conexiones-futboleras",
  tenable: "tenable",
  "name-chain": "name-chain",
  buscaminas: "buscaminas",
  "football-darts-501": "football-darts-501",
  minuto: "minuto",
  "daily-statSniper": "closest-wins",
  "daily-moneyDrop": "money-drop",
  "football-horserace": "football-horserace",
  "dato-falso-futbolero": "dato-falso",
  "daily-countdown": "countdown",
  "daily-trueFalse": "true-or-false",
  "mini-final-third": "final-third",
  "mini-squad-spin": "squad-spin",
  "football-treble": "football-treble",
  "football-chess": "football-chess",
  ultimo: "ultimo",
};

// Games with no new art yet keep their current card icon.
const ART_PATH: Record<string, string> = {
  friendly: "/assets/friendly_match-icon.webp",
};

export function artSrc(slug: string) {
  const file = ART_FILE[slug];
  return file ? `/assets/play-redesign/art/${file}.webp` : (ART_PATH[slug] ?? null);
}

/** Transparent illustration, always contained (never cropped). */
export function GameArt({ slug, className, sizes = "160px", priority = false }: { slug: string; className?: string; sizes?: string; priority?: boolean }) {
  const src = artSrc(slug);
  return (
    <span className={cn("relative block", className)}>
      {src && <Image src={src} alt="" fill sizes={sizes} preload={priority} fetchPriority={priority ? "high" : undefined} className="object-contain" draggable={false} />}
    </span>
  );
}

"use client";

import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { SnippetStage } from "@/features/play-redesign/v2/LazySnippetStage";
import { hasSnippet } from "@/features/play-redesign/v2/snippetSlugs";
import { cn } from "@/lib/utils";
import { KIND_COLOR, kindOf } from "./gameKinds";

const STAGE_ASPECT = 320 / 200;

/** Where a small square tile looks into a game's 320×200 snapshot: the focal point (0–1 across and down) and extra zoom. */
interface Focus {
  x: number;
  y: number;
  zoom: number;
}

const CENTRE: Focus = { x: 0.5, y: 0.5, zoom: 1 };

/** Tile crops picked by eye so each game still reads at 20–72px: the part of its screen that says which game it is. */
const TILE_FOCUS: Record<string, Focus> = {
  match: { x: 0.5, y: 0.55, zoom: 1.15 },
  "football-draft": { x: 0.3, y: 0.55, zoom: 1.2 },
  "mini-football-grid": { x: 0.2, y: 0.55, zoom: 1.2 },
  auction: { x: 0.12, y: 0.45, zoom: 1.25 },
  "football-codenames": { x: 0.5, y: 0.55, zoom: 1.1 },
  "shared-player": { x: 0.5, y: 0.5, zoom: 1.1 },
  pistas: { x: 0.35, y: 0.3, zoom: 1.2 },
  "daily-careerPath": { x: 0.5, y: 0.5, zoom: 1.1 },
  "daily-cardDetective": { x: 0.3, y: 0.5, zoom: 1.15 },
  "lab-missing-xi": { x: 0.5, y: 0.6, zoom: 1.1 },
  "daily-passChain": { x: 0.5, y: 0.5, zoom: 1.1 },
  "mini-guess-the-goal": { x: 0.5, y: 0.55, zoom: 1.1 },
  "conexiones-futboleras": { x: 0.5, y: 0.6, zoom: 1.1 },
  tenable: { x: 0.5, y: 0.5, zoom: 1.1 },
  "name-chain": { x: 0.5, y: 0.5, zoom: 1.1 },
  buscaminas: { x: 0.5, y: 0.6, zoom: 1.1 },
  "football-darts-501": { x: 0.3, y: 0.5, zoom: 1.15 },
  minuto: { x: 0.5, y: 0.5, zoom: 1.1 },
  "daily-statSniper": { x: 0.5, y: 0.5, zoom: 1.1 },
  "daily-moneyDrop": { x: 0.5, y: 0.5, zoom: 1.1 },
  "football-horserace": { x: 0.5, y: 0.5, zoom: 1.1 },
  "dato-falso-futbolero": { x: 0.5, y: 0.5, zoom: 1.1 },
  "daily-countdown": { x: 0.5, y: 0.5, zoom: 1.1 },
  "daily-trueFalse": { x: 0.5, y: 0.5, zoom: 1.1 },
  "mini-final-third": { x: 0.5, y: 0.5, zoom: 1.1 },
  "mini-squad-spin": { x: 0.5, y: 0.5, zoom: 1.1 },
  "football-treble": { x: 0.25, y: 0.5, zoom: 1.15 },
  "football-chess": { x: 0.5, y: 0.5, zoom: 1.1 },
  ultimo: { x: 0.5, y: 0.55, zoom: 1.1 },
};

/**
 * A game's picture as the Play page shows it (Season 3): a still of its gameplay snapshot, cropped to fill the box.
 * `aspect` is the box's width / height; square tiles look at the game's focal point, wider boxes show the frame
 * centred. Games without a snapshot keep their art.
 */
export function GameSnapshot({ slug, aspect, className, artClassName, sizes }: { slug: string; aspect: number; className?: string; artClassName?: string; sizes?: string }) {
  if (!hasSnippet(slug)) {
    return (
      <div className={cn("relative overflow-hidden", className)} style={{ aspectRatio: `${aspect}` }}>
        <ArtPanel slug={slug} className="absolute inset-0 size-full" artClassName={artClassName ?? "size-[78%]"} sizes={sizes} />
      </div>
    );
  }
  const focus = aspect <= 1.2 ? TILE_FOCUS[slug] ?? CENTRE : CENTRE;
  const fill = focus.zoom * Math.max(1, STAGE_ASPECT / aspect);
  const height = (fill * aspect) / STAGE_ASPECT;
  return (
    <div aria-hidden className={cn("relative overflow-hidden bg-surface-page", className)} style={{ aspectRatio: `${aspect}` }} data-game-snapshot={slug}>
      <div inert className="pointer-events-none absolute" style={{ width: `${fill * 100}%`, left: `${-(fill - 1) * focus.x * 100}%`, top: `${-(height - 1) * focus.y * 100}%` }}>
        <SnippetStage slug={slug} glow={KIND_COLOR[kindOf(slug)]} frame="still" />
      </div>
    </div>
  );
}

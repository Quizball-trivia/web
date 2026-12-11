import { DemoModeArt } from "@/features/demos/DemoModeArt";
import { artSrc } from "@/features/play-redesign/GameArt";
import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { SEASON_3_ENABLED } from "@/lib/config";

/** Public art slugs (game-pages.ts) whose Play page art is keyed by another slug. */
const PLAY_SLUG: Record<string, string> = { "dato-falso": "dato-falso-futbolero", "daily-missingXi": "lab-missing-xi" };

/** The Play page slug whose Season 3 art this public game shows, or null (flag off, or no new art yet). */
export function season3ArtSlug(artSlug: string): string | null {
  if (!SEASON_3_ENABLED) return null;
  const slug = PLAY_SLUG[artSlug] ?? artSlug;
  return artSrc(slug) ? slug : null;
}

export interface PanelLook {
  className?: string;
  artClassName?: string;
  sizes: string;
}

/**
 * A game card (related games, daily collection): the Play card's panel, its icon zooming on hover. The icon sits low so
 * the top-left access badge never covers it on a narrow card.
 */
const CARD_PANEL: PanelLook = { className: "size-full", artClassName: "mb-[4%] mt-auto size-[56%] transition-transform duration-300 group-hover:scale-[1.06] md:size-[68%]", sizes: "(min-width: 768px) 160px, 112px" };

/**
 * A public game's artwork: with Season 3, the Play page's art panel (the game's colour, pattern and icon); otherwise,
 * or for a game without new art, the old banner.
 */
export function PublicGameArt({ slug, sizes, className, priority, panel = CARD_PANEL }: { slug: string; sizes: string; className?: string; priority?: boolean; panel?: PanelLook }) {
  const playSlug = season3ArtSlug(slug);
  if (playSlug) {
    return <ArtPanel slug={playSlug} className={panel.className} artClassName={panel.artClassName} sizes={panel.sizes} priority={priority} />;
  }
  return <DemoModeArt slug={slug} sizes={sizes} className={className} priority={priority} />;
}

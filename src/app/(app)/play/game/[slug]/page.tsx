import { notFound } from "next/navigation";

import { Season3GamePage } from "@/features/play/season3/gamePage/GamePage";
import { GAME_PAGE_LAYOUTS, type GamePageLayout } from "@/features/play/season3/gamePage/gameActions";
import { SEASON_3_ENABLED } from "@/lib/config";

/** Season 3: a game's own page (Play card → this page instead of a dialog). `?layout=` picks a prototype layout. */
export default async function PlayGamePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ layout?: string }> }) {
  if (!SEASON_3_ENABLED) notFound();
  const [{ slug }, { layout }] = await Promise.all([params, searchParams]);
  const chosen = GAME_PAGE_LAYOUTS.includes(layout as GamePageLayout) ? (layout as GamePageLayout) : undefined;
  return <Season3GamePage slug={decodeURIComponent(slug)} layout={chosen} />;
}

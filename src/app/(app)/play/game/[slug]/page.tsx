import { notFound } from "next/navigation";

import { Season3GamePage } from "@/features/play/season3/gamePage/GamePage";
import { FOOTBALL_CHESS_ENABLED, SEASON_3_ENABLED } from "@/lib/config";

/** Season 3: a game's own page (Play card → this page instead of a dialog). */
export default async function PlayGamePage({ params }: { params: Promise<{ slug: string }> }) {
  if (!SEASON_3_ENABLED) notFound();
  const slug = decodeURIComponent((await params).slug);
  if (slug === "football-chess" && !FOOTBALL_CHESS_ENABLED) notFound();
  return <Season3GamePage slug={slug} />;
}

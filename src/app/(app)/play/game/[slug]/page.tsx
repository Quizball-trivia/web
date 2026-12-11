import { notFound } from "next/navigation";

import { Season3GamePage } from "@/features/play/season3/gamePage/GamePage";
import { SEASON_3_ENABLED } from "@/lib/config";

/** Season 3: a game's own page (Play card → this page instead of a dialog). */
export default async function PlayGamePage({ params }: { params: Promise<{ slug: string }> }) {
  if (!SEASON_3_ENABLED) notFound();
  const { slug } = await params;
  return <Season3GamePage slug={decodeURIComponent(slug)} />;
}

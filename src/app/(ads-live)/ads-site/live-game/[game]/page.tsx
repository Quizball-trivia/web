import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveGame } from "@/features/ads-site/live/LiveGame";
import { isLiveGame } from "@/features/ads-site/live/liveProtocol";

export const metadata: Metadata = { title: "QuizBall", robots: { index: false, follow: false } };

/** One game playing itself with an advertiser's brand on the boards; the Ads home page shows it in a frame. */
export default async function LiveGamePage({ params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  if (!isLiveGame(game)) notFound();
  return <LiveGame id={game} />;
}

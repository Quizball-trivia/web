import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SEASON_3_ENABLED } from "@/lib/config";
import { FootballChessGame } from "@/features/football-chess/FootballChessGame";

export const metadata: Metadata = { title: "Football Chess · Quizball", robots: { index: false, follow: false } };

/** Football Chess against the computer. Season 3 only. */
export default function FootballChessPage() {
  if (!SEASON_3_ENABLED) notFound();
  return <FootballChessGame />;
}

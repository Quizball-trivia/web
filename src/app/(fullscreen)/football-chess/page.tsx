import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FOOTBALL_CHESS_ENABLED } from "@/lib/config";
import { FootballChessGame } from "@/features/football-chess/FootballChessGame";

export const metadata: Metadata = {
  ...(FOOTBALL_CHESS_ENABLED ? { title: "Football Chess · Quizball" } : {}),
  robots: { index: false, follow: false },
};

/** Football Chess against the computer. Off unless NEXT_PUBLIC_S3_FOOTBALL_CHESS=1. */
export default function FootballChessPage() {
  if (!FOOTBALL_CHESS_ENABLED) notFound();
  return <FootballChessGame />;
}

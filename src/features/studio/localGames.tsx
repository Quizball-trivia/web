"use client";

import { useState } from "react";
import { FootballChessGame } from "@/features/football-chess/FootballChessGame";
import { staticSource } from "@/features/football-chess/questions";
import type { GameLength } from "@/features/football-board/board.rules";
import { BoardIntro } from "@/features/football-board/parts/BoardIntro";
import { LocalGame } from "@/features/football-board/TrebleLocalPage";
import { INVENTED_CHESS_QUESTIONS } from "@/features/playground/fixtures/football-chess";
import { inventedBoardPack } from "@/features/playground/fixtures/football-board";

const CHESS = staticSource(INVENTED_CHESS_QUESTIONS);
/** Football Chess against the computer, on invented questions. */
export function ChessVsBot() {
  return <FootballChessGame source={CHESS} />;
}

const BOARD = inventedBoardPack();
/** Football Treble against three computer players, on the invented board: pick the length, then play. */
export function TrebleVsBots({ locale }: { locale: string }) {
  const [game, setGame] = useState(0);
  const [started, setStarted] = useState(false);
  const [length, setLength] = useState<GameLength>("normal");
  const [extras, setExtras] = useState(false);
  if (!started) return <BoardIntro locale={locale} seats={4} party length={length} onLength={setLength} extras={extras} onExtras={setExtras} onStart={() => setStarted(true)} onBack={() => undefined} />;
  return <LocalGame key={game} pack={BOARD} length={length} extras={extras} locale={locale} onPlayAgain={() => setGame((g) => g + 1)} onLeave={() => setStarted(false)} />;
}

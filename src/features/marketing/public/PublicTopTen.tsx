"use client";

import { useEffect, useState } from "react";
import { LeaderboardTable } from "@/features/leaderboard/components/LeaderboardTable";
import type { LeaderboardEntry } from "@/lib/domain/leaderboard";
import { toLeaderboardEntry } from "@/lib/mappers/leaderboard.mapper";
import { getAuctionLeaderboard, getLeaderboard, getTicTacToeLeaderboard } from "@/lib/repositories/leaderboard.repo";

type Board = "ranked" | "grid" | "auction";
const TITLE: Record<string, Record<Board, string>> = {
  en: { ranked: "Top 10 — Ranked", grid: "Top 10 — Tic Tac Toe", auction: "Top 10 — Auction" },
  ka: { ranked: "ტოპ 10 — რეიტინგული", grid: "ტოპ 10 — იქს-ნული", auction: "ტოპ 10 — აუქციონი" },
  es: { ranked: "Top 10 — ¿Quién sabe más de fútbol?", grid: "Top 10 — Tic Tac Toe futbolero", auction: "Top 10 — Subasta futbolera" },
  tr: { ranked: "İlk 10 — 1v1 Futbol Bilgi Yarışması", grid: "İlk 10 — Futbol XOX", auction: "İlk 10 — Açık Artırma" },
  ru: { ranked: "Топ-10 — Рейтинговый", grid: "Топ-10 — Футбольные крестики-нолики", auction: "Топ-10 — Аукцион" },
  pt: { ranked: "Top 10 — Ranqueado", grid: "Top 10 — Jogo da Velha do Futebol", auction: "Top 10 — Leilão" },
  de: { ranked: "Top 10 — Ranked", grid: "Top 10 — Fußball Tic Tac Toe", auction: "Top 10 — Fußball-Auktion" },
  id: { ranked: "10 Teratas — Peringkat", grid: "10 Teratas — Tic-Tac-Toe Sepak Bola", auction: "10 Teratas — Lelang Pemain" },
  ar: { ranked: "أفضل 10 — المصنفون", grid: "أفضل 10 — إكس-أو", auction: "أفضل 10 — المزاد" },
  it: { ranked: "Top 10 — Classificate", grid: "Top 10 — Tris di calcio", auction: "Top 10 — Asta" },
  fr: { ranked: "Top 10 — Duel classé", grid: "Top 10 — Morpion foot", auction: "Top 10 — Enchères foot" },
  el: { ranked: "Top 10 — Αγώνας κατάταξης", grid: "Top 10 — Ποδοσφαιρική τρίλιζα", auction: "Top 10 — Δημοπρασία ποδοσφαιριστών" },
};

/** The same rows the leaderboard tab shows, ten of them, read from the public board endpoints. */
export function PublicTopTen({ board, locale }: { board: Board; locale: string }) {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    const load = board === "ranked" ? getLeaderboard("global", 10, 0) : board === "auction" ? getAuctionLeaderboard("global", 10, 0) : getTicTacToeLeaderboard("global", 10, 0);
    load.then(({ data }) => { if (!cancelled) setEntries(data.slice(0, 10).map((e) => toLeaderboardEntry(e))); }).catch(() => { if (!cancelled) setEntries(null); });
    return () => { cancelled = true; };
  }, [board]);
  if (entries === null) return null;
  return (
    <section aria-label={TITLE[locale]?.[board] ?? TITLE.en[board]} className="mt-6">
      <h2 className="mb-3 text-lg font-bold uppercase">{TITLE[locale]?.[board] ?? TITLE.en[board]}</h2>
      {/* Ranked keeps its board as-is; the Tic Tac Toe / Auction pages use the compact rows (narrow column, nothing clipped). */}
      {entries === undefined ? <div className="h-64 animate-pulse rounded-2xl bg-white/5" /> : <LeaderboardTable entries={entries} compact={board !== "ranked"} />}
    </section>
  );
}

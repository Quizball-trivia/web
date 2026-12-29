"use client";

import { useSyncExternalStore } from "react";
import type { Locale } from "@/lib/i18n/locale-config";
import { BuscaminasLeaderboard as Buscaminas } from "@/features/buscaminas/BuscaminasLeaderboard";
import { PistasLeaderboard as Pistas } from "@/features/pistas/PistasLeaderboard";
import { UltimoLeaderboard as Ultimo } from "@/features/ultimo/UltimoLeaderboard";
import { MinutoLeaderboard as Minuto } from "@/features/minuto/MinutoLeaderboard";
import { PublicTopTen as TopTen } from "./PublicTopTen";
import { StatSniperPageBoard as StatSniper } from "./StatSniperPageBoard";

function Placeholder() {
  return <div className="h-64 animate-pulse rounded-2xl bg-white/5" aria-hidden />;
}

const never = () => () => {};

export type PageBoardMode = "ranked" | "grid" | "auction" | "buscaminas" | "pistas" | "ultimo" | "minuto" | "statSniper";

/** `title` / `compact` override the Top 10 heading and row style (the Season 3 Quiz Match page reads the ranked board). */
export function PublicPageBoard({ modeId, locale, playPath, className, title, compact }: { modeId: PageBoardMode; locale: Locale; playPath: string; className?: string; title?: string; compact?: boolean }) {
  // The boards come with the page, and are shown in the browser only (they read live data). They were lazy chunks until
  // 2026-12-25: a board's chunk brings a stylesheet, it arrived while the page was coming alive, React failed on it
  // ("Cannot read properties of null (reading 'querySelector')") and the whole page stayed dead for a first-time
  // visitor: no "Play now".
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  if (!inBrowser) return <Placeholder />;
  if (modeId === "ranked" || modeId === "grid" || modeId === "auction") return <TopTen board={modeId} locale={locale} title={title} compact={compact} />;
  if (modeId === "buscaminas") return <Buscaminas locale={locale} className={className} />;
  if (modeId === "pistas") return <Pistas locale={locale} className={className} />;
  if (modeId === "ultimo") return <Ultimo locale={locale} className={className} />;
  if (modeId === "minuto") return <Minuto locale={locale} className={className} />;
  return <StatSniper modeId={modeId} locale={locale} playPath={playPath} className={className} />;
}

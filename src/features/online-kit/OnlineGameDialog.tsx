"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/contexts/LocaleContext";
import { findDemoMode, modeText } from "@/features/demos/demoModes";
import { useGameTexts } from "@/features/demos/useGameTexts";
import { useTierLabel } from "@/hooks/useTierLabel";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { API_BASE_URL } from "@/lib/config";
import { cn } from "@/lib/utils";
import { STORAGE_KEYS, storage } from "@/utils/storage";
import { getTierVisual } from "@/utils/tierVisuals";
import { onlineGameBySlug, onlineQueuePath, type OnlineGameEntry } from "./onlineGames";
import { useOpenOnlineSlugs } from "./useOpenOnlineGames";
import { lazyModal } from "@/components/shared/lazyModal";

const GameDialog = lazyModal(() => import("@/features/play/season3/GameDialog").then((m) => m.GameDialog));

/** The caller's standing in one game, as GET /api/v1/rank/games/:game/me answers. */
export interface GameStanding {
  placed: boolean;
  placement: { played: number; needed: number };
  rp?: number;
  tier?: string;
  rank?: number | null;
  bands: Array<{ tier: string; minRp: number }>;
}

export async function fetchStanding(gameId: string): Promise<GameStanding | null> {
  const token = await getSupabaseAccessToken();
  if (!token) return null;
  const res = await fetch(`${API_BASE_URL}/api/v1/rank/games/${gameId}/me`, { headers: { Authorization: `Bearer ${token}` }, credentials: "include" });
  return res.ok ? ((await res.json()) as GameStanding | null) : null;
}

/** Your rank in this game: placement left, or tier, RP, the way to the next tier and your place in the world. */
function GameRankStrip({ game }: { game: OnlineGameEntry }) {
  const { t } = useLocale();
  const tierLabel = useTierLabel();
  const isGuest = useIsGuest();
  const [standing, setStanding] = useState<GameStanding | null | undefined>(undefined);
  useEffect(() => {
    if (isGuest) return;
    let alive = true;
    void fetchStanding(game.id).then((value) => { if (alive) setStanding(value); }, () => { if (alive) setStanding(null); });
    return () => { alive = false; };
  }, [game.id, isGuest]);
  const box = "rounded-[12px] bg-white/[0.06] px-3 py-2.5";
  if (isGuest) return <div className={cn(box, "font-poppins text-[12px] font-semibold text-white/70")}>{t("playSeason3.dialog.guest")}</div>;
  if (standing === undefined) return <div className={cn(box, "h-[62px] animate-pulse")} aria-hidden />;
  if (!standing || !standing.placed || standing.rp === undefined || !standing.tier) {
    const left = Math.max(1, (standing?.placement.needed ?? 3) - (standing?.placement.played ?? 0));
    return <div className={cn(box, "font-poppins text-[12px] font-semibold text-white/70")} data-game-dialog-rank="placement">{t("playSeason3.dialog.placement", { n: String(left) })}</div>;
  }
  const index = standing.bands.reduce((at, band, i) => (standing.rp! >= band.minRp ? i : at), 0);
  const from = standing.bands[index]?.minRp ?? 0;
  const next = standing.bands[index + 1] ?? null;
  const progress = next ? Math.min(100, Math.max(0, ((standing.rp - from) / (next.minRp - from)) * 100)) : 100;
  const { Icon, color } = getTierVisual(standing.tier);
  return (
    <div className={box} data-game-dialog-rank="placed">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-poppins text-[12px] font-bold uppercase text-white">
          <Icon weight="fill" className={cn("size-4", color)} />{tierLabel(standing.tier)}
        </span>
        {standing.rank != null && <span className="font-poppins text-[11px] font-black tabular-nums text-white/80">{t("playSeason3.dialog.world", { rank: standing.rank.toLocaleString() })}</span>}
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-yellow" style={{ width: `${progress}%` }} /></div>
      <div className="mt-1 flex justify-between gap-2 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55">
        <span className="tabular-nums">{standing.rp.toLocaleString()} {t("leaderboard.colRP")}</span>
        <span>{next ? t("playSeason3.dialog.rpToNext", { rp: (next.minRp - standing.rp).toLocaleString(), tier: tierLabel(next.tier) }) : t("playSeason3.dialog.topTier")}</span>
      </div>
    </div>
  );
}

/**
 * The Play page's dialog for every online game (the same card as Quiz Match's): your rank in that game, Find opponent,
 * Play a friend, How to play, Table. `slugs` are the games whose ranked queue is open now (empty with the flag off or
 * a backend that lists none): only those cards open it.
 */
export function useOnlineGameDialog(): { slugs: ReadonlySet<string>; open: (slug: string) => void; dialog: ReactNode } {
  const router = useRouter();
  const { locale } = useLocale();
  const texts = useGameTexts();
  const slugs = useOpenOnlineSlugs();
  const [slug, setSlug] = useState<string | null>(null);
  const game = slug && slugs.has(slug) ? onlineGameBySlug(slug) : null;
  const mode = game ? findDemoMode(game.slug) : undefined;
  const go = useCallback((path: string) => {
    setSlug(null);
    // App routes read the stored language: keep the game in the language the player is reading.
    storage.set(STORAGE_KEYS.LOCALE, locale);
    router.push(path);
  }, [locale, router]);
  const dialog = game && mode ? (
    <GameDialog
      isOpen
      onOpenChange={(open) => { if (!open) setSlug(null); }}
      slug={game.slug}
      {...modeText(mode, texts)}
      rankStrip={<GameRankStrip game={game} />}
      onFindOpponent={() => go(onlineQueuePath(game))}
      onPlayFriend={() => go(`/friend/room/new?room=${game.id}`)}
      onHowToPlay={() => go(game.home)}
      onTable={() => go(`/leaderboard?game=${game.slug}`)}
    />
  ) : null;
  return { slugs, open: setSlug, dialog };
}

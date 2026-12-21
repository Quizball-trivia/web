"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { SEASON_3_ENABLED } from "@/lib/config";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { AvatarDisplay } from "@/components/AvatarDisplay";
import { getStatSniperLeaderboard } from "@/lib/repositories/dailyChallenges.repo";
import type { StatSniperLeaderboard as Board } from "@/lib/domain/dailyChallenge";
import type { AvatarCustomization } from "@/types/game";

const poppins = { fontFamily: "'Poppins', sans-serif" } as const;

const STALE_AFTER_MS = 5 * 60_000;

/** Today's most accurate Stat Sniper players — the main leaderboard's table styling
 *  (green frame, big rank, uppercase names, own row in green) with only rank / player / accuracy. */
export function StatSniperLeaderboard({ refreshKey = 0, fetcher = getStatSniperLeaderboard, pollMs = 15_000, className }: { refreshKey?: number; /** Guest play reads the public board. */ fetcher?: () => Promise<Board>; /** The public board is cached server-side; it refreshes less often. */ pollMs?: number; className?: string }) {
  const { t } = useLocale();
  const { player } = usePlayer();
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  const lastLoadedAt = useRef(0);

  // Refetch on demand (a saved result) and every `pollMs` while visible, so the table moves live.
  useEffect(() => {
    let cancelled = false;
    const load = () => fetcher().then((b) => {
      if (cancelled) return;
      setBoard(b);
      setFailed(false);
      lastLoadedAt.current = Date.now();
    }).catch(() => {
      if (cancelled) return;
      setFailed(true);
      // A failed refresh keeps recent rows, but a board unconfirmed for STALE_AFTER_MS (it may be yesterday's) is
      // dropped. Elapsed time, not dates: the device clock may disagree with the server's day.
      if (Date.now() - lastLoadedAt.current > STALE_AFTER_MS) setBoard(null);
    });
    void load();
    const id = window.setInterval(() => void load(), pollMs);
    return () => { cancelled = true; window.clearInterval(id); };
  }, [refreshKey, fetcher, pollMs]);

  return (
    <aside className={cn("w-full", className)}>
      <h3 className="mb-2 text-center font-fun text-[13px] font-black uppercase tracking-[0.12em] text-white md:text-left" style={poppins}>
        {board?.challengeDay === "sample" ? t("statSniper.sampleBoard") : t("statSniper.leaderboard")}
      </h3>
      <div className="grid grid-cols-12 gap-2 px-3 pb-2 text-[10px] font-fun font-black uppercase tracking-[0.18em] text-white/45">
        <div className="col-span-3 text-center">{t("leaderboard.colRank")}</div>
        <div className="col-span-6 text-left">{t("leaderboard.colPlayer")}</div>
        <div className="col-span-3 text-center">{t("statSniper.accuracy")}</div>
      </div>
      <div className="overflow-hidden rounded-[10px] border-2" style={{ borderColor: "#38B60E" }}>
        {board && board.entries.length === 0 && (
          <p className="px-3 py-4 text-center text-xs text-white/55" style={poppins}>{t("statSniper.empty")}</p>
        )}
        {!board && failed && (
          <p role="status" className="px-3 py-4 text-center text-xs text-white/55" style={poppins}>{t("statSniper.unavailable")}</p>
        )}
        <div className="divide-y divide-brand-green/25">
          {board?.entries.map((entry) => {
            const mine = entry.userId === player?.id;
            return (
              <div key={entry.userId} className={cn("grid grid-cols-12 items-center gap-2 px-3 py-2.5", mine ? "bg-brand-green" : "hover:bg-white/[0.03]")}>
                <div className="col-span-3 text-center text-lg font-black tabular-nums text-white" style={poppins}>#{entry.rank}</div>
                <div className="col-span-6 flex min-w-0 items-center gap-2">
                  {SEASON_3_ENABLED ? <TierFrameAvatar leaderboard tier="Academy" avatarCustomization={(entry.avatarCustomization ?? {}) as AvatarCustomization} countryCode={entry.country} ballId={entry.ballId} size="sm" /> : <AvatarDisplay customization={(entry.avatarCustomization ?? {}) as AvatarCustomization} size="xs" countryCode={entry.country} />}
                  <span className="truncate font-fun text-sm font-black uppercase text-white">{mine ? t("statSniper.you") : entry.username}</span>
                </div>
                <div className="col-span-3 text-center text-sm font-black tabular-nums text-white" style={poppins}>{entry.score}%</div>
              </div>
            );
          })}
        </div>
      </div>
      {board?.me && (
        <p className="mt-2 text-center text-[11px] font-semibold text-white/55 md:text-left" style={poppins}>
          {t("statSniper.yourRank", { rank: String(board.me.rank), total: String(board.me.total) })}
        </p>
      )}
    </aside>
  );
}

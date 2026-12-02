"use client";

import { Frame, GreenButton, QuietButton, poppins } from "@/features/wordgames/ui";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import { onlineCopy } from "./copy";
import { RankResultPanel } from "./RankResultPanel";
import { useRankResult } from "./useRankResult";

/**
 * A ranked match that ended without a result screen of its game: the opponent never showed up, or one side walked out
 * before anything was decided. Says what happened to the rank and offers the next search.
 */
export function OnlineMatchEnded({ snapshot, locale, onFindNew, onExit }: { snapshot: RoomStatePayload; locale: string; onFindNew: () => void; onExit: () => void }) {
  const c = onlineCopy(locale).result;
  const result = useRankResult(snapshot.matchId);
  const headline = result?.state === "settled" ? (result.result === "win" ? c.opponentLeft : c.youLeft) : result?.state === "no_contest" ? (result.cause === "no_show" || result.cause === "left_before_start" ? c.noShow : c.noContest) : c.pending;
  return (
    <Frame lang={locale}>
      <div className="flex flex-1 flex-col justify-center" data-online-ended={result?.state ?? "pending"}>
        <p className="text-center text-xl font-black" style={poppins} aria-live="polite">{headline}</p>
        {result?.state === "settled" && <RankResultPanel className="mt-5" result={result} locale={locale} returnTo="/play" />}
        <GreenButton className="mt-8" onClick={onFindNew}>{c.findNew}</GreenButton>
        <QuietButton className="mt-3" onClick={onExit}>{c.exit}</QuietButton>
      </div>
    </Frame>
  );
}

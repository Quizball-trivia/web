"use client";

import { useLocale } from "@/contexts/LocaleContext";
import { BoardBadge } from "./BoardBadge";

const MEDAL = { 1: "#FDB301", 2: "#C7CBD1", 3: "#CD7F32" } as const;

interface TopBadgeProps {
  kind: "country" | "club";
  value: string;
  rank: 1 | 2 | 3;
}

/** "No.1 fan" (club) / "No.1" (country) badge held by a board's top three. */
export function TopBadge({ kind, value, rank }: TopBadgeProps) {
  const { t } = useLocale();
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-black"
      style={{ color: MEDAL[rank] }}
    >
      {/* Country boards skip the flag: every avatar already wears it. */}
      {kind === "club" && <BoardBadge kind={kind} value={value} className="size-4" />}
      {kind === "club" ? t("leaderboard.topFanBadge", { rank }) : t("leaderboard.topCountryBadge", { rank })}
    </span>
  );
}

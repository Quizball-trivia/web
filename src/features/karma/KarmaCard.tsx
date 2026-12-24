"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import { cn } from "@/lib/utils";
import { KarmaBadge, KARMA_GREEN, waitText } from "./KarmaParts";
import { useKarma, type Karma } from "./useKarma";

/** The time now, once a minute's worth of change matters; null until the page has mounted. */
function useNow(on: boolean): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return;
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    const id = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [on]);
  return now;
}

/** The player's own karma: the number, its colour and what it means. */
export function KarmaCardView({ karma, className }: { karma: Karma; className?: string }) {
  const { t } = useLocale();
  const now = useNow(!!karma.blockedUntil);
  const score = karma.score ?? 0;
  const waitMs = karma.blockedUntil && now !== null ? Date.parse(karma.blockedUntil) - now : 0;
  const means = waitMs > 0 ? t("karma.howWait", { time: waitText(waitMs, t) })
    : score >= 100 ? t("karma.howFull")
      : score >= KARMA_GREEN ? t("karma.howGood")
        : t("karma.howBack", { n: KARMA_GREEN - score });
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl bg-white/[0.05] px-4 py-3 text-start font-poppins", className)} data-karma-card={karma.band}>
      <KarmaBadge band={karma.band} size={28} />
      <div className="min-w-0">
        <p className="text-sm font-bold text-white">{t("karma.title")} <span className="tabular-nums">{score}</span> <span className="font-semibold text-white/65">· {t(`karma.${karma.band}` as const)}</span></p>
        <p className={cn("text-xs", waitMs > 0 ? "font-semibold text-brand-yellow" : "text-white/65")}>{means}</p>
      </div>
    </div>
  );
}

export function MyKarmaCard({ className }: { className?: string }) {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const karma = useKarma(userId);
  return karma?.score === undefined ? null : <KarmaCardView karma={karma} className={className} />;
}

/** On someone else's profile: the colour alone. */
export function PlayerKarma({ userId }: { userId: string }) {
  const karma = useKarma(userId);
  return karma ? <KarmaBadge band={karma.band} label size={15} /> : null;
}

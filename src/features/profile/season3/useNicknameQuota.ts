"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { formatCooldownDate } from "@/lib/api/nicknameErrors";

/**
 * What the profile offers for a rename (same rules as ProfileWeb): the server is the arbiter; the UI recomputes the
 * wait from the unlock timestamp and wakes once when it passes.
 */
export function useNicknameQuota(remaining: number | undefined, total: number | undefined, nextChangeAt: string | null) {
  const { t, locale } = useLocale();
  const [now, setNow] = useState(() => Date.now());
  const unlocksAtMs = useMemo(() => {
    if (!nextChangeAt) return null;
    const parsed = new Date(nextChangeAt).getTime();
    return Number.isNaN(parsed) ? null : parsed;
  }, [nextChangeAt]);

  useEffect(() => {
    if (unlocksAtMs === null || unlocksAtMs <= now) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(unlocksAtMs - now, 60_000 * 60));
    return () => clearTimeout(timer);
  }, [unlocksAtMs, now]);

  return useMemo(() => {
    if (unlocksAtMs !== null && unlocksAtMs > now) {
      const startOfDay = (ms: number) => {
        const d = new Date(ms);
        d.setHours(0, 0, 0, 0);
        return d.getTime();
      };
      const daysLeft = Math.round((startOfDay(unlocksAtMs) - startOfDay(now)) / 86_400_000);
      const label = daysLeft <= 0
        ? t("profileScreen.nicknameCooldownToday")
        : daysLeft === 1
          ? t("profileScreen.nicknameCooldownTomorrow")
          : t("profileScreen.nicknameCooldownShort", { days: daysLeft });
      const until = t("profileScreen.nicknameCooldownUntil", { date: formatCooldownDate(new Date(unlocksAtMs), locale) });
      return { canEdit: false, locked: true, label, status: until };
    }
    if (remaining === undefined) return { canEdit: true, locked: false, label: null, status: null };
    if (remaining <= 0) return { canEdit: false, locked: true, label: null, status: t("profileScreen.nicknameNoChangesLeft") };
    const status = remaining === 1
      ? t("profileScreen.nicknameLastFreeChange")
      : t("profileScreen.nicknameChangesLeft", { count: remaining, total: total ?? remaining });
    return { canEdit: true, locked: false, label: null, status };
  }, [unlocksAtMs, now, remaining, total, t, locale]);
}

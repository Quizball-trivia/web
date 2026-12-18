/** "3h 12m" / "12m" until `iso` (null when it has passed). */
export function timeLeft(iso: string, now = Date.now(), tr?: (key: string, params: Record<string, number>) => string): string | null {
  const ms = Date.parse(iso) - now;
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const minutes = Math.max(1, Math.floor(ms / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (tr) return h > 0
    ? tr("profileCollection.playStats.hoursMinutes", { h, m })
    : tr("profileCollection.playStats.minutes", { m });
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

/** The evening warning: today not won, a streak to lose, and this little of the day left. */
export const WARNING_HOURS = 6;
export function atRisk(streak: { days: number; countedToday: boolean; todayEndsAt: string }, now = Date.now()): boolean {
  if (streak.days <= 0 || streak.countedToday) return false;
  const left = Date.parse(streak.todayEndsAt) - now;
  return left > 0 && left <= WARNING_HOURS * 3_600_000;
}

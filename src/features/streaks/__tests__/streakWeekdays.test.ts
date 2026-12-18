import { describe, expect, it } from "vitest";
import { LOCALES } from "@/lib/i18n/locale-config";
import { streakWeekdays } from "../streakWeekdays";
import { timeLeft } from "../streakTime";

const days = Array.from({ length: 7 }, (_, i) => "2026-12-" + (14 + i));

describe("phone streak dates", () => {
  it.each(LOCALES)("keeps visible and spoken weekday names distinct for $code", ({ code }) => {
    const week = days.map(streakWeekdays(code));
    expect(new Set(week.map(d => d.short)).size).toBe(7);
    expect(new Set(week.map(d => d.long)).size).toBe(7);
    expect(week.every(d => d.short.length > 0 && d.short.length <= 3)).toBe(true);
  });

  it("keeps Georgian labels in UTC even on browsers without that locale", () => {
    const week = days.map(streakWeekdays("ka"));
    expect(week[0]).toEqual({ long: "ორშაბათი", short: "ორშ" });
    expect(week[6]).toEqual({ long: "კვირა", short: "კვი" });
  });

  it("shows the localized hour and minute units and keeps the last minute visible", () => {
    const now = Date.parse("2026-12-14T12:00:00Z");
    const tr = (key: string, values: Record<string, number>) =>
      key.endsWith(".hoursMinutes") ? values.h + " სთ " + values.m + " წთ" : values.m + " წთ";
    expect(timeLeft("2026-12-14T17:08:00Z", now, tr)).toBe("5 სთ 8 წთ");
    expect(timeLeft("2026-12-14T12:00:01Z", now, tr)).toBe("1 წთ");
    expect(timeLeft("2026-12-14T12:00:00Z", now, tr)).toBeNull();
  });
});

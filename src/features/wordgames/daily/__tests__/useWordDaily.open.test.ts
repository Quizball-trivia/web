import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DATO_FALSO_CALENDAR } from "@/features/dato-falso/datoFalso.game";
import { useAuthStore } from "@/stores/auth.store";
import { useWordDaily } from "../useWordDaily";
import { addDays, type WordDailyCalendar } from "../wordDaily.logic";
import type { WordDailyApi, WordRunStateBase } from "../wordDaily.api";

/** Buenos Aires noon on 2026-12-10: past the old 50-day Dato Falso cap (2026-12-05). */
const TODAY = "2026-12-10";
const seeded = (from: string, to: string) => {
  const days: Record<string, number> = {};
  for (let d = from; d <= to; d = addDays(d, 1)) days[d] = 1;
  return days;
};

function mount(calendar: WordDailyCalendar, days: Record<string, number>) {
  const api = { boards: vi.fn(async () => ({ days })), current: vi.fn(async () => ({ run: null })) } as unknown as WordDailyApi<WordRunStateBase, "right">;
  return renderHook(() => useWordDaily<WordRunStateBase, "right">({ api, calendar, locale: "en" }));
}

describe("useWordDaily on an open-ended calendar", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${TODAY}T15:00:00Z`));
  });
  afterEach(() => { vi.useRealTimers(); useAuthStore.setState({ status: "anonymous", user: null } as never); });

  it("takes its last day from the backend's stored days: a member opens today's board past the old fixed cap", async () => {
    useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never });
    const { result } = mount(DATO_FALSO_CALENDAR, seeded(DATO_FALSO_CALENDAR.contentStart, TODAY));
    await waitFor(() => expect(result.current.day).toBe(TODAY));
    expect(result.current.days[0]).toBe(TODAY);
    expect(result.current.days.at(-1)).toBe(DATO_FALSO_CALENDAR.contentStart);
    expect(result.current.days).toHaveLength(55);
  });

  it("lets a guest open yesterday's board (closed) but not today's", async () => {
    useAuthStore.setState({ status: "anonymous", user: null } as never);
    const { result } = mount(DATO_FALSO_CALENDAR, seeded(DATO_FALSO_CALENDAR.contentStart, TODAY));
    await waitFor(() => expect(result.current.day).toBe(addDays(TODAY, -1)));
    expect(result.current.guestLockedOut).toBe(true);
    expect(result.current.guestOnPastBoard).toBe(true);
  });

  it("stops at the newest seeded day when today has no board, and never lists a day the index lacks", async () => {
    useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never });
    const days = seeded(DATO_FALSO_CALENDAR.contentStart, "2026-12-08");
    delete days["2026-11-01"];
    const { result } = mount(DATO_FALSO_CALENDAR, days);
    await waitFor(() => expect(result.current.day).toBe("2026-12-08"));
    expect(result.current.days[0]).toBe("2026-12-08");
    expect(result.current.days).not.toContain("2026-11-01");
    expect(result.current.days).not.toContain(TODAY);
  });
});

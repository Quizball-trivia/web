import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { translate } from "@/lib/i18n/messages";
import { StreakStrip } from "../StreakStrip";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: never, params?: Record<string, string | number>) => translate("en", key, params) }),
}));

describe("StreakStrip", () => {
  it("no streak: the one rule to start one", () => {
    const { container } = render(<StreakStrip days={0} wonToday={false} />);
    expect(container.textContent).toBe("Daily streakFinish today’s Sky Shot");
    expect(container.querySelector("button")).toBeNull();
  });

  it("running, not won today: days and what to do today", () => {
    const { container } = render(<StreakStrip days={4} wonToday={false} />);
    expect(container.textContent).toBe("4-day streakFinish today’s Sky Shot");
  });

  it("won today: says so; nothing about Matchday, dailies or new games", () => {
    const { container } = render(<StreakStrip days={5} wonToday />);
    expect(container.textContent).toBe("5-day streakSky Shot complete");
    expect(container.textContent).not.toMatch(/Matchday|Dailies|First-play/i);
  });

  it("tap opens the streak window", () => {
    const onOpen = vi.fn();
    const { container } = render(<StreakStrip days={2} wonToday={false} onOpen={onOpen} />);
    fireEvent.click(container.querySelector("[data-streak-strip]")!);
    expect(onOpen).toHaveBeenCalledOnce();
  });
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PartyStandingViewModel } from "@/features/party/realtime/partyQuizScreen.types";

vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => <span /> }));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "es", t: (k: string, p?: Record<string, string>) => (p ? `${k}:${JSON.stringify(p)}` : k) }),
}));

import { PartyStandingsPill } from "../PartyStandingsPill";
import { PARTY_SUCCESS_FLIGHT_MS } from "@/features/party/realtime/partyQuizScreen.helpers";

const row = (userId: string, rank: number, totalPoints: number, extra: Partial<PartyStandingViewModel> = {}): PartyStandingViewModel => ({
  userId, username: `Player ${userId}`, avatarUrl: null, rank, totalPoints, answered: false, status: "active",
  isLeader: rank === 1, isSelf: false, rankShift: 0, roundDelta: null, ...extra,
});

describe("PartyStandingsPill", () => {
  it("shows my place and score, the gap to first and the leader; tapping opens everyone", () => {
    render(<PartyStandingsPill standings={[row("a", 1, 13), row("b", 2, 9, { isSelf: true, roundDelta: 2 }), row("c", 3, 4)]} />);
    expect(screen.getByText('partyResults.behindLeader:{"gap":"4"}')).toBeTruthy();
    expect(screen.getByText("+2")).toBeTruthy();
    const anchors = [...document.querySelectorAll<HTMLElement>("[data-party-score-anchor]")].map((el) => el.dataset.partyScoreAnchor);
    expect(anchors).toEqual(["b", "a"]);
    expect(screen.queryByText("Player c")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "partyResults.seeAllStandings" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Player c")).toBeTruthy();
  });

  it("says so when I lead (also when tied for first), with no leader on the right", () => {
    render(<PartyStandingsPill standings={[row("a", 1, 13, { isSelf: true }), row("b", 1, 13)]} />);
    expect(screen.getByText("partyResults.leading")).toBeTruthy();
    expect(document.querySelectorAll("[data-party-score-anchor]").length).toBe(1);
  });

  it("a new leader: the gap is to the current first place at once, while the old leader's avatar waits", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(<PartyStandingsPill standings={[row("a", 1, 13), row("b", 2, 11), row("me", 3, 9, { isSelf: true })]} />);
      rerender(<PartyStandingsPill standings={[row("b", 1, 15), row("a", 2, 13), row("me", 3, 9, { isSelf: true })]} />);
      expect(screen.getByText(/partyResults.behindLeader/).textContent).toContain('"gap":"6"');
      expect(document.querySelector('[data-party-score-anchor="a"]')).not.toBeNull();
      act(() => { vi.advanceTimersByTime(PARTY_SUCCESS_FLIGHT_MS + 200); });
      expect(document.querySelector('[data-party-score-anchor="b"]')).not.toBeNull();
    } finally { vi.useRealTimers(); }
  });
});


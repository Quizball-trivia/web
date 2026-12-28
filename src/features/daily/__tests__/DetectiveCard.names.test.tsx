import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DetectiveCard, type ClueKey, type DetectiveCardData } from "@/features/fifa-universe/components/DetectiveCard";

const card: DetectiveCardData = {
  editionLabel: "FC 24", name: "", overall: 0, position: "ST", nation: "Testlandia", nationCode: "", league: "Test League", club: "Testham United",
  stats: { pac: 1, sho: 2, pas: 3, dri: 4, def: 5, phy: 6 }, faceUrl: null,
};
const show = (extra: Partial<DetectiveCardData>) =>
  render(<DetectiveCard card={{ ...card, ...extra }} open={new Set<ClueKey>(["club", "league"])} coins={0} over={false} solved={false} onReveal={vi.fn()} />);

describe("DetectiveCard names", () => {
  it("writes the club and the league in the player's language", () => {
    show({ clubName: "ტესტჰემი", leagueName: "ტესტ-ლიგა" });
    expect(screen.getByText("ტესტჰემი")).toBeTruthy();
    expect(screen.getByText("ტესტ-ლიგა")).toBeTruthy();
    expect(screen.queryByText("Testham United")).toBeNull();
  });

  it("keeps the English names when the server sends no others", () => {
    show({});
    expect(screen.getByText("Testham United")).toBeTruthy();
    expect(screen.getByText("Test League")).toBeTruthy();
  });
});

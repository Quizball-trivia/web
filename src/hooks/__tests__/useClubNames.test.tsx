import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const place = vi.hoisted(() => ({ locale: "ka" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: place.locale, t: (key: string) => key, setLocale: () => {} }) }));

import { StandingsBoard } from "@/features/leaderboard/components/StandingsBoard";
import ClubSelect from "@/features/onboarding/ClubSelect";
import "@/lib/fanClubs";
import type { LeaderboardStanding } from "@/lib/domain/leaderboard";
import { useClubNames } from "../useClubNames";

function Names({ clubs }: { clubs: string[] }) {
  const nameOf = useClubNames();
  return <ul>{clubs.map((club) => <li key={club}>{nameOf(club)}</li>)}</ul>;
}

afterEach(() => vi.unstubAllGlobals());

describe("useClubNames", () => {
  it.each([
    ["ka", ["ბარსელონა", "გალათასარაი", "რუსთავი"]],
    ["ru", ["Барселона", "Галатасарай", "Рустави"]],
    ["es", ["Barcelona", "Galatasaray", "Rustavi"]],
  ])("names a saved club, also one with a hidden twin, in %s", async (locale, names) => {
    place.locale = locale;
    render(<Names clubs={["FC Barcelona", "Galatasaray", "rustavi", "Northwick Rovers"]} />);
    await waitFor(() => expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(new RegExp(`^${names[0]}$`)));
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([...names, "Northwick Rovers"]);
  });

  it("names the clubs of a fan table in the player's language", async () => {
    place.locale = "ka";
    const row = (key: string, rank: number) => ({ key, rank, score: 100 - rank, players: 12, topPlayer: null }) as unknown as LeaderboardStanding;
    render(<StandingsBoard kind="club" standings={[row("fc-barcelona", 1), row("rustavi", 2)]} mine="rustavi" myStanding={null} myPoints={null} pointsUnit="RP" onOpenGroup={() => {}} />);
    expect(await screen.findByText("ბარსელონა")).toBeInTheDocument();
    expect(screen.getAllByText("რუსთავი").length).toBe(2);
  });
});

describe("a player's club in the profile", () => {
  it("can be taken away from the foot of the list, and only when there is one", async () => {
    place.locale = "ka";
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
    const onClear = vi.fn();
    const onClose = vi.fn();
    const { rerender } = render(<ClubSelect startOpen value="Rustavi" onChange={vi.fn()} onClear={onClear} onClose={onClose} />);
    await userEvent.click(await screen.findByRole("button", { name: "onboarding.noClub" }));
    expect(onClear).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
    rerender(<ClubSelect value="" onChange={vi.fn()} onClear={onClear} />);
    expect(screen.queryByRole("button", { name: "onboarding.noClub" })).toBeNull();
  });
});

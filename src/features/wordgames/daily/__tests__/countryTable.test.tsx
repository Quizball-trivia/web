import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { consumePostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useAuthStore } from "@/stores/auth.store";
import { smallTableLine, tableCountry } from "../countryTable";
import { WordDailyLeaderboard } from "../WordDailyLeaderboard";
import { sharedPlayerDailyGame } from "../wordDaily.games";
import type { WordBoard } from "../wordDaily.api";

vi.mock("../WordDailyLeaderboardRows", () => ({ WordDailyLeaderboardRows: ({ entries }: { entries: unknown[] }) => <p>rows {entries.length}</p> }));
const row = (n: number) => ({ rank: n, userId: `u${n}`, username: `Zorq ${n}`, avatarUrl: null, avatarCustomization: null, country: null, tier: null, score: 10 - n });
const words = { count: (n: number) => `${n} players`, empty: "nobody" };

describe("a daily's table with a country", () => {
  beforeEach(() => { useAuthStore.setState({ status: "authenticated", user: { id: "u2" } as never }); });

  it("says nothing while the server names no country, nor for the world's day", () => {
    for (const board of [{ players: 3, me: {} }, { players: 3, me: {}, country: "world", small: false }]) {
      expect(tableCountry(board, "en")).toBe("");
      expect(smallTableLine(board, "en", words)).toBeNull();
    }
    expect(tableCountry({ country: "uk" }, "en")).toBe("United Kingdom");
  });

  it("breaks over no code it does not know, and shows that table as ever", () => {
    for (const country of ["arab", "nord", "zorq", "constructor", "x"]) {
      expect(tableCountry({ country }, "en")).toBe("");
      expect(smallTableLine({ country, small: true, players: 3, me: {} }, "en", words)).toBeNull();
    }
  });

  it("is one line while few have played: alone, with others, and for who is not in it", () => {
    const board = { country: "tr", small: true, me: {} as unknown };
    expect(smallTableLine({ ...board, players: 1 }, "en", words)).toBe("Türkiye: only you so far");
    expect(smallTableLine({ ...board, players: 5 }, "tr", words)).toBe("Türkiye: sen ve 4 kişi daha");
    expect(smallTableLine({ ...board, players: 5, me: null }, "en", words)).toBe("Türkiye · 5 players");
    expect(smallTableLine({ ...board, players: 0, me: null }, "en", words)).toBe("nobody");
  });

  it("Played for Both shows the line instead of rows, and the country on a full table", async () => {
    const show = (board: Partial<WordBoard>) => render(<WordDailyLeaderboard game={sharedPlayerDailyGame("en")} locale="en" day="2026-12-31" load={async () => ({ day: "2026-12-31", players: 3, top: [row(1), row(2)] as never, me: row(2) as never, ...board })} />);
    const small = show({ country: "tr", small: true });
    await waitFor(() => expect(small.container.querySelector("[data-daily-small]")?.textContent).toBe("Türkiye: you and 2 more"));
    expect(screen.queryByText(/^rows/)).toBeNull();
    small.unmount();
    show({ country: "tr", small: false, players: 30 });
    await waitFor(() => expect(screen.getByText("rows 2")).toBeTruthy());
    expect(screen.getByText("Türkiye · 30 players")).toBeTruthy();
  });

  it("a past day of a country is asked for once, under its own date, and hidden when nobody is on it", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-08T15:00:00Z"));
    try {
      // In steps: a timer set by what one step drew runs in the next.
      const wait = async (ms: number) => { for (let at = 0; at < ms; at += 1_000) await act(async () => { await vi.advanceTimersByTimeAsync(1_000); }); };
      const load = vi.fn(async () => ({ day: "2027-01-07", players: 30, top: [row(1)] as never, me: null, country: "tr", small: false }) as WordBoard);
      const full = render(<WordDailyLeaderboard game={sharedPlayerDailyGame("en")} locale="en" day="2027-01-07" load={load} />);
      await wait(90_000);
      expect(load).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("heading").textContent).toContain("Ranking of 7 January 2027");
      full.unmount();
      const empty = render(<WordDailyLeaderboard game={sharedPlayerDailyGame("en")} locale="en" day="2027-01-07" load={async () => ({ day: "2027-01-07", players: 0, top: [], me: null, country: "tr", small: true }) as WordBoard} />);
      await wait(100);
      expect(empty.container.textContent).toBe("");
      empty.unmount();
      // Without a day it is the newest board that is wanted: an older one is asked for again, as before.
      const newest = vi.fn(async () => ({ day: "2027-01-07", players: 30, top: [row(1)] as never, me: null }) as WordBoard);
      render(<WordDailyLeaderboard game={sharedPlayerDailyGame("en")} locale="en" load={newest} />);
      await wait(90_000);
      expect(newest).toHaveBeenCalledTimes(4);
    } finally { vi.useRealTimers(); }
  });

  it("whoever signs in from the table under a public page goes to the friend's day the address still names, while it is open", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-01-08T15:00:00Z"));
    try {
      useAuthStore.setState({ status: "anonymous", user: null } as never);
      const press = async (address: string) => {
        window.history.replaceState(null, "", address);
        const { unmount } = render(<WordDailyLeaderboard game={sharedPlayerDailyGame("en")} locale="en" load={async () => ({ day: "2027-01-08", players: 30, top: [row(1)] as never, me: null }) as WordBoard} />);
        const link = (await screen.findAllByRole("link")).at(-1)!;
        link.addEventListener("click", (e) => e.preventDefault());
        fireEvent.click(link);
        unmount();
        return consumePostAuthRedirect();
      };
      expect(await press("/en/x?dia=2027-01-08&c=tr")).toBe("/ortak-futbolcu?dia=2027-01-08&c=tr");
      expect(await press("/en/x?dia=2027-01-07&c=tr")).toBe("/ortak-futbolcu");
      expect(await press("/en/x")).toBe("/ortak-futbolcu");
    } finally { vi.useRealTimers(); window.history.replaceState(null, "", "/"); }
  });
});

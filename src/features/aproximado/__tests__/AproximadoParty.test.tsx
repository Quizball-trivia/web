import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AproximadoRoomView } from "../aproximado.views";

vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => <span /> }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "es", t: (k: string) => k }) }));
vi.mock("@/components/layout/app-shell/AppShellPageChrome", () => ({ AppShellPageChrome: () => null }));

import { AproximadoPartyResults, toPartyStandings } from "../AproximadoParty";

const seat = (n: number, score: number, extra: Partial<AproximadoRoomView["seats"][number]> = {}) => ({
  seat: n, name: `P${n}`, avatar: { base: "x" }, status: "in" as const, answered: false, idle: false, score, ...extra,
});
const view = (o: Partial<AproximadoRoomView>): AproximadoRoomView => ({
  phase: "guess", round: 2, totalRounds: 10, scoring: "podium", question: { id: "q", kind: "goals", prompt: "?", unit: "goles", precision: 0 },
  seats: [seat(0, 4), seat(1, 6, { answered: true }), seat(2, 4, { status: "away" }), seat(3, 0, { status: "withdrawn" })],
  mySeat: 0, myGuess: null, reveal: null, results: [], standings: null, ...o,
});

describe("Stat Sniper rooms on the Party Quiz pieces", () => {
  it("standings: shared ranks by points, away/left greyed as dropped, this round's points only in the reveal", () => {
    const rows = toPartyStandings(view({}));
    expect(rows.map((r) => [r.username, r.rank, r.status, r.isSelf, r.isLeader])).toEqual([
      ["P1", 1, "active", false, true], ["P0", 2, "active", true, false], ["P2", 2, "dropped", false, false], ["P3", 4, "dropped", false, false],
    ]);
    expect(rows.every((r) => r.roundDelta === null)).toBe(true);
    const reveal = toPartyStandings(view({ phase: "reveal", reveal: { value: 10, winners: [1], entries: [0, 1, 2, 3].map((s) => ({ seat: s, guess: 1, diff: 1, rank: 1, points: s === 1 ? 3 : 0, exact: false })) } }));
    expect(reveal.find((r) => r.username === "P1")!.roundDelta).toBe(3);
    expect(reveal.every((r) => r.answered)).toBe(true);
  });

  it("a player who left ranks below everyone still playing and never leads, even with more points", () => {
    const rows = toPartyStandings(view({ seats: [seat(0, 3), seat(1, 2), seat(2, 10, { status: "withdrawn" })] }));
    expect(rows.map((r) => [r.username, r.rank, r.isLeader])).toEqual([["P0", 1, true], ["P1", 2, false], ["P2", 3, false]]);
  });

  it("results: a tie that does not fit on the podium is never split; leavers stay off the podium", () => {
    const sixWay = [0, 1, 2, 3, 4, 5].map((n) => ({ seat: n, points: 5, roundWins: 1, totalError: 1, answered: 10, place: 1 }));
    const { unmount } = render(<AproximadoPartyResults locale="es" onRoom={vi.fn()} onExit={vi.fn()}
      view={view({ phase: "over", seats: [0, 1, 2, 3, 4, 5].map((n) => seat(n, 5)), standings: sixWay })} />);
    expect(document.querySelectorAll('[data-testid^="party-podium-block-"]').length).toBe(0);
    unmount();
    render(<AproximadoPartyResults locale="es" onRoom={vi.fn()} onExit={vi.fn()} view={view({
      phase: "over",
      seats: [seat(0, 9), seat(1, 6), seat(2, 9, { status: "withdrawn" })],
      standings: [
        { seat: 0, points: 9, roundWins: 3, totalError: 1, answered: 10, place: 1 },
        { seat: 1, points: 6, roundWins: 2, totalError: 2, answered: 10, place: 2 },
        { seat: 2, points: 9, roundWins: 3, totalError: 1, answered: 4, place: 3 },
      ],
    })} />);
    expect(document.querySelectorAll('[data-testid^="party-podium-block-"]').length).toBe(2);
    expect(screen.getByText(/P2 · Se fue/)).toBeTruthy();
  });
});

it("keeps a walkover in the standings without a solo podium", () => {
  const seats = [seat(0, 0), seat(1, 0, { status: "withdrawn" }), seat(2, 0, { status: "withdrawn" })];
  const standings = seats.map(({ seat }) => ({ seat, points: 0, roundWins: 0, totalError: 1, answered: 0, place: seat === 0 ? 1 : 2 }));
  render(<AproximadoPartyResults locale="es" onRoom={vi.fn()} onExit={vi.fn()} view={view({ phase: "over", seats, standings })} />);
  expect(document.querySelector('[data-testid^="party-podium-block-"]')).toBeNull();
  expect(screen.getByText(/P2 · Se fue/)).toBeTruthy();
});

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { DuelStatePayload } from "@/lib/realtime/socket.types";
import { reportCopy } from "@/features/report/report.copy";
import { DuelMatchView } from "../DuelMatchView";
import { duelCopy } from "../duel.copy";
import { pistasBase } from "@/features/playground/fixtures/duel";

const post = vi.hoisted(() => vi.fn());
vi.mock("@/lib/repositories/dailyGameApi", async (original) => ({ ...(await original<object>()), createDailyGameCall: () => (_path: string, _method: string, body: unknown) => post(body) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => null }));

const MATCH = "3b1f6c1e-0000-4000-8000-000000000001";
const seat = (n: number) => ({ seat: n, userId: `u${n}`, username: `Player ${n}`, avatarUrl: null, avatarCustomization: null, isGuest: true, ready: true, connected: true, absenceBudgetMs: 60_000 });
const round = (answer: string) => ({ answer, winner: 0, clue: 2, points: 5, wrong: [null, null], clues: ["Wore the Marrow Bay shirt"] });
const snapshot = (reason: "score" | "cancelled") => ({
  matchId: MATCH, lobbyId: null, game: "pistas", stateVersion: 1, status: reason === "score" ? "completed" : "cancelled", phaseToken: 1, phaseDeadlineAt: null, serverNow: "2031-05-01T12:00:08.000Z",
  mySeat: 0, view: { ...pistasBase, phase: "over", scores: [10, 0], review: [round("Orlo Venn"), round("Tam Riddock")] }, pausedFrom: null,
  result: { scores: [10, 0], winnerSeat: reason === "score" ? 0 : null, reason, leftSeat: null }, seats: [seat(0), seat(1)],
}) as unknown as DuelStatePayload;
const show = (reason: "score" | "cancelled") => render(
  <QueryClientProvider client={new QueryClient()}>
    <DuelMatchView {...({ snapshot: snapshot(reason), copy: duelCopy("en"), locale: "en", secondsLeft: null, connected: true, busy: false, error: null, confirmLeave: false,
      onCommand: vi.fn(), onLeave: vi.fn(), onRoom: vi.fn(), onReady: vi.fn(), onAskLeave: vi.fn(), onStay: vi.fn() } as unknown as Parameters<typeof DuelMatchView>[0])} />
  </QueryClientProvider>);

beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); post.mockReset().mockResolvedValue(null); });
afterEach(cleanup);

it("reports a round of a finished duel by the match and the round's place in it, never by its answer", async () => {
  show("score");
  const flags = [...document.querySelectorAll<HTMLElement>("[data-report-flag]")];
  expect(flags).toHaveLength(3);
  fireEvent.click(flags[1]);
  const en = reportCopy("en");
  fireEvent.click(screen.getByRole("button", { name: en.kinds.question_wrong }));
  await screen.findByText(en.thanks);
  expect(post).toHaveBeenCalledExactlyOnceWith({ game: "pistas", place: "duel", context: MATCH, round: 1, kind: "question_wrong", locale: "en" });
});

it("has nothing to report in a cancelled duel", () => {
  show("cancelled");
  expect(document.querySelectorAll("[data-report-flag]")).toHaveLength(0);
});

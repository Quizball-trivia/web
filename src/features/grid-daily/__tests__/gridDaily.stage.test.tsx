import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GridWallStageProps } from "@/features/football-grid/stage/GridWallStage";
import { DEMO_ANSWERS, DEMO_DAY, demoGridDaily } from "@/features/five-demo/gridDaily.demo";
import { DailyGameApiError } from "@/lib/repositories/dailyGameApi";
import { consumePostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import type { GridDailyBoard } from "../gridDaily.api";
import { useAuthStore } from "@/stores/auth.store";

vi.mock("@/lib/config", async (original) => ({ ...(await original<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
const wall = vi.hoisted(() => ({ last: null as GridWallStageProps | null }));
vi.mock("@/features/football-grid/stage/GridWallStage", () => ({
  GridWallStage: (props: GridWallStageProps) => { wall.last = props; return <div>{props.header}{props.board(props.state)}{props.foot}</div>; },
}));

import { GridDailyGame } from "../GridDailyGame";

const tick = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
async function guess(cell: number, text: string) {
  fireEvent.click(document.querySelector(`[data-grid-anchor="cell-${cell}"]`)!);
  await tick(50);
  const input = document.querySelector<HTMLInputElement>("form input")!;
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.form!);
  await tick(50);
}

describe("the daily grid on the goal wall", () => {
  beforeEach(() => { vi.useFakeTimers(); useAuthStore.setState({ status: "anonymous", user: null }); });
  afterEach(() => { vi.useRealTimers(); });

  it("hides the squares until the kick-off, sends misses back and holds the result until the last shot is in", async () => {
    render(<QueryClientProvider client={new QueryClient()}><GridDailyGame locale="en" initialDay={DEMO_DAY} api={demoGridDaily()} onExit={() => {}} /></QueryClientProvider>);
    await tick(50);
    expect(wall.last?.solo).toBe(true);
    expect(screen.queryByText("Brazil")).toBeNull();
    fireEvent.click(document.querySelector('[data-daily-action="kickoff"]')!);
    await tick(50);
    expect(screen.getAllByText("Brazil").length).toBeGreaterThan(0);

    await guess(0, "Nobody");
    expect(wall.last?.miss?.cell).toBe(0);
    expect(wall.last?.state.claims).toHaveLength(0);
    for (let cell = 0; cell < 8; cell += 1) await guess(cell, DEMO_ANSWERS[cell][0]);
    expect(wall.last?.state.phase).toBe("terminal");
    expect(wall.last?.state.claims).toHaveLength(8);
    expect(document.querySelector("[data-daily-result]")).toBeNull();
    await tick(4_000);
    expect(document.querySelector("[data-daily-result]")).not.toBeNull();
  });

  const finished = async (table: Partial<GridDailyBoard>, initialCountry?: string) => {
    const api = demoGridDaily();
    const start = vi.fn(async (...args: Parameters<typeof api.start>) => ({ ...(await api.start(...args)), country: "tr" }));
    const leaderboard = vi.fn(async () => ({ day: DEMO_DAY, players: 0, top: [], me: null, country: "tr", small: true, ...table }) as GridDailyBoard);
    const withCountry = { ...api, start, leaderboard, kickOff: async (...a: Parameters<typeof api.kickOff>) => ({ ...(await api.kickOff(...a)), country: "tr" }), finish: async (...a: Parameters<typeof api.finish>) => ({ ...(await api.finish(...a)), country: "tr" }) };
    render(<QueryClientProvider client={new QueryClient()}><GridDailyGame locale="en" initialDay={DEMO_DAY} initialCountry={initialCountry} api={withCountry} onExit={() => {}} /></QueryClientProvider>);
    await tick(50);
    fireEvent.click(document.querySelector('[data-daily-action="kickoff"]')!);
    await tick(50);
    fireEvent.click(document.querySelector('[data-daily-action="finish"]')!);
    await tick(50);
    fireEvent.click(document.querySelector('[data-daily-action="finish-yes"]')!);
    await tick(5_000);
    return { start, leaderboard };
  };
  const row = (n: number) => ({ userId: `u${n}`, username: `Zorq ${n}`, rank: n, score: 9 - n, speed: 100, avatarUrl: null, avatarCustomization: null });

  it("a country's table with few people is one line with its name, and the link of the run asks for the same board", async () => {
    const { start, leaderboard } = await finished({ players: 4, top: [row(1), row(2)] as never, me: row(2) as never }, "tr");
    expect(start).toHaveBeenCalledWith(DEMO_DAY, "en", "tr");
    expect(leaderboard).toHaveBeenCalledWith(DEMO_DAY, "en", "tr");
    expect(document.querySelector("[data-daily-small]")?.textContent).toBe("Türkiye: you and 3 more");
    expect(screen.queryByText("Zorq 1")).toBeNull();
  });

  it("a guest is offered to sign in on the result too, and for today's board, not for the friend's one they have played", async () => {
    await finished({ players: 4, top: [], me: null }, "tr");
    fireEvent.click(document.querySelector("[data-daily-grid='done']")!.querySelector("button.bg-brand-yellow:not([data-daily-action])")!);
    expect(consumePostAuthRedirect()).toBe("/daily-grid");
    useAuthStore.setState({ status: "authenticated", user: { id: "u1" } as never });
    await tick(50);
    expect(document.querySelector("[data-daily-grid='done'] button.bg-brand-yellow:not([data-daily-action])")).toBeNull();
  });

  it("with enough people it is a table as ever, with the country's name on it", async () => {
    await finished({ players: 12, small: false, top: [row(1), row(2)] as never });
    expect(document.querySelector("[data-daily-small]")).toBeNull();
    expect(document.querySelector("[data-daily-leaderboard]")?.textContent).toMatch(/Türkiye · 12 players.*Zorq 1/);
  });

  const opened = async (props: { initialDay?: string; initialCountry?: string }, start: (day: string, locale: string, country?: string) => Promise<unknown>, member = false) => {
    if (member) useAuthStore.setState({ status: "authenticated", user: { id: "u1" } as never });
    const demo = demoGridDaily();
    const calls = vi.fn(async (...args: [string, string, string?]) => { await start(...args); return demo.start(...args); });
    const boards = vi.fn(async () => ({ days: { "2026-12-30": 1, "2026-12-31": 2 }, rankedFrom: "2026-10-10" }));
    render(<QueryClientProvider client={new QueryClient()}><GridDailyGame locale="en" {...props} api={{ ...demo, boards, start: calls }} onExit={() => {}} /></QueryClientProvider>);
    await tick(50);
    return { calls, boards };
  };
  const refuse = (message: string, status: number) => async () => { throw new DailyGameApiError(message, status); };

  it("a shared link tries its own day and board and nothing else: a guest signs in for the open day and comes back to the link", async () => {
    const { calls, boards } = await opened({ initialDay: "2027-01-01", initialCountry: "tr" }, refuse("sign_in_for_today", 403));
    expect(calls.mock.calls).toEqual([["2027-01-01", "en", "tr"]]);
    expect(boards).not.toHaveBeenCalled();
    expect(document.querySelector("[data-daily-action='kickoff']")).toBeNull();
    fireEvent.click(screen.getByText("Sign in"));
    expect(consumePostAuthRedirect()).toBe("/daily-grid?dia=2027-01-01&c=tr");
  });

  it("a link whose day cannot be opened says so, and today's own game is one press away", async () => {
    const { calls } = await opened({ initialDay: "2027-01-01", initialCountry: "tr" }, async (day) => { if (day === "2027-01-01") await refuse("Day not available", 404)(); }, true);
    expect(screen.getByText("This grid is not available.")).toBeTruthy();
    expect(calls).toHaveBeenCalledTimes(1);
    fireEvent.click(document.querySelector("[data-daily-action='own-day']")!);
    await tick(50);
    expect(calls.mock.calls.slice(1)).toEqual([["2026-12-31", "en"]]);
    expect(document.querySelector("[data-daily-action='kickoff']")).not.toBeNull();
  });

  it.each([["the server names the board of the run", "tr", "br"], ["it names none, so the link does", undefined, "tr"]] as const)("a lost answer reads the run again on the board it is played on: %s", async (_case, country, asked) => {
    useAuthStore.setState({ status: "authenticated", user: { id: "u1" } as never });
    const demo = demoGridDaily();
    const held = country && asked;
    const start = vi.fn(async (...args: [string, string, string?]) => ({ ...(await demo.start(...args)), ...(held && { country: held }) }));
    const kickOff = vi.fn(async () => { throw new TypeError("network"); });
    render(<QueryClientProvider client={new QueryClient()}><GridDailyGame locale="en" initialDay={DEMO_DAY} initialCountry="tr" api={{ ...demo, start, kickOff }} onExit={() => {}} /></QueryClientProvider>);
    await tick(50);
    fireEvent.click(document.querySelector('[data-daily-action="kickoff"]')!);
    await tick(50);
    expect(start.mock.calls).toEqual([[DEMO_DAY, "en", "tr"], [DEMO_DAY, "en", asked]]);
  });

  it("who signs in from a friend's day that is over gets today's own board on the same page", async () => {
    const { calls } = await opened({ initialDay: "2026-12-30", initialCountry: "tr" }, async () => undefined);
    expect(calls.mock.calls).toEqual([["2026-12-30", "en", "tr"]]);
    fireEvent.click(screen.getByText("Sign in"));
    await tick(50);
    expect(calls).toHaveBeenCalledTimes(1);
    act(() => { useAuthStore.setState({ status: "authenticated", user: { id: "u1" } as never }); });
    await tick(50);
    expect(calls.mock.calls.slice(1)).toEqual([["2026-12-31", "en"]]);
  });

  it("without a country in the link: a guest gets an older day on a plain visit, and is asked to sign in when the link names the open day", async () => {
    const refused = async (day: string) => { if (day === "2026-12-31") await refuse("sign_in_for_today", 403)(); };
    const { calls } = await opened({}, refused);
    expect(calls.mock.calls).toEqual([["2026-12-31", "en"], ["2026-12-30", "en"]]);
    cleanup();
    const linked = await opened({ initialDay: "2026-12-31" }, refused);
    expect(linked.calls.mock.calls).toEqual([["2026-12-31", "en"]]);
    fireEvent.click(screen.getByText("Sign in"));
    expect(consumePostAuthRedirect()).toBe("/daily-grid");
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GridWallStageProps } from "@/features/football-grid/stage/GridWallStage";
import { DEMO_ANSWERS, DEMO_DAY, demoGridDaily } from "@/features/five-demo/gridDaily.demo";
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
});

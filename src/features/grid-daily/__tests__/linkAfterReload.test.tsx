import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DEMO_DAY, demoGridDaily } from "@/features/five-demo/gridDaily.demo";
import { DailyGameApiError } from "@/lib/repositories/dailyGameApi";
import { consumePostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useAuthStore } from "@/stores/auth.store";

const server = vi.hoisted(() => ({ api: {} as Record<string, unknown> }));
vi.mock("../gridDaily.api", async (real) => ({ ...(await real<object>()), gridDailyApi: new Proxy({}, { get: (_, name: string) => server.api[name] }) }));
vi.mock("next/navigation", async (real) => ({ ...(await real<object>()), useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams(window.location.search) }));
const { default: GridDailyPage } = await import("@/app/(app)/daily-grid/page");

beforeEach(() => { vi.useFakeTimers(); useAuthStore.setState({ status: "authenticated", user: { id: "u1" } as never }); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

it("the daily grid never touches the address: at every moment a reload opens the same day of the same country", async () => {
  const demo = demoGridDaily();
  const start = vi.fn(async (...args: Parameters<typeof demo.start>) => ({ ...(await demo.start(...args)), country: "tr" }));
  let hang = true;
  server.api = { ...demo, start: async (...args: Parameters<typeof demo.start>) => { const run = await start(...args); if (hang) await new Promise(() => {}); return run; } };
  const address = `/daily-grid?dia=${DEMO_DAY}&c=tr`;
  window.history.replaceState(null, "", address);
  const replaced = vi.spyOn(window.history, "replaceState");
  const pushed = vi.spyOn(window.history, "pushState");
  const open = async () => {
    const page = render(<QueryClientProvider client={new QueryClient()}><GridDailyPage /></QueryClientProvider>);
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    return page;
  };
  const same = () => {
    expect(start).toHaveBeenLastCalledWith(DEMO_DAY, expect.any(String), "tr");
    expect(window.location.pathname + window.location.search).toBe(address);
  };
  // Reloaded before the server has answered, with the board up but not kicked off, and with the clock running.
  (await open()).unmount(); same();
  hang = false;
  (await open()).unmount(); same();
  const page = await open();
  fireEvent.click(document.querySelector('[data-daily-action="kickoff"]')!);
  await act(async () => { await vi.advanceTimersByTimeAsync(2_000); });
  same(); page.unmount();
  await open(); same();
  expect(start).toHaveBeenCalledTimes(4);
  expect([replaced, pushed].map((f) => f.mock.calls.length)).toEqual([0, 0]);
});

it("a player who asks for today's own board, because the linked one is gone, keeps it after a reload", async () => {
  const demo = demoGridDaily();
  const start = vi.fn(async (...args: Parameters<typeof demo.start>) => { if (args[2]) throw new DailyGameApiError("not_found", 404); return demo.start(...args); });
  server.api = { ...demo, start };
  window.history.replaceState(null, "", `/daily-grid?dia=${DEMO_DAY}&c=zz`);
  const open = async () => {
    const page = render(<QueryClientProvider client={new QueryClient()}><GridDailyPage /></QueryClientProvider>);
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    return page;
  };
  const page = await open();
  fireEvent.click(document.querySelector('[data-daily-action="own-day"]')!);
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  expect(window.location.search).toBe("");
  page.unmount();
  await open();
  expect(document.querySelector('[data-daily-action="own-day"]')).toBeNull();
  expect(start.mock.lastCall![2]).toBeUndefined();
});

it("their own board, asked for in place of a dead link and finished, gives way to the next day's like on any visit", async () => {
  const demo = demoGridDaily();
  const start = vi.fn(async (...args: Parameters<typeof demo.start>) => {
    if (args[2]) throw new DailyGameApiError("not_found", 404);
    const run = await demo.start(...args);
    return { ...run, state: { ...run.state, done: true } };
  });
  server.api = { ...demo, start };
  window.history.replaceState(null, "", `/daily-grid?dia=${DEMO_DAY}&c=zz`);
  render(<QueryClientProvider client={new QueryClient()}><GridDailyPage /></QueryClientProvider>);
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  fireEvent.click(document.querySelector('[data-daily-action="own-day"]')!);
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  const before = start.mock.calls.length;
  vi.setSystemTime(Date.now() + 3 * 86_400_000);
  await act(async () => { document.dispatchEvent(new Event("visibilitychange")); await vi.advanceTimersByTimeAsync(50); });
  expect(start.mock.calls.length).toBeGreaterThan(before);
});

it("a guest who has seen a friend's day and signs in for today's leaves the friend's day behind, in the address too", async () => {
  useAuthStore.setState({ status: "anonymous", user: null } as never);
  server.api = demoGridDaily() as never;
  window.history.replaceState(null, "", `/daily-grid?dia=${DEMO_DAY}&c=tr`);
  render(<QueryClientProvider client={new QueryClient()}><GridDailyPage /></QueryClientProvider>);
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  expect(window.location.search).toBe(`?dia=${DEMO_DAY}&c=tr`);
  fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
  expect([window.location.search, consumePostAuthRedirect()]).toEqual(["", "/daily-grid"]);
});

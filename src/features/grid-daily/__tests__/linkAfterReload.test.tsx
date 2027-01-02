import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DEMO_DAY, demoGridDaily } from "@/features/five-demo/gridDaily.demo";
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

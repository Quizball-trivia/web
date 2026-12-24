import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("next/navigation", () => ({ usePathname: () => "/es/juegos-de-futbol/buscaminas-futbolero", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/image", () => ({ default: (props: { alt: string }) => <span data-img={props.alt} /> }));
vi.mock("@/lib/sounds/gameSounds", async (importOriginal) => ({ ...(await importOriginal<object>()), playSfx: vi.fn() }));
vi.mock("../buscaminas.analytics", async (importOriginal) => {
  const real = await importOriginal<typeof import("../buscaminas.analytics")>();
  const spies = Object.fromEntries(Object.keys(real).filter((k) => k.startsWith("track")).map((k) => [k, vi.fn()]));
  return { ...real, ...spies };
});
const api = vi.hoisted(() => ({ start: vi.fn(), tap: vi.fn(), bank: vi.fn(), next: vi.fn(), leaderboard: vi.fn() }));
vi.mock("@/lib/repositories/buscaminas.repo", async (importOriginal) => ({ ...(await importOriginal<object>()), buscaminasApi: api }));

import { BuscaminasGame } from "../BuscaminasGame";
import * as analytics from "../buscaminas.analytics";
import { useAuthStore } from "@/stores/auth.store";

const board = (day: string) => ({
  day, number: 3, contentVersion: 7,
  rounds: Array.from({ length: 20 }, (_, r) => ({
    id: `${day}-${r + 1}`, difficulty: "easy", prompt: { es: `Consigna ${r + 1}`, en: `Prompt ${r + 1}` },
    cards: Array.from({ length: 16 }, (_, i) => ({ id: `r${r}c${i}`, name: `Jugador ${r}-${i}`, img: `/buscaminas/v1/p/${i}.webp` })),
  })),
});
const runState = (version: number, picked: string[]) => ({
  run: { id: "run-1", version },
  state: { day: "d", round: 0, picked, found: picked.length, mine: null, settled: null, results: [], done: false, score: 0, ranked: false },
});
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
const offline = () => new TypeError("Load failed");
const fetchMock = vi.fn();

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  Object.values(api).forEach((fn) => fn.mockReset());
  useAuthStore.setState({ status: "anonymous", user: null } as never);
  fetchMock.mockImplementation(async (url: string) => (url.endsWith("/boards") ? json({ days: {} }) : json(board(url.split("/").pop()!.split("?")[0]))));
  vi.stubGlobal("fetch", fetchMock);
  api.start.mockResolvedValue(runState(0, []));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

async function openBoardAndTap() {
  render(<BuscaminasGame locale="es" />);
  fireEvent.click(await screen.findByRole("button", { name: "Jugar" }));
  const card = await screen.findByRole("button", { name: /Jugador 0-0/ });
  await act(async () => { fireEvent.click(card); });
  return card;
}
const connectionLost = () => screen.queryByText("Se cortó la conexión. Prueba de nuevo.");

describe("Buscaminas when a move gets no answer from the server", () => {
  it("shows the move when the server had already applied it (answer lost on the way back)", async () => {
    api.tap.mockRejectedValueOnce(offline());
    api.start.mockResolvedValueOnce(runState(0, [])).mockResolvedValueOnce(runState(1, ["r0c0"]));
    const card = await openBoardAndTap();
    await waitFor(() => expect(card).toHaveAttribute("aria-pressed", "true"), { timeout: 4000 });
    expect(connectionLost()).toBeNull();
    expect(api.tap).toHaveBeenCalledTimes(1);
  });

  it("sends the move again when the server never saw it", async () => {
    api.tap.mockRejectedValueOnce(offline()).mockResolvedValueOnce({ ...runState(1, ["r0c0"]), ok: true });
    const card = await openBoardAndTap();
    await waitFor(() => expect(card).toHaveAttribute("aria-pressed", "true"), { timeout: 4000 });
    expect(connectionLost()).toBeNull();
    expect(api.tap).toHaveBeenCalledTimes(2);
    expect(api.tap.mock.calls[1][0]).toMatchObject({ run: { id: "run-1", version: 0 } });
  });

});

describe("Buscaminas recovery edge cases", () => {
  const mineOn = (version: number, cardId: string, extra: string[] = []) => ({
    run: { id: "run-1", version },
    state: { day: "d", round: 0, picked: extra, found: extra.length, mine: cardId, settled: { outcome: "mine", found: extra.length, points: 0, reveal: null }, results: [], done: false, score: 0, ranked: false },
  });

  it("a late original request that settles the round still counts once (resend meets stale_state)", async () => {
    const { BuscaminasApiError } = await vi.importActual<typeof import("@/lib/repositories/buscaminas.repo")>("@/lib/repositories/buscaminas.repo");
    api.tap.mockRejectedValueOnce(offline()).mockRejectedValueOnce(new BuscaminasApiError("stale_state", 409));
    api.start.mockResolvedValueOnce(runState(0, [])).mockResolvedValueOnce(runState(0, [])).mockResolvedValueOnce(mineOn(1, "r0c0"));
    await openBoardAndTap();
    await waitFor(() => expect(analytics.trackRoundEnd).toHaveBeenCalledTimes(1), { timeout: 4000 });
    expect(analytics.trackRoundEnd).toHaveBeenCalledWith(expect.objectContaining({ outcome: "mine" }));
    expect(analytics.trackActionRecovered).toHaveBeenCalledTimes(1);
    expect(connectionLost()).toBeNull();
  });
});

describe("Buscaminas when the server refuses a move", () => {
  it("never resends or re-syncs: the refusal is handled as before", async () => {
    const { BuscaminasApiError } = await vi.importActual<typeof import("@/lib/repositories/buscaminas.repo")>("@/lib/repositories/buscaminas.repo");
    api.tap.mockRejectedValue(new BuscaminasApiError("day_over", 409));
    await openBoardAndTap();
    await waitFor(() => expect(analytics.trackActionError).toHaveBeenCalledWith(expect.objectContaining({ status: 409, code: "day_over" })));
    await new Promise((resolve) => setTimeout(resolve, 1200));
    expect(api.tap).toHaveBeenCalledTimes(1);
    expect(api.start).toHaveBeenCalledTimes(1);
    expect(analytics.trackActionRecovered).not.toHaveBeenCalled();
  });
});

it("asks for the list of boards again after a failure", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    const lists = () => fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/boards")).length;
    let fail = true;
    fetchMock.mockImplementation(async (url: string) => {
      if (!url.endsWith("/boards")) return json(board(url.split("/").pop()!.split("?")[0]));
      if (fail) throw offline();
      return json({ days: {} });
    });
    render(<BuscaminasGame locale="es" />);
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    expect(lists()).toBe(1);
    fail = false;
    await act(async () => { await vi.advanceTimersByTimeAsync(5_100); });
    expect(lists()).toBe(2);
    await act(async () => { await vi.advanceTimersByTimeAsync(20_000); });
    expect(lists()).toBe(2);
  } finally { vi.useRealTimers(); }
});

it("waits for the list of boards before it starts by itself, and starts when the list cannot be had", async () => {
  let fail: (e: Error) => void = () => {};
  fetchMock.mockImplementation(async (url: string) => {
    if (!url.endsWith("/boards")) return json(board(url.split("/").pop()!.split("?")[0]));
    return new Promise((_, reject) => { fail = reject; });
  });
  render(<BuscaminasGame locale="es" />);
  await act(async () => { await new Promise((r) => setTimeout(r, 60)); });
  expect(api.start).not.toHaveBeenCalled();
  await act(async () => { fail(offline()); });
  await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
});

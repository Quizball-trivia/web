import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("rewards finish events", () => {
  beforeEach(() => { vi.resetModules(); vi.stubEnv("NEXT_PUBLIC_SEASON_3", "1"); });
  afterEach(() => vi.unstubAllEnvs());

  it("maps daily-game API bases and Draft paths to the backend finish sources", async () => {
    const { finishSourceFor } = await import("../finishEvents");
    expect(finishSourceFor("/api/v1/pistas", "/move")).toBe("pistas");
    expect(finishSourceFor("/api/v1/shared-player", "/answer")).toBe("shared_player");
    expect(finishSourceFor("/api/v1/tenable", "/answer")).toBe("tenable_daily");
    expect(finishSourceFor("/api/v1/codenames/words/daily", "/flip")).toBe("codenames_daily");
    expect(finishSourceFor("/api/v1/draft", "/play/free/finish")).toBe("draft_free");
    expect(finishSourceFor("/api/v1/draft", "/budget/finish")).toBe("draft_budget");
    expect(finishSourceFor("/api/v1/unknown", "/x")).toBeNull();
  });

  it("notifies once, only for a run seen unfinished and then finished (not a reopened finished run, not practice)", async () => {
    const { observeRunResponse, FINISH_EVENT } = await import("../finishEvents");
    const { useAuthStore } = await import("@/stores/auth.store");
    useAuthStore.setState({ status: "authenticated" });
    const seen: unknown[] = [];
    const listener = (e: Event) => seen.push((e as CustomEvent).detail);
    window.addEventListener(FINISH_EVENT, listener);
    observeRunResponse("/api/v1/pistas", "/start", { run: { id: "done-before" }, state: { done: true, ranked: true } });
    observeRunResponse("/api/v1/pistas", "/start", { run: { id: "r1" }, state: { done: false, ranked: true } });
    observeRunResponse("/api/v1/pistas", "/guess", { run: { id: "r1" }, state: { done: true, ranked: true } });
    observeRunResponse("/api/v1/pistas", "/current", { run: { id: "r1" }, state: { done: true, ranked: true } });
    observeRunResponse("/api/v1/ultimo", "/start", { run: { id: "p1" }, state: { done: false, ranked: false } });
    observeRunResponse("/api/v1/ultimo", "/answer", { run: { id: "p1" }, state: { done: true, ranked: false } });
    observeRunResponse("/api/v1/buscaminas", "/start", { run: { id: "b1" }, state: { done: false, dailyDone: false, ranked: true } });
    observeRunResponse("/api/v1/buscaminas", "/tap", { run: { id: "b1" }, state: { done: false, dailyDone: true, ranked: true } });
    window.removeEventListener(FINISH_EVENT, listener);
    expect(seen).toEqual([{ source: "pistas", ref: "r1" }, { source: "buscaminas", ref: "b1" }]);
  });

  it("a guest's practice run (closed days only) notifies, for the guest tray", async () => {
    const { observeRunResponse, FINISH_EVENT } = await import("../finishEvents");
    const { useAuthStore } = await import("@/stores/auth.store");
    useAuthStore.setState({ status: "anonymous" });
    const seen: unknown[] = [];
    const listener = (e: Event) => seen.push((e as CustomEvent).detail);
    window.addEventListener(FINISH_EVENT, listener);
    observeRunResponse("/api/v1/pistas", "/start", { run: { id: "g1" }, state: { done: false, ranked: false } });
    observeRunResponse("/api/v1/pistas", "/guess", { run: { id: "g1" }, state: { done: true, ranked: false } });
    window.removeEventListener(FINISH_EVENT, listener);
    expect(seen).toEqual([{ source: "pistas", ref: "g1" }]);
  });

  it("does nothing while Season 3 is off", async () => {
    vi.stubEnv("NEXT_PUBLIC_SEASON_3", "");
    const { observeRunResponse, FINISH_EVENT } = await import("../finishEvents");
    const listener = vi.fn();
    window.addEventListener(FINISH_EVENT, listener);
    observeRunResponse("/api/v1/pistas", "/start", { run: { id: "r2" }, state: { done: false, ranked: true } });
    observeRunResponse("/api/v1/pistas", "/guess", { run: { id: "r2" }, state: { done: true, ranked: true } });
    window.removeEventListener(FINISH_EVENT, listener);
    expect(listener).not.toHaveBeenCalled();
  });
});

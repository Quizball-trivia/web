import { describe, expect, it, vi } from "vitest";

const calls: Array<{ path: string; body: unknown }> = [];
vi.mock("@/lib/repositories/dailyGameApi", async (original) => ({
  ...(await original<typeof import("@/lib/repositories/dailyGameApi")>()),
  createDailyGameCall: () => async (path: string, _method: string, body: unknown) => {
    calls.push({ path, body });
    // An older server: no nation, no rivalTarget.
    return { run: { id: "r1", version: 2 }, state: { target: 5, positions: [0, 2, 2, 2] } };
  },
}));

const { asNation, footballRaceDailyApi } = await import("../race.daily");
type State = import("../race.daily").RaceDailyState;

// INVENTED nations (public repo).
const L = (en: string) => ({ en, es: en });
const state: State = {
  day: "2031-01-02", open: false, deadline: null, serverNow: "2031-01-02T12:00:00.000Z", done: false, score: 0, ranked: true,
  release: "t", cutoff: "2031-01-01", source: L("Invented"), tournament: { id: "TT", label: L("Test Cup") },
  racers: ["AAA", "BBB", "CCC", "DDD"].map((id) => ({ id, code: id, flag: "xx", name: L(`Nation ${id}`) })),
  nation: null, target: 5, rivalTarget: 3, positions: [0, 2, 2, 2],
  eras: [], families: [], metrics: [], stats: [], results: [], result: null, picks: 0,
};

describe("choosing a nation", () => {
  it("sends the choice to /choose and a pick to /pick", async () => {
    calls.length = 0;
    const run = { run: { id: "r1", version: 1 }, state };
    const chosen = await footballRaceDailyApi.answer(run, "BBB", "en", { move: "choose" });
    await footballRaceDailyApi.answer(run, "TT.all:wins", "en");
    expect(calls).toEqual([
      { path: "/choose", body: { runId: "r1", version: 1, nation: "BBB" } },
      { path: "/pick", body: { runId: "r1", version: 1, stat: "TT.all:wins" } },
    ]);
    expect(chosen.result).toBe("choose");
  });

  it("an older server's run keeps playing as before: no choice, rivals 2 ahead", async () => {
    const r = await footballRaceDailyApi.answer({ run: { id: "r1", version: 1 }, state }, "TT.all:wins", "en");
    expect(r.state.nation).toBeUndefined();
    expect(r.state.rivalTarget).toBe(3);
  });

  it("racing as a nation puts it in seat 0 and keeps the rest in the day's order", () => {
    expect(asNation(state, "CCC").racers.map((r) => r.id)).toEqual(["CCC", "AAA", "BBB", "DDD"]);
    expect(asNation(state, "ZZZ")).toBe(state);
  });
});

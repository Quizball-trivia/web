import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { namedIds, startMarker, type Marker } from "../marks";

vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: vi.fn() }));

const SELF = "11111111-1111-4111-8111-111111111111";
const PERSON = "22222222-2222-4222-8222-222222222222";
const COMPUTER = "33333333-3333-4333-8333-333333333333";
const ROOM = "44444444-4444-4444-8444-444444444444";

const found = (payload: unknown) => {
  const all: Array<[string | null, string]> = [];
  namedIds(payload, (id, name) => all.push([id, name]));
  return all;
};

describe("namedIds", () => {
  it("reads the shapes the API and the socket use", () => {
    expect(found({ entries: [{ user_id: PERSON, nickname: "Ann" }] })).toEqual([[PERSON, "Ann"]]);
    expect(found([{ opponent: { id: COMPUTER, username: "Bob" } }])).toEqual([[COMPUTER, "Bob"]]);
    expect(found({ opponentId: COMPUTER, opponentUsername: "Bob" })).toEqual([[COMPUTER, "Bob"]]);
    expect(found({ seatId: "seat-2", userId: null, displayName: "Cat" })).toEqual([[null, "Cat"]]);
  });

  it("passes over what is not a player, and a payload that holds itself", () => {
    const loop: Record<string, unknown> = { id: "not-a-uuid", username: "Dan" };
    loop.self = loop;
    expect(found(loop)).toEqual([]);
    expect(found({ id: PERSON, name: "A category" })).toEqual([]);
  });
});

describe("startMarker", () => {
  const ask = vi.fn(async (ids: string[]) => ({ people: ids.filter((id) => id === PERSON), computers: ids.filter((id) => id === COMPUTER) }));
  let marker: Marker;
  const kind = (id: string) => document.getElementById(id)!.getAttribute("data-account-kind");
  const settle = () => vi.advanceTimersByTimeAsync(1_000);

  beforeEach(() => {
    vi.useFakeTimers();
    ask.mockClear();
    document.body.innerHTML = '<b id="a">Ann</b><b id="b"> Bob </b><b id="c">Me</b><b id="d">Room of Ann</b><b id="e">@Bob</b><b id="f">Lobby</b>';
    marker = startMarker(document.body, SELF, ask);
  });
  afterEach(() => {
    marker.stop();
    vi.useRealTimers();
  });

  const payload = [
    { id: PERSON, username: "Ann" }, { userId: COMPUTER, username: "Bob" }, { id: SELF, username: "Me" }, { id: ROOM, displayName: "Lobby" },
  ];

  it("marks people and computer players, not himself, a room or a text that only holds a name", async () => {
    marker.read(payload);
    await settle();
    expect(["a", "b", "c", "d", "e", "f"].map(kind)).toEqual(["person", "computer", null, null, "computer", null]);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask.mock.calls[0][0]).not.toContain(SELF);
    marker.read(payload);
    await settle();
    // Each id is asked about once.
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("follows the page: a name drawn later is marked, one that changed loses its mark", async () => {
    marker.read(payload);
    await settle();
    document.body.insertAdjacentHTML("beforeend", '<i id="g">Bob</i>');
    document.getElementById("b")!.firstChild!.nodeValue = "Waiting";
    await settle();
    expect(kind("g")).toBe("computer");
    expect(kind("b")).toBeNull();
  });

  it("leaves a name unmarked when players of both kinds have it", async () => {
    marker.read([{ id: PERSON, username: "Ann" }, { id: COMPUTER, username: "Ann" }]);
    await settle();
    expect(kind("a")).toBeNull();
  });

  it("never marks his own name, also when another player has the same one", async () => {
    marker.read([{ id: COMPUTER, username: "Me" }, { id: SELF, username: "Me" }]);
    await settle();
    expect(kind("c")).toBeNull();
  });

  it("does not ask about a player again while the answer is on its way", async () => {
    let answer = () => {};
    ask.mockImplementationOnce(() => new Promise((done) => { answer = () => done({ people: [PERSON], computers: [COMPUTER] }); }));
    marker.read(payload);
    await settle();
    marker.read(payload);
    await settle();
    expect(ask).toHaveBeenCalledTimes(1);
    answer();
    await settle();
    expect(kind("a")).toBe("person");
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("asks again after a failure, and takes every mark off when stopped", async () => {
    ask.mockRejectedValueOnce(new Error("offline"));
    marker.read(payload);
    await settle();
    expect(kind("a")).toBeNull();
    await vi.advanceTimersByTimeAsync(6_000);
    expect(kind("a")).toBe("person");
    marker.stop();
    expect(document.querySelector("[data-account-kind]")).toBeNull();
  });
});

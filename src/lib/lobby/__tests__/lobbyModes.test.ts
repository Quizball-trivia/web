import { describe, expect, it } from "vitest";
import {
  auctionRoomSize,
  canHostStart,
  choicePlayable,
  isDuelGameEnabled, isRoomGameEnabled,
} from "../lobbyModes";

describe("lobby mode capability map (web mirror)", () => {
  it("a room game takes 2 to 6 players and must be known and enabled", () => {
    expect(canHostStart("room_game", 1)).toBe(false);
    expect(canHostStart("room_game", 2)).toBe(true);
    expect(canHostStart("room_game", 6)).toBe(true);
    expect(canHostStart("room_game", 7)).toBe(false);
    expect(isRoomGameEnabled("aproximado", ["aproximado"])).toBe(true);
    expect(isRoomGameEnabled("aproximado", [])).toBe(false);
    expect(isRoomGameEnabled("chess", ["aproximado"])).toBe(false);
  });

  it("a duel game must be known and enabled", () => {
    expect(isDuelGameEnabled("pistas", ["pistas"])).toBe(true);
    expect(isDuelGameEnabled("buscaminas", ["pistas"])).toBe(false);
    expect(isDuelGameEnabled("chess", ["pistas"])).toBe(false);
    expect(isDuelGameEnabled(null, ["pistas"])).toBe(false);
    expect(isDuelGameEnabled("ultimo", ["ultimo"])).toBe(true);
    expect(isDuelGameEnabled("ultimo", ["buscaminas", "pistas"])).toBe(false);
  });

});

describe("room games with their own seat count", () => {
  it("Football Horserace seats 2 to 4; the other room games keep 6", () => {
    expect(choicePlayable({ gameMode: "room_game", roomGame: "football_race" })).toBe(4);
    expect(choicePlayable({ gameMode: "room_game", roomGame: "name_chain" })).toBe(6);
    expect(choicePlayable({ gameMode: "auction" })).toBe(3);
    expect(canHostStart("room_game", 4, "football_race")).toBe(true);
    expect(canHostStart("room_game", 5, "football_race")).toBe(false);
    expect(canHostStart("room_game", 5, "name_chain")).toBe(true);
  });
});

describe("the size of a friendly auction room is the server's call", () => {
  it("is the legacy three seats (one may start, bots fill) until the server says otherwise", () => {
    expect(auctionRoomSize(null)).toEqual({ min: 1, max: 3 });
    expect(auctionRoomSize({ enabled: false, maxPlayers: 0 })).toEqual({ min: 1, max: 3 });
    expect(choicePlayable({ gameMode: "auction" }, auctionRoomSize(null))).toBe(3);
    expect(canHostStart("auction", 1, null, auctionRoomSize(null))).toBe(true);
    expect(canHostStart("auction", 4, null, auctionRoomSize(null))).toBe(false);
  });

  it("is two to ten people with Auction 2.0", () => {
    const room = auctionRoomSize({ enabled: true, maxPlayers: 10 });
    expect(room).toEqual({ min: 2, max: 10 });
    expect(choicePlayable({ gameMode: "auction" }, room)).toBe(10);
    expect(canHostStart("auction", 1, null, room)).toBe(false);
    expect(canHostStart("auction", 2, null, room)).toBe(true);
    expect(canHostStart("auction", 10, null, room)).toBe(true);
    expect(canHostStart("auction", 11, null, room)).toBe(false);
    // Other modes do not read it.
    expect(choicePlayable({ gameMode: "football_grid" }, room)).toBe(2);
    expect(canHostStart("football_grid", 2, null, room)).toBe(true);
  });

  it("reads a room that already holds more than three as an Auction 2.0 room while the answer is unknown", () => {
    expect(auctionRoomSize(null, 5)).toEqual({ min: 2, max: 10 });
    expect(auctionRoomSize(undefined, 3)).toEqual({ min: 1, max: 3 });
    // A known answer wins.
    expect(auctionRoomSize({ enabled: false, maxPlayers: 0 }, 5)).toEqual({ min: 1, max: 3 });
  });
});

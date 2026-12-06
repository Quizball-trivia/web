import { describe, expect, it } from "vitest";
import {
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

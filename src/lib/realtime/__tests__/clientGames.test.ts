import { describe, expect, it } from "vitest";
import { ROOM_CLIENT_GAMES } from "@/features/room/roomGames";
import { ROOM_GAMES } from "@/lib/lobby/lobbyModes";
import { CLIENT_GAME_VERSIONS, CLIENT_ROOM_GAMES } from "../clientGames";

describe("declared room games", () => {
  it("the handshake declares exactly the games the room screen can draw", () => {
    expect([...CLIENT_ROOM_GAMES, ...CLIENT_GAME_VERSIONS].sort()).toEqual([...ROOM_CLIENT_GAMES].sort());
  });
  it("Season 3 off: exactly the pre-Season 3 handshake (no Kick Off versions, no online-only tables)", () => {
    const on = process.env.NEXT_PUBLIC_SEASON_3 === "1";
    for (const v of ["zone_match@2", "zone_match@6", "zone_match@7"]) expect(CLIENT_GAME_VERSIONS.includes(v)).toBe(on);
    // The turn-by-turn draft is gone from this build: it must never be dealt one.
    for (const v of ["zone_match@4", "zone_match@5"]) expect(CLIENT_GAME_VERSIONS.includes(v)).toBe(false);
    for (const g of ["minuto", "buscaminas", "pistas", "ultimo"]) expect(CLIENT_ROOM_GAMES.includes(g)).toBe(on);
    if (!on) {
      expect(CLIENT_ROOM_GAMES).toEqual(["aproximado", "shared_player", "name_chain", "tenable", "football_race", "codenames", "dato_falso", "conexiones", "darts501", "draft", "zone_match"]);
      expect(CLIENT_GAME_VERSIONS).toEqual(["codenames@2", "codenames@3"]);
    }
  });
  it("every lobby room game is declared", () => {
    // (Countdown, Career Path and Football Treble come with Season 3.)
    const season3Only = ["countdown", "career_path", "football_treble"];
    for (const game of ROOM_GAMES) if (!season3Only.includes(game)) expect(CLIENT_ROOM_GAMES).toContain(game);
  });
});

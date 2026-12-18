import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  SEASON_3_ENABLED: true,
  RANKED_V2_ENABLED: true,
  ZONE_BOT_ENABLED: true,
}));

import { findDemoMode } from "@/features/demos/demoModes";
import { buildSeason3Cards } from "../season3Cards";
import { gameActions, gameBoard, gamePagePath } from "../gamePage/gameActions";

const cards = (done: (slug: string) => boolean = () => false) => buildSeason3Cards({
  online: [
    { id: "ranked", title: "Kick Off", description: "" },
    { id: "grid", title: "Tic Tac Toe", description: "" },
    { id: "codenames", title: "Codenames", description: "" },
    { id: "auction", title: "Auction", description: "" },
  ],
  pages: [{ slug: "football-treble", title: "Treble", description: "", href: "/football-treble" }],
  dailyModes: ["daily-careerPath", "tenable"].map((slug) => findDemoMode(slug)!),
  coinModes: [],
  newSlugs: [],
  locale: "en",
  isDailyCompleted: (mode) => done(mode.slug),
  coinRewardFor: () => undefined,
});
const card = (slug: string, done?: (slug: string) => boolean) => cards(done).find((entry) => entry.slug === slug)!;
const summary = (slug: string, openOnline: string[] = [], done?: (slug: string) => boolean) =>
  gameActions(card(slug, done), { openOnline: new Set(openOnline), roomGames: ["tenable", "codenames"], duelGames: [] })
    .map((action) => `${action.kind}${action.done ? "(done)" : ""} ${action.href}`);

describe("game page actions", () => {
  it("gives Kick Off its queue and the friend hub", () => {
    expect(gameActions(card("match"), { openOnline: new Set(), roomGames: ["zone_match"] })).toContainEqual({ kind: "friends", href: "/friend/room/new?room=zone_match" });
    expect(summary("match")).toEqual(["online /ranked2", "friends /play/friend"]);
  });

  it("gives Tic Tac Toe and Auction their matchmaking, a private room and Tic Tac Toe's daily grid", () => {
    expect(summary("mini-football-grid")).toEqual(["online /tic-tac-toe?source=matchmaking&pack=european", "friends /friend/room/new?game=football_grid", "play /daily-grid"]);
    expect(summary("auction")).toEqual(["online /auction", "friends /friend/room/new?game=auction"]);
  });

  it("offers an online-kit game's queue only while it is open, and its room when room games allow it", () => {
    expect(summary("tenable", ["tenable"])[0]).toBe("online /online/tenable");
    expect(summary("tenable")).not.toContainEqual(expect.stringMatching(/^online/));
    expect(summary("tenable")).toContain("friends /friend/room/new?room=tenable");
  });

  it("reserves the daily button for Sky Shot", () => {
    const actions = gameActions({ ...card("tenable"), slug: "sky-shot" }, { openOnline: new Set() });
    expect(actions.map(a => a.kind)).toEqual(["daily"]);
    expect(summary("tenable").some(a => a.startsWith("play "))).toBe(true);
    expect(summary("football-codenames")).toContain("play /codenames");
  });

  it("marks a finished daily as done and keeps a page game's own page", () => {
    expect(summary("daily-careerPath", [], (slug) => slug === "daily-careerPath")).toEqual(["play(done) /daily/challenges/career-path"]);
    // Football Treble's table is unranked: its queue is open whatever the ranked release state says, while the room
    // game is switched on (its kill switch takes the table and friends away, practice stays).
    expect(summary("football-treble")).toEqual(["play /football-treble"]);
    expect(gameActions(card("football-treble"), { openOnline: new Set(), roomGames: ["football_treble"], duelGames: [] }).map((a) => `${a.kind} ${a.href}`))
      .toEqual(["online /online/football-treble", "friends /friend/room/new?room=football_treble", "play /football-treble"]);
  });

  it("shows a rank-layer table only while that game's queue is open", () => {
    expect(gameBoard("match", new Set())).toBe("ranked");
    expect(gameBoard("tenable", new Set())).toBeNull();
    expect(gameBoard("tenable", new Set(["tenable"]))).toBe("tenable");
    expect(gameBoard("daily-careerPath", new Set())).toBeNull();
    expect(gamePagePath("daily-statSniper")).toBe("/play/game/daily-statSniper");
  });
});

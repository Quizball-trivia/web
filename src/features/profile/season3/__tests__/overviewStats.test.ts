import { describe, expect, it } from "vitest";
import type { PlayStatsResponse } from "../collection/api";
import { playRecord } from "../overviewStats";

const stats = (over: Partial<PlayStatsResponse> = {}): PlayStatsResponse => ({
  visibility: "everyone",
  visible: true,
  totals: { ms: 1, recentMs: 1, plays: 4 },
  games: [
    { game: "mini-football-grid", ms: 1, recentMs: 1, plays: 2, wins: 0, decided: 2, lastPlayedAt: "2026-12-21T10:00:00.000Z", bestTier: null },
    { game: "match", ms: 1, recentMs: 1, plays: 1, wins: 1, decided: 1, lastPlayedAt: "2026-12-21T10:00:00.000Z", bestTier: null },
    { game: "auction", ms: 1, recentMs: 1, plays: 1, wins: 0, decided: 1, lastPlayedAt: "2026-12-21T10:00:00.000Z", bestTier: null },
  ],
  ...over,
});

describe("playRecord (Overview tiles)", () => {
  it("counts every game, as the Stats tab does", () => {
    expect(playRecord(stats())).toEqual({ gamesPlayed: 4, wins: 1, winRate: 25 });
  });

  it("gives way to the old summary when the stats are hidden, still counting or not loaded", () => {
    expect(playRecord(undefined)).toBeNull();
    expect(playRecord(stats({ visible: false }))).toBeNull();
    expect(playRecord(stats({ pending: true }))).toBeNull();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import type { MatchResultSummary } from "@/features/game/results/results.types";
import type { GameStageRouterPartnerMode } from "@/features/game/GameStageRouter";

const listeners = vi.hoisted(() => new Map<string, (payload: unknown) => void>());
const routerResult = vi.hoisted(() => ({ value: null as null | Parameters<GameStageRouterPartnerMode["renderResult"]>[0] }));

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/features/game/GameStageRouter", () => ({
  GameStageRouter: ({ partner }: { partner: GameStageRouterPartnerMode }) => (
    <>{routerResult.value ? partner.renderResult(routerResult.value) : null}</>
  ),
}));
vi.mock("@/features/game/GameConnectionIndicator", () => ({ GameConnectionIndicator: () => null }));
vi.mock("@/contexts/PlayerContext", () => ({
  PlayerProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  usePlayer: () => ({ player: { username: "fc_player" }, setPlayer: vi.fn() }),
}));
vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => <div data-testid="avatar" /> }));
vi.mock("@/lib/analytics/game-events", () => ({ markRankedQueueIntent: vi.fn() }));
vi.mock("@/lib/realtime/socket-client", () => ({
  getSocket: () => ({
    on: (event: string, handler: (payload: unknown) => void) => { listeners.set(event, handler); },
    off: (event: string, handler: (payload: unknown) => void) => { if (listeners.get(event) === handler) listeners.delete(event); },
    emit: vi.fn(),
    connected: false,
  }),
  setRealtimeTokenSource: vi.fn(),
  disconnectSocket: vi.fn(),
}));
vi.mock("@/lib/realtime/realtime-principal", () => ({
  usePartnerRealtimeStore: { getState: () => ({ setUserId: vi.fn() }) },
}));
vi.mock("../../../PartnerSessionProvider", () => ({
  usePartnerSession: () => ({ state: { status: "ready", player: { displayName: "fc_player" } } }),
}));

vi.mock("next/dynamic", () => ({ default: () => ({ resumeMatchId }: { resumeMatchId: string | null }) => <div data-testid="kick-off" data-match={resumeMatchId ?? ""} /> }));

import { useGameSessionStore } from "@/stores/gameSession.store";
import { PartnerRankedScreen } from "../PartnerRankedScreen";

const summary: MatchResultSummary = {
  selfUserId: "u-self",
  playerUsername: "fc_player",
  playerAvatar: "avatar-1",
  opponentUsername: "fc_rival",
  opponentAvatar: "avatar-2",
  playerScore: 3,
  opponentScore: 1,
  playerCorrect: 8,
  opponentCorrect: 5,
  totalQuestions: 12,
  playerQuestionResults: Array.from({ length: 12 }, (_, i) => (i < 8 ? "correct" : "wrong")),
  opponentQuestionResults: Array.from({ length: 12 }, (_, i) => (i < 5 ? "correct" : "wrong")),
  finalWinnerId: "u-self",
  isDraw: false,
  winnerDecisionMethod: "goals",
};

type ResultState = { state: string; score: number | null; refunded?: boolean; outcome?: string | null };

function renderRanked(results: ResultState[]) {
  const onFinished = vi.fn();
  const onExit = vi.fn();
  let call = 0;
  const api = {
    post: vi.fn().mockResolvedValue({ accessToken: "t", expiresAt: new Date(Date.now() + 300_000).toISOString(), userId: "u-self" }),
    get: vi.fn().mockImplementation((path: string) => {
      if (path === "state") return Promise.resolve({ userId: "u-self", activePlay: null });
      const next = results[Math.min(call++, results.length - 1)]!;
      return Promise.resolve({
        playId: "play-1", matchId: "m-1", terminalCause: null, refunded: false, outcome: "win", ...next,
      });
    }),
  };
  render(<PartnerRankedScreen gameId="ranked" api={api} onFinished={onFinished} onExit={onExit} />);
  return { api, onFinished, onExit };
}

// In steps: React commits (and starts the next effect's timer or frame) between them.
async function advance(ms: number) {
  for (let left = ms; left >= 0; left -= 100) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(Math.min(100, left));
    });
  }
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"],
  });
  routerResult.value = { matchId: "m-1", final: null, summary, cancelled: false };
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Partner ranked result", () => {
  it("shows the Quizball match result and counts the Freecroco points up, with no RP, XP or coins", async () => {
    const { onFinished } = renderRanked([{ state: "playing", score: null }, { state: "settled", score: 150 }]);
    await advance(0);

    expect(screen.getByText("Victory")).toBeTruthy();
    expect(screen.getAllByText("fc_player").length).toBeGreaterThan(0);
    expect(screen.getAllByText("fc_rival").length).toBeGreaterThan(0);
    expect(screen.getByTestId("partner-ranked-settling")).toBeTruthy();
    expect(screen.queryByTestId("partner-result-points")).toBeNull();

    await advance(1_500);
    expect(onFinished).toHaveBeenCalledWith({ playId: "play-1", score: 150 }, { ownResultScreen: true });
    const points = screen.getByTestId("partner-result-points");
    expect(points.dataset.points).toBe("150");
    expect(points.dataset.counting).toBe("true");
    expect(points.textContent).toBe("+0");

    await advance(2_500);
    expect(points.textContent).toBe("+150");
    expect(points.dataset.counting).toBe("false");
    expect(screen.getByText("points earned")).toBeTruthy();

    fireEvent.click(screen.getByText("results.matchStats"));
    expect(screen.getByText("results.accuracy")).toBeTruthy();
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/\bRP\b|results\.(xp|noXpEarned|levelAndXpToNext|newRank|playAgain|mainMenu|coins)|tiers\./);
  });

  it("explains a cancelled match instead of showing points", async () => {
    routerResult.value = { matchId: "m-1", final: null, summary: null, cancelled: true };
    const { onFinished } = renderRanked([{ state: "cancelled", score: null, refunded: true }]);
    await advance(0);
    expect(screen.getByTestId("partner-ranked-cancelled").textContent).toContain("Your play was returned.");
    expect(screen.queryByTestId("partner-result-points")).toBeNull();
    expect(onFinished).not.toHaveBeenCalled();
  });
});

describe("Which game Freecroco's ranked card opens", () => {
  const open = async (state: object) => {
    const api = {
      post: vi.fn().mockResolvedValue({ accessToken: "t", expiresAt: new Date(Date.now() + 300_000).toISOString(), userId: "u-self" }),
      get: vi.fn().mockImplementation((path: string) => Promise.resolve(path === "state" ? { userId: "u-self", activePlay: null, ...state } : { playId: "p", matchId: "m-1", state: "playing", score: null })),
    };
    render(<PartnerRankedScreen gameId="ranked" api={api} onFinished={vi.fn()} onExit={vi.fn()} />);
    await advance(0);
    return screen.queryByTestId("kick-off")?.dataset.match ?? null;
  };
  const playing = { playId: "p", state: "playing" };

  it("the old quiz from a server without Kick Off, and until the switch is on", async () => {
    expect(await open({})).toBeNull();
    cleanup();
    expect(await open({ engine: "quiz" })).toBeNull();
  });

  it("Kick Off once it is on, back in the match that is going on", async () => {
    expect(await open({ engine: "kick_off" })).toBe("");
    cleanup();
    expect(await open({ engine: "kick_off", activePlay: { ...playing, matchId: null, roomMatchId: "r-1" } })).toBe("r-1");
  });

  it("a search refused because the game has just changed opens the new one; refused again it goes home", async () => {
    const refused = { code: "PARTNER_PLAY_UNAVAILABLE", message: "", meta: { partnerCode: "game_not_available" } };
    routerResult.value = null;
    for (const now of ["kick_off", "quiz"]) {
      const onExit = vi.fn();
      const get = vi.fn().mockResolvedValueOnce({ userId: "u-self", engine: "quiz", activePlay: null }).mockResolvedValue({ userId: "u-self", engine: now, activePlay: null });
      const api = { get, post: vi.fn().mockResolvedValue({ accessToken: "t", expiresAt: new Date(Date.now() + 300_000).toISOString(), userId: "u-self" }) };
      render(<PartnerRankedScreen gameId="ranked" api={api} onFinished={vi.fn()} onExit={onExit} />);
      await advance(0);
      expect(screen.getByTestId("partner-ranked")).toBeTruthy();
      await act(async () => { listeners.get("error")!({ code: "PARTNER_PLAY_UNAVAILABLE", meta: { partnerCode: "session_ended" } }); });
      expect(get).toHaveBeenCalledTimes(1);
      act(() => useGameSessionStore.getState().setStage("playing"));
      await act(async () => { listeners.get("error")!(refused); });
      expect(get).toHaveBeenCalledTimes(1);
      act(() => useGameSessionStore.getState().setStage("matchmaking"));
      await act(async () => { listeners.get("error")!(refused); });
      await advance(0);
      expect(get).toHaveBeenCalledTimes(2);
      if (now === "kick_off") {
        expect(screen.getByTestId("kick-off")).toBeTruthy();
      } else {
        await act(async () => { listeners.get("error")!(refused); });
        expect(onExit).toHaveBeenCalledTimes(1);
      }
      cleanup();
    }
  });

  it("Resume of a match that has ended goes home instead of starting another", async () => {
    window.history.pushState({}, "", "?resume=1");
    const onExit = vi.fn();
    const api = { post: vi.fn().mockResolvedValue({ accessToken: "t", expiresAt: new Date(Date.now() + 300_000).toISOString(), userId: "u-self" }), get: vi.fn().mockResolvedValue({ userId: "u-self", engine: "kick_off", activePlay: null }) };
    render(<PartnerRankedScreen gameId="ranked" api={api} onFinished={vi.fn()} onExit={onExit} />);
    await advance(0);
    window.history.pushState({}, "", "?");
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("kick-off")).toBeNull();
  });

  it("a match already going on is finished as what it began as, whatever the switch says now", async () => {
    expect(await open({ engine: "kick_off", activePlay: { ...playing, matchId: "m-1", roomMatchId: null } })).toBeNull();
    cleanup();
    expect(await open({ engine: "quiz", activePlay: { ...playing, matchId: null, roomMatchId: "r-1" } })).toBe("r-1");
  });
});

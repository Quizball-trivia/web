"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, Loader2 } from "lucide-react";
import { GameStageRouter, type GameStageRouterPartnerMode } from "@/features/game/GameStageRouter";
import { GameConnectionIndicator } from "@/features/game/GameConnectionIndicator";
import { PlayerProvider, usePlayer } from "@/contexts/PlayerContext";
import { HideRankProvider } from "@/contexts/HideRankContext";
import { useLocale } from "@/contexts/LocaleContext";
import { QUESTION_COUNT } from "@/lib/constants/game";
import { markRankedQueueIntent } from "@/lib/analytics/game-events";
import { disconnectSocket, getSocket, setRealtimeTokenSource, type RealtimeTokenSource } from "@/lib/realtime/socket-client";
import { usePartnerRealtimeStore } from "@/lib/realtime/realtime-principal";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";
import type { MatchResultSummary } from "@/features/game/results/results.types";
import type { PartnerGameApi, PartnerGameScreenProps } from "../../game-kit/types";
import { toPartnerLocale } from "../../partnerCopy";
import { usePartnerSession } from "../../PartnerSessionProvider";
import { PartnerRankedMatchResult, type PartnerRankedPoints } from "./PartnerRankedMatchResult";
import { rankedCopy } from "./rankedCopy";
import { useRankedPlayResult } from "./useRankedPlayResult";

interface SocketTokenResponse {
  accessToken: string;
  expiresAt: string;
  userId: string;
}

export interface PartnerRankedState {
  userId: string;
  /** What the next play is played as (absent on a server from before Kick Off: the old quiz). */
  engine?: "quiz" | "kick_off";
  activePlay: { playId: string; state: "searching" | "playing"; matchId: string | null; /** Its Kick Off match. */ roomMatchId?: string | null } | null;
}

/** Refetch the handshake token this long before it expires (it lives 5 minutes). */
const TOKEN_REFRESH_LEAD_MS = 60_000;

// (Loaded only when it is played: it brings the 3D pitch.)
const PartnerKickOffScreen = dynamic(() => import("./PartnerKickOffScreen").then((m) => m.PartnerKickOffScreen), { ssr: false });

/**
 * The partner socket authenticates with a short-lived partner access token from the game endpoint (the session's
 * own token never leaves the partner session core). Cached until shortly before it expires.
 */
function partnerTokenSource(api: PartnerGameApi, onRefused: () => void): RealtimeTokenSource & { first: () => Promise<SocketTokenResponse> } {
  let cached: SocketTokenResponse | null = null;
  return {
    /** The one the page opens with (it also says who plays); the socket connects with it too. */
    async first() {
      cached = await api.post<SocketTokenResponse>("socket-token");
      return cached;
    },
    async getToken() {
      if (cached && Date.parse(cached.expiresAt) - Date.now() > TOKEN_REFRESH_LEAD_MS) return cached.accessToken;
      try {
        cached = await api.post<SocketTokenResponse>("socket-token");
        return cached.accessToken;
      } catch {
        // The session core already ended the session on a 401; anything else retries on the next attempt.
        cached = null;
        return null;
      }
    },
    onAuthRefused: () => {
      cached = null;
      onRefused();
    },
  };
}

/** Freecroco's Ranked card: the Quizball ranked flow (queue → draft → match) on a partner socket. */
export function PartnerRankedScreen({ api, onFinished, onExit }: PartnerGameScreenProps) {
  const [identity, setIdentity] = useState<{ userId: string; resumeMatchId: string | null; kickOff: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [opening, setOpening] = useState(0);
  const { locale } = useLocale();
  const copy = rankedCopy(toPartnerLocale(locale));

  const exitRef = useRef(onExit);
  useEffect(() => { exitRef.current = onExit; }, [onExit]);

  // A session that ended shows up as a 401 on any partner call: the session provider then shows "open again".
  const probeSession = useCallback(() => {
    void api.get("state").catch(() => undefined);
  }, [api]);

  useEffect(() => {
    let active = true;
    const source = partnerTokenSource(api, probeSession);
    setRealtimeTokenSource(source);
    void (async () => {
      try {
        const [token, ranked] = await Promise.all([
          source.first(),
          api.get<PartnerRankedState>("state"),
        ]);
        if (!active) return;
        // "Resume" of a match that has ended meanwhile goes home, where its result is; it never starts another play.
        if (new URLSearchParams(window.location.search).has("resume") && !ranked.activePlay) {
          exitRef.current();
          return;
        }
        const playing = ranked.activePlay?.state === "playing" ? ranked.activePlay : null;
        // A match already running is finished as what it began as; anything else is played as the partner's ranked game now.
        if (playing ? Boolean(playing.roomMatchId) : ranked.engine === "kick_off") {
          usePartnerRealtimeStore.getState().setUserId(token.userId);
          setIdentity({ userId: token.userId, resumeMatchId: playing?.roomMatchId ?? null, kickOff: true });
          return;
        }
        useRealtimeMatchStore.getState().reset();
        useRankedMatchmakingStore.getState().clearRankedMatchmaking();
        const session = useGameSessionStore.getState();
        session.startSession({ mode: "ranked", matchType: "ranked", questionCount: QUESTION_COUNT });
        // A match already running (a relaunch, a reload) is rejoined, never queued again: its play is already taken.
        const resumeMatchId = playing?.matchId ?? null;
        if (resumeMatchId) session.setStage("playing");
        else markRankedQueueIntent("mode_select");
        usePartnerRealtimeStore.getState().setUserId(token.userId);
        setIdentity({ userId: token.userId, resumeMatchId, kickOff: false });
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
      // First: what still runs on the socket must not open it again as somebody else.
      disconnectSocket();
      usePartnerRealtimeStore.getState().setUserId(null);
      useGameSessionStore.getState().reset();
      setRealtimeTokenSource(null);
    };
  }, [api, probeSession, opening]);

  useEffect(() => {
    if (!identity) return;
    const socket = getSocket();
    const onEnded = () => probeSession();
    socket.on("partner:session_ended", onEnded);
    // The partner's ranked game changed after this page asked which one it is: ask again, once.
    const onRefused = (error: { code?: string; meta?: { partnerCode?: unknown } }) => {
      if (identity.kickOff || error?.code !== "PARTNER_PLAY_UNAVAILABLE" || error.meta?.partnerCode !== "game_not_available") return;
      // Only while it searches: a draft or match already on is played to its end.
      if (useGameSessionStore.getState().stage !== "matchmaking") return;
      if (opening > 0) { exitRef.current(); return; }
      setIdentity(null);
      setOpening(1);
    };
    socket.on("error", onRefused);
    // Rejoin explicitly (within the reconnect window the server still holds the seat); on every (re)connect until
    // the match shows up locally.
    const matchId = identity.kickOff ? null : identity.resumeMatchId;
    const rejoin = () => {
      if (!matchId || useRealtimeMatchStore.getState().match?.matchId === matchId) return;
      socket.emit("match:rejoin", { matchId });
    };
    socket.on("connect", rejoin);
    if (socket.connected) rejoin();
    return () => {
      socket.off("partner:session_ended", onEnded);
      socket.off("error", onRefused);
      socket.off("connect", rejoin);
    };
  }, [identity, opening, probeSession]);

  // A cancelled match clears the store's match; the result screen still needs its id.
  const lastMatchIdRef = useRef<string | null>(null);
  useEffect(
    () =>
      useRealtimeMatchStore.subscribe((state) => {
        const matchId = state.match?.matchId;
        if (matchId) lastMatchIdRef.current = matchId;
      }),
    [],
  );

  const partnerMode = useMemo<GameStageRouterPartnerMode>(
    () => ({
      onExit,
      renderResult: ({ matchId, summary, cancelled }) => (
        <PartnerRankedResultView
          api={api}
          matchId={matchId ?? lastMatchIdRef.current}
          summary={summary}
          cancelledHint={cancelled}
          onFinished={onFinished}
          onExit={onExit}
        />
      ),
    }),
    [api, onExit, onFinished],
  );

  if (failed) {
    return (
      <div className="mt-10 flex flex-col items-center gap-4 text-center">
        <p className="font-poppins text-sm text-white/70">{copy.unavailable}</p>
        <BackButton label={copy.back} onClick={onExit} />
      </div>
    );
  }
  if (!identity) {
    return (
      <div className="mt-16 flex justify-center" aria-busy>
        <Loader2 className="size-6 animate-spin text-white/70" aria-hidden />
      </div>
    );
  }

  if (identity.kickOff) {
    return (
      <HideRankProvider>
        <PartnerKickOffScreen api={api} resumeMatchId={identity.resumeMatchId} onFinished={onFinished} onExit={onExit} />
      </HideRankProvider>
    );
  }

  // The match screens are full-screen: they cover the partner header while a game is on.
  return (
    <div data-play-frame className="fixed inset-0 z-40 overflow-y-auto bg-surface-page" data-testid="partner-ranked">
      <HideRankProvider>
        <PlayerProvider namedByHost>
          <PartnerPlayerName />
          <GameConnectionIndicator />
          <GameStageRouter partner={partnerMode} />
        </PlayerProvider>
      </HideRankProvider>
    </div>
  );
}

/** The match screens show the player under the name Freecroco gave us. */
function PartnerPlayerName() {
  const { state } = usePartnerSession();
  const { setPlayer } = usePlayer();
  const name = state.status === "ready" ? state.player.displayName : null;
  useEffect(() => {
    if (name) setPlayer((current) => (current.username === name ? current : { ...current, username: name }));
  }, [name, setPlayer]);
  return null;
}

function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-5 font-poppins text-sm font-semibold text-black transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {label}
    </button>
  );
}

/**
 * After the final whistle: the Quizball match result right away, with the Freecroco points counted up once the
 * server's partner settlement lands. A cancelled match explains whether the play came back.
 */
function PartnerRankedResultView({
  api,
  matchId,
  summary,
  cancelledHint,
  onFinished,
  onExit,
}: {
  api: PartnerGameApi;
  matchId: string | null;
  summary: MatchResultSummary | null;
  cancelledHint: boolean;
  onFinished: PartnerGameScreenProps["onFinished"];
  onExit: () => void;
}) {
  const { locale } = useLocale();
  const copy = rankedCopy(toPartnerLocale(locale));
  const { player } = usePlayer();
  const { result, gaveUp } = useRankedPlayResult(api, matchId, onFinished);

  const stopped = gaveUp || !matchId;
  const cancelled = result?.state === "cancelled" || (stopped && cancelledHint);
  if (summary && !cancelled) {
    const points: PartnerRankedPoints =
      result?.state === "settled" && result.score !== null
        ? { status: "settled", score: result.score }
        : stopped
          ? { status: "unavailable" }
          : { status: "settling" };
    return <PartnerRankedMatchResult summary={summary} points={points} onExit={onExit} />;
  }
  if (!cancelled && !stopped) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 text-center" data-testid="partner-ranked-settling">
        <Loader2 className="size-7 animate-spin text-brand-yellow" aria-hidden />
        <p className="font-poppins text-sm text-white/70">{copy.settling}</p>
      </div>
    );
  }

  const body = !cancelled || !result
    ? copy.resultUnavailable
    : result.refunded
      ? copy.cancelledReturned
      : copy.cancelledUsed;
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center" data-testid="partner-ranked-cancelled">
      <p className="font-poppins text-xs font-semibold text-white/70">{player.username}</p>
      <h2 className="font-poppins text-2xl font-bold text-white">{cancelled ? copy.cancelledTitle : copy.resultTitle}</h2>
      <p className="max-w-sm font-poppins text-sm text-white/70">{body}</p>
      <BackButton label={copy.back} onClick={onExit} />
    </div>
  );
}

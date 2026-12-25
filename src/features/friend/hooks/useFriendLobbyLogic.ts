import { lobbyErrorKey } from "@/lib/lobby/lobbyErrors";
import { useGuestPrincipalStore, useRealtimePrincipal } from '@/lib/realtime/realtime-principal';
import { roomOptionsKey } from "@/lib/realtime/roomOptionsKey";
import { useAuthPromptStore } from '@/stores/authPrompt.store';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";

const LOBBY_LOCALES = ["en", "ka", "es", "pt", "de", "fr", "el", "it", "id", "ar", "tr", "ru"] as const;
const asLobbyLocale = (locale: string): (typeof LOBBY_LOCALES)[number] =>
  (LOBBY_LOCALES as readonly string[]).includes(locale) ? (locale as (typeof LOBBY_LOCALES)[number]) : "en";
import type { MessageKey } from "@/lib/i18n/messages";
import { useRealtimeConnection } from "@/lib/realtime/useRealtimeConnection";
import { getSocket } from "@/lib/realtime/socket-client";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { useAuctionActiveMatchStore } from "@/stores/auctionActiveMatch.store";
import { useFootballGridStore } from "@/stores/footballGrid.store";
import { useFriendDuelHandoffStore } from "@/stores/friendDuelHandoff.store";
import { roomReceiptMark, useFriendRoomHandoffStore } from "@/stores/friendRoomHandoff.store";
import { ROOM_GAMES_ENABLED } from "@/lib/config";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";
import { usePlayer } from "@/contexts/PlayerContext";
import { useAuthStore } from "@/stores/auth.store";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { logger } from "@/utils/logger";
import type { DuelGameId, LobbyJoinRoomInfo, LobbySeenGame, LobbySettings as LobbySettingsState, RoomGameId, SessionBlockedPayload } from "@/lib/realtime/socket.types";
import { buildFriendInvitePath, rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useCategoriesList } from "@/lib/queries/categories.queries";
import { copyToClipboard } from "@/utils/clipboard";
import {
  trackFriendInviteJoinAttempted,
  trackFriendInviteJoinFailed,
  trackFriendInviteJoinSucceeded,
  trackFriendInviteLinkOpened,
  trackFriendInviteRecovery,
  trackFriendInviteSent,
  trackLobbyCreated,
  trackLobbyJoined,
} from "@/lib/analytics/game-events";
import { useHeadToHead } from "@/lib/queries/stats.queries";
import { normalizeFriendInviteCode } from "@/lib/friend/inviteCode";
import { useLobbyCommandMachine } from "./useLobbyCommandMachine";
import { inviteFailureKind } from "../components/InviteFailureScreen";

interface UseFriendLobbyLogicProps {
  roomCode: string;
  isHost: boolean;
  inviteSource?: FriendLobbyInviteSource;
  /** `/friend/room/new?duel=<game>`: the new room opens as a duel of that game. */
  newRoomDuelGame?: DuelGameId | null;
  /** `/friend/room/new?room=<game>`: the new room opens as that 2–6 player room game. */
  newRoomRoomGame?: RoomGameId | null;
  /** `/friend/room/new?game=auction|football_grid`: the new room opens in that game. */
  newRoomGameMode?: "auction" | "football_grid" | null;
}

export type FriendLobbyInviteSource =
  | "shared_link"
  | "manual_code"
  | "public_lobby"
  | "challenge"
  | "rematch"
  | "create"
  | "current_lobby";

export function parseFriendLobbyInviteSource(value: string | null): FriendLobbyInviteSource {
  if (
    value === "manual_code" ||
    value === "public_lobby" ||
    value === "challenge" ||
    value === "rematch" ||
    value === "create" ||
    value === "current_lobby"
  ) {
    return value;
  }
  return "shared_link";
}

/**
 * A duel:found this recent may still be the one the room is about to show as active (the
 * found can beat the room's lobby:state). Older ones for a waiting room are finished duels.
 */
const DUEL_HANDOFF_FRESH_MS = 5_000;
/** The room screen asks the server again this often while its "where do I stand" question has no answer. */
const ROOM_POINTER_RETRY_MS = 3_000;
const ROOM_POINTER_TRIES = 5;
/** How long a "not found" invite join waits for the player's own (active) room behind that code before failing. */
const OWN_ROOM_WAIT_MS = 2_500;

/**
 * The server's own echoes of a failed invite join (it also answers the join itself, which this screen reports): its
 * refusal errors name the invite code, and "blocked" with INVALID_INVITE / LOBBY_NOT_FOUND only comes from joins.
 * Other room errors (settings, start on a vanished room) carry neither and keep their toast and rollback.
 */
function isJoinEcho(error: { code: string; meta?: unknown }, inviteCode: string | null): boolean {
  const meta = (error.meta ?? {}) as { inviteCode?: string; source?: string; reason?: string };
  // Join refusals (not found, full, account-only, guest limit) name the invite code; other room errors never do.
  if (typeof meta.inviteCode === "string") return meta.inviteCode.toUpperCase() === inviteCode;
  return meta.source === "session:blocked" && (["INVALID_INVITE", "LOBBY_NOT_FOUND", "LOBBY_GAME_STARTED", "LOBBY_ENDED"].includes(meta.reason ?? ""));
}

const INVITE_STATE_CONFIRMATION_TIMEOUT_MS = 4_000;
/** A room's own running match sends its room within this; without one, the match belongs to another game. */
const OTHER_MATCH_WAIT_MS = 4_000;
/** The server said so itself: only long enough for the room's own state to win. */
const REFUSED_WAIT_MS = 1_000;
const REFUSED_RETRY_MS = 15_000;
const INVITE_STATE_CONFIRMATION_MAX_RETRIES = 2;

// Friendly lobbies have a fixed length — the backend LobbySettings has no
// questionCount field, so this is the single source of truth client-side.
const FRIENDLY_QUESTION_COUNT = 10;

/** Copy for a failed invite join, by code: our own text for every code, never the server's English. */
function inviteFailureKey(code: string): MessageKey {
  return lobbyErrorKey(code, "join");
}

interface InviteJoinFailure {
  inviteCode: string;
  reasonCode: string;
  /** Translated when shown (the language can change while the screen is up). */
  messageKey: MessageKey;
  retryable: boolean;
  /** What the server says about the room behind the code (absent on older servers). */
  room: LobbyJoinRoomInfo | null;
}

/** "Start a new room" after a refused invite: a new room in the same game where that game can be opened directly. */
export function newRoomPathFor(room: LobbyJoinRoomInfo | null): string {
  if (room?.gameMode === "auction" || room?.gameMode === "football_grid") return `/friend/room/new?game=${room.gameMode}`;
  if (room?.gameMode === "duel" && room.duelGame) return `/friend/room/new?duel=${room.duelGame}`;
  // The same room game when it is known and offered here, else the first one offered.
  if (room?.gameMode === "room_game") {
    const game = ROOM_GAMES_ENABLED.find((enabled) => enabled === room.roomGame) ?? ROOM_GAMES_ENABLED[0];
    return game ? `/friend/room/new?room=${game}` : "/friend/room/new";
  }
  return "/friend/room/new";
}

/** The room last shown at its own link in this tab, so a reload of an old link still knows which room it was. */
const SHOWN_ROOM_KEY = "quizball_friend_room_shown";
interface ShownRoom {
  code: string;
  lobbyId: string;
}

function readShownRoom(): ShownRoom | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(SHOWN_ROOM_KEY) ?? "null") as Partial<ShownRoom> | null;
    return typeof stored?.code === "string" && typeof stored.lobbyId === "string" ? { code: stored.code, lobbyId: stored.lobbyId } : null;
  } catch {
    return null;
  }
}

/** Refusals the leave command retries by itself. */
const LEAVE_BUSY_CODES = ["LOBBY_BUSY", "TRANSITION_IN_PROGRESS"];

interface AwaitingInviteLobbyState {
  inviteCode: string;
  correlationId: string;
  retryCount: number;
}

export function useFriendLobbyLogic({
  roomCode,
  isHost,
  inviteSource = "shared_link",
  newRoomDuelGame = null,
  newRoomRoomGame = null,
  newRoomGameMode = null,
}: UseFriendLobbyLogicProps) {
  const router = useRouter();
  const { t, locale } = useLocale();
  // Socket replies land in callbacks created earlier: they read the current translator through this.
  const tRef = useRef(t);
  // The invite join's "is it my own room?" wait; replies and waits do nothing once this screen is gone.
  const ownRoomWaitRef = useRef<number | null>(null);
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  useLayoutEffect(() => {
    tRef.current = t;
  }, [t]);
  const { player } = usePlayer();
  const principal = useRealtimePrincipal();
  const selfUserId = principal.userId ?? player.id;
  const realtimeSelfUserId = principal.userId;

  // Stores
  const lobby = useRealtimeMatchStore((state) => state.lobby);
  const draft = useRealtimeMatchStore((state) => state.draft);
  const hasActiveMatch = useRealtimeMatchStore((s) => s.match != null);
  const sessionState = useRealtimeMatchStore((state) => state.sessionState);
  const error = useRealtimeMatchStore((state) => state.error);
  const clearError = useRealtimeMatchStore((state) => state.clearError);
  const pendingLobbyHandoffCode = useRealtimeMatchStore((state) => state.pendingLobbyHandoffCode);
  const clearLobbyHandoff = useRealtimeMatchStore((state) => state.clearLobbyHandoff);
  const beginLobbyHandoff = useRealtimeMatchStore((state) => state.beginLobbyHandoff);
  // Auction lobbies hand off to `/auction`, not `/game`. The app-wide socket
  // handlers write the server's `auction:state` snapshot into this store, so it
  // flips as soon as the host's `lobby:start` creates the auction match.
  const activeAuctionMatchId = useAuctionActiveMatchStore(
    (state) => state.activeAuctionMatch?.matchId ?? null
  );
  const activeFootballGridMatchId = useFootballGridStore(
    (state) => state.state && state.state.phase !== 'terminal' ? state.state.matchId : null
  );
  const startSession = useGameSessionStore((state) => state.startSession);

  // Queries
  const { data: categoriesData } = useCategoriesList({
    limit: 100,
    is_active: "true",
    min_questions: 5,
  });
  const allCategories = categoriesData?.items ?? [];

  // Connection
  useRealtimeConnection({ enabled: principal.kind !== 'none', selfUserId: realtimeSelfUserId });
  // Who this screen joins as. A guest who signs up on this page becomes a member: earlier replies (and a failure shown
  // to the guest, e.g. "needs an account") are dropped and the join runs again as the member.
  const principalKey = `${principal.kind}:${principal.userId ?? ''}`;
  const principalKeyRef = useRef(principalKey);
  // Layout effect: runs before the join effect in the same commit, so a join is always sent as the current identity.
  useLayoutEffect(() => {
    principalKeyRef.current = principalKey;
  }, [principalKey]);
  const switchSeenRef = useRef(principalKey);
  const autoRetriedRef = useRef<string | null>(null);
  const inviteRetryRef = useRef<() => void>(() => {});
  // Bumped by a retry: re-runs the join even when nothing else it depends on changed (no failure was shown yet).
  const [joinRetryNonce, setJoinRetryNonce] = useState(0);
  // An anonymous visitor whose guest principal was refused (feature off,
  // session retired, rate-limited) cannot use the room: offer sign-up once.
  const authStatus = useAuthStore((state) => state.status);
  const guestStatus = useGuestPrincipalStore((state) => state.status);
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  const refusalPromptedRef = useRef(false);
  useEffect(() => {
    if (authStatus !== 'anonymous' || guestStatus !== 'refused' || refusalPromptedRef.current) return;
    refusalPromptedRef.current = true;
    // After sign-up, come back to this invite (not the default /play).
    if (roomCode.trim().toLowerCase() !== 'new') rememberPostAuthRedirect(buildFriendInvitePath(roomCode));
    openAuthPrompt();
  }, [authStatus, guestStatus, openAuthPrompt, roomCode]);
  const lobbyCommands = useLobbyCommandMachine();
  const {
    createLobby,
    joinByCode,
    leaveLobby,
    reset: resetLobbyCommand,
  } = lobbyCommands;

  const startedRef = useRef(false);
  const createdRef = useRef(false);
  const createInFlightRef = useRef(false);
  const leavingRef = useRef(false);
  const inviteJoinCancelledRef = useRef(false);
  const terminalInviteJoinFailureRef = useRef(false);
  const inviteOpenedTrackedRef = useRef<string | null>(null);
  const inviteJoinAttemptRef = useRef(0);
  const prevOpponentIdRef = useRef<string | null>(null);
  /** Players this host is removing, until the room shows them gone: their seat emptying is not "opponent left". */
  const removingRef = useRef(new Set<string>());
  const prevLobbyIdRef = useRef<string | null>(null);
  const initActionRef = useRef<string | null>(null);
  const startMatchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // visibilityRetryRef and related state removed — coalesced debounce in LobbySettings handles this
  const analyticsTrackedRef = useRef(false);
  const [settingsErrorVersion, setSettingsErrorVersion] = useState(0);
  /** Bumped by a refusal of a settings change itself (not of a Ready or Start pressed on another game). */
  const [settingsRefusedVersion, setSettingsRefusedVersion] = useState(0);
  const [isStartingMatch, setIsStartingMatch] = useState(false);
  const [handoffTimedOutCode, setHandoffTimedOutCode] = useState<string | null>(null);
  // Bridges the lobby:ready round trip only; tagged with the room so it never
  // leaks into another lobby. Cleared (during render, per React's derived-state
  // pattern) once the server agrees or the room changes.
  const [optimisticReadyState, setOptimisticReadyState] = useState<{ value: boolean; lobbyId: string } | null>(null);
  const [inviteJoinFailureState, setInviteJoinFailure] = useState<InviteJoinFailure | null>(null);
  const [awaitingInviteLobby, setAwaitingInviteLobby] = useState<AwaitingInviteLobbyState | null>(null);

  const clearStartMatchTimeout = useCallback(() => {
    if (!startMatchTimeoutRef.current) return;
    clearTimeout(startMatchTimeoutRef.current);
    startMatchTimeoutRef.current = null;
  }, []);

  const isNewRoomRoute = roomCode.trim().toLowerCase() === "new";
  const shouldCreateLobby = isHost && isNewRoomRoute;
  const normalizedRoomCode = roomCode && !isNewRoomRoute ? normalizeFriendInviteCode(roomCode) : null;
  const activeInviteCodeRef = useRef(normalizedRoomCode);
  useLayoutEffect(() => {
    activeInviteCodeRef.current = normalizedRoomCode;
  }, [normalizedRoomCode]);
  // A pending own-room wait never outlives this screen or its invite code.
  useEffect(() => () => {
    if (ownRoomWaitRef.current !== null) window.clearTimeout(ownRoomWaitRef.current);
    ownRoomWaitRef.current = null;
  }, [normalizedRoomCode]);
  const inviteJoinFailure =
    inviteJoinFailureState?.inviteCode === normalizedRoomCode ? inviteJoinFailureState : null;
  const expectsInviteLobby = Boolean(normalizedRoomCode);
  const shouldTrackSharedInvite = expectsInviteLobby && inviteSource === "shared_link";
  const lobbyMatchesInvite = !expectsInviteLobby || lobby?.inviteCode?.toUpperCase() === normalizedRoomCode;
  // A public room that goes private gets a new code: this page stays with the room and moves to its new link.
  const [shownRoom, setShownRoom] = useState(readShownRoom);
  const lobbyId = lobby?.lobbyId ?? null;
  if (normalizedRoomCode && lobbyId && lobbyMatchesInvite && (shownRoom?.code !== normalizedRoomCode || shownRoom.lobbyId !== lobbyId)) {
    setShownRoom({ code: normalizedRoomCode, lobbyId });
  }
  const newRoomCode =
    !lobbyMatchesInvite && lobby?.inviteCode && shownRoom?.code === normalizedRoomCode && shownRoom.lobbyId === lobbyId
      ? lobby.inviteCode.toUpperCase()
      : null;
  const activeLobby = lobbyMatchesInvite || newRoomCode ? lobby : null;
  const isActiveMatchHandoff =
    expectsInviteLobby &&
    (hasActiveMatch ||
      Boolean(draft) ||
      (sessionState?.state === "IN_ACTIVE_MATCH" && Boolean(sessionState.activeMatchId)));
  const roomShown = activeLobby !== null && expectsInviteLobby;
  const [seenRoomCode, setSeenRoomCode] = useState<string | null>(null);
  if (roomShown && seenRoomCode !== normalizedRoomCode) setSeenRoomCode(normalizedRoomCode);
  // An invite opened during another match: that match never leads into this room, so there is nothing to prepare. The
  // join still waits for it, and runs by itself once it is over.
  const roomKey = normalizedRoomCode ?? 'new';
  // The server refused to let this player into the room (or open one) over a running match.
  const [refusedFor, setRefusedFor] = useState<string | null>(null);
  const refusedForRef = useRef<string | null>(null);
  const askedAgainRef = useRef(false);
  /** The next command is this page's own try, not the player's. */
  const automaticRef = useRef(false);
  useEffect(() => {
    const socket = getSocket();
    const onBlocked = ({ reason, operation }: SessionBlockedPayload) => {
      if (reason !== 'ACTIVE_MATCH' || operation) return;
      refusedForRef.current = roomKey;
      setRefusedFor(roomKey);
    };
    socket.on('session:blocked', onBlocked);
    return () => {
      socket.off('session:blocked', onBlocked);
    };
  }, [roomKey]);
  const refusedOverMatch = refusedFor === roomKey && !activeLobby;
  const matchWithoutRoom = expectsInviteLobby && (isActiveMatchHandoff || refusedOverMatch) && !roomShown && !draft && seenRoomCode !== normalizedRoomCode;
  const [otherMatchCode, setOtherMatchCode] = useState<string | null>(null);
  useEffect(() => {
    if (!matchWithoutRoom) return;
    const timer = window.setTimeout(() => setOtherMatchCode(normalizedRoomCode), refusedOverMatch ? REFUSED_WAIT_MS : OTHER_MATCH_WAIT_MS);
    return () => {
      window.clearTimeout(timer);
      setOtherMatchCode(null);
    };
  }, [matchWithoutRoom, normalizedRoomCode, refusedOverMatch]);
  const isInOtherMatch = (matchWithoutRoom && otherMatchCode === normalizedRoomCode) || (isNewRoomRoute && refusedOverMatch);
  // Back in the room while its room game runs without this player (left it, or left out at the gate): the room
  // shows (and can be left), never the "preparing match" hand-off.
  const roomSittingOut = useFriendRoomHandoffStore((state) => state.sittingOut);
  // The server's latest answer to this screen's "where do I stand" said: no live seat. A room still shown as active is
  // then either sat out or a match whose end was missed — either way the room (and its Leave) shows, not a spinner;
  // the room's next state corrects it.
  const roomAnswers = useFriendRoomHandoffStore((state) => state.answers);
  const roomAnswerLive = useFriendRoomHandoffStore((state) => state.lastAnswerLive);
  const [roomAskMark, setRoomAskMark] = useState<{ key: string; answers: number } | null>(null);
  const roomNoSeat = Boolean(
    activeLobby && roomAskMark?.key === `${activeLobby.lobbyId}:${activeLobby.status}` && roomAnswers > roomAskMark.answers && !roomAnswerLive,
  );
  const isSittingOutRoomGame = Boolean(
    activeLobby?.status === "active" && activeLobby.settings.gameMode === "room_game"
      && (roomSittingOut?.lobbyId === activeLobby.lobbyId || roomNoSeat),
  );
  const isPreparingMatch = Boolean(isStartingMatch || (activeLobby?.status === "active" && !isSittingOutRoomGame) || (isActiveMatchHandoff && !isInOtherMatch));
  const isResolvingInvite = expectsInviteLobby && !activeLobby && !inviteJoinFailure && !isPreparingMatch && !isInOtherMatch;
  const lobbyCode = activeLobby?.inviteCode ?? (roomCode === "new" ? "" : normalizedRoomCode ?? roomCode);
  const members = activeLobby?.members ?? [];
  const me = members.find((member) => member.userId === selfUserId);
  const optimisticReady =
    optimisticReadyState !== null && optimisticReadyState.lobbyId === activeLobby?.lobbyId ? optimisticReadyState.value : null;
  if (optimisticReadyState !== null && (optimisticReady === null || me?.isReady === optimisticReady)) {
    // Server agreed (or the room changed): a later server-side reset (failed
    // start, party transition) must show instead of a stale "ready".
    setOptimisticReadyState(null);
  }
  useEffect(() => {
    if (!optimisticReadyState) return;
    const timer = window.setTimeout(() => {
      getSocket().emit("lobby:resync");
      setOptimisticReadyState(null);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [optimisticReadyState]);
  const otherMembers = members.filter((member) => member.userId !== selfUserId);
  const opponent = otherMembers[0];

  const { data: h2hSummary } = useHeadToHead(
    me?.userId ?? selfUserId,
    otherMembers.length === 1 ? opponent?.userId : undefined
  );

  useEffect(() => {
    createdRef.current = false;
    // Only at a room's own link: on /new a replay of this effect (StrictMode) must not let a second create through.
    if (normalizedRoomCode) createInFlightRef.current = false;
    leavingRef.current = false;
    initActionRef.current = null;
    analyticsTrackedRef.current = false;
    inviteJoinCancelledRef.current = false;
    terminalInviteJoinFailureRef.current = false;
    inviteJoinAttemptRef.current = 0;
  }, [normalizedRoomCode]);

  useEffect(() => {
    if (
      !shouldTrackSharedInvite ||
      !normalizedRoomCode ||
      inviteOpenedTrackedRef.current === normalizedRoomCode
    ) return;
    inviteOpenedTrackedRef.current = normalizedRoomCode;
    trackFriendInviteLinkOpened();
  }, [normalizedRoomCode, shouldTrackSharedInvite]);

  // 1. Reset local guards after leaving a lobby/match
  useEffect(() => {
    if (isResolvingInvite || isInOtherMatch) return;
    if (isPreparingMatch) return;
    if (activeLobby || draft || hasActiveMatch) return;
    if (leavingRef.current) return;
    // A room being created has no lobby yet: resetting now (a re-run of this effect, StrictMode) would create a second.
    if (createInFlightRef.current) return;
    startedRef.current = false;
    createdRef.current = false;
    analyticsTrackedRef.current = false;
    initActionRef.current = null;
    resetLobbyCommand();
    clearStartMatchTimeout();
    const stopTimer = setTimeout(() => {
      setIsStartingMatch(false);
    }, 0);
    return () => clearTimeout(stopTimer);
  }, [clearStartMatchTimeout, activeLobby, draft, hasActiveMatch, isInOtherMatch, isPreparingMatch, isResolvingInvite, resetLobbyCommand]);

  useEffect(() => {
    if (!normalizedRoomCode || pendingLobbyHandoffCode !== normalizedRoomCode) return;

    if (lobby?.inviteCode?.toUpperCase() === normalizedRoomCode) {
      clearLobbyHandoff();
      queueMicrotask(() => setHandoffTimedOutCode(null));
      return;
    }

    const timer = setTimeout(() => {
      setHandoffTimedOutCode(normalizedRoomCode);
    }, 2500);
    return () => clearTimeout(timer);
  }, [clearLobbyHandoff, lobby?.inviteCode, normalizedRoomCode, pendingLobbyHandoffCode]);

  useEffect(() => {
    if (!shownRoom) return;
    try {
      window.sessionStorage.setItem(SHOWN_ROOM_KEY, JSON.stringify(shownRoom));
    } catch { /* storage unavailable */ }
  }, [shownRoom]);

  const hostGotNewCode = Boolean(newRoomCode && me?.isHost);
  useEffect(() => {
    if (!newRoomCode || leavingRef.current) return;
    if (hostGotNewCode) toast.info(tRef.current("friend.roomCodeChanged"), { id: "room-code-changed" });
    router.replace(`/friend/room/${newRoomCode}?source=current_lobby`);
  }, [hostGotNewCode, newRoomCode, router]);

  // The host removed this player: say so, and do not ask for the room again by the code in the address.
  const pageLobbyId = activeLobby?.lobbyId ?? null;
  useEffect(() => {
    // Only the room on this page: a room left behind says nothing about the invite being opened here.
    if (!normalizedRoomCode || !pageLobbyId) return;
    const socket = getSocket();
    const onKicked = ({ lobbyId }: { lobbyId: string }) => {
      if (lobbyId !== pageLobbyId || leavingRef.current) return;
      terminalInviteJoinFailureRef.current = true;
      inviteJoinCancelledRef.current = true;
      setAwaitingInviteLobby(null);
      setInviteJoinFailure({
        inviteCode: normalizedRoomCode,
        reasonCode: "LOBBY_KICKED",
        messageKey: inviteFailureKey("LOBBY_KICKED"),
        retryable: false,
        room: null,
      });
      useRealtimeMatchStore.setState({ lobby: null });
    };
    socket.on("lobby:kicked", onKicked);
    return () => {
      socket.off("lobby:kicked", onKicked);
    };
  }, [normalizedRoomCode, pageLobbyId]);

  // The match this join was refused over has ended: ask again.
  const wasInMatchRef = useRef(isActiveMatchHandoff);
  useEffect(() => {
    const ended = wasInMatchRef.current && !isActiveMatchHandoff;
    wasInMatchRef.current = isActiveMatchHandoff;
    if (!ended || refusedForRef.current !== roomKey || activeLobby) return;
    refusedForRef.current = null;
    setRefusedFor(null);
    automaticRef.current = true;
    createdRef.current = false;
    initActionRef.current = null;
    setJoinRetryNonce((nonce) => nonce + 1);
  }, [activeLobby, isActiveMatchHandoff, roomKey]);

  // A match in another tab may be one this tab hears nothing about (an online Auction): ask again now and then, and as
  // soon as the player is back on this one. The screen stays until the answer lets them in or says something else.
  useEffect(() => {
    if (!refusedOverMatch) return;
    const ask = () => {
      if (document.visibilityState !== 'visible' || leavingRef.current) return;
      askedAgainRef.current = true;
      automaticRef.current = true;
      refusedForRef.current = null;
      createdRef.current = false;
      initActionRef.current = null;
      setJoinRetryNonce((nonce) => nonce + 1);
    };
    const timer = window.setInterval(ask, REFUSED_RETRY_MS);
    document.addEventListener('visibilitychange', ask);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', ask);
    };
  }, [refusedOverMatch]);

  // 2. Socket Initialization
  useEffect(() => {
    if (leavingRef.current) return;
    // No lobby command before the identity exists: the ACK timeout must not start while the guest principal is still resolving.
    if (principal.kind === 'none') return;
    if (inviteJoinCancelledRef.current) return;
    if (terminalInviteJoinFailureRef.current) return;
    if (inviteJoinFailure) return;
    if (isPreparingMatch || isActiveMatchHandoff || hasActiveMatch || draft) return;
    if (createdRef.current) return;
    const targetCode = normalizedRoomCode;
    const currentCode = lobby?.inviteCode?.toUpperCase() ?? null;

    if (shouldCreateLobby) {
      if (initActionRef.current === "create") return;
      initActionRef.current = "create";
      createdRef.current = true;
      createInFlightRef.current = true;
      const own = automaticRef.current ? { automatic: true as const } : {};
      automaticRef.current = false;
      void createLobby(
        newRoomDuelGame
          ? { mode: "friendly", isPublic: false, gameMode: "duel", duelGame: newRoomDuelGame, ...own }
          : newRoomRoomGame
            ? { mode: "friendly", isPublic: false, gameMode: "room_game", roomGame: newRoomRoomGame, ...own }
            : newRoomGameMode
              ? { mode: "friendly", isPublic: false, gameMode: newRoomGameMode, ...own }
              : { mode: "friendly", ...own },
      ).then((result) => {
        // null = skipped as a duplicate of the create still in flight: that one clears the flag when it answers.
        // Created: held until the page is at the room's own link (a slow move there would otherwise create a second room,
        // which closes this one while its link may already be shared).
        if (result && !(result.ok && result.inviteCode)) createInFlightRef.current = false;
        // Left the page before the answer (e.g. its 10 s deadline): no toast on another screen.
        if (!mountedRef.current) return;
        if (result?.ok && result.inviteCode && !leavingRef.current && !inviteJoinCancelledRef.current) {
          // A reload of /new would create another room and strand the invited friends in this one: move to its own link.
          beginLobbyHandoff(result.inviteCode);
          router.replace(`/friend/room/${result.inviteCode}?source=create`);
          return;
        }
        if (!result || result.ok || leavingRef.current || inviteJoinCancelledRef.current) return;
        createdRef.current = false;
        if (refusedForRef.current === 'new') return;
        setRefusedFor(null);
        initActionRef.current = null;
        toast.error(tRef.current(lobbyErrorKey(result.code, "create")));
      });
      logger.info("Socket emit lobby:create via command machine", { mode: "friendly", duelGame: newRoomDuelGame, roomGame: newRoomRoomGame });
      return;
    }

    if (!roomCode || isNewRoomRoute) return;
    if (currentCode && (currentCode === targetCode || currentCode === newRoomCode)) return;
    if (
      targetCode &&
      pendingLobbyHandoffCode === targetCode &&
      handoffTimedOutCode !== targetCode
    ) {
      logger.info("Waiting for lobby handoff state before joining by code", {
        inviteCode: `${targetCode.slice(0, 2)}***`,
      });
      return;
    }

    const joinKey = `join:${targetCode ?? roomCode.toUpperCase()}`;
    if (initActionRef.current === joinKey) return;
    initActionRef.current = joinKey;
    createdRef.current = true;
    inviteJoinAttemptRef.current += 1;
    if (shouldTrackSharedInvite && !askedAgainRef.current) {
      trackFriendInviteJoinAttempted({
        attemptNumber: inviteJoinAttemptRef.current,
      });
    }
    const attempt = inviteJoinAttemptRef.current;
    const identity = principalKeyRef.current;
    const own = automaticRef.current ? { automatic: true as const } : {};
    automaticRef.current = false;
    void joinByCode(roomCode, own).then((result) => {
      if (!mountedRef.current) return;
      // Sent as the previous identity (the guest who then signed up): the new account joins on its own.
      if (identity !== principalKeyRef.current) return;
      if (activeInviteCodeRef.current !== targetCode) return;
      if (leavingRef.current || inviteJoinCancelledRef.current) return;
      if (!result) return;
      if (result.ok) {
        setRefusedFor(null);
        setAwaitingInviteLobby((current) => ({
          inviteCode: targetCode ?? result.inviteCode,
          correlationId: result.correlationId,
          retryCount: current?.inviteCode === targetCode ? current.retryCount : 0,
        }));
        return;
      }
      const latestState = useRealtimeMatchStore.getState();
      const latestHasMatchHandoff =
        latestState.match !== null ||
        latestState.draft !== null ||
        (latestState.sessionState?.state === "IN_ACTIVE_MATCH" && Boolean(latestState.sessionState.activeMatchId));
      if (latestHasMatchHandoff) {
        logger.info("Ignoring invite join failure during match handoff", {
          inviteCode: targetCode ? `${targetCode.slice(0, 2)}***` : null,
          code: result.code,
          sessionState: latestState.sessionState?.state ?? null,
          activeMatchId: latestState.sessionState?.activeMatchId ?? null,
        });
        return;
      }
      const room = ("room" in result ? result.room : undefined) ?? null;
      // The room became open between the server's two lookups (its game just returned to it): try once more.
      if (result.code === "LOBBY_NOT_FOUND" && room?.roomState === "open" && autoRetriedRef.current !== targetCode) {
        autoRetriedRef.current = targetCode;
        inviteRetryRef.current();
        return;
      }
      const fail = () => {
        // Said on its own screen (see isInOtherMatch).
        if (result.code === "ALREADY_IN_LOBBY" && refusedForRef.current === targetCode) return;
        setRefusedFor(null);
        terminalInviteJoinFailureRef.current = true;
        inviteJoinCancelledRef.current = true;
        setAwaitingInviteLobby(null);
        if (shouldTrackSharedInvite) {
          trackFriendInviteJoinFailed({
            failureCode: result.code,
            retryable: result.retryable,
            correlationId: result.correlationId,
            attemptNumber: inviteJoinAttemptRef.current,
            roomState: room?.roomState ?? null,
            principalKind: principal.kind,
          });
        }
        const messageKey = inviteFailureKey(result.code);
        setInviteJoinFailure({
          inviteCode: targetCode ?? roomCode.toUpperCase(),
          reasonCode: result.code,
          messageKey,
          retryable: result.retryable,
          room,
        });
        // The full-page screen explains the known reasons; only an unexplained failure also toasts. The reply can
        // arrive after a language switch: translate with the current language, not the one at send time.
        if (inviteFailureKind({ reasonCode: result.code, room }) === "failed") toast.error(tRef.current(messageKey));
      };
      // Reopening your own active room: the join says "game started" (older servers say "not found"),
      // but the player still has that room in the server snapshot. Wait briefly for
      // its state: when it is this code's room, the room screen hands off to the match and no failure is shown.
      const isOwnRoom = () => {
        const own = useRealtimeMatchStore.getState().lobby;
        if (own?.inviteCode?.toUpperCase() === targetCode) return true;
        const shown = readShownRoom();
        return Boolean(own && shown?.code === targetCode && shown.lobbyId === own.lobbyId);
      };
      if ((result.code === "LOBBY_NOT_FOUND" || result.code === "LOBBY_GAME_STARTED") && (isOwnRoom() || ("stateSnapshot" in result && (result.stateSnapshot?.openLobbyIds.length ?? 0) > 0))) {
        const startedAt = Date.now();
        const check = () => {
          ownRoomWaitRef.current = null;
          // A newer attempt, another code, leaving, or this screen gone: this wait no longer speaks for anything.
          if (!mountedRef.current || attempt !== inviteJoinAttemptRef.current || activeInviteCodeRef.current !== targetCode) return;
          if (leavingRef.current || inviteJoinCancelledRef.current) return;
          if (isOwnRoom()) return;
          // An old link of the room this player sits in (it took a new code when it went private): go to that room.
          const seat = useRealtimeMatchStore.getState().lobby;
          const seated = result.code === "LOBBY_NOT_FOUND" && seat?.mode === "friendly" && (seat.status === "waiting" || seat.status === "active") && seat.inviteCode
            && "stateSnapshot" in result && result.stateSnapshot?.openLobbyIds.includes(seat.lobbyId);
          if (seated) {
            toast.info(tRef.current("friend.inviteOldLinkOwnRoom"), { id: "room-code-changed" });
            router.replace(`/friend/room/${seat.inviteCode}?source=current_lobby`);
            return;
          }
          if (Date.now() - startedAt >= OWN_ROOM_WAIT_MS) fail();
          else ownRoomWaitRef.current = window.setTimeout(check, 250);
        };
        check();
        return;
      }
      fail();
    });
    logger.info("Socket emit lobby:join_by_code via command machine", {
      inviteCode: `${roomCode.slice(0, 2)}***`,
    });
  }, [
    principal.kind,
    joinRetryNonce,
    awaitingInviteLobby?.retryCount,
    beginLobbyHandoff,
    createLobby,
    handoffTimedOutCode,
    hasActiveMatch,
    isActiveMatchHandoff,
    isNewRoomRoute,
    isPreparingMatch,
    inviteJoinFailure,
    joinByCode,
    lobby?.inviteCode,
    lobby,
    newRoomCode,
    newRoomDuelGame,
    newRoomRoomGame,
    newRoomGameMode,
    normalizedRoomCode,
    pendingLobbyHandoffCode,
    roomCode,
    router,
    shouldCreateLobby,
    shouldTrackSharedInvite,
    t,
    draft,
  ]);

  useEffect(() => {
    if (
      !awaitingInviteLobby ||
      awaitingInviteLobby.inviteCode !== normalizedRoomCode ||
      activeLobby ||
      isPreparingMatch
    ) return;

    const timer = setTimeout(() => {
      const latestState = useRealtimeMatchStore.getState();
      const confirmedCode = latestState.lobby?.inviteCode?.toUpperCase() ?? null;
      if (confirmedCode === awaitingInviteLobby.inviteCode) return;
      if (latestState.match || latestState.draft) return;

      const nextRetryCount = awaitingInviteLobby.retryCount + 1;
      if (nextRetryCount <= INVITE_STATE_CONFIRMATION_MAX_RETRIES) {
        logger.warn("Invite join ack was not followed by lobby state; retrying", {
          correlationId: awaitingInviteLobby.correlationId,
          retryCount: nextRetryCount,
        });
        setAwaitingInviteLobby({ ...awaitingInviteLobby, retryCount: nextRetryCount });
        createdRef.current = false;
        initActionRef.current = null;
        resetLobbyCommand();
        return;
      }

      terminalInviteJoinFailureRef.current = true;
      inviteJoinCancelledRef.current = true;
      if (shouldTrackSharedInvite) {
        trackFriendInviteJoinFailed({
          failureCode: "LOBBY_STATE_TIMEOUT",
          retryable: true,
          correlationId: awaitingInviteLobby.correlationId,
          attemptNumber: inviteJoinAttemptRef.current,
          stateConfirmationTimedOut: true,
        });
      }
      setInviteJoinFailure({
        inviteCode: awaitingInviteLobby.inviteCode,
        reasonCode: "LOBBY_STATE_TIMEOUT",
        messageKey: inviteFailureKey("LOBBY_STATE_TIMEOUT"),
        retryable: true,
        room: null,
      });
      setAwaitingInviteLobby(null);
      toast.error(tRef.current(inviteFailureKey("LOBBY_STATE_TIMEOUT")));
    }, INVITE_STATE_CONFIRMATION_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [activeLobby, awaitingInviteLobby, isPreparingMatch, normalizedRoomCode, resetLobbyCommand, shouldTrackSharedInvite, t]);

  useEffect(() => {
    if (!activeLobby || shouldCreateLobby) return;
    terminalInviteJoinFailureRef.current = false;
    inviteJoinCancelledRef.current = false;
    queueMicrotask(() => {
      setInviteJoinFailure(null);
      setAwaitingInviteLobby(null);
    });
  }, [activeLobby, shouldCreateLobby]);

  // 2.5. Track lobby creation/join success when lobby is confirmed
  useEffect(() => {
    if (!activeLobby || analyticsTrackedRef.current) return;
    analyticsTrackedRef.current = true;

    if (shouldCreateLobby) {
      trackLobbyCreated("friendly");
    } else {
      trackLobbyJoined(activeLobby.lobbyId, activeLobby.inviteCode ?? roomCode);
      if (shouldTrackSharedInvite && inviteJoinAttemptRef.current > 0) {
        trackFriendInviteJoinSucceeded({
          lobbyId: activeLobby.lobbyId,
          attemptNumber: inviteJoinAttemptRef.current,
        });
      }
    }
  }, [activeLobby, roomCode, shouldCreateLobby, shouldTrackSharedInvite]);

  // 3. Navigation & Session Logic
  useEffect(() => {
    if (!activeLobby || startedRef.current) return;
    startedRef.current = true;
    startSession({ mode: "quizball", matchType: "friendly", questionCount: FRIENDLY_QUESTION_COUNT });
  }, [activeLobby, startSession]);

  // Explicitly notify the remaining player when an opponent leaves a waiting lobby.
  useEffect(() => {
    if (!activeLobby || leavingRef.current) {
      prevOpponentIdRef.current = null;
      prevLobbyIdRef.current = null;
      return;
    }

    // Reset opponent tracking when lobby identity changes
    const currentLobbyId = activeLobby.lobbyId;
    if (prevLobbyIdRef.current !== currentLobbyId) {
      prevOpponentIdRef.current = null;
      prevLobbyIdRef.current = currentLobbyId;
      removingRef.current.clear();
    }

    const prevOpponentId = prevOpponentIdRef.current;
    const currentOpponentId = opponent?.userId ?? null;

    if (
      activeLobby.status === "waiting" &&
      prevOpponentId &&
      !currentOpponentId &&
      !removingRef.current.has(prevOpponentId)
    ) {
      toast.info(t('friend.toastOpponentLeft'));
    }

    prevOpponentIdRef.current = currentOpponentId;
    // Gone: invited back later, their leaving is news again.
    for (const id of removingRef.current) {
      if (!activeLobby.members.some((member) => member.userId === id)) removingRef.current.delete(id);
    }
  }, [activeLobby, opponent?.userId, t]);

  useEffect(() => {
    if (!activeLobby) return;
    logger.info("Lobby state in UI", {
      lobbyId: activeLobby.lobbyId,
      inviteCode: activeLobby.inviteCode ?? null,
      selfUserId,
      isHost,
    });
  }, [activeLobby, selfUserId, isHost]);

  // Auction hand-off. Only an auction-mode lobby routes here, and only once the
  // host has actually started it — otherwise a leftover auction banner from an
  // earlier match would yank a waiting lobby onto `/auction`. `/auction` picks
  // the match up through its own rejoin-on-connect handshake.
  const isAuctionLobby = activeLobby?.settings.gameMode === "auction";
  const isFootballGridLobby = activeLobby?.settings.gameMode === "football_grid";
  const isDuelLobby = activeLobby?.settings.gameMode === "duel";
  const isRoomGameLobby = activeLobby?.settings.gameMode === "room_game";
  // Hand-off bookkeeping, all read/written inside effects (never during render):
  // - wasAuctionLobby: the snapshot can be cleared out from under us
  //   (session:state IN_ACTIVE_MATCH empties it once the match starts, esp. for
  //   non-hosts), so remember the lobby's auction-ness.
  // - staleAuctionMatchId: any descriptor observed while the lobby is still
  //   WAITING belongs to some earlier match. Only a DIFFERENT id (or the server
  //   flipping the lobby active while it's present) proves the started match.
  const wasAuctionLobbyRef = useRef(false);
  const staleAuctionMatchIdRef = useRef<string | null>(null);
  useEffect(() => {
    // Fresh room → fresh baselines.
    wasAuctionLobbyRef.current = false;
    staleAuctionMatchIdRef.current = null;
  }, [roomCode]);
  useEffect(() => {
    if (!activeLobby) return;
    wasAuctionLobbyRef.current = activeLobby.settings.gameMode === "auction";
    if (activeLobby.status === "waiting" && !isStartingMatch) {
      staleAuctionMatchIdRef.current = activeAuctionMatchId;
    }
  }, [activeAuctionMatchId, activeLobby, isStartingMatch]);

  useEffect(() => {
    if (!activeAuctionMatchId) return;
    const isFreshMatch = activeAuctionMatchId !== staleAuctionMatchIdRef.current;
    const ready = activeLobby
      ? activeLobby.settings.gameMode === "auction" &&
        (activeLobby.status === "active" || (isStartingMatch && isFreshMatch))
      : wasAuctionLobbyRef.current && isFreshMatch;
    if (!ready) return;
    clearStartMatchTimeout();
    logger.info("Auction lobby match started, navigating to /auction", {
      lobbyId: activeLobby?.lobbyId ?? null,
      matchId: activeAuctionMatchId,
    });
    router.push("/auction");
  }, [activeAuctionMatchId, activeLobby, clearStartMatchTimeout, isStartingMatch, router]);

  const footballGridHandoffReady =
    isFootballGridLobby &&
    Boolean(activeFootballGridMatchId) &&
    (isStartingMatch || activeLobby?.status === "active");

  useEffect(() => {
    if (!footballGridHandoffReady) return;
    clearStartMatchTimeout();
    logger.info("Football Grid lobby match started, navigating to live grid", {
      lobbyId: activeLobby?.lobbyId ?? null,
      matchId: activeFootballGridMatchId,
    });
    router.push("/tic-tac-toe?source=friend_lobby");
  }, [activeFootballGridMatchId, activeLobby?.lobbyId, clearStartMatchTimeout, footballGridHandoffReady, router]);

  // Duel hand-off: the server announces the duel of THIS room with duel:found (at start, and
  // again on reconnect while it is live). A found left over from a finished duel is dropped.
  const duelHandoff = useFriendDuelHandoffStore((state) => state.found);
  const consumeDuelHandoff = useFriendDuelHandoffStore((state) => state.consume);
  useEffect(() => {
    if (!duelHandoff || !activeLobby || duelHandoff.lobbyId !== activeLobby.lobbyId) return;
    consumeDuelHandoff(duelHandoff.matchId);
    const fresh = Date.now() - duelHandoff.receivedAt < DUEL_HANDOFF_FRESH_MS;
    if (activeLobby.status !== "active" && !isStartingMatch && !fresh) return;
    clearStartMatchTimeout();
    logger.info("Duel room match started, navigating to the duel", {
      lobbyId: activeLobby.lobbyId,
      matchId: duelHandoff.matchId,
    });
    router.push(`/duelo/${duelHandoff.matchId}`);
  }, [activeLobby, clearStartMatchTimeout, consumeDuelHandoff, duelHandoff, isStartingMatch, router]);

  // Room-game hand-off, to /sala/<matchId>. Only a pointer the server sent AFTER this screen last asked is followed
  // (the start's room:found, or the answer to room:pointer): one kept from earlier (a missed end, a reconnect) is never
  // trusted by its age. The screen asks whenever it shows a room-game room or that room's status changes, and asks
  // again while no answer comes.
  const roomHandoff = useFriendRoomHandoffStore((state) => state.found);
  const consumeRoomHandoff = useFriendRoomHandoffStore((state) => state.consume);
  const roomPointerAsked = useRef<{ key: string; answers: number; mark: number } | null>(null);
  // Keyed by the values that matter (an identical lobby:state must not cancel a pending retry).
  // The server allows 20s for room:ready. Start fetching the shared game bundle
  // while players gather. Only the mounted match screen may acknowledge readiness.
  const waitingForRoomGame = activeLobby?.settings.gameMode === 'room_game' && activeLobby.status === 'waiting';
  useEffect(() => {
    if (waitingForRoomGame) void import('@/features/room/RoomScreen').catch(() => {
      // A speculative load can fail offline. Navigation retries the actual route.
    });
  }, [waitingForRoomGame]);

  const roomPointerKey = activeLobby?.settings.gameMode === "room_game" ? `${activeLobby.lobbyId}:${activeLobby.status}` : null;
  // Every question unanswered (the start broadcast and each answer lost): Retry / Leave instead of an endless spinner.
  // Recorded only when the last retry runs out (never set from an effect); a retry, a reconnect or any later answer
  // makes it stale by itself, since it names the round and the answer count it stalled at.
  const [roomPointerRound, setRoomPointerRound] = useState(0);
  const [roomPointerStall, setRoomPointerStall] = useState<{ key: string; round: number; answers: number } | null>(null);
  useEffect(() => {
    if (!roomPointerKey) return;
    const key = roomPointerKey;
    const round = roomPointerRound;
    const ask = (tries: number) => {
      const answers = useFriendRoomHandoffStore.getState().answers;
      roomPointerAsked.current = { key, answers, mark: roomReceiptMark() };
      if (tries === 0) setRoomAskMark({ key, answers });
      getSocket().emit("room:pointer");
      return window.setTimeout(() => {
        if (roomPointerAsked.current?.key !== key) return;
        const now = useFriendRoomHandoffStore.getState().answers;
        if (now > roomPointerAsked.current.answers) return;
        if (tries >= ROOM_POINTER_TRIES - 1) setRoomPointerStall({ key, round, answers: now });
        else timer = ask(tries + 1);
      }, ROOM_POINTER_RETRY_MS);
    };
    let timer = ask(0);
    return () => window.clearTimeout(timer);
  }, [roomPointerKey, roomPointerRound]);
  const activeDuelId = activeLobby?.settings.gameMode === "duel" && activeLobby.status === "active" ? activeLobby.lobbyId : null;
  const [stalledDuel, setStalledDuel] = useState<string | null>(null);
  if (stalledDuel && stalledDuel !== activeDuelId) setStalledDuel(null);
  useEffect(() => {
    if (!activeDuelId) return;
    const timer = window.setTimeout(() => setStalledDuel(activeDuelId), 8000);
    return () => window.clearTimeout(timer);
  }, [activeDuelId, roomPointerRound]);
  const roomHandoffStalled = Boolean((activeDuelId && stalledDuel === activeDuelId) ||
    roomPointerKey && roomPointerStall?.key === roomPointerKey && roomPointerStall.round === roomPointerRound && roomPointerStall.answers === roomAnswers,
  );
  // A reconnect while stalled asks again by itself.
  useEffect(() => {
    if (!roomHandoffStalled) return;
    const socket = getSocket();
    const again = () => {
      if (activeDuelId) {
        setStalledDuel(null);
        socket.emit("lobby:resync");
      }
      setRoomPointerRound((n) => n + 1);
    };
    socket.on("connect", again);
    return () => { socket.off("connect", again); };
  }, [roomHandoffStalled, activeDuelId]);
  const handleRoomHandoffRetry = () => {
    if (activeDuelId) window.location.reload();
    else setRoomPointerRound((n) => n + 1);
  };
  // Not lobby:leave: the server refuses it while this player still holds a live seat (the match they never reached).
  // Back to the menu; that unused seat is withdrawn by the match's own absence rules.
  const handleRoomHandoffExit = () => router.push("/play");
  useEffect(() => {
    if (!roomHandoff || !activeLobby || roomHandoff.lobbyId !== activeLobby.lobbyId) return;
    // Only a room-game room follows it. A room showing another mode keeps the pointer for now (its next state may
    // be the room game); a finished match never comes back (the store drops ended ids).
    if (activeLobby.settings.gameMode !== "room_game") return;
    // A late pointer to the match this player sits out never sends them back into it.
    if (roomSittingOut?.matchId === roomHandoff.matchId) {
      consumeRoomHandoff(roomHandoff.matchId);
      return;
    }
    // Not consumed when followed: it stays the player's live match until it ends (the store drops it on the terminal
    // state or a "no live seat" answer), so coming back to the room while it runs (browser Back) re-asks and returns.
    const asked = roomPointerAsked.current;
    if (!asked || asked.key !== `${activeLobby.lobbyId}:${activeLobby.status}` || roomHandoff.seq <= asked.mark) return;
    clearStartMatchTimeout();
    logger.info("Room game started, navigating to the room match", { lobbyId: activeLobby.lobbyId, matchId: roomHandoff.matchId });
    router.push(`/sala/${roomHandoff.matchId}`);
  }, [activeLobby, clearStartMatchTimeout, consumeRoomHandoff, roomHandoff, roomSittingOut, isStartingMatch, router]);

  useEffect(() => {
    if (!draft && !hasActiveMatch) return;
    // Auction, grid and duel rooms never hand off through the possession `/game` route.
    if (isAuctionLobby || isFootballGridLobby || isDuelLobby || isRoomGameLobby) return;
    clearStartMatchTimeout();
    router.push("/game");
  }, [clearStartMatchTimeout, draft, hasActiveMatch, isAuctionLobby, isDuelLobby, isFootballGridLobby, isRoomGameLobby, router]);

  useEffect(() => {
    if (!error) return;
    if (LEAVE_BUSY_CODES.includes(error.code) && leavingRef.current) {
      clearError();
      return;
    }

    const isLobbySettingsError =
      error.code === "LOBBY_READY_LOCKED" ||
      error.code === "INVALID_SETTINGS" ||
      error.code === "LOBBY_NOT_WAITING" ||
      error.code === "NOT_HOST" ||
      error.code === "LOBBY_NOT_FOUND" ||
      error.code === "NOT_IN_LOBBY" ||
      error.code === "TRANSITION_IN_PROGRESS" ||
      // Rejected mode switch (too many members for the target mode, or a duel
      // game switched off) — rolls the optimistic tab back to what the server holds.
      error.code === "LOBBY_MODE_CAPACITY" ||
      error.code === "DUEL_UNAVAILABLE" ||
      error.code === "ROOM_GAME_UNAVAILABLE" ||
      // Refusals of a settings change that used to leave the chosen game on screen until it timed out.
      error.code === "LOBBY_SETTINGS_LOCKED" ||
      error.code === "LOBBY_MODE_REQUIRES_ACCOUNT" ||
      error.code === "LOBBY_GUEST_LIMIT" ||
      error.code === "CAPABILITY_REQUIRED" ||
      error.code === "GAME_NEEDS_RELOAD" ||
      // A Ready or Start pressed on a game the room had already left: the screen takes the server's settings.
      error.code === "LOBBY_SETTINGS_CHANGED";
    // The join or create is sent again by itself; if that comes to nothing, its own reply says so.
    const isInviteTransitionBusy = (isResolvingInvite || createInFlightRef.current) && ["TRANSITION_IN_PROGRESS", "QUEUE_UNAVAILABLE"].includes(error.code);
    // On an invite route the join's own reply reports a missing room (or finds the player's own active room behind the
    // code), so the server's duplicate "not found" event never toasts on its own.
    const isInviteNotFound =
      (error.code === "LOBBY_NOT_FOUND" && (isResolvingInvite || inviteJoinFailure?.reasonCode === "LOBBY_NOT_FOUND"))
      || (expectsInviteLobby && isJoinEcho(error, normalizedRoomCode));
    const isMatchHandoffJoinError =
      (isPreparingMatch || refusedOverMatch) &&
      (error.code === "ALREADY_IN_LOBBY" || error.code === "ACTIVE_MATCH");

    if (isMatchHandoffJoinError) {
      clearError();
      return;
    }
    if (isLobbySettingsError && !isInviteTransitionBusy && !isInviteNotFound) {
      // Out of the cleanup path (clearError() below re-runs this effect at once), so the rollback always lands.
      queueMicrotask(() => setSettingsErrorVersion((current) => current + 1));
      if (error.code !== "LOBBY_SETTINGS_CHANGED") queueMicrotask(() => setSettingsRefusedVersion((current) => current + 1));
    }
    // The server failed the change before writing it (no rollback: the screen keeps the choice until it times out).
    if (error.code === "LOBBY_SETTINGS_ERROR") queueMicrotask(() => setSettingsRefusedVersion((current) => current + 1));
    if (["LOBBY_SETTINGS_CHANGED", "LOBBY_SETTINGS_LOCKED", "LOBBY_READY_ERROR", "LOBBY_READY_LOCKED", "GAME_NEEDS_RELOAD",
      "LOBBY_MODE_REQUIRES_ACCOUNT", "LOBBY_GUEST_LIMIT", "LOBBY_FULL", "LOBBY_NOT_WAITING", "NOT_IN_LOBBY",
      "LOBBY_NOT_FOUND", "TRANSITION_IN_PROGRESS", "LOBBY_BUSY"].includes(error.code)) {
      // The refused Ready never happened: without this the button would keep showing it.
      queueMicrotask(() => setOptimisticReadyState(null));
    }
    clearStartMatchTimeout();
    // clearError() changes this effect's dependencies immediately. Keep the
    // recovery update out of the effect cleanup path so it cannot be cancelled
    // while the host is returning from a failed server-side start.
    queueMicrotask(() => setIsStartingMatch(false));
    if (!isInviteTransitionBusy && !isInviteNotFound) {
      // Server messages are raw English: every code gets our own copy (a join failure, or a generic room error).
      toast.error(t(error.code === "LOBBY_JOIN_ERROR" ? inviteFailureKey(error.code) : lobbyErrorKey(error.code)));
    }
    clearError();
  }, [clearError, clearStartMatchTimeout, error, expectsInviteLobby, inviteJoinFailure, isPreparingMatch, isResolvingInvite, normalizedRoomCode, refusedOverMatch, t]);

  // 3. Actions
  const copyCode = async () => {
    if (!lobbyCode) return;
    const success = await copyToClipboard(lobbyCode);
    if (success) {
      try {
        trackFriendInviteSent('code_copy', activeLobby?.lobbyId);
      } catch (error) {
        logger.error('Analytics trackFriendInviteSent failed', error);
      }
      toast.success(t('friend.toastRoomCodeCopied'));
    }
  };

  /** `shown`: the game on the caller's screen when it differs from the stored settings (the host's unconfirmed choice). */
  const seenGame = (shown?: LobbySeenGame | null): LobbySeenGame | undefined => {
    const settings = activeLobby?.settings;
    const game = shown ?? (settings && { gameMode: settings.gameMode, duelGame: settings.duelGame ?? null, roomGame: settings.roomGame ?? null });
    if (!game) return undefined;
    // Codenames' board (pictures or words) is part of what a Ready agrees to: one pressed on the old board is refused.
    // The board shown is the room's stored one (its picker appears once the room is on Codenames); otherwise Pictures.
    // Football Draft's version, league, era and formation are agreed the same way, and so are Auction's pack and table.
    // The table as the room shows it, "none set" included (the server compares the same: none while Auction 2.0 is off).
    if (game.gameMode === "auction") {
      return { ...game, roomOptions: roomOptionsKey(settings?.gameMode === "auction" ? settings.roomOptions ?? null : null) };
    }
    if (game.gameMode !== "room_game" || (game.roomGame !== "codenames" && game.roomGame !== "draft")) return game;
    const options = settings?.gameMode === "room_game" && settings.roomGame === game.roomGame ? settings.roomOptions ?? null : null;
    return { ...game, roomOptions: roomOptionsKey(options) };
  };

  const handleSetReady = (ready: boolean, shown?: LobbySeenGame | null) => {
    if (!me || !activeLobby) return;
    setOptimisticReadyState({ value: ready, lobbyId: activeLobby.lobbyId });
    const seen = ready ? seenGame(shown) : undefined;
    getSocket().emit("lobby:ready", { ready, ...(seen && { seen }), ...(ready && { locale: asLobbyLocale(locale) }) });
    logger.info("Socket emit lobby:ready", { ready, seen });
  };

  const handleReadyToggle = (shown?: LobbySeenGame | null) => {
    if (!me) return;
    handleSetReady(!(optimisticReady ?? me.isReady), shown);
  };

  const handleRoomOptions = useCallback((options: Record<string, unknown> | null) => {
    const gameMode = activeLobby?.settings.gameMode;
    if (!activeLobby || (gameMode !== "room_game" && gameMode !== "football_grid" && gameMode !== "auction")) return;
    getSocket().emit("lobby:room_options", { lobbyId: activeLobby.lobbyId, options });
    logger.info("Socket emit lobby:room_options", { lobbyId: activeLobby.lobbyId });
  }, [activeLobby]);

  const handleUpdateSettings = useCallback((updates: Partial<LobbySettingsState> & { isPublic?: boolean }) => {
    if (!activeLobby) return;

    const nextSettings = {
      ...activeLobby.settings,
      ...updates,
    };
    // Only a duel carries its game; leaving a duel drops it. Same for a room game.
    const duelGame = nextSettings.gameMode === "duel" ? nextSettings.duelGame ?? null : null;
    // A room that is already a room-game room without a named game predates the name (it is Aproximado, as the
    // settings screen shows it): another change must not switch its game. A switch INTO room games takes the first offered.
    const unnamedRoomGame = activeLobby.settings?.gameMode === "room_game" ? "aproximado" : ROOM_GAMES_ENABLED[0] ?? "aproximado";
    const roomGame = nextSettings.gameMode === "room_game" ? nextSettings.roomGame ?? unnamedRoomGame : null;
    const emit = {
      lobbyId: activeLobby.lobbyId,
      gameMode: nextSettings.gameMode,
      ...(duelGame && { duelGame }),
      ...(roomGame && { roomGame }),
      friendlyRandom: nextSettings.friendlyRandom,
      friendlyCategoryAId: nextSettings.friendlyCategoryAId,
      friendlyCategoryBId: nextSettings.friendlyCategoryBId ?? null,
      ...(updates.isPublic !== undefined && { isPublic: updates.isPublic }),
    };

    const settingsUnchanged =
      emit.gameMode === activeLobby.settings.gameMode &&
      duelGame === (activeLobby.settings.duelGame ?? null) &&
      roomGame === (activeLobby.settings.roomGame ?? null) &&
      emit.friendlyRandom === activeLobby.settings.friendlyRandom &&
      emit.friendlyCategoryAId === activeLobby.settings.friendlyCategoryAId &&
      emit.friendlyCategoryBId === (activeLobby.settings.friendlyCategoryBId ?? null);

    const visibilityUnchanged =
      updates.isPublic === undefined || updates.isPublic === activeLobby.isPublic;

    if (settingsUnchanged && visibilityUnchanged) {
      return;
    }

    getSocket().emit("lobby:update_settings", emit);
    logger.info("Socket emit lobby:update_settings", emit);
  }, [activeLobby]);

  const handleStartMatch = (shown?: LobbySeenGame | null) => {
    if (isStartingMatch) return;
    inviteJoinCancelledRef.current = true;
    terminalInviteJoinFailureRef.current = true;
    setIsStartingMatch(true);
    clearStartMatchTimeout();
    startMatchTimeoutRef.current = setTimeout(() => {
      setIsStartingMatch(false);
      toast.error(t('friend.toastMatchStartTooLong'));
    }, 12000);

    const seen = seenGame(shown);
    // The language a friendly Auction deals its cards in.
    getSocket().emit("lobby:start", { ...(seen ? { seen } : {}), locale: asLobbyLocale(locale) });
    logger.info("Socket emit lobby:start", {
      lobbyId: activeLobby?.lobbyId ?? null,
    });
  };

  const noteRemoval = useCallback((userId: string, removing: boolean) => {
    if (removing) removingRef.current.add(userId);
    else removingRef.current.delete(userId);
  }, []);

  const handleLeaveLobby = () => {
    useFootballGridStore.getState().clear();
    leavingRef.current = true;
    inviteJoinCancelledRef.current = true;
    createdRef.current = true;
    startedRef.current = true;
    initActionRef.current = null;
    clearStartMatchTimeout();
    setIsStartingMatch(false);
    // Leaving while the room moves to its new link: that move would open a fresh screen that joins the room again,
    // so this page closes at once and the leave finishes without it.
    const closesNow = newRoomCode !== null;
    const leftLobbyId = activeLobby?.lobbyId;
    const stillInRoom = () => useRealtimeMatchStore.getState().lobby?.lobbyId === leftLobbyId;
    void leaveLobby(closesNow ? { lobbyId: leftLobbyId, resendAfterClose: stillInRoom } : undefined).then((result) => {
      if (!result) return;
      if (closesNow) {
        // The open page drops these itself; left here, the next room page would show them.
        const { error, clearError } = useRealtimeMatchStore.getState();
        if (error && LEAVE_BUSY_CODES.includes(error.code)) clearError();
        // Out already, maybe in another room by now: nothing here to clean up or report.
        if (!stillInRoom()) return;
      }
      if (!result.ok) {
        leavingRef.current = false;
        toast.error(tRef.current(lobbyErrorKey(result.code, "leave")));
        return;
      }
      logger.info("Socket ack lobby:leave", {
        lobbyId: result.lobbyId,
        closed: result.closed,
        correlationId: result.correlationId,
      });
      // Leave room route after server ack so URL-driven rejoin cannot race the backend removal.
      if (!closesNow) router.replace("/play");
      useRankedMatchmakingStore.getState().clearRankedMatchmaking();
      useRealtimeMatchStore.getState().reset();
      resetLobbyCommand();
      leavingRef.current = false;
    });
    if (closesNow) router.replace("/play");
    logger.info("Socket emit lobby:leave via command machine");
  };

  const handleInviteRetry = () => {
    if (!normalizedRoomCode) return;
    setJoinRetryNonce((n) => n + 1);
    inviteJoinCancelledRef.current = false;
    terminalInviteJoinFailureRef.current = false;
    createdRef.current = false;
    initActionRef.current = null;
    setInviteJoinFailure(null);
    setAwaitingInviteLobby(null);
    resetLobbyCommand();
  };

  /** A guest refused by an account-only mode: sign up, then land back on this invite and join. */
  const handleInviteSignUp = () => {
    if (inviteJoinFailure) trackFriendInviteRecovery({ action: "sign_up", failureCode: inviteJoinFailure.reasonCode, roomState: inviteJoinFailure.room?.roomState ?? null });
    rememberPostAuthRedirect(buildFriendInvitePath(roomCode));
    openAuthPrompt("signup");
  };

  /** A refused invite (ended, full, mid-game): open a new room, in the same game when it can be opened directly. */
  const handleInviteNewRoom = () => {
    if (inviteJoinFailure) trackFriendInviteRecovery({ action: "new_room", failureCode: inviteJoinFailure.reasonCode, roomState: inviteJoinFailure.room?.roomState ?? null });
    // The room screen is keyed by its code, so /friend/room/new mounts fresh and creates the room.
    router.push(newRoomPathFor(inviteJoinFailure?.room ?? null));
  };

  /** The room is mid-game: try the same code again (it opens again once the game returns to the room). */
  const handleInviteTryAgain = () => {
    if (inviteJoinFailure) trackFriendInviteRecovery({ action: "try_again", failureCode: inviteJoinFailure.reasonCode, roomState: inviteJoinFailure.room?.roomState ?? null });
    handleInviteRetry();
  };

  const removedByHostRef = useRef(false);
  useLayoutEffect(() => {
    removedByHostRef.current = inviteJoinFailure?.reasonCode === "LOBBY_KICKED";
    inviteRetryRef.current = handleInviteRetry;
  });
  useEffect(() => {
    // Signing in goes guest → (no identity while loading) → member: remember the last real identity across the gap.
    if (principalKey.startsWith('none:')) return;
    const previous = switchSeenRef.current;
    switchSeenRef.current = principalKey;
    // The first real identity, or the same one again, is not a switch to rejoin for.
    if (previous === principalKey || previous.startsWith('none:')) return;
    // Removed by the host as a guest: signing up is not a way back in.
    if (normalizedRoomCode && !removedByHostRef.current) inviteRetryRef.current();
  }, [principalKey, normalizedRoomCode]);

  const handleInviteBack = () => {
    inviteJoinCancelledRef.current = true;
    terminalInviteJoinFailureRef.current = true;
    createdRef.current = true;
    initActionRef.current = null;
    setInviteJoinFailure(null);
    setAwaitingInviteLobby(null);
    resetLobbyCommand();
    router.replace("/play/friend?tab=create");
  };

  useEffect(() => {
    return () => {
      clearStartMatchTimeout();
    };
  }, [clearStartMatchTimeout]);

  const derivedOptimisticReady = optimisticReady !== null && me?.isReady !== optimisticReady
    ? optimisticReady
    : null;

  return {
    lobby: activeLobby,
    isAuctionLobby,
    isFootballGridLobby,
    isDuelLobby,
    isSittingOutRoomGame,
    members,
    lobbyCode,
    isResolvingInvite,
    isPreparingMatch,
    isInOtherMatch,
    roomHandoffStalled: isPreparingMatch && roomHandoffStalled,
    inviteJoinFailure,
    targetInviteCode: normalizedRoomCode,
    me,
    opponent,
    h2hSummary: opponent ? h2hSummary ?? null : null,
    allCategories,
    settingsErrorVersion,
    settingsRefusedVersion,
    isStartingMatch,
    isLeaving: lobbyCommands.isLeaving,
    optimisticReady: derivedOptimisticReady,
    actions: {
      copyCode,
      handleReadyToggle,
      handleSetReady,
      handleUpdateSettings,
      handleRoomOptions,
      handleStartMatch,
      handleLeaveLobby,
      noteRemoval,
      handleInviteRetry,
      handleInviteBack,
      handleInviteSignUp,
      handleInviteNewRoom,
      handleInviteTryAgain,
      handleRoomHandoffRetry,
      handleRoomHandoffExit,
    },
  };
}

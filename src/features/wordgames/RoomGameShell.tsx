"use client";

import { useBgm } from "@/lib/sounds/useGameSounds";
import { reloadGame } from "@/lib/reloadGame";
import { onlineCopy } from "@/features/online-kit/copy";
import { OnlineMatchEnded } from "@/features/online-kit/OnlineMatchEnded";
import { seatFriendId } from "@/features/online-kit/SeatFriendButton";
import { onlineGameById, onlineQueuePath } from "@/features/online-kit/onlineGames";
import { useEffect, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import { RANKED_V2_ENABLED, SEASON_3_ENABLED, ZONE_BOT_ENABLED } from "@/lib/config";
import { MotionConfig } from "motion/react";
import { Check, Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { AproximadoNotice } from "@/features/aproximado/AproximadoRoom";
import { aproximadoCopy } from "@/features/aproximado/aproximado.copy";
import { DuelAvatar, seatAvatar } from "@/features/duel/DuelAvatar";
import { SeatFlairAvatar, SeatFlairTitle } from "@/features/flair/SeatFlair";
import { useSecondsLeft } from "@/features/duel/useDuel";
import type { useRoomConnection } from "@/features/room/useRoomConnection";
import { RoomConnecting } from "@/features/room/RoomConnecting";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import { cn } from "@/lib/utils";
import { useFriendRoomHandoffStore } from "@/stores/friendRoomHandoff.store";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { isZoneQueuedMatch } from "@/features/zone-match/queuedMatch";
import type { WordSeat } from "./party";
import { ROOM_STAGE_MAX_SEATS, RoomStage, type RoomStageSpec } from "./RoomStage";
import { useRoomShowdown } from "@/features/room/roomShowdown";
import { RoomShowdown } from "@/features/showdown/RoomShowdown";
import { useRoomHost } from "./roomHost";
import { Brand, Frame, poppins } from "./ui";
import { ReportScope, reportGameOf, roundsPlayed } from "@/features/report";

/** The room games a player answers in their own words: a right answer can be refused there. */
const TYPED_ROOMS: ReadonlySet<string> = new Set(["pistas", "ultimo", "darts501", "tenable", "shared_player", "name_chain", "career_path", "countdown"]);

export type RoomConnection<C> = ReturnType<typeof useRoomConnection<C>>;

/** Server seat rows + the game's own per-seat view → the seats the screens draw. */
export function wordSeats(snapshot: RoomStatePayload, seats: ReadonlyArray<{ seat: number; status: WordSeat["status"]; score: number }>): WordSeat[] {
  const bySeat = new Map(snapshot.seats.filter((s) => s.seat !== null).map((s) => [s.seat!, s]));
  return seats.map((s) => {
    const who = bySeat.get(s.seat);
    return {
      seat: s.seat, status: s.status, score: s.score, name: who?.username ?? "—",
      avatar: seatAvatar(who ?? { userId: String(s.seat), avatarCustomization: null, avatarUrl: null, isGuest: true }),
      friendId: seatFriendId(who, snapshot.me.userId),
      ...(SEASON_3_ENABLED && who && who.flair !== undefined ? { flair: who.flair } : {}),
    };
  });
}

export interface RoomGameScreens<V, C> {
  brand: (locale: string) => readonly [string, string];
  /** The match in play, for an admitted seat that is still in it. */
  Board: ComponentType<{ view: V; snapshot: RoomStatePayload; room: RoomConnection<C>; locale: string; error: string | null }>;
  /** The finished match. */
  Results: ComponentType<{ view: V; snapshot: RoomStatePayload; locale: string; onRoom: () => void; onExit: () => void }>;
  /** True while the board uses the wide (standings sidebar) layout. */
  wide: (view: V) => boolean;
  /** True while the board fills a desktop and sets its own width (a pool of big cards): the frame adds no column. */
  full?: (view: V) => boolean;
  /** A game that shows no clock at all: the ready gate keeps its deadline but does not count it down on screen. */
  clockless?: boolean;
  /** The game's own title and text for a cancelled match (null: the generic notice). */
  cancelled?: (view: V, locale: string, snapshot: RoomStatePayload) => readonly [string, string] | null;
  /** The game's own title and text for a seat no longer in a match that goes on (null: the generic "you left"). */
  removed?: (view: V, locale: string, snapshot: RoomStatePayload) => readonly [string, string] | null;
  /** The game's own ready gate (waiting for every seat to load); the generic one when absent. */
  ReadyGate?: ComponentType<RoomReadyGateProps>;
  /**
   * A scene drawn behind the screens (a 3D stadium): one element, mounted from the first paint and never remounted
   * while it shows, so connecting, the ready gate and the board's opening read as one scene. The frame over it is
   * clear while `shows` says so (and the screens then draw only what goes on top); after that the scene is told it is
   * no longer showing, to fade away over the screen that follows.
   */
  /**
   * Season 3: the match plays on the 3D match stage (the stadium behind, the seats' figures acting out the game), for
   * the board and the result. A game with its own `backdrop` does not use it.
   */
  stage?: RoomStageSpec<V>;
  backdrop?: {
    shows: (matchId: string | null, snapshot: RoomStatePayload | null, view: V | null) => boolean;
    Scene: ComponentType<RoomBackdropProps<V>>;
  };
}

/** Season 3 off: how long the plain "connecting" spinner waits before offering Retry (as before Season 3). */
const LOADING_LIMIT_MS = 8_000;

export interface RoomBackdropProps<V> {
  matchId: string | null;
  snapshot: RoomStatePayload | null;
  view: V | null;
  showing: boolean;
}

export interface RoomReadyGateProps {
  snapshot: RoomStatePayload;
  /** Seconds left before the gate closes (null: no deadline known). */
  seconds: number | null;
  error: string | null;
  leaving: boolean;
  onLeave: () => void;
}

/**
 * A room match of one of the word games: everything around the board (connecting, the ready gate, the notices for a
 * cancelled match, a seat that left or was left out, a match whose content is gone) is the same for every game.
 */
export function RoomGameShell<V, C>({ room, screens, matchId = null, music = true }: { room: RoomConnection<C>; screens: RoomGameScreens<V, C>; matchId?: string | null; /** False for a board without a sound button. */ music?: boolean }) {
  const router = useRouter();
  const { locale } = useLocale();
  const copy = aproximadoCopy(locale);
  const { snapshot, error, fatal, clearError, resync } = room;
  const lobby = useRealtimeMatchStore((state) => state.lobby);
  // A queue match has no joinable friend room: its way back is the Ranked 2.0 queue — when the queue is on.
  // A ranked table of the online queue (Season 3; no lobby behind it): back to that game's search.
  const online = SEASON_3_ENABLED && snapshot && snapshot.lobbyId === null ? onlineGameById(snapshot.game) : null;
  // A Kick Off match found by the Ranked 2.0 queue (web or the native app's) has a lobby behind it, but its way back is
  // still that queue: the queue screen marked it, so the queue is open here.
  const zoneQueued = snapshot?.game === "zone_match" && isZoneQueuedMatch(snapshot.matchId);
  const fallbackPath = online ? onlineQueuePath(online)
    : zoneQueued || (snapshot?.lobbyId === null && snapshot.game === "zone_match" && RANKED_V2_ENABLED && ZONE_BOT_ENABLED) ? "/ranked2"
    : "/play/friend";
  const roomPath = !zoneQueued && snapshot?.lobbyId && lobby?.lobbyId === snapshot.lobbyId && lobby.inviteCode ? `/friend/room/${lobby.inviteCode}?source=rematch` : fallbackPath;
  const view = (snapshot?.view ?? null) as V | null;
  // Out of a live match (left it, or left out at the gate): the room screen shows the room, not a "preparing" hand-off.
  const setSittingOut = useFriendRoomHandoffStore((state) => state.setSittingOut);
  const sittingOut = Boolean(snapshot && snapshot.lobbyId && (snapshot.status === "ready" || snapshot.status === "active") && !snapshot.me.active);
  useEffect(() => {
    if (sittingOut && snapshot?.lobbyId) setSittingOut({ matchId: snapshot.matchId, lobbyId: snapshot.lobbyId });
  }, [sittingOut, snapshot?.matchId, snapshot?.lobbyId, setSittingOut]);
  const gateSeconds = useSecondsLeft(snapshot?.status === "ready" ? snapshot.phaseDeadlineAt : null, room.nowMs);

  const hasSnapshot = snapshot !== null;
  useEffect(() => {
    if (!error || !hasSnapshot) return;
    const id = window.setTimeout(clearError, 3_000);
    return () => window.clearTimeout(id);
  }, [error, clearError, hasSnapshot]);

  // Season 3 off: the connecting screen as before (RoomConnecting is Season 3's).
  const [stalled, setStalled] = useState(false);
  const loading = !SEASON_3_ENABLED && !hasSnapshot && !fatal;
  useEffect(() => {
    if (!loading) return;
    const id = window.setTimeout(() => setStalled(true), LOADING_LIMIT_MS);
    return () => window.clearTimeout(id);
  }, [loading]);

  const [leavingGate, setLeavingGate] = useState(false);
  // An unconfirmed leave asks for the state (the confirming snapshot may have been lost), then frees the button.
  useEffect(() => {
    if (!leavingGate) return;
    const ask = window.setTimeout(resync, 2_000);
    const free = window.setTimeout(() => setLeavingGate(false), 5_000);
    return () => { window.clearTimeout(ask); window.clearTimeout(free); };
  }, [leavingGate, resync]);
  const [seenError, setSeenError] = useState(error);
  if (error !== seenError) {
    setSeenError(error);
    if (error) setLeavingGate(false);
  }
  const toRoom = () => router.push(roomPath);
  const roomLabel = online ? onlineCopy(locale).result[online.table ? "findTable" : "findNew"] : fallbackPath === "/ranked2" ? onlineCopy(locale).result.findNew : undefined;
  const host = useRoomHost();
  const exit = () => (host ? host.onExit() : router.push("/play"));
  const quiet = "h-11 rounded-full bg-line/50 px-6 text-sm font-bold ";

  // Season 3: a 1v1 opens on the showdown while the gate is open (the seat says ready after it: see roomShowdown).
  const showdownOn = useRoomShowdown(snapshot, Boolean(fatal || error || screens.ReadyGate));

  // Every room game plays the match soundtrack while its board is on screen (the board has the sound button).
  useBgm("match", music && !fatal && !!snapshot?.me.active && snapshot.status === "active");

  const backdrop = screens.backdrop;
  const sceneOn = !!backdrop && !fatal && backdrop.shows(matchId ?? snapshot?.matchId ?? null, snapshot, view);

  let body: React.ReactNode;
  let results: React.ReactNode = null;
  let wide = false;
  let full = false;
  // The board or the result of a match this seat played in: what the match stage stands behind.
  let onStage = false;
  if (fatal && snapshot) {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p role="alert" className="text-white/70">{copy.errors[fatal] ?? copy.errors.default}</p>
        <button type="button" onClick={toRoom} className={quiet} style={poppins}>{roomLabel ?? copy.backToRoom}</button>
      </div>
    );
  } else if (!snapshot && !SEASON_3_ENABLED) {
    const stuck = fatal ?? (error || stalled || room.guestStatus === "refused" ? error ?? "default" : null);
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        {stuck ? <p className="text-white/70">{copy.errors[stuck] ?? copy.errors.default}</p> : <Loader2 className="size-8 animate-spin text-white/70" />}
        {!stuck && <p className="text-sm text-white/70">{copy.connecting}</p>}
        {stuck && (
          <div className="flex gap-2">
            <button type="button" onClick={() => (room.connected ? room.resync() : reloadGame())} className={quiet} style={poppins}>{copy.retry}</button>
            <button type="button" onClick={exit} className={quiet} style={poppins}>{copy.exit}</button>
          </div>
        )}
      </div>
    );
  } else if (!snapshot) {
    body = <RoomConnecting error={error} fatal={fatal} connected={room.connected} resync={resync} principal={room.principal} guestStatus={room.guestStatus} locale={locale} onExit={exit} overlay={sceneOn} />;
  // (An unranked table has no rank to work out: its game's own notice says what happened.)
  } else if (snapshot.status === "cancelled" && online && !online.table) {
    results = <OnlineMatchEnded snapshot={snapshot} locale={locale} onFindNew={toRoom} onExit={exit} />;
  } else if (snapshot.status === "cancelled") {
    body = <AproximadoNotice kind="cancelled" locale={locale} onRoom={toRoom} roomLabel={roomLabel} message={view && screens.cancelled ? screens.cancelled(view, locale, snapshot) : null} />;
  } else if (snapshot.status === "ready" && !snapshot.me.active) {
    body = <AproximadoNotice kind="left" locale={locale} onRoom={toRoom} roomLabel={roomLabel} />;
  } else if (showdownOn) {
    results = <RoomShowdown snapshot={snapshot} fallbackName={screens.brand(locale).join(" ")} />;
  } else if (snapshot.status === "ready" && screens.ReadyGate) {
    body = (
      <screens.ReadyGate snapshot={snapshot} seconds={screens.clockless ? null : gateSeconds} error={error ? copy.errors[error] ?? copy.errors.default : null}
        leaving={leavingGate} onLeave={() => { clearError(); setLeavingGate(true); room.leave(); }} />
    );
  } else if (snapshot.status === "ready") {
    const seats = snapshot.seats.filter((s) => s.active).sort((a, b) => a.slot - b.slot);
    body = (
      <div className="flex flex-1 flex-col justify-center gap-6">
        <div className="text-center">
          <Brand words={screens.brand(locale)} fit className="leading-none" />
          <p className="mt-3 text-sm font-black text-white/70" style={poppins} aria-live="polite">{copy.gateTitle}</p>
        </div>
        <ul className={cn("mx-auto grid w-full max-w-sm gap-3", seats.length === 2 || seats.length === 4 ? "grid-cols-2" : "grid-cols-3")}>
          {seats.map((s) => (
            <li key={s.userId} className={cn("flex min-w-0 flex-col items-center gap-1.5", !s.ready && "opacity-60")}>
              {SEASON_3_ENABLED
                ? <SeatFlairAvatar customization={seatAvatar(s)} flair={s.flair} width={46} fallback={<DuelAvatar size="md" customization={seatAvatar(s)} />} />
                : <DuelAvatar size="md" customization={seatAvatar(s)} />}
              <span className={cn("w-full break-words text-center text-xs font-black leading-tight [overflow-wrap:anywhere]", s.userId === snapshot.me.userId && "text-brand-green-light")} style={poppins}>
                {s.userId === snapshot.me.userId ? copy.you : s.username}
              </span>
              {SEASON_3_ENABLED && <SeatFlairTitle flair={s.flair} className="justify-center" />}
              <span className={cn("flex items-center gap-1 text-xs font-bold", s.ready ? "text-brand-green-light" : "text-white/70")}>
                {s.ready ? <><Check className="size-3" aria-hidden />{copy.gateReady}</> : copy.gateWaiting}
              </span>
            </li>
          ))}
        </ul>
        {gateSeconds !== null && !screens.clockless && <p className="text-center text-lg font-black tabular-nums text-brand-yellow" style={poppins}>{copy.seconds(gateSeconds)}</p>}
        {error && <p role="alert" className="text-center text-sm font-semibold text-brand-red-light">{copy.errors[error] ?? copy.errors.default}</p>}
        <button type="button" onClick={() => { clearError(); setLeavingGate(true); room.leave(); }} disabled={leavingGate} aria-busy={leavingGate}
          className="mx-auto h-11 w-full max-w-xs rounded-full bg-line/50 text-sm font-bold text-white hover:bg-line/80 disabled:opacity-60" style={poppins}>
          {leavingGate ? <Loader2 className="mx-auto size-4 animate-spin" aria-label={copy.sending} /> : copy.leaveYes}
        </button>
      </div>
    );
  } else if (snapshot.status === "completed" && !view && snapshot.me.admitted) {
    body = <AproximadoNotice kind="finished" locale={locale} onRoom={toRoom} roomLabel={roomLabel} />;
  } else if (!snapshot.me.admitted && !snapshot.me.left) {
    body = <AproximadoNotice kind="excluded" locale={locale} onRoom={toRoom} roomLabel={roomLabel} />;
  } else if (snapshot.status === "completed" && view) {
    wide = screens.wide(view);
    onStage = snapshot.me.admitted;
    const game = reportGameOf(snapshot.game);
    results = (
      <ReportScope target={game && { game, place: "room", context: snapshot.matchId }} locale={locale} typed={TYPED_ROOMS.has(snapshot.game)} rounds={roundsPlayed(view)}>
        <screens.Results view={view} snapshot={snapshot} locale={locale} onRoom={toRoom} onExit={exit} />
      </ReportScope>
    );
  } else if (!snapshot.me.active) {
    body = <AproximadoNotice kind="left" locale={locale} onRoom={toRoom} roomLabel={roomLabel} message={view && screens.removed ? screens.removed(view, locale, snapshot) : null} />;
  } else if (view) {
    wide = screens.wide(view);
    full = screens.full?.(view) ?? false;
    onStage = true;
    body = <screens.Board view={view} snapshot={snapshot} room={room} locale={locale} error={error} />;
  } else {
    body = <div className="flex flex-1 items-center justify-center"><Loader2 className="size-8 animate-spin text-white/70" /></div>;
  }
  const staged = SEASON_3_ENABLED && !backdrop && onStage && snapshot && snapshot.seats.filter((s) => s.seat !== null).length <= ROOM_STAGE_MAX_SEATS ? screens.stage ?? null : null;
  return (
    <MotionConfig reducedMotion="user">
      {backdrop && <backdrop.Scene matchId={matchId ?? snapshot?.matchId ?? null} snapshot={snapshot} view={view} showing={sceneOn} />}
      {staged && snapshot && view
        ? <RoomStage key={snapshot.matchId} spec={staged} snapshot={snapshot} view={view} wide={wide} locale={locale} nowMs={room.nowMs}>{results ?? <Frame lang={locale} wide={wide} clear>{body}</Frame>}</RoomStage>
        : results ?? <Frame lang={locale} wide={wide} full={full} clear={sceneOn}>{body}</Frame>}
    </MotionConfig>
  );
}

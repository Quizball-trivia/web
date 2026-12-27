"use client";

import { useBgm } from "@/lib/sounds/useGameSounds";
import { seatFriendId } from "@/features/online-kit/SeatFriendButton";
import { onlineCopy } from "@/features/online-kit/copy";
import { onlineGameById, onlineQueuePath } from "@/features/online-kit/onlineGames";
import { OnlineMatchEnded } from "@/features/online-kit/OnlineMatchEnded";
import { RankResultPanel } from "@/features/online-kit/RankResultPanel";
import { useRankResult } from "@/features/online-kit/useRankResult";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { useFriendRoomHandoffStore } from "@/stores/friendRoomHandoff.store";
import { DuelAvatar, seatAvatar } from "@/features/duel/DuelAvatar";
import { SeatFlairAvatar, SeatFlairTitle } from "@/features/flair/SeatFlair";
import { useSecondsLeft } from "@/features/duel/useDuel";
import { AproximadoBoard, AproximadoFrame, AproximadoIntro, AproximadoNotice, AproximadoPodium } from "./AproximadoRoom";
import { AproximadoPartyResults } from "./AproximadoParty";
import { aproximadoCopy } from "./aproximado.copy";
import type { AproximadoRoomView, RoomSeatView } from "./aproximado.views";
import { useRoom } from "./useRoom";
import { RoomConnecting } from "@/features/room/RoomConnecting";
import { MotionConfig } from "motion/react";
import { RoomStage } from "@/features/wordgames/RoomStage";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useRoomShowdown } from "@/features/room/roomShowdown";
import { RoomShowdown } from "@/features/showdown/RoomShowdown";
import { closestStage } from "./closest.stage";
import { roomClosestView } from "./closest.view";
import { ReportScope } from "@/features/report";

const poppins = { fontFamily: "'Poppins', sans-serif" } as const;

/** The server's per-viewer view (allow-listed: no value or exact window before a reveal). */
type ServerView = Omit<AproximadoRoomView, "seats"> & {
  seats: Array<Pick<RoomSeatView, "seat" | "status" | "answered" | "idle" | "score">>;
  deadline: string | null;
};

/** Server snapshot → the screens' view: the seat list gets names and avatars from the envelope. */
export function toRoomView(snapshot: RoomStatePayload): AproximadoRoomView | null {
  const view = snapshot.view as ServerView | null;
  if (!view) return null;
  const bySeat = new Map(snapshot.seats.filter((s) => s.seat !== null).map((s) => [s.seat!, s]));
  return {
    ...view,
    seats: view.seats.map((s) => {
      const who = bySeat.get(s.seat);
      return {
        ...s, name: who?.username ?? "—", avatar: seatAvatar(who ?? { userId: String(s.seat), avatarCustomization: null, avatarUrl: null, isGuest: true }),
        friendId: seatFriendId(who, snapshot.me.userId),
        ...(who && who.flair !== undefined ? { flair: who.flair } : {}),
      };
    }),
  };
}

/** Same remount rule as the duel screen: a principal or match change never inherits the previous screen's state. */
export function RoomMatchScreen({ matchId }: { matchId: string }) {
  const principal = useRealtimePrincipal();
  return <RoomMatch key={`${principal.kind}:${principal.userId ?? "none"}:${matchId}`} matchId={matchId} />;
}

function RoomMatch({ matchId }: { matchId: string }) {
  return <AproximadoRoomMatch room={useRoom(matchId)} />;
}

/** The Aproximado match on a room connection (also every room's screen until its first state says which game it is). */
export function AproximadoRoomMatch({ room }: { room: ReturnType<typeof useRoom> }) {
  const router = useRouter();
  const { locale } = useLocale();
  const copy = aproximadoCopy(locale);
  // Party Quiz layout by default; ?ui=classic shows the earlier seat-strip layout (for comparing).
  const layout = useSearchParams().get("ui") === "classic" ? "classic" : "party";
  const { snapshot, error, fatal, clearError } = room;
  const lobby = useRealtimeMatchStore((state) => state.lobby);
  // A ranked table of the online queue (Season 3; no lobby behind it): back to this game's search.
  const online = snapshot && snapshot.lobbyId === null ? onlineGameById(snapshot.game) : null;
  const rank = useRankResult(snapshot?.matchId ?? "", Boolean(online) && snapshot?.status === "completed");
  const roomPath = snapshot?.lobbyId && lobby?.lobbyId === snapshot.lobbyId && lobby.inviteCode ? `/friend/room/${lobby.inviteCode}?source=rematch` : online ? onlineQueuePath(online) : "/play/friend";
  const view = useMemo(() => (snapshot ? toRoomView(snapshot) : null), [snapshot]);
  const showdownOn = useRoomShowdown(snapshot, Boolean(fatal || error));
  // Out of a live match (left it, or left out at the gate): the room screen shows the room, not a "preparing" hand-off.
  const setSittingOut = useFriendRoomHandoffStore((state) => state.setSittingOut);
  const sittingOut = Boolean(snapshot && snapshot.lobbyId && (snapshot.status === "ready" || snapshot.status === "active") && !snapshot.me.active);
  useEffect(() => {
    if (sittingOut && snapshot?.lobbyId) setSittingOut({ matchId: snapshot.matchId, lobbyId: snapshot.lobbyId });
  }, [sittingOut, snapshot?.matchId, snapshot?.lobbyId, setSittingOut]);
  const live = snapshot?.status === "ready" || snapshot?.status === "active";
  useBgm("match", !fatal && snapshot?.status === "active" && snapshot.me.active);
  const deadline = snapshot?.status === "ready" ? snapshot.phaseDeadlineAt : view && live ? (snapshot?.view as ServerView).deadline : null;
  const secondsLeft = useSecondsLeft(deadline ?? null, room.nowMs);

  const hasSnapshot = snapshot !== null;
  useEffect(() => {
    if (!error || !hasSnapshot) return;
    const id = window.setTimeout(clearError, 3_000);
    return () => window.clearTimeout(id);
  }, [error, clearError, hasSnapshot]);

  const [leavingGate, setLeavingGate] = useState(false);
  // An unconfirmed leave asks for the state (the confirming snapshot may have been lost), then frees the button.
  const { resync } = room;
  useEffect(() => {
    if (!leavingGate) return;
    const ask = window.setTimeout(resync, 2_000);
    const free = window.setTimeout(() => setLeavingGate(false), 5_000);
    return () => { window.clearTimeout(ask); window.clearTimeout(free); };
  }, [leavingGate, resync]);
  // A refused leave frees the gate's button again (adjusted while rendering, not in an effect).
  const [seenError, setSeenError] = useState(error);
  if (error !== seenError) {
    setSeenError(error);
    if (error) setLeavingGate(false);
  }
  const toRoom = () => router.push(roomPath);
  const roomLabel = online ? onlineCopy(locale).result.findNew : undefined;
  const exit = () => router.push("/play");

  const playerCount = snapshot?.seats.filter(s => s.seat !== null).length ?? 0;
  const duel = playerCount === 2;
  const stageEligible = playerCount >= 2 && playerCount <= 6 && snapshot?.me.admitted;
  const onStage = useMemo(() => (view && stageEligible ? roomClosestView(snapshot?.status === "completed" ? { ...view, phase: "over" } : view, deadline ?? null) : null), [view, stageEligible, snapshot?.status, deadline]);
  const staged = SEASON_3_ENABLED && onStage !== null && (snapshot?.status === "active" || snapshot?.status === "completed") && !fatal && layout === "party";

  let body: React.ReactNode;
  if (fatal && snapshot) {
    // The match is gone or not this player's any more: whatever was on screen is not playable.
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p role="alert" className="text-white/80">{copy.errors[fatal] ?? copy.errors.default}</p>
        <button type="button" onClick={toRoom} className="h-11 rounded-full bg-white/10 px-6 text-sm font-bold uppercase" style={poppins}>{roomLabel ?? copy.backToRoom}</button>
      </div>
    );
  } else if (!snapshot) {
    body = <RoomConnecting error={error} fatal={fatal} connected={room.connected} resync={room.resync} principal={room.principal} guestStatus={room.guestStatus} locale={locale} onExit={exit} />;
  } else if (snapshot.status === "cancelled" && online) {
    return <OnlineMatchEnded snapshot={snapshot} locale={locale} onFindNew={toRoom} onExit={exit} />;
  } else if (snapshot.status === "cancelled") {
    body = <AproximadoNotice kind="cancelled" locale={locale} onRoom={toRoom} roomLabel={roomLabel} />;
  } else if (showdownOn) {
    return <RoomShowdown snapshot={snapshot} fallbackName={`${copy.brandA} ${copy.brandB}`} />;
  } else if (snapshot.status === "ready" && !snapshot.me.active) {
    body = <AproximadoNotice kind="left" locale={locale} onRoom={toRoom} roomLabel={roomLabel} />;
  } else if (snapshot.status === "ready") {
    // Leaving the gate waits for the server: its next state shows the "you left" notice (or the cancelled one).
    body = <Gate snapshot={snapshot} locale={locale} secondsLeft={secondsLeft} error={error} leaving={leavingGate}
      onLeave={() => { clearError(); setLeavingGate(true); room.leave(); }} />;
  } else if (snapshot.status === "completed" && !view && snapshot.me.admitted) {
    // A finished match whose questions are gone (retention): the result stands, the board cannot be rebuilt.
    body = <AproximadoNotice kind="finished" locale={locale} onRoom={toRoom} roomLabel={roomLabel} />;
  } else if (!snapshot.me.admitted && !snapshot.me.left) {
    body = <AproximadoNotice kind="excluded" locale={locale} onRoom={toRoom} roomLabel={roomLabel} />;
  } else if (snapshot.status === "completed" && view) {
    const report = { target: { game: "aproximado", place: "room", context: snapshot.matchId }, locale, rounds: view.results.length } as const;
    // Its own full screen, outside AproximadoFrame: it needs the same reduced-motion policy.
    // (A ranked 1v1 uses the podium with the rank panel; the party screen is for rooms.)
    if (layout === "party" && !online) return <MotionConfig reducedMotion="user"><ReportScope {...report}><AproximadoPartyResults view={{ ...view, phase: "over" }} locale={locale} onRoom={toRoom} onExit={exit} /></ReportScope></MotionConfig>;
    body = <ReportScope {...report}><AproximadoPodium view={{ ...view, phase: "over" }} locale={locale} onRoom={toRoom} onExit={exit}
      extra={online ? <RankResultPanel className="mt-4" result={rank} locale={locale} returnTo="/play" /> : null} roomLabel={roomLabel} /></ReportScope>;
  } else if (!snapshot.me.active) {
    body = <AproximadoNotice kind="left" locale={locale} onRoom={toRoom} roomLabel={roomLabel} />;
  } else if (view?.phase === "intro") {
    body = <AproximadoIntro seats={view.seats} mySeat={view.mySeat} scoring={view.scoring} locale={locale} secondsLeft={secondsLeft} />;
  } else if (view) {
    body = (
      <AproximadoBoard view={view} locale={locale} secondsLeft={secondsLeft} busy={room.inFlight > 0} connected={room.connected} error={error}
        onGuess={(value) => room.guess(view.round, value)} onLeave={room.leave} retry={room.retained?.round === view.round ? room.retained.value : null} layout={staged && duel ? "stage" : layout} />
    );
  } else {
    body = <div className="flex flex-1 items-center justify-center"><Loader2 className="size-8 animate-spin text-white/60" /></div>;
  }
  const boardShown = snapshot?.status === "active" && snapshot.me.active && view && view.phase !== "intro" && !fatal;
  const screen = <AproximadoFrame clear={staged} wide={layout === "party" && Boolean(boardShown) && (!staged || !duel)}>{body}</AproximadoFrame>;
  if (!staged || !onStage) return screen;
  return (
    <div className="fixed inset-0 z-40">
      <RoomStage key={snapshot!.matchId} spec={closestStage} snapshot={snapshot!} view={onStage} wide={!duel} locale={locale} nowMs={room.nowMs}>{screen}</RoomStage>
    </div>
  );
}

/** The ready gate: everyone in the room, who has joined the match screen, and the clock. */
function Gate({ snapshot, locale, secondsLeft, onLeave, leaving, error }: {
  snapshot: RoomStatePayload; locale: string; secondsLeft: number | null; onLeave: () => void; leaving: boolean; error: string | null;
}) {
  const copy = aproximadoCopy(locale);
  const seats = snapshot.seats.filter((s) => s.active).sort((a, b) => a.slot - b.slot);
  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      <div className="text-center">
        <p className="text-4xl font-black leading-none" style={poppins}><span className="text-white">{copy.brandA} </span><span className="text-brand-yellow">{copy.brandB}</span></p>
        <p className="mt-3 text-sm font-black uppercase tracking-[0.2em] text-white/60" style={poppins} aria-live="polite">{copy.gateTitle}</p>
      </div>
      <ul className={cn("mx-auto grid w-full max-w-sm gap-3", seats.length === 2 || seats.length === 4 ? "grid-cols-2" : "grid-cols-3")}>
        {seats.map((s) => (
          <li key={s.userId} className={cn("flex min-w-0 flex-col items-center gap-1.5", !s.ready && "opacity-60")}>
            <SeatFlairAvatar customization={seatAvatar(s)} flair={s.flair} width={46} fallback={<DuelAvatar size="md" customization={seatAvatar(s)} />} />
            <span className={cn("w-full text-center text-xs font-black break-words [overflow-wrap:anywhere] leading-tight", s.userId === snapshot.me.userId && "text-brand-green-light")} style={poppins}>
              {s.userId === snapshot.me.userId ? copy.you : s.username}
            </span>
            <SeatFlairTitle flair={s.flair} className="justify-center" />
            <span className={cn("flex items-center gap-1 text-[11px] font-bold", s.ready ? "text-brand-green-light" : "text-white/60")}>
              {s.ready ? <><Check className="size-3" aria-hidden />{copy.gateReady}</> : copy.gateWaiting}
            </span>
          </li>
        ))}
      </ul>
      {secondsLeft !== null && <p className="text-center text-lg font-black tabular-nums text-brand-yellow" style={poppins}>{copy.seconds(secondsLeft)}</p>}
      {error && <p role="alert" className="text-center text-sm font-semibold text-brand-red-light">{copy.errors[error] ?? copy.errors.default}</p>}
      <button type="button" onClick={onLeave} disabled={leaving} aria-busy={leaving} className="mx-auto h-11 w-full max-w-xs rounded-full bg-white/10 text-sm font-bold uppercase tracking-wide text-white/85 hover:bg-white/15 disabled:opacity-60" style={poppins}>
        {leaving ? <Loader2 className="mx-auto size-4 animate-spin" aria-label={copy.sending} /> : copy.leaveYes}
      </button>
    </div>
  );
}

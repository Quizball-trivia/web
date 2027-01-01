"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { connectSocket, getSocket } from "@/lib/realtime/socket-client";
import { useRoomConnection, type RoomClientRules } from "@/features/room/useRoomConnection";
import { RoomGameShell } from "@/features/wordgames/RoomGameShell";
import { RoomHostContext, type RoomHost } from "@/features/wordgames/roomHost";
import { ZoneMatchQueueScreen } from "@/features/zone-match/ZoneMatchQueueScreen";
import { zoneMatchRoomRules, zoneMatchScreens, type ZoneMatchCommand, type ZoneMatchServerView } from "@/features/zone-match/ZoneMatchRoom";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import { CLIENT_GAME_VERSIONS } from "@/lib/realtime/clientGames";
import { PartnerPointsCount } from "../../components/PartnerPointsCount";
import { PAPER } from "../../game-kit/play/PlayFrame";
import { PaperButton } from "../../game-kit/play/PaperButton";
import type { PartnerGameApi, PartnerGameScreenProps } from "../../game-kit/types";
import { partnerCopy, toPartnerLocale } from "../../partnerCopy";
import { usePartnerSession } from "../../PartnerSessionProvider";
import { rankedCopy } from "./rankedCopy";
import { useRankedPlayResult, type PartnerRankedResult } from "./useRankedPlayResult";

/** Freecroco's players have no avatars: each side wears the colour it has on the pitch. */
const YOUR_SHIRT = { hair: "hair_boy_basic", jersey: "jersey_violet" };
const RIVAL_SHIRT = { hair: "hair_boy_basic", jersey: "jersey_red" };
/** A connection that could not be made is tried again this often, and given up on (while only searching) after this. */
const RECONNECT_MS = 3_000;
const OFFLINE_LIMIT_MS = 25_000;
const GAMES = ["zone_match", ...CLIENT_GAME_VERSIONS.filter((game) => game.startsWith("zone_match@"))];
const rulesFor = (game: string) => (game === "zone_match" ? (zoneMatchRoomRules as RoomClientRules<ZoneMatchCommand>) : null);

interface Props extends Pick<PartnerGameScreenProps, "onFinished" | "onExit"> {
  api: PartnerGameApi;
  /** A match already going on (a relaunch, a reload). */
  resumeMatchId: string | null;
}

/** Freecroco's ranked game played as Kick Off: the search, the match and what it was worth. */
export function PartnerKickOffScreen({ api, resumeMatchId, onFinished, onExit }: Props) {
  const { locale } = useLocale();
  const copy = rankedCopy(toPartnerLocale(locale));
  const { state } = usePartnerSession();
  const selfName = state.status === "ready" ? state.player.displayName : null;
  const [matchId, setMatchId] = useState(resumeMatchId);
  const [refused, setRefused] = useState<string | null>(null);

  // The server points at the player's live match on every connect: a match made while this page was away is played.
  useEffect(() => {
    if (matchId) return;
    const socket = getSocket();
    const onActive = (live: { matchId: string; game: string } | null) => {
      if (live?.game === "zone_match") { setRefused(null); setMatchId(live.matchId); }
    };
    socket.on("room:active", onActive);
    return () => { socket.off("room:active", onActive); };
  }, [matchId]);

  // A connect that failed before it began (no token just then) is nobody's to repeat but this page's.
  useEffect(() => {
    let downSince = performance.now();
    const timer = window.setInterval(() => {
      const socket = getSocket();
      if (socket.connected) { downSince = performance.now(); return; }
      if (!matchId && performance.now() - downSince >= OFFLINE_LIMIT_MS) { setRefused((was) => was ?? "OFFLINE"); return; }
      if (!socket.active) connectSocket();
    }, RECONNECT_MS);
    return () => window.clearInterval(timer);
  }, [matchId]);

  const host = useMemo<Omit<RoomHost, "result">>(
    () => ({ selfName, selfLook: YOUR_SHIRT, onMatched: setMatchId, onRefused: setRefused, onExit, exitLabel: copy.back, leaveText: copy.leaveKickOff }),
    [selfName, onExit, copy],
  );

  let body: ReactNode;
  if (matchId) body = <Match key={matchId} matchId={matchId} api={api} host={host} onFinished={onFinished} />;
  else if (refused) body = <Notice title={copy.kickOffTitle} text={refused === "PARTNER_QUOTA_EXHAUSTED" ? copy.noPlaysLeft : copy.unavailable} label={copy.back} onExit={onExit} />;
  else body = <RoomHostContext.Provider value={{ ...host, result: null }}><ZoneMatchQueueScreen /></RoomHostContext.Provider>;

  // The match covers the page's header while a game is on.
  return (
    <div data-play-frame style={PAPER} className="fixed inset-0 z-40 overflow-y-auto bg-surface-page text-white" data-testid="partner-kick-off">
      {body}
    </div>
  );
}

function Match({ matchId, api, host, onFinished }: { matchId: string; api: PartnerGameApi; host: Omit<RoomHost, "result">; onFinished: PartnerGameScreenProps["onFinished"] }) {
  const { locale } = useLocale();
  const partnerLocale = toPartnerLocale(locale);
  const copy = rankedCopy(partnerLocale);
  const connection = useRoomConnection<ZoneMatchCommand>(matchId, GAMES, rulesFor);
  const snapshot = useMemo(() => dressed(connection.snapshot), [connection.snapshot]);
  const room = { ...connection, snapshot };
  const { fatal } = room;
  // Over for this player: the match ended, or it goes on without them (left, or not there when it began).
  const live = snapshot?.status === "ready" || snapshot?.status === "active";
  const over = Boolean(fatal) || (snapshot !== null && (!live || !snapshot.me.active));
  const { result, gaveUp } = useRankedPlayResult(api, over ? matchId : null, onFinished);
  const settled = result?.state === "settled" && result.score !== null;
  // Played to an end that can be shown: Kick Off's own full-time screen, with the points on it.
  // One that somebody left is shown only once it is settled: it may have been called off.
  const end = (snapshot?.view as ZoneMatchServerView | null | undefined)?.end;
  // (Both gone at once: the points go by the score, whoever the match itself names.)
  const agreed = settled && result.outcome === (end?.winner === "you" ? "win" : end?.winner === "them" ? "loss" : "draw");
  const fullTime = !fatal && snapshot?.status === "completed" && snapshot.view !== null && (settled ? agreed : end?.reason === "score" && result?.state !== "cancelled");

  const points = (
    <div className="flex min-h-[92px] flex-col items-center justify-center gap-1 text-center" data-testid="partner-ranked-result" aria-live="polite">
      {settled ? (
        <>
          <p className="font-poppins text-sm font-semibold text-white/70">{partnerCopy(partnerLocale).pointsLabel}</p>
          <PartnerPointsCount score={result.score!} locale={partnerLocale} delayMs={500} className="text-5xl leading-none" />
        </>
      ) : gaveUp ? (
        <p className="max-w-sm font-poppins text-sm text-white/70">{copy.resultUnavailable}</p>
      ) : (
        <p className="flex items-center gap-2 font-poppins text-sm text-white/70" data-testid="partner-ranked-settling">
          <Loader2 className="size-5 animate-spin text-[var(--sun)]" aria-hidden />{copy.settling}
        </p>
      )}
    </div>
  );

  if (over && !fullTime) {
    const done = result?.state === "settled" || result?.state === "cancelled" || gaveUp;
    if (!done) {
      return (
        <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-5 px-6">
          {points}
          <PaperButton className="h-14 font-poppins" onClick={host.onExit}>{copy.back}</PaperButton>
        </div>
      );
    }
    return <Notice {...endOf(result, copy)} label={copy.back} onExit={host.onExit}>{settled ? points : null}</Notice>;
  }
  return (
    <RoomHostContext.Provider value={{ ...host, result: points }}>
      <RoomGameShell room={room} screens={zoneMatchScreens} matchId={matchId} />
    </RoomHostContext.Provider>
  );
}

function dressed(snapshot: RoomStatePayload | null): RoomStatePayload | null {
  return snapshot && {
    ...snapshot,
    seats: snapshot.seats.map((seat) => ({ ...seat, avatarCustomization: seat.avatarCustomization ?? (seat.userId === snapshot.me.userId ? YOUR_SHIRT : RIVAL_SHIRT) })),
  };
}

function endOf(result: PartnerRankedResult | null, copy: ReturnType<typeof rankedCopy>): { title: string; text: string | null } {
  if (result?.state === "cancelled") return { title: copy.cancelledTitle, text: result.refunded ? copy.cancelledReturned : copy.cancelledUsed };
  if (result?.state === "settled") return { title: result.outcome === "win" ? copy.victory : result.outcome === "draw" ? copy.draw : copy.defeat, text: null };
  return { title: copy.resultTitle, text: copy.resultUnavailable };
}

function Notice({ title, text, label, onExit, children }: { title: string; text: string | null; label: string; onExit: () => void; children?: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-5 px-6 text-center font-poppins" data-testid="partner-kick-off-notice">
      <h2 className="text-2xl font-bold text-white">{title}</h2>
      {children}
      {text && <p className="text-base text-white/70">{text}</p>}
      <PaperButton className="mt-2 h-14" onClick={onExit}>{label}</PaperButton>
    </div>
  );
}

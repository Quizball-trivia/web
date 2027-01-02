"use client";

import { ultimoRankedScreens } from "@/features/ultimo/UltimoRanked";
import { useMemo, type ReactNode } from "react";
import { buscaminasStage } from "@/features/buscaminas/buscaminas.stage";
import { minutoStage } from "@/features/minuto/minuto.stage";
import type { DuelRankedView } from "@/features/online-kit/duelRanked";
import { pistasStage } from "@/features/pistas/pistas.stage";
import { RoomStage, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { DuelStatePayload, RoomStatePayload } from "@/lib/realtime/socket.types";

/** The friend duels that have a set of their own: the very same one as their online matches. */
const STAGES: Partial<Record<DuelStatePayload["game"], unknown>> = { ultimo: ultimoRankedScreens.stage, pistas: pistasStage, buscaminas: buscaminasStage, minuto: minutoStage };

/** The duel's view with what a ranked room adds to it: who won, and the clock while it is the game's own. */
function asRanked(snapshot: DuelStatePayload): DuelRankedView {
  const view = snapshot.view as Omit<DuelRankedView, "over" | "standings" | "deadline" | "seatStatus">;
  const over = snapshot.status === "completed" || snapshot.status === "cancelled";
  const winner = snapshot.result?.winnerSeat ?? null;
  return {
    ...view, over, scores: snapshot.result?.scores ?? view.scores, phase: over ? "over" : view.phase, seatStatus: snapshot.seats.map((s) => (s.connected ? "in" : "away")),
    standings: over ? [0, 1].map((seat) => ({ seat, points: (snapshot.result?.scores ?? view.scores)[seat], place: winner === null || winner === seat ? 1 : 2 })) : null,
    deadline: snapshot.status === "active" ? snapshot.phaseDeadlineAt : null,
  };
}

/** A friend duel on the match stage, as an online match of the same game has it. */
export function DuelStage({ snapshot, locale, nowMs, children }: { snapshot: DuelStatePayload; locale: string; nowMs?: () => number; children: ReactNode }) {
  const spec = SEASON_3_ENABLED ? STAGES[snapshot.game] : undefined;
  const view = useMemo(() => (snapshot.view ? asRanked(snapshot) : null), [snapshot]);
  const room = useMemo<RoomStatePayload>(() => ({
    matchId: snapshot.matchId, lobbyId: snapshot.lobbyId, game: "darts501", stateVersion: 1, status: "active", phaseToken: 1, phaseDeadlineAt: null, serverNow: snapshot.serverNow,
    me: { userId: snapshot.seats.find((s) => s.seat === snapshot.mySeat)?.userId ?? "me", admitted: true, active: true, seat: snapshot.mySeat, slot: snapshot.mySeat, ready: true },
    seats: snapshot.seats.map((s) => ({ seat: s.seat, slot: s.seat, userId: s.userId, username: s.username, items: s.items, flair: s.flair, avatarUrl: s.avatarUrl, avatarCustomization: s.avatarCustomization, isGuest: s.isGuest, ready: true, connected: s.connected, admitted: true, active: true })),
    view: null, result: null,
  }), [snapshot]);
  if (!spec || !view || snapshot.seats.length !== 2) return children;
  return <RoomStage key={snapshot.matchId} plays={snapshot.game} spec={spec as RoomStageSpec<DuelRankedView>} snapshot={room} view={view} wide={snapshot.game === "minuto"} locale={locale} nowMs={nowMs}>{children}</RoomStage>;
}

"use client";

import { useMemo, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { closestStage } from "@/features/aproximado/closest.stage";
import { roomClosestView } from "@/features/aproximado/closest.view";
import type { AproximadoRoomView } from "@/features/aproximado/aproximado.views";
import { datoFalsoStage } from "@/features/dato-falso/datoFalso.cues";
import type { DatoFalsoServerView } from "@/features/dato-falso/datoFalso.server";
import { soloOddView } from "@/features/dato-falso/datoFalso.solo";
import type { DfRoomView, DfSoloState } from "@/features/dato-falso/datoFalso.view";
import { RoomStage, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import { SoloStage } from "@/features/wordgames/SoloStage";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";

/**
 * The match stage a live screen stands on, for the same screens here: RoomGameShell and WordDailyScreen put it behind
 * every board, and without it a screen shows how the game looked before Season 3.
 */
export function OnRoomStage<V>({ spec, snapshot, view, wide, locale, nowMs, children }: {
  spec: RoomStageSpec<V>; snapshot: RoomStatePayload; view: V; wide: boolean; locale: string; nowMs?: () => number; children: ReactNode;
}) {
  if (!SEASON_3_ENABLED) return children;
  return <MotionConfig reducedMotion="user"><RoomStage spec={spec} snapshot={snapshot} view={view} wide={wide} locale={locale} nowMs={nowMs}>{children}</RoomStage></MotionConfig>;
}

/** A daily stands on it only while it is being played: its intro and result do not. */
export function OnSoloStage<V>({ spec, view, on, locale, children }: { spec: RoomStageSpec<V>; view: V; on: boolean; locale: string; children: ReactNode }) {
  return on ? <SoloStage spec={spec} view={view} run="sample" locale={locale}>{children}</SoloStage> : children;
}

// ── Odd One Out: the sample decks name their options, the stage counts them. ──

const at = (options: ReadonlyArray<{ id: string }> | undefined, id: string | null) => {
  const index = id === null ? -1 : options?.findIndex((o) => o.id === id) ?? -1;
  return index < 0 ? null : index;
};

export function OnOddSoloStage({ state, on, locale, children }: { state: DfSoloState; on: boolean; locale: string; children: ReactNode }) {
  const view = useMemo(() => {
    const options = state.card.options;
    return soloOddView({
      ...state,
      removed: state.removed.map((id) => String(at(options, id) ?? 0)),
      reveal: state.reveal && { ...state.reveal, fake: String(at(options, state.reveal.fake) ?? 0), pick: state.reveal.pick === null ? null : String(at(options, state.reveal.pick) ?? 0) },
    });
  }, [state]);
  return <OnSoloStage spec={datoFalsoStage} view={view} on={on} locale={locale}>{children}</OnSoloStage>;
}

function oddRoomView(v: DfRoomView): DatoFalsoServerView {
  const options = v.card?.options;
  const none = { cut: false, double: false };
  return {
    phase: v.phase, card: v.index, totalCards: v.total,
    current: v.card && { id: v.card.id, category: v.card.category, player: { name: v.card.subject.name, portrait: v.card.subject.portrait }, options: v.card.options.map((o) => ({ label: o.label, art: { kind: "text" as const } })) },
    seats: v.seats.map((s) => ({ seat: s.seat, status: s.status, answered: s.answered, idle: s.idle ?? false, score: s.score, jokers: none })),
    mySeat: v.mySeat, mine: { pick: at(options, v.myPick), removed: v.removed.map((id) => at(options, id) ?? 0), doubled: v.myDoubled, jokers: none },
    reveal: v.reveal && {
      card: v.index, fake: at(options, v.reveal.fake) ?? 0, explain: v.reveal.explain,
      entries: v.reveal.picks.map((p) => ({ seat: p.seat, pick: at(options, p.pick), cut: p.cut, doubled: p.doubled, right: p.pick === v.reveal?.fake, points: p.points })),
    },
    results: [], standings: v.standings, deadline: v.deadline,
  };
}

export function OnOddRoomStage({ view, snapshot, locale, nowMs, children }: { view: DfRoomView; snapshot: RoomStatePayload; locale: string; nowMs?: () => number; children: ReactNode }) {
  const staged = useMemo(() => oddRoomView(view), [view]);
  return <OnRoomStage spec={datoFalsoStage} snapshot={snapshot} view={staged} wide={view.format === "party"} locale={locale} nowMs={nowMs}>{children}</OnRoomStage>;
}

/** Closest Wins: its room has no server snapshot here, so one is made from the seats it shows. */
export function OnClosestStage({ view, deadline, locale, children }: { view: AproximadoRoomView; deadline: string | null; locale: string; children: ReactNode }) {
  const snapshot: RoomStatePayload = {
    matchId: "sample", lobbyId: "sample", game: "aproximado", stateVersion: 1, status: "active", phaseToken: 1, phaseDeadlineAt: null, serverNow: "",
    me: { userId: `seat-${view.mySeat}`, admitted: true, active: true, seat: view.mySeat, slot: view.mySeat, ready: true },
    seats: view.seats.map((s) => ({
      seat: s.seat, slot: s.seat, userId: `seat-${s.seat}`, username: s.name, avatarUrl: null, avatarCustomization: s.avatar,
      isGuest: false, ready: true, connected: s.status !== "away", admitted: true, active: s.status !== "withdrawn",
    })),
    view: null, result: null,
  };
  const staged = useMemo(() => roomClosestView(view, deadline), [view, deadline]);
  if (!SEASON_3_ENABLED) return children;
  return <div className="fixed inset-0 z-40"><OnRoomStage spec={closestStage} snapshot={snapshot} view={staged} wide={view.seats.length > 2} locale={locale}>{children}</OnRoomStage></div>;
}

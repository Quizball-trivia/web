"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { seatAvatar } from "@/features/duel/DuelAvatar";
import { DEFAULT_BALL, DEFAULT_CELEBRATIONS } from "@/features/locker-games/shuffle";
import { MatchStage, type StageSeat } from "@/features/stage/MatchStage";
import { useMyLoadout } from "@/features/stage/myLoadout";
import { useStageCue, type StageCue } from "@/features/stage/stageCue";
import type { BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";

/**
 * A live room game on the match stage (features/stage): the stadium behind, the game's own screens in front, and the
 * seats' figures acting out what the game does. The game says what happened between two server views (`cues`); this
 * turns the room's seats into the stage's (you first, wearing your own items) and keeps one stage for the whole match,
 * board and result alike, so the winner's celebration plays on behind the result.
 */

/** The stage's cue, spoken in the game's own seat numbers. A seat the stage does not know is ignored. */
export type RoomCue = Pick<StageCue, "onIntro" | "onTurn" | "onCorrect" | "onMiss" | "onScore" | "onWin" | "onCelebrate" | "onReset" | "setBoard"> & {
  /** The viewer's own seat (null: watching without one). */
  readonly me: number | null;
};

export interface RoomStageSpec<V> {
  /** Play what changed from `prev` to `next` (prev is null for the first view this screen sees: a match joined or resumed). */
  cues: (prev: V | null, next: V, cue: RoomCue) => void;
}

/** The stage's seat order for a room: the viewer first (the stage's "you"), then the others in seat order. */
export function stageOrder(seats: readonly number[], mySeat: number | null): number[] {
  const sorted = [...seats].sort((a, b) => a - b);
  return mySeat !== null && sorted.includes(mySeat) ? [mySeat, ...sorted.filter((s) => s !== mySeat)] : sorted;
}

/** A cue that takes the game's seat numbers and passes on the stage's. */
export function roomCue(cue: StageCue, order: readonly number[], me: number | null = null): RoomCue {
  const at = (seat: number) => order.indexOf(seat);
  const to = (seat: number, play: (index: number) => void) => { const i = at(seat); if (i >= 0) play(i); };
  return {
    me,
    onIntro: () => cue.onIntro(),
    onTurn: (seat) => cue.onTurn(seat === null || at(seat) < 0 ? null : at(seat)),
    onCorrect: (seat) => to(seat, cue.onCorrect),
    onMiss: (seat) => to(seat, cue.onMiss),
    onScore: (seat) => to(seat, cue.onScore),
    onWin: (seat) => (seat === null ? cue.onWin(null) : to(seat, cue.onWin)),
    onCelebrate: (seat) => to(seat, cue.onCelebrate),
    onReset: () => cue.onReset(),
    setBoard: (text) => cue.setBoard(text),
  };
}

/** The stadium scoreboard's line for a room: the viewer's number first, then the others in seat order. */
export function scoreLine(values: ReadonlyArray<{ seat: number; value: number }>, mySeat: number | null): string {
  const bySeat = new Map(values.map((v) => [v.seat, v.value]));
  return stageOrder([...bySeat.keys()], mySeat).map((seat) => bySeat.get(seat)).join(" – ");
}

/** The one seat in first place, or null when first is shared (or the table is not in yet). */
export function soleWinner(standings: ReadonlyArray<{ seat: number; place: number }> | null | undefined): number | null {
  const firsts = (standings ?? []).filter((r) => r.place === 1);
  return firsts.length === 1 ? firsts[0].seat : null;
}

/** The stage's most seats: a bigger room plays without it. */
export const ROOM_STAGE_MAX_SEATS = 6;

export function RoomStage<V>({ spec, snapshot, view, wide, children }: { spec: RoomStageSpec<V>; snapshot: RoomStatePayload; view: V; wide: boolean; children: ReactNode }) {
  const cue = useStageCue();
  const admitted = useMemo(() => snapshot.seats.filter((s) => s.seat !== null), [snapshot.seats]);
  const orderKey = stageOrder(admitted.map((s) => s.seat!), snapshot.me.seat).join(",");
  const order = useMemo(() => (orderKey ? orderKey.split(",").map(Number) : []), [orderKey]);
  const mine = admitted.find((s) => s.seat === snapshot.me.seat);
  const loadout = useMyLoadout(seatAvatar(mine ?? { userId: snapshot.me.userId, avatarCustomization: null, avatarUrl: null, isGuest: true }));
  // Rivals wear their own look; their bought items are not in a room's state, so they bring the default ones.
  const rivalsKey = JSON.stringify(order.slice(1).map((seat) => { const s = admitted.find((a) => a.seat === seat); return s ? [s.username, seatAvatar(s)] : null; }));
  const myName = mine?.username ?? "";
  const seats = useMemo<StageSeat[]>(() => {
    const rivals = (JSON.parse(rivalsKey) as Array<[string, StageSeat["look"]] | null>).flatMap((r) => (r ? [{ name: r[0], look: r[1], items: { celebration: DEFAULT_CELEBRATIONS[0] as string, ball: DEFAULT_BALL as BallStyle, tifo: null } }] : []));
    return [{ name: myName, look: loadout.look, items: { celebration: loadout.celebration, ball: loadout.ball, tifo: loadout.tifo } }, ...rivals];
  }, [rivalsKey, myName, loadout.look, loadout.celebration, loadout.ball, loadout.tifo]);

  const mySeat = snapshot.me.seat;
  const speak = useMemo(() => roomCue(cue, order, mySeat), [cue, order, mySeat]);
  const prev = useRef<V | null>(null);
  // The scene loads behind the game and skips whatever was cued before it could draw: the game's moments wait for it
  // (the game itself never does), so a walk-on or a result opened directly still plays.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ready || prev.current === view) return;
    spec.cues(prev.current, view, speak);
    prev.current = view;
  }, [ready, view, spec, speak]);

  return (
    <MatchStage seats={seats} cue={cue} theme={loadout.theme} onReady={setReady} clearBody column={wide ? 1100 : 448} band={wide ? 140 : 128}>
      {children}
    </MatchStage>
  );
}

"use client";

import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { seatAvatar } from "@/features/duel/DuelAvatar";
import { DEFAULT_BALL, DEFAULT_CELEBRATIONS } from "@/features/locker-games/shuffle";
import { MatchStage, type StageSeat } from "@/features/stage/MatchStage";
import { useMyLoadout } from "@/features/stage/myLoadout";
import { Callout, type CalloutWord } from "@/features/stage/set/Callout";
import { SHOW, SHOW_LAYOUT, SHOW_RIVAL, SHOW_YOU, type RoomSetSpec, type SetCue, type ShowHit, type ShowState } from "@/features/stage/set/show";
import { ShowPlates } from "@/features/stage/set/ShowPlates";
import { useStageSet } from "@/features/stage/set/stageSet";
import { stageBurst, type StageShot } from "@/features/stage/stageExtras";
import type { StageTierChoice } from "@/features/stage/stageTier";
import { KICK_LAND_MS, QUICK_SHOT_LAND_MS } from "@/features/stage/stageTiming";
import { useStageCue, type StageCue } from "@/features/stage/stageCue";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { cn } from "@/lib/utils";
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
  /** The shared show set, when this room is played on it (two seats, 3D on): shots at it, callouts, timed moments. */
  readonly set?: SetCue | null;
};

export interface RoomStageSpec<V> {
  /** Play what changed from `prev` to `next` (prev is null for the first view this screen sees: a match joined or resumed). */
  cues: (prev: V | null, next: V, cue: RoomCue) => void;
  /** The game's centre piece on the shared show set (features/stage/set/show): used by two-seat rooms. */
  set?: RoomSetSpec<V>;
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

export function RoomStage<V>({ spec, snapshot, view, wide, locale = "en", nowMs = Date.now, tier, children }: { spec: RoomStageSpec<V>; snapshot: RoomStatePayload; view: V; wide: boolean; locale?: string; /** The server's clock. */ nowMs?: () => number; tier?: StageTierChoice; children: ReactNode }) {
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

  /* ── the show set ── */
  const set = order.length === 2 ? spec.set ?? null : null;
  const layout = set?.layout ?? SHOW_LAYOUT;
  const [mode, setMode] = useState({ set: false, reduced: false });
  const onMode = useCallback((m: string, o: { reduced: boolean }) => setMode((cur) => (cur.set === (m === "set") && cur.reduced === o.reduced ? cur : { set: m === "set", reduced: o.reduced })), []);
  // What the set shows runs behind the game by the ball in the air: a score changes when the shot lands.
  const [played, setPlayed] = useState<V>(view);
  const shown = mode.set ? played : view;
  const due = useRef(0);
  const timers = useRef(new Set<number>());
  const after = useCallback((ms: number, run: () => void) => {
    const id = window.setTimeout(() => { timers.current.delete(id); run(); }, ms);
    timers.current.add(id);
  }, []);
  useEffect(() => { const all = timers.current; return () => { all.forEach((id) => window.clearTimeout(id)); all.clear(); }; }, []);
  const hits = useRef<ShowHit[]>([]);
  const ids = useRef(1);
  const shot = useRef<StageShot | null>(null);
  const [word, setWord] = useState<CalloutWord | null>(null);
  const setCue = useMemo<SetCue>(() => ({
    locale,
    after,
    say: (text, tone, delayMs = 0) => setWord({ key: `w${ids.current++}`, text, tone, delayMs }),
    shoot: (seat, at, kind) => {
      const index = order.indexOf(seat);
      if (index < 0 || mode.reduced) return 0;
      const quick = kind === "in" || kind === "off";
      const land = quick ? QUICK_SHOT_LAND_MS : KICK_LAND_MS;
      const point = { x: at.x, y: at.y, z: at.z ?? SHOW.z };
      cue.onShoot(index, point, { off: kind === "off", quick, finisher: kind === "win" });
      hits.current = [...hits.current, { id: ids.current++, at: (performance.now() + land) / 1000, ...point, seat: index, color: index === 0 ? SHOW_YOU : SHOW_RIVAL, kind }].slice(-8);
      // A big one: the camera goes in after the ball, holds on the hit and comes back.
      if (!quick) {
        after(land - 650, () => { shot.current = { pos: [point.x * 0.7, point.y + 0.2, point.z + 11.5], look: [point.x * 0.7, point.y - 0.2, point.z] }; stageBurst(1); });
        after(land + 1_000, () => { shot.current = null; stageBurst(1.2); });
      }
      return land;
    },
  }), [cue, order, locale, after, mode.reduced]);

  useEffect(() => {
    if (!ready || prev.current === view) return;
    let wait = 0;
    const onSet: SetCue = { ...setCue, shoot: (seat, at, kind) => { const land = setCue.shoot(seat, at, kind); wait = Math.max(wait, land); return land; } };
    spec.cues(prev.current, view, mode.set && set ? { ...speak, set: onSet } : speak);
    prev.current = view;
    const now = performance.now();
    due.current = Math.max(due.current, now + wait);
    // Nothing in the air: the set catches up at once (a 0 ms timer, so this effect sets no state itself).
    after(Math.max(0, due.current - now), () => setPlayed(view));
  }, [ready, view, spec, speak, set, setCue, mode.set, after]);

  const plates = useMemo(() => (set ? order.map((seat) => set.plate(shown, seat)) : []), [set, order, shown]);
  const state = useRef<ShowState<V>>({ view, order, hits: [], plates: [], turn: null, clock: null, reduced: false });
  const deadline = set?.deadline(view) ?? null;
  const clock = useRef<{ iso: string; ends: number; total: number } | null>(null);
  useLayoutEffect(() => {
    if (deadline && clock.current?.iso !== deadline) {
      const left = Math.max(1, Date.parse(deadline) - nowMs());
      clock.current = { iso: deadline, ends: performance.now() + left, total: left };
    } else if (!deadline) clock.current = null;
    state.current = { view: shown, order, hits: hits.current, plates, turn: cue.active, clock: clock.current, reduced: mode.reduced };
    stageBurst(0.4);
  });
  // The turn is told to the stage in an effect: the set reads it from the cue itself.
  useEffect(() => cue.subscribe((e) => { if (e.kind === "turn" || e.kind === "reset") state.current = { ...state.current, turn: cue.active }; if (e.kind === "shoot") state.current = { ...state.current, hits: hits.current }; }), [cue]);
  // A shot is put on the list right after it is cued.
  useEffect(() => { state.current = { ...state.current, hits: hits.current }; });

  const Scene = set?.Scene;
  const scene = useMemo(() => (Scene ? <Suspense fallback={null}><Scene state={state} /></Suspense> : null), [Scene]);
  const Pins = set?.Pins;
  const balls = useMemo(() => seats.map((s) => ballImage(s.items.ball)), [seats]);
  const winner = set?.winner?.(view) ?? null;
  return (
    <MatchStage seats={seats} cue={cue} theme={loadout.theme} tier={tier} onReady={setReady} onMode={onMode} clearBody column={wide && !mode.set ? 1100 : 448} band={wide ? 140 : 128} scene={scene} shot={shot}
      set={set ? {
        layout: () => layout,
        dock: "side",
        pins: (
          <>
            {Pins && <Pins view={shown} order={order} locale={locale} state={state} balls={balls} />}
            <ShowPlates plates={plates} layout={layout} />
            <FinishLink run={() => cue.onWin(winner === null || order.indexOf(winner) < 0 ? null : order.indexOf(winner))} />
            <CalloutOver word={word} low={set.word === "low"} />
          </>
        ),
      } : null}>
      {children}
    </MatchStage>
  );
}

/** Lets a result that plays its own reveal start the celebration when it is done. */
function FinishLink({ run }: { run: () => void }) {
  const link = useStageSet();
  const latest = useRef(run);
  useEffect(() => { latest.current = run; });
  useEffect(() => link?.listen("finish", () => latest.current()), [link]);
  return null;
}

/** The callout over the picture (beside the game's column on a wide screen, over the scene's share on a phone). */
function CalloutOver({ word, low }: { word: CalloutWord | null; low: boolean }) {
  return <Callout word={word} className={cn("absolute inset-x-0 z-20 min-[900px]:right-[472px]", low ? "top-[17%] min-[900px]:top-[30%]" : "top-[4%] min-[900px]:top-[9%]")} />;
}

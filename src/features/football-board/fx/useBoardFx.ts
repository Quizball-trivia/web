"use client";

import { useEffect, useState } from "react";
import type { BoardCopy } from "../board.copy";
import { ART, SQUARE_ART, TROPHY_ART } from "../board.art";
import { playBoardSfx, type BoardSfx } from "../board.sounds";
import { BOARD, JAIL, trophyMs, type BoardEvent, type BoardState, type PackIndex } from "../board.rules";
import type { Tone } from "../board.style";

export interface FxMoment { key: string; at: number; dur: number; title: string; sub?: string; art?: string; icon?: "right" | "wrong" | "vs"; tone: Tone; confetti?: boolean }
export interface FxFloat { key: string; seat: number; at: number; text: string; tone: "good" | "bad" | "gold" }
export interface FxWalk { key: number; seat: number; squares: number[]; times: number[]; at: number; dur: number }
export interface Fx {
  dice: { key: number; value: number } | null;
  walk: FxWalk | null;
  moments: FxMoment[];
  floats: FxFloat[];
  sounds: Array<{ at: number; name: BoardSfx }>;
  /** Until the walk and its moment cards are over, the action panel waits. */
  busyMs: number;
}

interface Ctx { idx: PackIndex; mySeat: number; copy: BoardCopy }
interface Seen { version: number; nextId: number; phase: BoardState["phase"]["k"]; turn: number; card: string | null }

const seen = (s: BoardState): Seen => ({
  version: s.version, nextId: s.nextEventId, phase: s.phase.k, turn: s.turn,
  card: s.phase.k === "challenge" || s.phase.k === "scout" || s.phase.k === "stake" ? s.phase.card + s.turn : null,
});

/** Turns one state change into what the screen plays: the die, the walk, moment cards, money pop-ups and sounds. */
function buildFx(prev: Seen, s: BoardState, fresh: BoardEvent[], { idx, mySeat, copy }: Ctx): Fx | null {
  const c = s.config;
  const fx: Fx = { dice: null, walk: null, moments: [], floats: [], sounds: [], busyMs: 0 };
  const money = (seat: number, at: number, m: number) => {
    if (!m) return;
    fx.floats.push({ key: `m${seat}-${at}-${m}`, seat, at, text: `${m > 0 ? "+" : "−"}${copy.money(Math.abs(m))}`, tone: m > 0 ? "good" : "bad" });
    // Coins are heard for your own money only; everyone else's shows as a pop-up on their row.
    if (seat === mySeat) fx.sounds.push({ at: at + 150, name: m > 0 ? "coinsIn" : "coinsOut" });
  };
  const moment = (m: Omit<FxMoment, "key" | "dur"> & { dur?: number }) => fx.moments.push({ dur: c.momentMs, ...m, key: `${m.title}-${m.at}-${fresh[0]?.id ?? s.version}` });

  let t = 0;
  const roll = fresh.find((e): e is Extract<BoardEvent, { k: "roll" }> => e.k === "roll");
  if (roll) {
    fx.dice = { key: roll.id, value: roll.dice };
    fx.sounds.push({ at: 0, name: "roll" });
    const squares = [roll.from];
    const times = [0];
    let at = 0;
    const step = (sq: number, ms = c.stepMs) => {
      at += ms;
      squares.push(sq);
      times.push(at);
      fx.sounds.push({ at: c.diceMs + at, name: "step" });
    };
    const pause = (ms: number) => { at += ms; squares.push(squares[squares.length - 1]); times.push(at); };
    let pos = roll.from;
    for (let k = 0; k < roll.dice; k++) step(pos = (pos + 1) % BOARD.length);
    for (const e of fresh) {
      if (e.k === "luck") {
        moment({ at: c.diceMs + at, title: e.outcome === "again" ? copy.fx.again : copy.fx.luck, sub: e.outcome === "card" ? copy.pickTitle.redCard : undefined, art: e.outcome === "card" ? SQUARE_ART.toJail : SQUARE_ART.luck, tone: "good" });
        fx.sounds.push({ at: c.diceMs + at, name: "luck" });
        pause(c.momentMs);
        for (let k = 0; k < e.steps; k++) step(pos = (pos + 1) % BOARD.length);
      } else if (e.k === "badLuck") {
        moment({ at: c.diceMs + at, title: copy.fx.injury, sub: s.seats[e.seat].name, art: SQUARE_ART.badLuck, tone: "bad" });
        fx.sounds.push({ at: c.diceMs + at, name: "injury" });
        pause(c.momentMs);
        for (let k = 0; k < e.steps; k++) step(pos = (pos - 1 + BOARD.length) % BOARD.length);
      } else if (e.k === "jail" && e.how === "sent") {
        moment({ at: c.diceMs + at, title: copy.fx.sentOff, art: SQUARE_ART.toJail, tone: "bad" });
        fx.sounds.push({ at: c.diceMs + at, name: "redCard" });
        pause(c.momentMs);
        step(pos = JAIL, 3 * c.stepMs);
      }
    }
    fx.walk = { key: roll.id, seat: roll.seat, squares, times: times.map((x) => (at ? x / at : 0)), at: c.diceMs, dur: at };
    t = c.diceMs + at;
  }

  for (const e of fresh) {
    switch (e.k) {
      case "lap":
        if (e.gained > 0) {
          // Several trophies in one lap play one after another, each with its own card.
          for (let k = e.trophies - e.gained; k < e.trophies; k++) {
            moment({ at: t, dur: trophyMs(c), title: copy.trophies[k], sub: s.seats[e.seat].name, art: TROPHY_ART[k], tone: "gold", confetti: true });
            fx.sounds.push({ at: t, name: "trophy" });
            t += trophyMs(c);
          }
        } else fx.sounds.push({ at: t, name: "lap" });
        money(e.seat, t, e.bonus);
        break;
      case "buy": {
        const p = idx.players.get(e.playerId)!;
        const clause = e.from !== undefined;
        moment({ at: t, title: clause ? copy.fx.clause : copy.fx.signed, sub: clause ? `${p.name} · ${s.seats[e.from!].name} → ${s.seats[e.seat].name}` : `${p.name} · +${p.points}`, art: `${ART}/icons/signing.webp`, tone: clause ? "gold" : "good" });
        fx.sounds.push({ at: t, name: "sign" });
        fx.floats.push({ key: `p${e.id}`, seat: e.seat, at: t + 300, text: `+${copy.points(p.points)}`, tone: "gold" });
        money(e.seat, t + 300, -e.price);
        if (clause) {
          fx.floats.push({ key: `q${e.id}`, seat: e.from!, at: t + 300, text: `−${copy.points(p.points)}`, tone: "bad" });
          money(e.from!, t + 600, Math.round(p.points * c.pricePerPoint));
        }
        t += c.momentMs;
        break;
      }
      case "challenge": {
        // What the viewer hears and sees first is their own result: the roller's, the rival's or an everyone-answers one.
        const mine = e.seat === mySeat ? { right: e.right, money: e.money } : e.rival?.seat === mySeat ? e.rival : e.others?.find((o) => o.seat === mySeat);
        if (mine) fx.sounds.push({ at: t, name: mine.right ? "correct" : "wrong" });
        if (e.rival) {
          const a = s.seats[e.seat].name;
          const b = s.seats[e.rival.seat].name;
          // The two players see both results on their question card; the big card is for those who watched.
          if (!mine) moment({ at: t, title: copy.fx.vs, sub: `${a} ${e.right ? "✓" : "✗"} · ${b} ${e.rival.right ? "✓" : "✗"}`, icon: "vs", tone: "info" });
          money(e.seat, t + 400, e.money);
          money(e.rival.seat, t + 400, e.rival.money);
        } else {
          // Whoever answered sees their result on the question card itself; the big card is for those who watched.
          const also = (e.others ?? []).filter((o) => o.right);
          if (!mine) moment({ at: t, title: e.right ? copy.fx.right : copy.fx.wrong, sub: [s.seats[e.seat].name, ...(also.length ? [`✓ ${also.map((o) => s.seats[o.seat].name).join(", ")}`] : [])].join(" · "), icon: e.right ? "right" : "wrong", tone: e.right ? "good" : "bad" });
          money(e.seat, t + 400, e.money);
          if (e.points) fx.floats.push({ key: `cp${e.id}`, seat: e.seat, at: t + 600, text: `+${copy.points(e.points)}`, tone: "gold" });
          also.forEach((o, k) => money(o.seat, t + 500 + k * 120, o.money));
        }
        t += c.momentMs;
        break;
      }
      case "scout":
        if (e.seat === mySeat) fx.sounds.push({ at: t, name: e.right ? "correct" : "wrong" });
        else if (e.trial && !e.right) moment({ at: t, title: copy.fx.wrong, sub: `${s.seats[e.seat].name} · ${copy.trialTitle}`, icon: "wrong", tone: "bad" });
        break;
      case "rent":
        moment({ at: t, title: copy.fx.rent, sub: `${s.seats[e.seat].name} → ${s.seats[e.to].name} · ${copy.money(e.money)}`, art: `${ART}/icons/money.webp`, tone: e.seat === mySeat ? "bad" : e.to === mySeat ? "good" : "info" });
        money(e.seat, t + 200, -e.money);
        money(e.to, t + 400, e.money);
        t += c.momentMs;
        break;
      case "set":
        moment({ at: t, title: e.complete ? copy.fx.set : copy.fx.setBroken, sub: `${s.seats[e.seat].name} · ${idx.leagues.get(e.league)!.short}${e.complete ? ` +${c.setBonus}` : ""}`, art: `${ART}/icons/signing.webp`, tone: e.complete ? "gold" : "bad" });
        fx.sounds.push({ at: t, name: e.complete ? "luck" : "injury" });
        t += c.momentMs;
        break;
      case "finale":
        moment({ at: t, dur: trophyMs(c), title: copy.fx.finale, sub: copy.fx.finaleSub(c.finaleMult), art: TROPHY_ART[2], tone: "gold" });
        fx.sounds.push({ at: t, name: "duel" });
        t += trophyMs(c);
        break;
      case "lastRound":
        moment({ at: t, dur: trophyMs(c), title: copy.lastRoundTag, sub: copy.event.lastRound(s.seats[e.seat].name, e.rest.map((i) => s.seats[i].name)), art: TROPHY_ART[2], tone: "gold", confetti: true });
        fx.sounds.push({ at: t, name: "trophy" });
        t += trophyMs(c);
        break;
      case "pick":
        if (e.why === "redCard") {
          moment({ at: t, title: copy.fx.redCardFor(s.seats[e.target].name), art: SQUARE_ART.toJail, tone: "bad" });
          fx.sounds.push({ at: t, name: "redCard" });
        } else {
          moment({ at: t, title: copy.fx.vs, sub: `${s.seats[e.seat].name} · ${s.seats[e.target].name}`, icon: "vs", tone: "info" });
          fx.sounds.push({ at: t, name: "duel" });
        }
        t += c.momentMs;
        break;
      case "jail":
        if (e.how === "paid") money(e.seat, t, -c.bail);
        break;
      default:
        break;
    }
  }
  // The action panel waits for the cards when a roll played or when the next thing is a decision (a pick opening a
  // question); a settled card's pause keeps the panel, since that is where its answer is revealed.
  fx.busyMs = roll || s.phase.k !== "show" ? t : 0;

  const phase = s.phase;
  if (phase.k === "challenge" && seen(s).card !== prev.card) {
    // After a pick, the pick's own VS card already played.
    const picked = fresh.some((e) => e.k === "pick");
    if (phase.rival !== null && !picked) {
      moment({ at: t, title: copy.fx.vs, sub: `${s.seats[s.turn].name} · ${s.seats[phase.rival].name}`, icon: "vs", tone: "info" });
      fx.sounds.push({ at: t, name: "duel" });
    } else if (phase.rival === null) fx.sounds.push({ at: t, name: "card" });
  }
  if ((phase.k === "scout" || phase.k === "stake") && seen(s).card !== prev.card) fx.sounds.push({ at: t, name: "card" });
  if ((phase.k === "roll" || phase.k === "jail") && s.turn === mySeat && (prev.turn !== mySeat || (prev.phase !== "roll" && prev.phase !== "jail"))) {
    fx.sounds.push({ at: t + 150, name: "yourTurn" });
  }
  if (phase.k === "over" && prev.phase !== "over") fx.sounds.push({ at: t, name: phase.winner === mySeat ? "win" : "trophy" });

  return fx.sounds.length || fx.moments.length || fx.walk ? fx : null;
}

/**
 * Derives the screen effects of each new state (React's "adjust state while rendering" pattern), then plays its sounds.
 * The first state a screen mounts with plays nothing, so a reload or a frozen review screen stays still.
 */
export function useBoardFx(state: BoardState, ctx: Ctx, audio: boolean): { fx: Fx | null; held: boolean; skip: () => void; fromId: number | null } {
  const [track, setTrack] = useState<{ seen: Seen; fx: Fx | null; fxVersion: number; fromId: number | null }>(() => ({ seen: seen(state), fx: null, fxVersion: -1, fromId: null }));
  let current = track;
  if (track.seen.version !== state.version) {
    const fresh = state.events.filter((e) => e.id >= track.seen.nextId);
    const fx = buildFx(track.seen, state, fresh, ctx);
    current = fx ? { seen: seen(state), fx, fxVersion: state.version, fromId: track.seen.nextId } : { ...track, seen: seen(state) };
    setTrack(current);
  }
  const { fx, fxVersion, fromId } = current;
  // The hold belongs to the batch that started it: a later answer-only change (no new effects) does not end it.
  const busy = fx ? fx.busyMs : 0;
  const [readyVersion, setReadyVersion] = useState(state.version);
  // A tap on the moment cards ends them (and the wait for them) at once.
  const [skipped, setSkipped] = useState(-1);

  useEffect(() => {
    if (!fx || !audio) return;
    const timers = fx.sounds.map((snd) => window.setTimeout(() => playBoardSfx(snd.name), snd.at));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [fx, audio]);

  useEffect(() => {
    if (!busy) return;
    const id = window.setTimeout(() => setReadyVersion(fxVersion), busy);
    return () => window.clearTimeout(id);
  }, [fxVersion, busy]);

  // A skip ends the cards, never the die and the walk: the hold lasts at least until the token has arrived.
  const [walked, setWalked] = useState(-1);
  const walkMs = fx?.walk ? fx.walk.at + fx.walk.dur : 0;
  useEffect(() => {
    if (!walkMs) return;
    const id = window.setTimeout(() => setWalked(fxVersion), walkMs);
    return () => window.clearTimeout(id);
  }, [fxVersion, walkMs]);

  const over = skipped === fxVersion && (!walkMs || walked === fxVersion);
  const shown = skipped === fxVersion && fx ? { ...fx, moments: [] } : fx;
  const held = !over && busy > 0 && readyVersion !== fxVersion;
  // While held, events from this batch on stay out of the history (a trophy is emitted before its roll event).
  return { fx: shown, held, skip: () => setSkipped(fxVersion), fromId: held ? fromId : null };
}

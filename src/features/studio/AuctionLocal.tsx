"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Auction2Flow } from "@/features/auction2/Auction2Flow";
import { AUCTION2_FORMATION_SHAPES } from "@/features/auction2/components/Auction2SetupScreens";
import { sampleTable, swap } from "@/features/auction2/dev/sampleTable";
import { changeMsAfter, leagueMatchdays } from "@/features/auction2/logic";
import { isLineupFormation, lineupShape, lineupSlots, slotNames, slotPenalty } from "@/features/auction2/positions";
import type { Auction2FormationName, Auction2Footballer, Auction2Lot, Auction2LotResolution, Auction2Seat, Auction2State, Auction2TransferOffer, PositionGroup } from "@/features/auction2/types";
import type { UseAuction2MatchResult } from "@/features/auction2/useAuction2Match";
import { randomBotAvatar } from "@/features/auction/data/botAvatars";

/**
 * A whole Auction with no server: the live screens on a small copy of the backend's rules (auction2.engine.ts,
 * auction2.rules.ts), against three simple computer managers. The league that follows is the sample tournament, replayed
 * with the squads that were bought: which players score is real to this auction, the results are always the same.
 */
export type AuctionStart = "formation" | "bidding" | "tactics" | "tournament";

const M = 1_000_000;
const BUDGET = 300 * M;
const MIN = 3 * M;
const STEP = M;
const FORMATION_MS = 15_000;
const TACTICS_MS = 90_000;
const RESULT_MS: Record<Auction2LotResolution, number> = { sold: 3_500, assigned: 3_000, unsold: 2_500 };
const TIMELINE: Auction2State["tournamentTimeline"] = {
  introMs: 26_000, marketMs: 12_000, matchdayMs: 40_000, tableMs: 7_000, changeAfterMatchday: 1, changeEvery: true, changeMs: 7_000, transferAfterMatchday: 3, transferMs: 30_000,
  semiMs: 40_000, finalMs: 60_000, shootoutMs: 40_000, awardsMs: 14_000,
};
const LINES: PositionGroup[] = ["GK", "DEF", "MID", "FWD"];
const POSITIONS = { GK: ["GK"], DEF: ["CB", "LB", "CB", "RB"], MID: ["CM", "CDM", "CAM"], FWD: ["ST", "LW", "RW"] } as const;
const MANAGERS = [["Ruben Castelo", "gegenpress"], ["Otto Lindqvar", "park_the_bus"], ["Pavel Dornik", "wing_play"], ["Nando Velaris", "tiki_taka"], ["Hugo Marchetto", "high_line"], ["Sven Aldermark", "fortress"]] as const;
/** More of the sample's kind of names, for the players a table asks for beyond its forty-four. */
const [FIRST, LAST] = [["Teo", "Ilya", "Rui", "Emil", "Nico", "Dani", "Viktor", "Tomas"], ["Marlin", "Castelar", "Damasio", "Ostrava", "Soreline", "Vukan", "Bramwell", "Keldor", "Achterveld"]];

const iso = (at: number) => new Date(at).toISOString();
const flat = (squad: Auction2Seat["squad"]) => LINES.flatMap((line) => squad[line]);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)] as T;
const shapeOf = (formation: string) => AUCTION2_FORMATION_SHAPES[formation as Auction2FormationName] ?? AUCTION2_FORMATION_SHAPES["4-3-3"];

const stillNeeds = (seat: Auction2Seat, line: Auction2Lot["positionGroup"]) => (line === "MGR" ? !seat.manager : seat.squad[line].length < (seat.required ?? shapeOf("4-3-3"))[line]);
const emptySlots = (seat: Auction2Seat) => 11 - flat(seat.squad).length;
const reserve = (seat: Auction2Seat) => (emptySlots(seat) + (seat.manager ? 0 : 1)) * MIN;
/** The numbers the server works out for a seat after every change. */
const counted = (seat: Auction2Seat): Auction2Seat => ({ ...seat, emptySlots: emptySlots(seat), maxBid: Math.max(0, seat.budget - Math.max(0, reserve(seat) - MIN)) });
/** Each player of a line in the first slot he plays, else in the first one free. */
function placed(seat: Auction2Seat, line: PositionGroup): Auction2Footballer[] {
  const free = slotNames(seat.formation, line, (seat.required ?? shapeOf("4-3-3"))[line]).map((slot, slotIndex) => ({ slot, slotIndex }));
  const taken = new Map<string, (typeof free)[number]>();
  for (const own of [true, false]) {
    for (const player of seat.squad[line]) {
      if (taken.has(player.id)) continue;
      const at = free.findIndex((f) => !own || f.slot === player.position);
      if (at >= 0) taken.set(player.id, free.splice(at, 1)[0]);
    }
  }
  return seat.squad[line].map((player) => {
    const stand = taken.get(player.id);
    return stand?.slot ? { ...player, slotIndex: stand.slotIndex, slot: stand.slot, outOfPosition: slotPenalty(player, stand.slot, line) > 0 } : player;
  });
}

interface Table { state: Auction2State; pool: Auction2Footballer[]; managers: number[]; limits: Record<string, number>; nextMoveAt: number; until: number; readyAt: number | null; own: NonNullable<UseAuction2MatchResult["own"]> }

function newTable(): Table {
  const now = Date.now();
  const sample = sampleTable(4);
  const known = sample.seats.flatMap((seat) => flat(seat.squad)).map((player, i) => ({ ...player, position: pick(POSITIONS[player.positionGroup]), id: `lot-${i}` }));
  const extra = LINES.flatMap((line, l) => Array.from({ length: 24 }, (_, i): Auction2Footballer => ({
    id: `more-${line}-${i}`, name: `${FIRST[(i + l * 3) % FIRST.length]} ${LAST[(i * 2 + l) % LAST.length]}`, positionGroup: line, imageUrl: null, currentClub: null, nationality: null, league: null,
    rating: 70 + ((i * 7 + l * 5) % 19), position: POSITIONS[line][i % POSITIONS[line].length],
  })));
  const names = new Set<string>();
  const pool = [...known, ...extra].filter((player) => !names.has(player.name) && names.add(player.name));
  return {
    pool, managers: MANAGERS.map((_, i) => i), limits: {}, nextMoveAt: 0, until: now + FORMATION_MS, readyAt: null, own: { formation: "4-3-3", tactic: null, tacticReady: false },
    state: {
      matchId: `studio-${now}`, version: 1, phase: "created", formation: "4-3-3", required: shapeOf("4-3-3"), category: { id: "sample", slug: "sample", title: { en: "Sample players" } },
      rules: { minBid: MIN, bidStep: STEP, bidClockMs: 10_000, raiseClockMs: 6_000 },
      seats: sample.seats.map((seat, i) => counted({
        seatId: seat.seatId, userId: null, displayName: i === 0 ? "You" : seat.displayName, avatarUrl: null, avatarCustomization: randomBotAvatar(`auction-${seat.seatId}`), tier: null, rp: null,
        budget: BUDGET, maxBid: 0, emptySlots: 11, forfeited: false, manager: null, managerNeeded: true, formation: "4-3-3", required: shapeOf("4-3-3"), squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {},
      })),
      currentLot: null, lotsPlayed: 0, lotsRemaining: 48, firstLotAt: iso(now + FORMATION_MS), tacticsEndsAt: null, tournament: null, tournamentStartedAt: null, tournamentTimeline: TIMELINE,
      rankings: null, createdAt: iso(now), updatedAt: iso(now),
    },
  };
}

const change = (t: Table, state: Partial<Auction2State>, rest: Partial<Table> = {}): Table => ({ ...t, ...rest, state: { ...t.state, ...state, version: t.state.version + 1, updatedAt: iso(Date.now()) } });

function settle(t: Table, winnerSeatId: string | null, price: number, resolution: Auction2LotResolution, now: number): Table {
  const lot = t.state.currentLot!;
  const sold = t.pool.find((player) => player.id === lot.footballer.id);
  const penalties = resolution === "unsold" ? t.state.seats.filter((s) => stillNeeds(s, lot.positionGroup)).map((s) => ({ seatId: s.seatId, amount: MIN })) : [];
  const seats = t.state.seats.map((seat) => {
    if (seat.seatId !== winnerSeatId) return counted({ ...seat, budget: seat.budget - (penalties.find((p) => p.seatId === seat.seatId)?.amount ?? 0) });
    const paid = { ...seat.paid, [lot.footballer.id]: price };
    if (lot.positionGroup === "MGR") return counted({ ...seat, budget: seat.budget - price, paid, manager: lot.manager });
    const won = { ...seat, budget: seat.budget - price, paid, squad: { ...seat.squad, [lot.positionGroup]: [...seat.squad[lot.positionGroup], sold!] } };
    return counted({ ...won, squad: { ...won.squad, [lot.positionGroup]: placed(won, lot.positionGroup) } });
  });
  const lotsRemaining = seats.reduce((sum, s) => sum + s.emptySlots + (s.manager ? 0 : 1), 0);
  return change(t, {
    phase: "lot_result", seats, lotsRemaining,
    currentLot: { ...lot, footballer: winnerSeatId && sold ? sold : lot.footballer, clockEndsAt: null, resolution, winnerSeatId, winningBid: price, penalties },
  }, { until: now + RESULT_MS[resolution] });
}

/** Nobody bid: everyone who needs him pays to pass; whoever cannot, takes him for the minimum. */
function withoutBid(t: Table, now: number): Table {
  const broke = t.state.seats.filter((s) => stillNeeds(s, t.state.currentLot!.positionGroup) && s.budget - reserve(s) < MIN);
  return broke.length > 0 ? settle(t, broke[0].seatId, MIN, "assigned", now) : settle(t, null, 0, "unsold", now);
}

function nextLot(t: Table, now: number): Table {
  const line = LINES.find((l) => t.state.seats.some((s) => stillNeeds(s, l))) ?? (t.state.seats.some((s) => !s.manager) ? "MGR" as const : null);
  if (!line) return change(t, { phase: "tactics", currentLot: null, tacticsEndsAt: iso(now + TACTICS_MS) }, { until: now + TACTICS_MS, readyAt: null });
  const needers = t.state.seats.filter((s) => stillNeeds(s, line));
  const free = t.pool.filter((p) => p.positionGroup === line);
  // Nobody left that has not been up: those who went unsold come up again.
  const player = line === "MGR" ? null : pick(free.some((p) => !isUsed(t, p.id)) ? free.filter((p) => !isUsed(t, p.id)) : free.filter((p) => !t.state.seats.some((s) => s.squad[p.positionGroup].some((own) => own.id === p.id))));
  const coach = line === "MGR" ? pick(t.managers.length ? t.managers : MANAGERS.map((_, i) => i).filter((i) => !t.state.seats.some((s) => s.manager?.id === `m${i}`))) : null;
  const manager = coach === null ? null : { id: `m${coach}`, name: MANAGERS[coach][0], style: MANAGERS[coach][1] };
  const { rating = 70, ...hidden } = player ?? { id: `manager:${manager!.id}`, name: manager!.name, positionGroup: "FWD" as const, imageUrl: null, currentClub: null, nationality: null, league: null };
  const lot: Auction2Lot = {
    lotId: `lot-${t.state.lotsPlayed + 1}`, lotIndex: t.state.lotsPlayed + 1, positionGroup: line, manager, footballer: hidden, eligibleSeatIds: needers.map((s) => s.seatId), outSeatIds: [], bids: [],
    highestBidderSeatId: null, highestBid: 0, minBid: MIN, clockEndsAt: iso(now + 10_000), resolution: null, winnerSeatId: null, winningBid: 0, penalties: [],
  };
  // What each computer manager would pay: about his share of what is left, more for a better player, never exact.
  const limits = Object.fromEntries(needers.map((s) => [s.seatId, Math.max(MIN, Math.round((s.budget / (s.emptySlots + 1)) * (0.4 + ((rating - 68) / 18) * 1.1) * (0.7 + Math.random() * 0.6) / M) * M)]));
  const opened = change(t, { phase: "bidding", currentLot: lot, lotsPlayed: t.state.lotsPlayed + 1 }, { limits, managers: t.managers.filter((m) => m !== coach), nextMoveAt: now + 1_200 + Math.random() * 1_500 });
  return needers.length === 1 ? settle(opened, needers[0].seatId, MIN, "assigned", now) : opened;
}
const isUsed = (t: Table, id: string) => usedOf(t).has(id);
/** A player is offered once: signed, or passed on by everyone. */
const seen = new WeakMap<Auction2Footballer[], Set<string>>();
function usedOf(t: Table): Set<string> {
  const used = seen.get(t.pool) ?? new Set<string>();
  seen.set(t.pool, used);
  if (t.state.currentLot) used.add(t.state.currentLot.footballer.id);
  return used;
}

function bid(t: Table, seatId: string, amount: number, now: number): Table {
  const lot = t.state.currentLot;
  const seat = t.state.seats.find((s) => s.seatId === seatId);
  if (t.state.phase !== "bidding" || !lot || !seat || lot.highestBidderSeatId === seatId || lot.outSeatIds.includes(seatId) || !lot.eligibleSeatIds.includes(seatId) || amount < lot.minBid || amount > seat.maxBid) return t;
  const minBid = amount + STEP;
  const outSeatIds = lot.eligibleSeatIds.filter((id) => id !== seatId && (lot.outSeatIds.includes(id) || t.state.seats.find((s) => s.seatId === id)!.maxBid < minBid));
  const raised = change(t, { currentLot: { ...lot, bids: [...lot.bids, { seatId, amount }], highestBidderSeatId: seatId, highestBid: amount, minBid, outSeatIds, clockEndsAt: iso(now + 6_000) } }, { nextMoveAt: now + 900 + Math.random() * 2_200 });
  return outSeatIds.length >= lot.eligibleSeatIds.length - 1 ? settle(raised, seatId, amount, "sold", now) : raised;
}

function out(t: Table, seatId: string, now: number): Table {
  const lot = t.state.currentLot;
  if (t.state.phase !== "bidding" || !lot || lot.highestBidderSeatId === seatId || lot.outSeatIds.includes(seatId) || !lot.eligibleSeatIds.includes(seatId)) return t;
  const outSeatIds = [...lot.outSeatIds, seatId];
  const next = change(t, { currentLot: { ...lot, outSeatIds } }, { nextMoveAt: now + 700 + Math.random() * 1_600 });
  const left = lot.eligibleSeatIds.filter((id) => !outSeatIds.includes(id) && id !== lot.highestBidderSeatId);
  if (left.length > 0) return next;
  return lot.highestBidderSeatId ? settle(next, lot.highestBidderSeatId, lot.highestBid, "sold", now) : withoutBid(next, now);
}

/** One computer manager's move, when it is time for one. */
function rivalMove(t: Table, now: number): Table {
  const lot = t.state.currentLot!;
  const free = t.state.seats.slice(1).filter((s) => lot.eligibleSeatIds.includes(s.seatId) && !lot.outSeatIds.includes(s.seatId) && s.seatId !== lot.highestBidderSeatId);
  if (free.length === 0) return t;
  const seat = pick(free);
  const limit = Math.min(t.limits[seat.seatId], seat.maxBid);
  if (limit < lot.minBid) return out(t, seat.seatId, now);
  const jump = limit - lot.minBid > 12 * M && Math.random() < 0.35 ? 5 * M : 0;
  return bid(t, seat.seatId, lot.minBid + jump, now);
}

const offerFor = (index: number): Auction2TransferOffer => ({
  clubId: `club-${index}`, club: ["Northbay United", "Real Corvalia", "FC Lindmark", "Sporting Aldera"][index], season: "2035/36", leagueId: "sample",
  players: ([["Teo Marlin", "FWD", "ST", 88], ["Ivo Castel", "MID", "CAM", 84], ["Rui Damaso", "DEF", "CB", 81], ["Ken Ostrava", "GK", "GK", 78], ["Ali Sorel", "MID", "CM", 72]] as const)
    .map(([name, line, position, rating], i) => ({ id: `in-${index}-${i}`, name, lines: [line], position, rating, fee: (10 + i * 4) * M, apps: 30 + i, goals: line === "FWD" ? 21 : 3 })),
});

function startTournament(t: Table, now: number): Table {
  const sample = sampleTable(4);
  const cast = new Map<string, string>();
  sample.seats.forEach((from, i) => {
    const signed = flat(t.state.seats[i].squad);
    flat(from.squad).forEach((player, at) => { const now = signed[at]; if (now) { cast.set(player.id, now.id); cast.set(player.name, now.name); } });
  });
  const teams = t.state.seats.map((seat) => {
    const mean = (line: PositionGroup) => { const list = seat.squad[line]; return list.reduce((sum, p) => sum + (p.rating ?? 70), 0) / Math.max(1, list.length); };
    const [gk, def, mid, att] = [mean("GK"), mean("DEF"), mean("MID"), mean("FWD")];
    return { seatId: seat.seatId, gk, def, mid, att, overall: (gk + def * 4 + mid * 3 + att * 3) / 11 };
  });
  return change(t, {
    phase: "tournament", currentLot: null, tacticsEndsAt: null, tournamentStartedAt: iso(now), tournamentRevised: true,
    seats: t.state.seats.map((seat, i) => ({ ...seat, tactic: i === 0 ? t.own.tactic ?? "balanced" : (["counter", "aggressive", "manager"] as const)[i - 1], tacticReady: true })),
    tournament: { ...swap(sample.tournament, cast), teams, titleChances: Object.fromEntries(t.state.seats.map((s, i) => [s.seatId, [31, 28, 23, 18][i]])) },
    transferWindow: { matchday: 3, offers: Object.fromEntries(t.state.seats.map((s, i) => [s.seatId, offerFor(i)])), deals: null },
  });
}

/** What the clock does: opens and closes lots, moves the computer managers, starts and ends the league. */
function tick(t: Table, now: number): Table {
  const { state } = t;
  if (state.phase === "created") return now >= (t.readyAt ?? t.until) ? nextLot(t, now) : t;
  if (state.phase === "bidding") {
    const lot = state.currentLot!;
    if (now >= Date.parse(lot.clockEndsAt!)) return lot.highestBidderSeatId ? settle(t, lot.highestBidderSeatId, lot.highestBid, "sold", now) : withoutBid(t, now);
    return now >= t.nextMoveAt ? rivalMove({ ...t, nextMoveAt: now + 1_000 + Math.random() * 1_800 }, now) : t;
  }
  if (state.phase === "lot_result") return now >= t.until ? nextLot(t, now) : t;
  if (state.phase === "tactics") return now >= (t.readyAt ?? t.until) ? startTournament(t, now) : t;
  if (state.phase !== "tournament" || !state.tournament) return t;
  const matchdays = leagueMatchdays(state.tournament);
  const at = now - Date.parse(state.tournamentStartedAt!);
  const window = state.transferWindow!;
  const upTo = (n: number) => TIMELINE.introMs + n * (TIMELINE.matchdayMs + TIMELINE.tableMs) + Array.from({ length: n }, (_, i) => changeMsAfter(TIMELINE, i + 1, matchdays)).reduce((sum, ms) => sum + ms, 0);
  if (!window.deals && at >= upTo(window.matchday)) return closeWindow(t);
  if (at < upTo(matchdays) + TIMELINE.finalMs + (state.tournament.final.penalties ? TIMELINE.shootoutMs! : 0) + TIMELINE.awardsMs!) return t;
  return change(t, { phase: "finished" });
}

/** January is over: your signing takes his place in the squad and in every match still to come. */
function closeWindow(t: Table): Table {
  const me = t.state.seats[0];
  const choice = t.own.transfer;
  const window = t.state.transferWindow!;
  const incoming = window.offers?.[me.seatId]?.players.find((p) => p.id === choice?.inId);
  const leaving = flat(me.squad).find((p) => p.id === choice?.outId);
  if (!incoming || !leaving) return change(t, { transferWindow: { ...window, deals: [] } });
  const signed: Auction2Footballer = { ...leaving, id: incoming.id, name: incoming.name, rating: incoming.rating, position: incoming.position };
  const cast = new Map([[leaving.id, signed.id], [leaving.name, signed.name]]);
  const tournament = t.state.tournament!;
  // Where he stands now: the tactics may have moved him out of his own line.
  const line = LINES.find((l) => me.squad[l].includes(leaving))!;
  return change(t, {
    seats: t.state.seats.map((s) => (s === me ? { ...s, budget: s.budget - incoming.fee, paid: { ...s.paid, [signed.id]: incoming.fee }, squad: { ...s.squad, [line]: s.squad[line].map((p) => (p === leaving ? signed : p)) } } : s)),
    tournament: { ...tournament, league: tournament.league.map((f) => (f.matchday > window.matchday ? swap(f, cast) : f)), final: swap(tournament.final, cast), ...(tournament.awards ? { awards: swap(tournament.awards, cast) } : {}) },
    transferWindow: { ...window, deals: [{ seatId: me.seatId, club: window.offers![me.seatId].club, season: window.offers![me.seatId].season, in: { id: signed.id, name: signed.name, rating: incoming.rating }, out: { id: leaving.id, name: leaving.name, rating: leaving.rating ?? null }, fee: incoming.fee }] },
  });
}

/** A lineup set by hand: who stands where, and what each place costs him. */
function lineUp(t: Table, formation: string, order: string[]): Table {
  if (!isLineupFormation(formation)) return t;
  const me = t.state.seats[0];
  const players = flat(me.squad);
  const squad: Auction2Seat["squad"] = { GK: [], DEF: [], MID: [], FWD: [] };
  lineupSlots(formation).forEach(({ line, slotIndex, slot }, i) => {
    const player = players.find((p) => p.id === order[i]);
    if (player) { const penalty = slotPenalty(player, slot, line); squad[line].push({ ...player, slotIndex, slot, penalty, outOfPosition: penalty > 0 }); }
  });
  if (flat(squad).length !== players.length) return t;
  return change(t, { seats: t.state.seats.map((s) => (s === me ? { ...s, formation, required: lineupShape(formation), squad } : s)) }, { own: { ...t.own, lineup: { formation, order } } });
}

/** A table already this far on: its auction is played out by everybody's computer manager, you included. */
function tableAt(start: AuctionStart): Table {
  let t = newTable();
  if (start === "formation") return t;
  const now = Date.now();
  t = nextLot(t, now);
  const enough = (table: Table) => (start === "bidding" ? table.state.lotsPlayed >= 24 && table.state.phase === "bidding" : table.state.phase === "tactics");
  for (let i = 0; i < 600 && !enough(t); i++) {
    if (t.state.phase !== "bidding") { t = nextLot(t, now); continue; }
    const lot = t.state.currentLot!;
    const top = [...lot.eligibleSeatIds].map((id) => ({ id, worth: Math.min(t.limits[id], t.state.seats.find((s) => s.seatId === id)!.maxBid) })).sort((a, b) => b.worth - a.worth);
    t = settle(t, top[0].id, Math.max(MIN, Math.min(top[0].worth, top[1].worth + STEP)), "sold", now);
  }
  if (start === "bidding") {
    const lot = t.state.currentLot!;
    const rivals = lot.eligibleSeatIds.filter((id) => id !== t.state.seats[0].seatId);
    for (let i = 0; i < 3 && rivals.length > 1; i++) t = bid(t, rivals[i % rivals.length], t.state.currentLot!.minBid + 2 * M, now);
    return { ...t, nextMoveAt: now + 3_500 };
  }
  return start === "tournament" ? startTournament(t, now) : t;
}

export function AuctionLocal({ start = "formation", onExit }: { start?: AuctionStart; onExit: () => void }) {
  const [table, setTable] = useState(() => tableAt(start));
  const [finished, setFinished] = useState<UseAuction2MatchResult["finished"]>(null);
  const [game, setGame] = useState(0);
  const latest = useRef(onExit);
  useEffect(() => { latest.current = onExit; });
  useEffect(() => {
    const id = window.setInterval(() => setTable((t) => tick(t, Date.now())), 150);
    return () => window.clearInterval(id);
  }, []);
  const { state, own } = table;
  if (state.phase === "finished" && !finished) setFinished({ matchId: state.matchId, rank: Math.max(1, (state.tournament?.table.findIndex((row) => row.seatId === state.seats[0].seatId) ?? 0) + 1), coins: 0, auctionPoints: null });

  const match = useMemo<UseAuction2MatchResult>(() => {
    const me = state.seats[0].seatId;
    const mine = (patch: Partial<Table["own"]>, readyAt: number | null) => setTable((t) => ({ ...t, readyAt, own: { ...t.own, ...patch } }));
    return {
      state, selfSeat: state.seats[0], lastEvent: null, serverOffsetMs: 0, finished, error: null, refusedAt: { tactic: null, transfer: null }, own, lost: null,
      bid: (amount) => setTable((t) => bid(t, me, amount, Date.now())),
      out: () => setTable((t) => out(t, me, Date.now())),
      setFormation: (formation, ready = false) => setTable((t) => change(t, { seats: t.state.seats.map((s, i) => (i === 0 ? { ...s, formation, required: shapeOf(formation) } : s)) }, { readyAt: ready ? Date.now() + 1_500 : null, own: { ...t.own, formation, formationReady: ready } })),
      setTactic: (tactic, ready) => (state.phase === "tactics" ? mine({ tactic, tacticReady: ready }, ready ? Date.now() + 1_500 : null) : mine({ nextTactic: tactic }, null)),
      setTransfer: (transfer) => mine({ transfer }, null),
      setLineup: (formation, order) => setTable((t) => lineUp(t, formation, order)),
      forfeit: () => {}, reset: () => {},
    };
  }, [state, own, finished]);
  const again = () => { setFinished(null); setTable(newTable()); setGame((g) => g + 1); };
  return <Auction2Flow key={game} match={match} state={state} onPlayAgain={again} onExit={() => latest.current()} />;
}

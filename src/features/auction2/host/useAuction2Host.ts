'use client';

import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { useUserPreferences } from '@/lib/preferences/userPreferences';
import { useMuted } from '@/lib/sounds/useGameSounds';
import { leagueMatchdays, matchdayView, tableAfter, type TournamentStage } from '../logic';
import type { Auction2State, Auction2Tournament } from '../types';
import {
  auctionCues,
  HOST_BID_MAX_M,
  HOST_BID_MIN_M,
  hostTableSnapshot,
  leagueCues,
  newHostMemory,
  type HostLeagueSnapshot,
  type HostPreMatchStage,
  type HostTableSnapshot,
} from './cues';
import { hostEnter, hostHush, hostPreload, hostSay, hostSetLocale, isHostPresent, subscribeHostPresent } from './voice';

/** The languages the host has been recorded in. */
const HOST_LOCALES = new Set(['ka']);
const PRODUCTION_HOSTS = new Set(['quizball.io', 'www.quizball.io']);
/** His ways of counting the hammer down, and how long before it each has to start to be finished in time. */
const GOING = [
  { id: 'going-1', leadMs: 2_300 },
  { id: 'going-2', leadMs: 3_500 },
  { id: 'going-3', leadMs: 3_500 },
  { id: 'going-4', leadMs: 3_800 },
] as const;
/** How far into a lot's clock he prods a table that has not bid. */
const NUDGE_AT = 0.45;
const M = 1_000_000;

/**
 * Whether this visitor gets the host at all. He speaks Georgian only, and for now only outside production:
 * NEXT_PUBLIC_AUCTION_HOST_VOICE=1 switches him on everywhere, =0 off everywhere.
 */
export function hostVoiceAvailable(locale: string): boolean {
  if (!HOST_LOCALES.has(locale)) return false;
  const flag = process.env.NEXT_PUBLIC_AUCTION_HOST_VOICE;
  if (flag === '1') return true;
  if (flag === '0') return false;
  return typeof window !== 'undefined' && !PRODUCTION_HOSTS.has(window.location.hostname);
}

/** True while a screen with a host is open: the audio menu shows his switch only then. */
export function useHostPresent(): boolean {
  return useSyncExternalStore(subscribeHostPresent, isHostPresent, () => false);
}

function useHostOn(): { available: boolean; on: boolean } {
  const { locale } = useLocale();
  const { hostVoiceEnabled } = useUserPreferences();
  const available = hostVoiceAvailable(locale);
  const muted = useMuted();
  const on = available && hostVoiceEnabled && !muted;
  useEffect(() => {
    if (available) hostSetLocale(locale);
  }, [available, locale]);
  // Switched off mid-sentence: he stops there.
  useEffect(() => {
    if (!on) hostHush();
  }, [on]);
  return { available, on };
}

const bidIds = (fromM: number, count: number) => Array.from({ length: count }, (_, index) => fromM + index)
  .filter((millions) => millions >= HOST_BID_MIN_M && millions <= HOST_BID_MAX_M)
  .map((millions) => `bid-${millions}`);

/**
 * The auction's host, for the part of the match around the table: he greets, opens each position, calls the
 * bids, counts the hammer down and says who got the player. The league has its own hook below.
 */
export function useAuction2Host(state: Auction2State | null, selfSeatId: string | null, serverOffsetMs: number, stage: HostPreMatchStage): void {
  const { available, on } = useHostOn();
  const previous = useRef<HostTableSnapshot | null>(null);
  const memory = useRef(newHostMemory());

  useEffect(() => (available ? hostEnter() : undefined), [available]);

  useEffect(() => {
    if (!state) {
      previous.current = null;
      memory.current = newHostMemory();
      return;
    }
    const before = previous.current;
    previous.current = hostTableSnapshot(state, stage);
    // Worked out even while he is switched off, so that switching him on mid-lot does not replay its remarks.
    const cues = auctionCues(before, state, stage, selfSeatId, memory.current);
    if (on) hostSay(cues);
  }, [on, selfSeatId, stage, state]);

  // The calls he will need next, fetched ahead: the hammer lines once, and the amounts just above the standing bid.
  const bidding = on && state?.phase === 'bidding';
  const lotId = state?.currentLot?.lotId ?? null;
  const highestM = Math.floor((state?.currentLot?.highestBid ?? 0) / M);
  useEffect(() => {
    if (!bidding) return;
    hostPreload(['sold', 'going']);
  }, [bidding]);
  useEffect(() => {
    if (!bidding || !lotId) return;
    hostPreload([...bidIds(Math.max(HOST_BID_MIN_M, highestM + 1), 8), ...bidIds(highestM + 10, 1), ...bidIds(highestM + 20, 1)]);
  }, [bidding, highestM, lotId]);

  // "One… two…" as the clock runs out on a standing bid. A new bid moves the clock, and with it this timer.
  const clockEndsAt = bidding && state.currentLot?.highestBidderSeatId ? state.currentLot.clockEndsAt : null;
  const bids = state?.currentLot?.bids.length ?? 0;
  useEffect(() => {
    if (!clockEndsAt) return;
    const leftMs = Date.parse(clockEndsAt) - (Date.now() + serverOffsetMs);
    // A different count each time, as long as there is time left to finish it.
    const line = [GOING[bids % GOING.length], GOING[0]].find((option) => leftMs >= option.leadMs);
    if (!line) return;
    const id = window.setTimeout(() => hostSay([{ id: line.id, slot: 'going', ttlMs: 400 }]), leftMs - line.leadMs);
    return () => window.clearTimeout(id);
  }, [bids, clockEndsAt, serverOffsetMs]);

  // A lot several managers could bid on and nobody has: he prods them, once.
  const openEndsAt = bidding && state.currentLot && state.currentLot.bids.length === 0 && state.currentLot.eligibleSeatIds.length > 1 ? state.currentLot.clockEndsAt : null;
  const clockMs = state?.rules.bidClockMs ?? 0;
  useEffect(() => {
    if (!openEndsAt || clockMs <= 0) return;
    const inMs = Date.parse(openEndsAt) - (Date.now() + serverOffsetMs) - clockMs * (1 - NUDGE_AT);
    if (inMs < 0) return;
    const id = window.setTimeout(() => hostSay([{ id: 'nobid', slot: 'bid', ttlMs: 800 }]), inMs);
    return () => window.clearTimeout(id);
  }, [clockMs, lotId, openEndsAt, serverOffsetMs]);
}

/**
 * The host through the league and the final: he follows the same replay clock as the screen, so he never
 * gives a result away before it is shown.
 */
export function useAuction2HostLeague(
  state: Auction2State,
  tournament: Auction2Tournament,
  stage: TournamentStage,
  selfSeatId: string | null,
  score: { fixtureId: string; home: number; away: number } | null,
): void {
  const { available, on } = useHostOn();
  const previous = useRef<HostLeagueSnapshot | null>(null);
  const previousGame = useRef<Auction2Tournament['final'] | null>(null);

  useEffect(() => (available ? hostEnter() : undefined), [available]);

  const matchdays = leagueMatchdays(tournament);
  const matchday = 'matchday' in stage ? stage.matchday : null;
  const seatIds = useMemo(() => state.seats.map((seat) => seat.seatId), [state.seats]);
  const view = useMemo(() => {
    if (stage.kind === 'final') return { fixture: tournament.final, resting: false };
    if (stage.kind !== 'matchday') return { fixture: null, resting: false };
    return matchdayView(tournament.league.filter((fixture) => fixture.matchday === matchday), seatIds, selfSeatId);
  }, [matchday, seatIds, selfSeatId, stage.kind, tournament]);
  const watching = view.fixture;
  const live = watching && score && score.fixtureId === watching.fixtureId ? score : null;
  const home = live?.home ?? 0;
  const away = live?.away ?? 0;
  const reported = live !== null;
  const firstChangeMatchday = state.tournamentTimeline.changeAfterMatchday ?? null;
  // His place in the table on screen. A manager who left is no longer told how he is doing.
  const selfPosition = useMemo(() => {
    const seat = state.seats.find((candidate) => candidate.seatId === selfSeatId);
    if (stage.kind !== 'table' || matchday === null || !seat || seat.forfeited) return null;
    const quit = new Set(state.seats.filter((candidate) => candidate.forfeited).map((candidate) => candidate.seatId));
    return tableAfter(tournament, matchday, [], quit).find((row) => row.seatId === selfSeatId)?.position ?? null;
  }, [matchday, selfSeatId, stage.kind, state.seats, tournament]);
  const seatCount = state.seats.length;

  useEffect(() => {
    const next: HostLeagueSnapshot = {
      key: `${stage.kind}:${matchday ?? ''}`,
      kind: stage.kind,
      matchday,
      // Until the match on screen has reported its score there is nothing to compare a goal against.
      fixtureId: reported ? watching?.fixtureId ?? null : null,
      home,
      away,
    };
    const before = previous.current;
    previous.current = next;
    const lastGame = previousGame.current;
    if (stage.kind === 'matchday') previousGame.current = watching;
    if (!on) return;
    hostSay(leagueCues(before, next, {
      matchdays,
      selfSeatId,
      watching,
      resting: view.resting,
      final: tournament.final,
      championSeatId: tournament.championSeatId,
      firstChangeMatchday,
      selfPosition,
      seatCount,
    }, lastGame));
  }, [away, firstChangeMatchday, home, matchday, matchdays, on, reported, seatCount, selfPosition, selfSeatId, stage.kind, tournament, view.resting, watching]);
}

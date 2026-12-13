'use client';

import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { useUserPreferences } from '@/lib/preferences/userPreferences';
import { leagueMatchdays, matchdayView, type TournamentStage } from '../logic';
import type { Auction2State, Auction2Tournament } from '../types';
import {
  auctionCues,
  HOST_BID_MAX_M,
  HOST_BID_MIN_M,
  hostTableSnapshot,
  leagueCues,
  type HostLeagueSnapshot,
  type HostPreMatchStage,
  type HostTableSnapshot,
} from './cues';
import { hostEnter, hostHush, hostPreload, hostSay, hostSetLocale, isHostPresent, subscribeHostPresent } from './voice';

/** The languages the host has been recorded in. */
const HOST_LOCALES = new Set(['ka']);
const PRODUCTION_HOSTS = new Set(['quizball.io', 'www.quizball.io']);
/** His two ways of counting the hammer down, and how long before it each has to start to be finished in time. */
const GOING = [{ id: 'going-1', leadMs: 2_300 }, { id: 'going-2', leadMs: 3_500 }] as const;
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
  const on = available && hostVoiceEnabled;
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

  useEffect(() => (available ? hostEnter() : undefined), [available]);

  useEffect(() => {
    if (!state) {
      previous.current = null;
      return;
    }
    const before = previous.current;
    previous.current = hostTableSnapshot(state, stage);
    if (!on) return;
    hostSay(auctionCues(before, state, stage, selfSeatId));
  }, [on, selfSeatId, stage, state]);

  // The calls he will need next, fetched ahead: the hammer lines once, and the amounts just above the standing bid.
  const bidding = on && state?.phase === 'bidding';
  const lotId = state?.currentLot?.lotId ?? null;
  const highestM = Math.floor((state?.currentLot?.highestBid ?? 0) / M);
  useEffect(() => {
    if (!bidding) return;
    hostPreload(['sold-1', 'sold-2', 'going-1', 'going-2', 'outbid-1', 'outbid-2']);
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
    // The longer count when there is time for it, the short one otherwise.
    const line = [GOING[bids % 2], GOING[0]].find((option) => leftMs >= option.leadMs);
    if (!line) return;
    const id = window.setTimeout(() => hostSay([{ id: line.id, slot: 'going', ttlMs: 400 }]), leftMs - line.leadMs);
    return () => window.clearTimeout(id);
  }, [bids, clockEndsAt, serverOffsetMs]);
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
    }, lastGame));
  }, [away, firstChangeMatchday, home, matchday, matchdays, on, reported, selfSeatId, stage.kind, tournament, view.resting, watching]);
}

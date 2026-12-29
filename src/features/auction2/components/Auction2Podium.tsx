'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SeatFriendButton } from '@/features/online-kit/SeatFriendButton';
import { Crown, Trophy } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import type { AvatarCustomization } from '@/types/game';
import { poppins } from '@/features/auction/constants/auction.constants';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { celebratePose, idlePose, type ArmPose } from '@/features/zone-match/zoneMatch.fullBody';
import { MOMENT_TIMING, hasMoment, pickMoment } from '@/features/zone-match/dark-arts/moments';
import { MomentTheatre } from '@/features/zone-match/dark-arts/host/MomentTheatre';
import { useSceneKit } from '@/features/zone-match/dark-arts/host/useSceneKit';
import { seatOf } from '../logic';
import type { Auction2FinishedPayload, Auction2Seat, Auction2State, Auction2Tournament } from '../types';
import { ARMS_DOWN } from './AuctionRoom';
import { RatingChip, SeatAvatar } from './Auction2Bits';
import { colorOfSeat } from './Auction2MatchView';

/** Champion, beaten finalist, then the two who missed the final by league position. */
export function finalOrder(tournament: Auction2Tournament): string[] {
  const finalists = [tournament.final.homeSeatId, tournament.final.awaySeatId];
  const runnerUp = finalists.find((seatId) => seatId !== tournament.championSeatId);
  const rest = [...tournament.table]
    .sort((a, b) => a.position - b.position)
    .map((row) => row.seatId)
    .filter((seatId) => !finalists.includes(seatId));
  return [tournament.championSeatId, ...(runnerUp ? [runnerUp] : []), ...rest];
}

const STEP = [
  { height: 'h-28 sideways:h-14 tall:sm:h-36', face: 'from-[#f6d24a] to-[#a8780c]', text: 'text-[#4a3300]' },
  { height: 'h-20 sideways:h-10 tall:sm:h-24', face: 'from-[#e3e8ee] to-[#8792a0]', text: 'text-[#2c333c]' },
  { height: 'h-14 sideways:h-8 tall:sm:h-16', face: 'from-[#e0a070] to-[#8a4f24]', text: 'text-[#3d1f08]' },
  { height: 'h-9 sideways:h-6 tall:sm:h-10', face: 'from-[#4b5563] to-[#252b33]', text: 'text-white/70' },
];
/** Left to right on the stage: second, champion, third, fourth. */
const STAGE_ORDER = [1, 0, 2, 3];
const CONFETTI = ['#FFD84D', '#38B60E', '#ffffff', '#4DA3FF', '#FF5A5A'];

/** How many stand on the podium: all of a table of up to four (the ranked game), the first three of a bigger one. */
export function podiumPlaces(finishers: number): number {
  return finishers > 4 ? 3 : finishers;
}

/**
 * The end of the tournament as a podium: the managers stand on their steps,
 * the champion jumps under the lights with confetti coming down. A friendly
 * table of more than four puts its first three there and lists the rest below.
 */
export function Auction2Podium({ state, tournament, selfSeatId, selfCustomization, finished, eloDeltas = {} }: {
  /** What the match did to each seat's Elo: under every name once it is known. */
  eloDeltas?: Record<string, number>;
  state: Auction2State;
  tournament: Auction2Tournament;
  selfSeatId: string | null;
  selfCustomization?: AvatarCustomization | null;
  finished: Auction2FinishedPayload | null;
}) {
  const { t } = useLocale();
  const still = useReducedMotion();
  // The server's ranking once it exists (it moves anyone who quit below those who stayed); the results until then.
  const order = useMemo(() => (
    state.rankings?.length
      ? [...state.rankings].sort((a, b) => a.rank - b.rank).map((ranking) => ranking.seatId)
      : finalOrder(tournament)
  ), [state.rankings, tournament]);
  const seats = order.map((seatId) => seatOf(state, seatId)).filter((seat): seat is Auction2Seat => Boolean(seat));
  const looks = seats.map((seat) => (
    (seat.avatarCustomization as AvatarCustomization | null)
      ?? (seat.seatId === selfSeatId ? selfCustomization ?? null : null)
      ?? randomBotAvatar(seat.seatId)
  ));
  // The champion's celebration comes first, at the expense of whoever finished second; then the podium stands as it always did.
  const kit = useSceneKit(!still && hasMoment([seats[0]?.moments], 'auctionTitle'));
  const art = kit && seats[1] ? pickMoment(seats[0].moments, 'auctionTitle', state.matchId) : null;
  const [celebrated, setCelebrated] = useState(false);
  const manager = (rank: number) => ({ name: seats[rank].displayName, look: looks[rank], color: colorOfSeat(state, seats[rank].seatId) });
  const els = useRef<(FullBodyEls | null)[]>([]);
  const onPodium = podiumPlaces(seats.length);
  const forfeitedOf = (seatId: string) => state.rankings?.find((ranking) => ranking.seatId === seatId)?.forfeited ?? false;
  const canAdd = (seat: Auction2Seat) => state.phase === 'finished' && Boolean(selfSeatId) && seat.seatId !== selfSeatId && seat.canAddFriend === true;
  const change = (seatId: string) => {
    const delta = eloDeltas[seatId];
    return delta === undefined ? null : (
      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 16 }}
        className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm tabular-nums sm:text-lg ${delta > 0 ? 'bg-brand-green text-black' : delta < 0 ? 'bg-brand-red-rust text-white' : 'bg-white/15 text-white'}`} style={{ ...poppins, fontWeight: 900 }} data-podium-elo={delta}>
        {delta > 0 ? `+${delta}` : delta < 0 ? `−${Math.abs(delta)}` : '0'}
      </motion.span>
    );
  };
  const rewards = finished && !finished.payoutPending && (
    <span className="text-center text-[10px] tabular-nums text-brand-green sm:text-xs">
      {/* A match that paid nothing says why under the podium, instead of a bare "+0" here. */}
      {(finished.coins > 0 || !(finished.coinsReason || state.friendly)) && t('auction2.coins', { count: finished.coins })}
      {finished.auctionPoints !== null && <>{(finished.coins > 0 || !(finished.coinsReason || state.friendly)) && <br />}{t('auction2.auctionPoints', { count: finished.auctionPoints })}</>}
    </span>
  );

  useEffect(() => {
    if (still) return;
    let frame = 0;
    const started = performance.now();
    const down: ArmPose = ARMS_DOWN;
    const tick = (at: number) => {
      const seconds = (at - started) / 1000;
      els.current.forEach((parts, rank) => {
        if (!parts) return;
        if (rank === 0) applyFullBodyPose(parts, celebratePose(seconds));
        else applyFullBodyPose(parts, { ...idlePose(seconds, rank * 1.7), arms: down });
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [still]);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-brand-yellow/40 bg-gradient-to-b from-[#3a2f08] via-[#16190f] to-black/60 px-2 pt-6 sideways:pt-2 sm:px-6" style={poppins}>
      {kit && art && !celebrated && (
        <MomentTheatre
          kit={kit}
          className="absolute inset-0 z-20"
          colors={{ you: [manager(0).color, '#FFD84D'], them: [manager(1).color, '#FFFFFF'] }}
          play={{ key: state.matchId, art, scorer: manager(0), victim: manager(1), dir: 1, ...MOMENT_TIMING.auctionTitle }}
          onDone={() => setCelebrated(true)}
        />
      )}
      {/* The lights on the champion. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(ellipse_55%_70%_at_50%_30%,rgba(255,216,77,0.35),transparent_70%)]" aria-hidden="true" />
      {!still && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {Array.from({ length: 34 }, (_, index) => (
            <motion.span
              key={index}
              className="absolute block h-2.5 w-1.5 rounded-[1px]"
              style={{ left: `${(index * 37) % 100}%`, top: -12, backgroundColor: CONFETTI[index % CONFETTI.length] }}
              animate={{ y: [0, 520], rotate: [0, 360 + (index % 5) * 90], x: [0, ((index % 7) - 3) * 14] }}
              transition={{ duration: 3.2 + (index % 6) * 0.45, delay: (index % 11) * 0.38, repeat: Infinity, ease: 'linear' }}
            />
          ))}
        </div>
      )}

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="relative flex flex-col items-center gap-0.5 text-center">
        <Trophy className="size-9 text-brand-yellow sideways:hidden tall:sm:size-11" aria-hidden="true" />
        <p className="text-[11px] uppercase tracking-[0.25em] text-brand-yellow">{t('auction2.champion')}</p>
        <p className="max-w-full truncate text-3xl text-white sideways:text-xl tall:sm:text-4xl">{seats[0]?.displayName}</p>
      </motion.div>

      <ol className="relative mx-auto mt-3 flex max-w-2xl items-end sideways:mt-0 justify-center gap-1 sm:gap-3">
        {STAGE_ORDER.filter((rank) => rank < onPodium).map((rank) => {
          const seat = seats[rank];
          const step = STEP[rank];
          const mine = seat.seatId === selfSeatId;
          const team = tournament.teams.find((entry) => entry.seatId === seat.seatId);
          const forfeited = forfeitedOf(seat.seatId);
          return (
            <motion.li
              key={seat.seatId}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + (3 - rank) * 0.25, type: 'spring', stiffness: 140, damping: 16 }}
              className="flex min-w-0 flex-1 flex-col items-center"
              style={{ order: STAGE_ORDER.indexOf(rank) }}
              aria-label={`${rank + 1}. ${seat.displayName}`}
            >
              {rank === 0 && <Crown className="mb-[-6px] size-7 text-brand-yellow drop-shadow-[0_0_10px_rgba(255,216,77,0.9)] sideways:size-5 tall:sm:size-9" aria-hidden="true" />}
              <div className={`${rank === 0 ? 'w-[88%] sideways:w-20 tall:sm:w-40' : 'w-[72%] sideways:w-14 tall:sm:w-28'} ${forfeited ? 'opacity-40 grayscale' : ''}`}>
                <AvatarFullBody
                  customization={looks[rank]}
                  seed={rank}
                  movingArms={rank !== 0}
                  onEls={(parts) => { els.current[rank] = parts; }}
                />
              </div>
              <div className={`flex w-full flex-col items-center justify-start rounded-t-xl bg-gradient-to-b pt-1.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.35)] ${step.height} ${step.face}`}>
                <span className={`text-2xl leading-none tabular-nums sideways:text-lg tall:sm:text-4xl ${step.text}`}>{rank + 1}</span>
              </div>
              <div className="@container flex w-full flex-col items-center gap-1 pb-4 pt-2 sideways:pb-2 sideways:pt-1">
                <p className={`flex max-w-full items-center gap-1.5 text-xs sm:text-sm ${mine ? 'text-brand-yellow' : 'text-white'}`}>
                  <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colorOfSeat(state, seat.seatId) }} aria-hidden="true" />
                  <span className="truncate">{seat.displayName}</span>
                </p>
                <span className="flex flex-wrap items-center justify-center gap-1.5">
                  {team && <RatingChip rating={Math.round(team.overall)} size="sm" />}
                  {change(seat.seatId)}
                </span>
                {forfeited && <span className="text-[9px] uppercase text-white/50">{t('auction2.left')}</span>}
                {mine && rewards}
                {canAdd(seat) && <SeatFriendButton friendId={seat.userId} name={seat.displayName} />}
              </div>
            </motion.li>
          );
        })}
      </ol>

      {seats.length > onPodium && (
        // Everyone below the podium, in finishing order.
        <ol start={onPodium + 1} className="relative mx-auto grid max-w-2xl gap-1.5 pb-4 sm:grid-cols-2">
          {seats.slice(onPodium).map((seat, index) => {
            const rank = onPodium + index;
            const mine = seat.seatId === selfSeatId;
            const team = tournament.teams.find((entry) => entry.seatId === seat.seatId);
            const forfeited = forfeitedOf(seat.seatId);
            return (
              <motion.li
                key={seat.seatId}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 + index * 0.08 }}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 ${mine ? 'border-brand-yellow/60 bg-brand-yellow/10' : 'border-white/10 bg-black/35'}`}
                aria-label={`${rank + 1}. ${seat.displayName}`}
              >
                <span className="w-5 shrink-0 text-center text-sm tabular-nums text-white/60">{rank + 1}</span>
                <span className={`shrink-0 rounded-full ${forfeited ? 'opacity-40 grayscale' : ''}`} style={{ boxShadow: `0 0 0 2px ${colorOfSeat(state, seat.seatId)}` }}>
                  <SeatAvatar seat={seat} size={26} selfCustomization={mine ? selfCustomization : null} />
                </span>
                <span className={`min-w-0 flex-1 truncate text-xs sm:text-sm ${mine ? 'text-brand-yellow' : 'text-white'}`}>{seat.displayName}</span>
                {forfeited && <span className="shrink-0 text-[9px] uppercase text-white/50">{t('auction2.left')}</span>}
                {mine && rewards}
                {canAdd(seat) && <SeatFriendButton friendId={seat.userId} name={seat.displayName} className="w-24 shrink-0" />}
                {team && <RatingChip rating={Math.round(team.overall)} size="sm" />}
              </motion.li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

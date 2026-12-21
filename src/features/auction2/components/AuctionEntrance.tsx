'use client';

import { useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';
import { CountryFlag } from '@/components/CountryFlag';
import { useHideRank } from '@/contexts/HideRankContext';
import { useLocale } from '@/contexts/LocaleContext';
import { onlineCopy } from '@/features/online-kit/copy';
import { StakesByPlace } from '@/features/online-kit/RankStakes';
import type { RankStakesPayload } from '@/lib/realtime/socket.types';
import { formatMoney } from '@/features/auction/data';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { TIERS } from '@/features/flair/catalog';
import { EMBLEM } from '@/features/showdown/emblems';
import { kitOf } from '@/features/card-animations/CardFigure';
import { ballImage, portraitBall } from '@/features/zone-match/zoneMatch.ballSkin';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { ARM, FULL_H, FULL_W, armJoints, idlePose, mixArms, mixPose, type ArmPose } from '@/features/zone-match/zoneMatch.fullBody';
import { getClub } from '@/lib/clubs';
import type { AvatarCustomization } from '@/types/game';
import type { Auction2Seat } from '../types';
import { ARMS_BID, Paddle } from './AuctionRoom';
import { TEAM_COLORS } from './MatchPitch';
import { arrivalAt, BALL_R, entranceJuggle, paddleTrick, WALK_SECONDS } from './searchFx';
import styles from './AuctionEntrance.module.css';

const POSES: ArmPose['L'][] = [
  { upper: -60, fore: -165, hand: -175, shape: 'thumb' },
  { upper: -130, fore: -175, hand: -160, shape: 'open' },
  { upper: -58, fore: 45, hand: 72, shape: 'fist' },
  { upper: -85, fore: -128, hand: -132, shape: 'point' },
];

export const ENTRANCE_MS = 10_000;

export function entranceTime(remaining: number, index: number) {
  // Stagger movement slightly less than the stat cards so the finale fits.
  return (ENTRANCE_MS - remaining - index * 1800) / 1000;
}

function Manager({ seat, index, mine, rank, endsAt, fallback }: {
  seat: Auction2Seat; index: number; mine: boolean; rank: SeatRank | null; endsAt: number;
  fallback?: AvatarCustomization | null;
}) {
  const { t, locale } = useLocale();
  const reduced = useReducedMotion();
  const figure = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLImageElement>(null);
  const parts = useRef<FullBodyEls | null>(null);
  const paddle = useRef<SVGGElement | null>(null);
  const numeral = useRef<SVGGElement | null>(null);
  const color = TEAM_COLORS[index];
  const club = getClub(seat.favoriteClub ?? seat.card?.clubId);
  const country = seat.country ?? seat.card?.country ?? null;
  const tier = rank && TIERS.find(value => value === rank.tier);
  const flipped = index >= 2;
  const look = useMemo(() => (seat.avatarCustomization as AvatarCustomization | null) ?? (mine ? fallback : null)
    ?? randomBotAvatar(seat.seatId), [seat.avatarCustomization, seat.seatId, mine, fallback]);
  const kit = useMemo(() => kitOf(look), [look]);

  useLayoutEffect(() => {
    let frame = 0;
    const tick = () => {
      const age = reduced ? 10 : Math.max(0, entranceTime(endsAt - Date.now(), index));
      const entry = arrivalAt(Math.min(1, age / [.53, .45, .41, .39][index]) * WALK_SECONDS);
      const juggle = entranceJuggle(age, index);
      const plant = Math.min(1, Math.max(0, (age - .18) / .22));
      const settle = Math.min(1, Math.max(0, (age - 1.2) / .4));
      const idle = idlePose(age, index);
      const pose = mixPose(mixPose(entry.move?.pose ?? idle, juggle.pose, plant), idle, settle);
      const target = { L: POSES[index], R: { ...ARMS_BID.R, upper: [145, 155, 124, 150][index], hand: [170, 185, 162, 175][index] } };
      const trick = paddleTrick(age, index, target.R);
      const raise = Math.min(1, Math.max(0, (age - .7) / .82));
      const arms = mixArms(juggle.arms, target, raise * raise * (3 - 2 * raise));
      arms.R = trick.right;
      if (index === 1 && age > .7 && age < 1.5) {
        arms.L.hand += 22 * Math.sin((age - .7) * Math.PI * 5);
      }
      const hop = Math.sin(Math.PI * Math.min(1, age / .4));
      pose.bodyY -= [0, 24, 8, 42][index] * hop;
      pose.lean += [-4, 5, -8, 3][index] * hop;
      if (parts.current) applyFullBodyPose(parts.current, { ...pose, arms });
      if (ball.current) {
        const { x, y, opacity } = juggle.ball;
        const spin = Math.min(age, 1.6) * [480, -390, 630, -540][index];
        ball.current.style.transform = `translate(${(x - BALL_R) * 50 / BALL_R}%, ${(y - BALL_R) * 50 / BALL_R}%) rotate(${spin}deg)`;
        ball.current.style.opacity = String(opacity);
      }
      const { wrist } = armJoints('R', arms.R);
      const angle = arms.R.hand * Math.PI / 180;
      const grip = ARM.hand * .45;
      paddle.current?.setAttribute('opacity', String(trick.opacity));
      paddle.current?.setAttribute('transform', `translate(${wrist[0] + Math.sin(angle) * grip} ${wrist[1] + Math.cos(angle) * grip - trick.lift}) rotate(${-arms.R.hand}) rotate(${trick.spin} 0 ${trick.pivot}) scale(${trick.width} 1)`);
      numeral.current?.setAttribute('transform', `rotate(${arms.R.hand})${flipped ? ' scale(-1 1)' : ''}`);
      if (figure.current) {
        figure.current.style.opacity = String(Math.min(1, age * 7));
        figure.current.style.transform = `translateX(${entry.left * (flipped ? 110 : -110)}%) scaleX(${flipped ? -1 : 1})`;
      }
      const reveal = Math.min(1, Math.max(0, (age - .77 - index * .2) / .23));
      if (card.current) {
        card.current.style.opacity = String(reveal);
        card.current.style.transform = `translateY(${(1 - reveal) * 10}%)`;
      }
      if (!reduced && Date.now() < endsAt) frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [endsAt, flipped, index, reduced]);

  return (
    <article style={{ '--seat': color } as CSSProperties}>
      <div ref={card} className={styles.card}>
        {mine && <small>{t('common.you')}</small>}
        <strong>{seat.displayName}</strong>
        {(country || club) && <div className={styles.club}>
          {country && <CountryFlag code={country} style={{ width: '1.65em', height: '1.15em' }} />}
          {club && <><img src={club.logo} alt="" /><span>{club.label}</span></>}
        </div>}
        {rank && (tier || rank.elo != null || rank.placement) && <div className={styles.rank}>
          {tier && <img src={`/dev-emblems/patch/${EMBLEM[tier]}.webp`} alt="" />}
          <div>{tier && t(`tiers.${tier}`)}{rank.elo != null
            ? <b>{rank.elo.toLocaleString(locale)} {onlineCopy(locale).result.rp}</b>
            : rank.placement && <b className={styles.placement}>{rank.placement.played >= rank.placement.needed
              ? onlineCopy(locale).result.placementWaiting
              : onlineCopy(locale).result.placement(rank.placement.played + 1, rank.placement.needed)}</b>}</div>
        </div>}
        <div className={styles.budget}>{t('auctionGame.budgetLabel')} <b>{formatMoney(seat.budget)}</b></div>
      </div>
      <div className={styles.figure} ref={figure}>
        <div style={{ position: 'relative', width: '100%' }}>
          <AvatarFullBody customization={look} kit={kit} seed={index} movingArms onEls={els => { parts.current = els; }}
            upperUnderlay={<Paddle number={index + 1} color={color} keep={(group, text) => { paddle.current = group; numeral.current = text; }} />} />
          <img data-auction-ball ref={ball} alt="" src={ballImage(portraitBall(seat.ballId))} className={styles.ball}
            style={{ width: `${200 * BALL_R / FULL_W}%`, height: `${200 * BALL_R / FULL_H}%` }} />
        </div>
      </div>
    </article>
  );
}

type SeatRank = { elo?: number; tier?: string; placement?: { played: number; needed: number } };

/**
 * A seat's Season 3 rank at this table, as the table was admitted (the stakes answer). Null: not rated, so a seat's old
 * ladder points are never shown as Elo. Rivals come in seat order; a seat without a shown id is matched by its place.
 */
export function seatRank(seats: readonly Auction2Seat[], seat: Auction2Seat, self: string | null, stakes: RankStakesPayload | null): SeatRank | null {
  if (stakes?.state !== 'rated') return null;
  if (seat.seatId === self) return stakes;
  const at = seats.filter((s) => s.seatId !== self).findIndex((s) => s.seatId === seat.seatId);
  return (seat.userId ? stakes.rivals.find((r) => r.userId === seat.userId) : undefined) ?? stakes.rivals[at] ?? {};
}

export function AuctionEntrance({ seats, self, stakes, endsAt, fallback }: {
  seats: Auction2Seat[]; self: string | null; stakes: RankStakesPayload | null; endsAt: number | null; fallback?: AvatarCustomization | null;
}) {
  const { t, locale } = useLocale();
  const showRank = !useHideRank() && stakes?.state === 'rated';
  const clock = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const tick = () => {
      if (clock.current) clock.current.textContent = String(Math.max(1, Math.ceil(((endsAt ?? 0) - Date.now()) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [endsAt]);
  return (
    <div className={styles.room}>
      <div className={styles.floor} />
      <header>{t('friend.auction')} {showRank && <b>{t('showdown.ranked')}</b>}</header>
      <div className={styles.seats}>
        {seats.map((seat, index) => <Manager key={seat.seatId} seat={seat} index={index} mine={seat.seatId === self}
          fallback={fallback} rank={showRank ? seatRank(seats, seat, self, stakes) : null} endsAt={endsAt ?? 0} />)}
      </div>
      <div className={styles.foot}>
        {showRank && <StakesByPlace stakes={stakes} locale={locale} />}
        <footer>{t('auctionGame.formation')} <b ref={clock} /></footer>
      </div>
    </div>
  );
}

'use client';

import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';
import { CountryFlag } from '@/components/CountryFlag';
import { useHideRank } from '@/contexts/HideRankContext';
import { useLocale } from '@/contexts/LocaleContext';
import { onlineCopy } from '@/features/online-kit/copy';
import { formatMoney } from '@/features/auction/data';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { TIERS } from '@/features/flair/catalog';
import { EMBLEM } from '@/features/showdown/emblems';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { ARM, armJoints, idlePose, mixArms, type ArmPose } from '@/features/zone-match/zoneMatch.fullBody';
import { getClub } from '@/lib/clubs';
import type { AvatarCustomization } from '@/types/game';
import type { Auction2Seat } from '../types';
import { ARMS_BID, ARMS_DOWN, Paddle } from './AuctionRoom';
import { TEAM_COLORS } from './MatchPitch';
import { arrivalAt, WALK_SECONDS } from './searchFx';
import styles from './AuctionEntrance.module.css';

const POSES: ArmPose['L'][] = [
  { upper: -60, fore: -165, hand: -175, shape: 'thumb' },
  { upper: -130, fore: -175, hand: -160, shape: 'open' },
  { upper: -58, fore: 45, hand: 72, shape: 'fist' },
  { upper: -85, fore: -128, hand: -132, shape: 'point' },
];

export function entranceTime(remaining: number, index: number) {
  // The fourth card lands at 3.15 s, leaving 2.35 s with everyone visible.
  return (5500 - remaining - index * 800) / 1000;
}

function Manager({ seat, index, mine, ranked, endsAt, fallback }: {
  seat: Auction2Seat; index: number; mine: boolean; ranked: boolean; endsAt: number;
  fallback?: AvatarCustomization | null;
}) {
  const { t, locale } = useLocale();
  const reduced = useReducedMotion();
  const figure = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const parts = useRef<FullBodyEls | null>(null);
  const paddle = useRef<SVGGElement | null>(null);
  const numeral = useRef<SVGGElement | null>(null);
  const color = TEAM_COLORS[index];
  const club = getClub(seat.favoriteClub);
  const tier = ranked && TIERS.find(value => value === seat.tier);
  const flipped = index >= 2;
  const look = (seat.avatarCustomization as AvatarCustomization | null) ?? (mine ? fallback : null) ?? randomBotAvatar(seat.seatId);

  useLayoutEffect(() => {
    let frame = 0;
    const tick = () => {
      const time = reduced ? 5.5 : entranceTime(endsAt - Date.now(), index);
      const age = Math.max(0, time);
      const entry = arrivalAt(Math.min(1, age / .75) * WALK_SECONDS);
      const k = Math.min(1, Math.max(0, (age - .49) / .26));
      const target = { L: POSES[index % 4], R: ARMS_BID.R };
      const arms = mixArms(entry.move?.arms ?? ARMS_DOWN, target, k * k * (3 - 2 * k));
      if (!reduced && index === 1 && age > .75 && age < 1.55) arms.L.hand += 18 * Math.sin((age - .75) * Math.PI * 5);
      if (parts.current) applyFullBodyPose(parts.current, { ...(entry.move?.pose ?? idlePose(age, index)), arms });
      const { wrist } = armJoints('R', arms.R);
      const angle = arms.R.hand * Math.PI / 180;
      const grip = ARM.hand * .45;
      paddle.current?.setAttribute('transform', `translate(${wrist[0] + Math.sin(angle) * grip} ${wrist[1] + Math.cos(angle) * grip}) rotate(${-arms.R.hand})`);
      numeral.current?.setAttribute('transform', `rotate(${arms.R.hand})${flipped ? ' scale(-1 1)' : ''}`);
      if (figure.current) {
        figure.current.style.opacity = String(Math.min(1, age * 7));
        figure.current.style.transform = `translateX(${entry.left * (flipped ? 110 : -110)}%) scaleX(${flipped ? -1 : 1})`;
      }
      const reveal = Math.min(1, Math.max(0, (age - .62) / .13));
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
        {(seat.country || club) && <div className={styles.club}>
          {seat.country && <CountryFlag code={seat.country} style={{ width: '1.65em', height: '1.15em' }} />}
          {club && <><img src={club.logo} alt="" /><span>{club.label}</span></>}
        </div>}
        {ranked && (tier || seat.rp != null) && <div className={styles.rank}>
          {tier && <img src={`/dev-emblems/patch/${EMBLEM[tier]}.webp`} alt="" />}
          <div>{tier && t(`tiers.${tier}`)}{seat.rp != null && <b>{seat.rp.toLocaleString(locale)} {onlineCopy(locale).result.rp}</b>}</div>
        </div>}
        <div className={styles.budget}>{t('auctionGame.budgetLabel')} <b>{formatMoney(seat.budget)}</b></div>
      </div>
      <div className={styles.figure} ref={figure}>
        <AvatarFullBody customization={look} seed={index} movingArms onEls={els => { parts.current = els; }}
          upperUnderlay={<Paddle number={index + 1} color={color} keep={(group, text) => { paddle.current = group; numeral.current = text; }} />} />
      </div>
    </article>
  );
}

export function AuctionEntrance({ seats, self, ranked, endsAt, fallback }: {
  seats: Auction2Seat[]; self: string | null; ranked: boolean; endsAt: number | null; fallback?: AvatarCustomization | null;
}) {
  const { t } = useLocale();
  const showRank = !useHideRank() && ranked;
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
          fallback={fallback} ranked={showRank} endsAt={endsAt ?? 0} />)}
      </div>
      <footer>{t('auctionGame.formation')} <b ref={clock} /></footer>
    </div>
  );
}

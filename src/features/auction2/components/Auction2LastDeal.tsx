'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { UserRound } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import type { MessageKey } from '@/lib/i18n/messages';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import { formatMoney } from '@/features/auction/data';
import { poppins } from '@/features/auction/constants/auction.constants';
import { AuctionPrimaryButton } from '@/features/auction/components/shared/AuctionPrimaryButton';
import { DEAL_OPENS_MS, dealCardSize } from '../lastDeal';
import { seatOf } from '../logic';
import type { Auction2DealClue, Auction2DealPick, Auction2Footballer, Auction2LastDeal, Auction2Lot, Auction2Seat, Auction2State } from '../types';
import { useServerNow } from '../useAuction2Match';
import { CardPositions, FootballerPhoto, PlayerTypeTag, RatingChip, SeatAvatar, VersionMark, VersionTag } from './Auction2Bits';

const heavy = { ...poppins, fontWeight: 700 } as const;
/** A card he has picked but not confirmed is taken when this little of the clock is left, rather than the mystery player for him. */
const LAST_MOMENT_MS = 700;
/** A choice the server has not shown by now may be lost (the connection dropped): the cards open again. */
const UNANSWERED_MS = 2_500;

const REGION_KEY: Record<Extract<Auction2DealClue, { kind: 'region' }>['value'], MessageKey> = {
  europe: 'auction2.dealFromEurope', south_america: 'auction2.dealFromSouthAmerica', north_america: 'auction2.dealFromNorthAmerica',
  africa: 'auction2.dealFromAfrica', asia: 'auction2.dealFromAsia', oceania: 'auction2.dealFromOceania',
};

export interface LastDealChoice {
  /** The viewer is the one who chooses. */
  mine: boolean;
  picked: Auction2DealPick | null;
  canPick: boolean;
  pick: (card: Auction2DealPick) => void;
  take: () => void;
}

/** What the last manager of a line has picked and sent, shared by the cards on the wall and the button in the controls. */
export function useLastDeal(lot: Auction2Lot | null, selfSeat: Auction2Seat | null, serverOffsetMs: number, onDeal?: (pick: Auction2DealPick) => void): LastDealChoice {
  const { playSfx } = useGameSounds();
  const open = Boolean(lot?.deal && lot.resolution === null);
  const mine = Boolean(open && onDeal && selfSeat && !selfSeat.forfeited && lot!.deal!.seatId === selfSeat.seatId);
  const now = useServerNow(serverOffsetMs, 200, mine);
  const [picked, setPicked] = useState<{ lotId: string; card: Auction2DealPick } | null>(null);
  const [sent, setSent] = useState<{ lotId: string; at: number } | null>(null);
  const choice = mine && picked?.lotId === lot!.lotId ? picked.card : null;
  const waiting = mine && sent?.lotId === lot!.lotId && now - serverOffsetMs - sent.at < UNANSWERED_MS;
  const canPick = mine && !waiting;
  const send = () => {
    if (!canPick || !choice || !lot) return;
    setSent({ lotId: lot.lotId, at: Date.now() });
    onDeal?.(choice);
  };
  const lastMoment = canPick && choice !== null && lot?.clockEndsAt != null && Date.parse(lot.clockEndsAt) - now <= LAST_MOMENT_MS;
  useEffect(() => {
    if (lastMoment) send();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the moment comes
  }, [lastMoment]);
  useEffect(() => { if (mine) playSfx('auctionClue'); }, [mine, playSfx]);
  return { mine, picked: choice, canPick, pick: (card) => { if (canPick && lot) setPicked({ lotId: lot.lotId, card }); }, take: send };
}

/** After the choice: first the card he took is opened, then the one he left. Both at once for a screen that comes in late. */
function useOpened(lot: Auction2Lot): { chosen: boolean; other: boolean } {
  const settled = lot.resolution !== null;
  const [sawOpen] = useState(!settled);
  const [step, setStep] = useState(sawOpen ? 0 : 2);
  useEffect(() => {
    if (!settled || !sawOpen) return;
    const ids = [window.setTimeout(() => setStep(1), DEAL_OPENS_MS.chosen), window.setTimeout(() => setStep(2), DEAL_OPENS_MS.other)];
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [sawOpen, settled]);
  return { chosen: settled && step >= 1, other: settled && step >= 2 };
}

/**
 * The last deal: only one manager still needs a player in this line. Two cards hang over the room: a player everyone
 * can see, at a real price, and a mystery player for the minimum with two very general clues. He takes one; then both
 * are turned over for the whole table.
 */
export function LastDealStage({ state, lot, deal, choice, photoRef, photoGone, className = '' }: {
  state: Auction2State;
  lot: Auction2Lot;
  deal: Auction2LastDeal;
  choice: LastDealChoice;
  /** The picture on the card he took: where the signed player's flight to the squad starts. */
  photoRef: RefObject<HTMLDivElement | null>;
  photoGone: boolean;
  className?: string;
}) {
  const { t } = useLocale();
  const still = useReducedMotion();
  const chooser = seatOf(state, deal.seatId);
  const opened = useOpened(lot);
  const settled = lot.resolution !== null;
  // Two cards side by side, as large as the space over the managers allows.
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize((old) => (old.width === el.clientWidth && old.height === el.clientHeight ? old : { width: el.clientWidth, height: el.clientHeight }));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const { width, height } = dealCardSize(size.width, size.height);
  const name = chooser?.displayName ?? '';
  return (
    <div className={`flex flex-col items-center gap-2 text-white ${className}`} data-last-deal={lot.lotId}>
      <div className="flex w-full max-w-2xl flex-col items-center gap-1 px-3 text-center">
        <h2 className="flex max-w-full items-center justify-center gap-2 text-xl leading-tight @2xl:text-3xl sideways:text-base" style={heavy} role="status" aria-live="polite">
          {chooser && !choice.mine && <SeatAvatar seat={chooser} size={30} />}
          <span className={`min-w-0 truncate ${choice.mine ? 'text-brand-yellow' : ''}`}>
            {settled ? t(deal.pick ? 'auction2.dealChose' : 'auction2.unsold', { name }) : choice.mine ? t('auction2.dealYours') : t('auction2.dealTheirs', { name })}
          </span>
        </h2>
        <p className={`text-xs leading-snug text-white/70 @2xl:text-base sideways:hidden [@media(max-height:600px)]:hidden ${settled ? 'invisible' : ''}`} style={poppins}>
          {choice.mine ? t('auction2.dealRuleYours') : t('auction2.dealRule')}
        </p>
      </div>
      <div ref={box} className="relative min-h-0 w-full flex-1 [perspective:1100px]" role={choice.mine ? 'group' : undefined} aria-label={choice.mine ? t('auction2.dealYours') : undefined}>
        {width > 0 && height > 0 && (
          <div className="absolute inset-0 flex items-center justify-center" style={{ gap: Math.max(12, width * 0.09) }}>
            {(['named', 'mystery'] as const).map((card, index) => {
              const taken = deal.pick === card;
              const face = deal[card].footballer;
              const open = deal.pick ? (taken ? opened.chosen : opened.other) : false;
              return (
                <motion.div
                  key={card}
                  className="[transform-style:preserve-3d]"
                  initial={still ? false : { y: -size.height, rotateZ: index ? 14 : -14, opacity: 0 }}
                  animate={{
                    y: taken || choice.picked === card ? -width * 0.03 : 0,
                    rotateZ: 0,
                    opacity: 1,
                    scale: taken ? 1.04 : settled ? 0.92 : choice.picked === card ? 1.04 : choice.picked ? 0.96 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 190, damping: 19, delay: settled || choice.picked ? 0 : 0.1 + index * 0.16 }}
                >
                  <DealCard
                    width={width}
                    height={height}
                    kind={card}
                    footballer={face}
                    price={deal[card].price}
                    clues={card === 'mystery' ? deal.mystery.clues : []}
                    open={open}
                    lit={taken || choice.picked === card}
                    dim={settled && !taken}
                    label={taken ? name : null}
                    photoRef={taken ? photoRef : undefined}
                    photoGone={taken && photoGone}
                    onPick={choice.mine ? () => { if (choice.picked === card) choice.take(); else choice.pick(card); } : undefined}
                    disabled={!choice.canPick}
                    still={Boolean(still)}
                  />
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function ClueLine({ clue }: { clue: Auction2DealClue }) {
  const { t } = useLocale();
  if (clue.kind === 'region') return <>{t(REGION_KEY[clue.value])}</>;
  if (clue.kind === 'born') return <>{t('auction2.dealBorn', { decade: clue.value })}</>;
  if (clue.kind === 'position') return <>{t(`auction2.pos${clue.value}` as MessageKey)}</>;
  return <>{t(clue.value === 'playing' ? 'auction2.dealPlaying' : 'auction2.dealRetired')}</>;
}

/** One card. A mystery card has two sides: the clues, and, once it is opened, who he was. */
function DealCard({ width, height, kind, footballer, price, clues, open, lit, dim, label, photoRef, photoGone, onPick, disabled, still }: {
  width: number;
  height: number;
  kind: Auction2DealPick;
  /** Null: nobody knows him yet. */
  footballer: Auction2Footballer | null;
  price: number;
  clues: Auction2DealClue[];
  /** His rating, and on the mystery card who he is, may be shown. */
  open: boolean;
  lit: boolean;
  dim: boolean;
  /** Who took it. */
  label: string | null;
  photoRef?: RefObject<HTMLDivElement | null>;
  photoGone: boolean;
  onPick?: () => void;
  disabled: boolean;
  still: boolean;
}) {
  const { t } = useLocale();
  const mystery = kind === 'mystery';
  const turned = mystery && open && footballer !== null;
  // (Dimmed on each side by itself: a filter on what turns would flatten it, and show the back of the front.)
  // A card on a phone: everything on it still has to fit.
  const small = width < 200;
  // Less tall than a card should be (the lowest screens): the words come first, the picture takes what is left.
  const short = height < width * 1.3;
  const portrait = Math.round(Math.min(width * (small ? 0.4 : 0.46), short ? height * 0.27 : Infinity));
  const side = `absolute inset-0 flex flex-col items-center overflow-hidden rounded-2xl border-4 [backface-visibility:hidden] ${lit ? 'border-brand-yellow' : 'border-line'} ${dim ? 'brightness-75' : ''}`;
  const text = { fontSize: Math.max(12, Math.min(16, width * 0.068)) };
  const title = { ...heavy, fontSize: Math.max(13, Math.min(24, width * 0.094)) };
  const priceTag = (
    <span className="mt-auto flex w-full items-center justify-center bg-brand-yellow py-1 tabular-nums leading-none text-black" style={{ ...heavy, fontSize: Math.max(20, width * 0.135), minHeight: width * 0.21 }}>
      {formatMoney(price)}
    </span>
  );
  const known = (who: Auction2Footballer) => (
    <span className={`${side} bg-surface-page-alt bg-[radial-gradient(90%_60%_at_50%_18%,rgba(255,229,0,0.16),transparent)]`} style={mystery ? { transform: 'rotateY(180deg)' } : undefined} aria-hidden={mystery && !turned}>
      <span className="relative shrink-0" style={{ marginTop: width * (short ? 0.02 : small ? 0.045 : 0.07) }}>
        <span ref={photoRef} className={`block rounded-full transition-opacity duration-200 ${photoGone ? 'opacity-20' : ''}`}>
          <FootballerPhoto footballer={who} size={portrait} className="border-4 border-auction-frame" />
        </span>
        <span className="absolute bottom-0 left-[74%]">
          {open && typeof who.rating === 'number' ? (
            <motion.span key="rating" initial={still ? false : { scale: 0, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 16, delay: mystery && !still ? 0.35 : 0 }} className="block origin-center" data-deal-rating={kind}>
              <span className="block" style={{ zoom: (width * 0.24) / 80 }}><RatingChip rating={who.rating} size="xl" /></span>
            </motion.span>
          ) : (
            <span className="grid place-items-center rounded-xl bg-line text-white" style={{ ...heavy, width: width * 0.2, height: width * 0.2, fontSize: width * 0.13 }} aria-label={t('auction2.ratingHidden')}>?</span>
          )}
        </span>
      </span>
      <span className="mt-1 flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-1 px-1.5 text-center">
        <span className="line-clamp-2 shrink-0 leading-tight text-white" style={title}>{who.name}</span>
        <span className="flex shrink-0 flex-wrap items-center justify-center gap-1"><CardPositions footballer={who} />{!small && <PlayerTypeTag type={who.playerType} />}{small ? <VersionMark version={who.version} /> : <VersionTag version={who.version} size="sm" />}</span>
        {!short && <span className="line-clamp-1 shrink-0 leading-tight text-white/70" style={{ ...poppins, ...text }}>{[who.nationality, who.currentClub].filter(Boolean).join(' · ')}</span>}
      </span>
      {priceTag}
    </span>
  );
  const secret = (
    <span className={`${side} bg-raised bg-[radial-gradient(80%_55%_at_50%_24%,rgba(255,229,0,0.34),transparent)]`} aria-hidden={turned}>
      {/* Light passing over it now and then, as over a sealed pack. */}
      {!still && !turned && (
        <motion.span className="pointer-events-none absolute -inset-y-6 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent" initial={{ left: '-50%' }} animate={{ left: ['-50%', '130%'] }} transition={{ duration: 1.1, delay: 0.9, repeat: Infinity, repeatDelay: 2.6, ease: 'easeInOut' }} aria-hidden="true" />
      )}
      {!short && <span className="relative grid shrink-0 place-items-center overflow-hidden rounded-full border-4 border-brand-yellow bg-black" style={{ width: portrait, height: portrait, marginTop: width * (small ? 0.045 : 0.07) }} aria-hidden="true">
        <UserRound className="absolute -bottom-[8%] size-full fill-raised text-raised" strokeWidth={1} />
        <motion.span className="relative text-brand-yellow" style={{ ...heavy, fontSize: portrait * 0.62, lineHeight: 1 }} animate={still ? undefined : { scale: [1, 1.08, 1] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}>?</motion.span>
      </span>}
      <span className="mt-1 flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-1 px-1 text-center">
        <span className="line-clamp-2 shrink-0 leading-tight text-brand-yellow" style={small ? { ...title, fontSize: 13 } : title}>{t('auction2.dealMystery')}</span>
        {clues.map((clue) => (
          <span key={clue.kind} className="w-full shrink-0 rounded-lg bg-black/45 px-1 py-0.5 leading-tight @2xl:py-1 text-white" style={{ ...poppins, ...text }} data-deal-clue={clue.kind}><ClueLine clue={clue} /></span>
        ))}
      </span>
      {priceTag}
    </span>
  );
  const body = (
    <motion.span
      className="relative block size-full [transform-style:preserve-3d]"
      animate={{ rotateY: turned ? 180 : 0 }}
      transition={{ duration: still ? 0 : 0.6, ease: [0.3, 0, 0.2, 1] }}
    >
      {mystery ? <>{secret}{footballer && known(footballer)}</> : footballer && known(footballer)}
    </motion.span>
  );
  const box = `relative block rounded-2xl ${lit ? 'ring-4 ring-brand-yellow/50' : 'shadow-xl'}`;
  return (
    <div className="pointer-events-auto relative [transform-style:preserve-3d]" style={{ width, height }} data-deal-card={kind} data-taken={label !== null || undefined}>
      {onPick ? (
        <button type="button" onClick={onPick} disabled={disabled} aria-pressed={lit} className={`${box} size-full outline-none transition focus-visible:ring-4 focus-visible:ring-white disabled:cursor-default hover:enabled:brightness-110`}>{body}</button>
      ) : <div className={`${box} size-full`}>{body}</div>}
      {label && (
        <motion.span
          initial={still ? false : { scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          className="absolute inset-x-0 -top-3 z-10 mx-auto block w-max max-w-full truncate rounded-lg bg-brand-yellow px-2 py-0.5 text-sm text-black shadow-lg"
          style={heavy}
        >
          <bdi>{label}</bdi>
        </motion.span>
      )}
    </div>
  );
}

/** The controls during the last deal: the button that takes the card he picked, or what the others are waiting for. */
export function LastDealDock({ state, lot, deal, selfSeat, choice, errorMessage }: { state: Auction2State; lot: Auction2Lot; deal: Auction2LastDeal; selfSeat: Auction2Seat | null; choice: LastDealChoice; errorMessage?: string | null }) {
  const { t } = useLocale();
  const chooser = seatOf(state, deal.seatId);
  // (Also after the choice: "too late" comes once the lot has closed.)
  const refused = errorMessage ? <p className="text-center text-xs text-brand-red" role="status">{errorMessage}</p> : null;
  const line = 'text-center text-xs leading-snug text-white/70 @2xl:text-sm';
  // Always as tall as with its button, so nothing over it moves as the choice is made.
  const frame = 'flex min-h-[5.5rem] flex-col items-center justify-center gap-2 sideways:min-h-0';
  if (lot.resolution !== null) {
    const card = deal.pick ? deal[deal.pick] : null;
    return (
      <div className={frame} role="status">
        <p className="text-center text-base leading-tight text-white @2xl:text-xl" style={heavy}>
          {card ? (deal.pick === 'named' && card.footballer
            ? t('auction2.dealTook', { name: chooser?.displayName ?? '', player: card.footballer.name, amount: formatMoney(card.price) })
            : t('auction2.dealTookMystery', { name: chooser?.displayName ?? '', amount: formatMoney(card.price) })) : t('auction2.unsold')}
        </p>
        {refused}
      </div>
    );
  }
  if (!choice.mine || !selfSeat) {
    return <div className={frame}><p className="rounded-2xl bg-line/30 px-4 py-3 text-center text-sm text-white" style={poppins}>{t('auction2.dealTheirs', { name: chooser?.displayName ?? '' })}</p></div>;
  }
  const picked = choice.picked;
  const left = picked ? selfSeat.budget - deal[picked].price : selfSeat.budget;
  const more = Math.max(0, selfSeat.emptySlots - 1);
  return (
    <div className={frame}>
      <div className="w-full max-w-md">
        <AuctionPrimaryButton variant={picked ? 'solid' : 'outline'} disabled={!picked || !choice.canPick} onClick={choice.take}>
          {picked === 'named' && deal.named.footballer
            ? t('auction2.dealTake', { player: deal.named.footballer.name, amount: formatMoney(deal.named.price) })
            : picked === 'mystery' ? t('auction2.dealTakeMystery', { amount: formatMoney(deal.mystery.price) }) : t('auction2.dealPick')}
        </AuctionPrimaryButton>
      </div>
      <p className={line} style={poppins}>
        {picked ? t('auction2.dealLeft', { amount: formatMoney(left), count: more }) : t('auction2.dealTimeout', { amount: formatMoney(deal.mystery.price) })}
      </p>
      {refused}
    </div>
  );
}

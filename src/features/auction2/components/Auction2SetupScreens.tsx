'use client';

import { FirstHint } from './Auction2RoomExtras';
import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Shield, Swords, Scale, ClipboardList } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { SCREEN_GLOW } from '@/features/auction/components/shared/ScreenBackdrop';
import { AuctionScreen } from '@/features/auction/components/shared/AuctionScreen';
import { AuctionPrimaryButton } from '@/features/auction/components/shared/AuctionPrimaryButton';
import { isLineupFormation, lineBySlot, lineupSlots, lineupStrength, OUT_OF_POSITION_PENALTY, playedRating, slotNames, squadInOrder, type Auction2Position, type LineupFormation } from '../positions';
import type { Auction2Footballer, Auction2FormationName, Auction2Seat, Auction2Tactic, PositionGroup } from '../types';
import { styleEffect, styleName, type Auction2Manager } from '../managers';
import { useServerNow } from '../useAuction2Match';
import { FootballerPhoto, PositionBadge, RatingChip, VersionMark, VersionTag } from './Auction2Bits';
import { Auction2LineupEditor } from './Auction2LineupEditor';
import { PackWrapper } from '@/features/auction-packs/PackWrapper';
import { Auction2PackDraw } from './Auction2PackDraw';

export const AUCTION2_FORMATION_SHAPES: Record<Auction2FormationName, Record<PositionGroup, number>> = {
  '4-3-3': { GK: 1, DEF: 4, MID: 3, FWD: 3 },
  '4-4-2': { GK: 1, DEF: 4, MID: 4, FWD: 2 },
  '3-5-2': { GK: 1, DEF: 3, MID: 5, FWD: 2 },
};
const FORMATIONS = Object.keys(AUCTION2_FORMATION_SHAPES) as Auction2FormationName[];
/** Top of the pitch first. */
const ROWS: PositionGroup[] = ['FWD', 'MID', 'DEF', 'GK'];
const DOT: Record<PositionGroup, string> = { GK: '#FFC800', DEF: '#7FA4FF', MID: '#4BC81E', FWD: '#FF6660' };

/** Ready, waiting for the others: one tap takes it back and opens the choices again until everyone is ready. */
function ReadyWaiting({ onUnready }: { onUnready: () => void }) {
  const { t } = useLocale();
  return (
    <div className="flex flex-col items-center gap-2 py-1">
      <p className="text-center text-sm text-white/70" style={poppins} role="status">{t('auction2.waitingManagers')}</p>
      <button
        type="button"
        onClick={onUnready}
        className="min-h-11 rounded-2xl border-2 border-line px-5 text-sm text-white transition hover:bg-line/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        style={poppins}
      >
        {t('auction2.unready')}
      </button>
    </div>
  );
}

function Clock({ endsAtMs, serverOffsetMs, totalMs }: { endsAtMs: number | null; serverOffsetMs: number; totalMs: number }) {
  const { t } = useLocale();
  const now = useServerNow(serverOffsetMs, 200);
  if (endsAtMs === null) return null;
  const left = Math.max(0, endsAtMs - now);
  return (
    <div className="mx-auto flex w-full max-w-xs flex-col items-center gap-1.5">
      <p className="text-xs tabular-nums text-white/70" style={poppins} role="timer" suppressHydrationWarning>
        {t('auction2.startsIn', { seconds: Math.ceil(left / 1000) })}
      </p>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-line/50">
        <div suppressHydrationWarning className={`h-full rounded-full transition-[width] duration-200 ${left < 5000 ? 'bg-tictactoe' : 'bg-brand-yellow'}`} style={{ width: `${Math.min(100, (left / totalMs) * 100)}%` }} />
      </div>
    </div>
  );
}

function PitchLines() {
  return (
    <>
      <div className="absolute inset-x-0 top-1/2 h-px bg-line/80" />
      <div className="absolute left-1/2 top-1/2 size-[22%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-line" style={{ aspectRatio: '1' }} />
      <div className="absolute inset-x-[28%] bottom-0 h-[14%] border border-b-0 border-line" />
      <div className="absolute inset-x-[28%] top-0 h-[14%] border border-t-0 border-line" />
    </>
  );
}

/** The pack this table settled on, and what the two tags on its cards mean. */
function PackLine({ slug, title }: { slug: string; title: string }) {
  const { t } = useLocale();
  return (
    <div className="mx-auto w-full max-w-xl rounded-3xl border-2 border-brand-blue bg-surface px-3 py-2.5" style={poppins}>
      <div className="flex items-center gap-3">
        <PackWrapper slug={slug} size="sm" lit className="w-12 shrink-0 sm:w-16" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-white/70">{t('auction2.packLabel')}</p>
          <p className="truncate text-lg leading-tight text-brand-yellow sm:text-2xl">{title}</p>
          <a href="/photo-credits" target="_blank" rel="noopener" className="inline-block text-xs text-white/70 underline underline-offset-2 hover:text-white">{t('auction2.photoCredits')}</a>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-[max-content_1fr] items-center gap-x-2 gap-y-1 text-xs leading-tight text-white/70">
        <span className="flex"><VersionTag version="prime" size="sm" /></span><span>{t('auction2.packLegendPrime')}</span>
        <span className="flex"><VersionTag version="today" size="sm" /></span><span>{t('auction2.packLegendToday')}</span>
      </div>
    </div>
  );
}

/** Before the first lot: three shapes, one tap. The choice decides which positions the manager has to buy. */
export function Auction2FormationScreen({ endsAtMs, serverOffsetMs, onPick, packTitle = null, packSlug = null, drawnFrom, drawKey = '', settled = false, initial = '4-3-3', initialReady = false }: {
  /** Identifies the match, so the pack draw is shown once however often the screen is remounted. */
  drawKey?: string;
  /** The shape already chosen, when the screen is reopened after a reconnect. */
  initial?: Auction2FormationName;
  /** Whether that choice is already locked in. */
  initialReady?: boolean;
  /** The pack this match drew, revealed here. */
  packTitle?: string | null;
  packSlug?: string | null;
  /** The table settled the pack by blocking the others and has just seen it: named in a line instead of drawn. */
  settled?: boolean;
  /** The packs the draw was made from (slugs): what the reel spins through. */
  drawnFrom?: readonly string[];
  endsAtMs: number | null;
  serverOffsetMs: number;
  /** `ready` locks the shape in: the auction starts as soon as every manager has, without waiting for the clock. */
  onPick: (formation: Auction2FormationName, ready: boolean) => void;
}) {
  const { t } = useLocale();
  const [picked, setPicked] = useState<Auction2FormationName>(initial);
  const [ready, setReady] = useState(initialReady);
  return (
    // (Clipped, not hidden: a hidden overflow would keep the foot of the screen from sticking.)
    <AuctionScreen glow={SCREEN_GLOW.win} className="flex flex-col overflow-clip">
      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-5 px-3 py-10 sm:px-6">
        {settled && packTitle && packSlug && <PackLine slug={packSlug} title={packTitle} />}
        {!settled && packTitle && packSlug && <Auction2PackDraw slug={packSlug} title={packTitle} drawnFrom={drawnFrom} drawKey={`${drawKey}|${packSlug}`} />}
        <div className="text-center">
          <h1 className="text-xl text-white sm:text-2xl" style={poppins}>{t('auction2.chooseFormation')}</h1>
          <p className="mt-1 text-sm text-white/70" style={poppins}>{t('auction2.formationHint')}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-4" role="radiogroup" aria-label={t('auction2.chooseFormation')}>
          {FORMATIONS.map((name, index) => {
            const shape = AUCTION2_FORMATION_SHAPES[name];
            const active = name === picked;
            return (
              <motion.button
                key={name}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={ready}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0, scale: active ? 1.03 : 1 }}
                transition={{ delay: index * 0.08 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => { setPicked(name); onPick(name, false); }}
                className={`flex flex-col items-center gap-2 rounded-3xl border-2 p-2 disabled:cursor-default sm:p-4 ${ready && !active ? 'opacity-50' : ''} ${active ? 'border-white bg-raised' : 'border-line bg-black/30'}`}
              >
                <span className="flex items-center gap-1.5 text-lg tabular-nums text-white sm:text-2xl" style={poppins}>
                  {name}
                  {active && <Check className="size-4 text-brand-yellow sm:size-5" aria-hidden="true" />}
                </span>
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#2A8334]">
                  <PitchLines />
                  <div className="absolute inset-0 flex flex-col justify-around py-[7%]">
                    {ROWS.map((position) => (
                      <div key={position} className="flex justify-around px-[6%]">
                        {Array.from({ length: shape[position] }, (_, at) => (
                          <motion.span
                            key={at}
                            layout
                            className="size-3 rounded-full ring-2 ring-white/90 sm:size-4"
                            style={{ backgroundColor: DOT[position] }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
                <span className="flex flex-wrap justify-center gap-1 text-xs tabular-nums text-white/70 sm:text-xs" style={poppins}>
                  {(['DEF', 'MID', 'FWD'] as PositionGroup[]).map((position) => (
                    <span key={position} className="flex items-center gap-1">{shape[position]}<PositionBadge position={position} small /></span>
                  ))}
                </span>
              </motion.button>
            );
          })}
        </div>
        {/* On a phone the button and the clock stay at the foot of the screen, however long the page above them is. */}
        <div className="sticky bottom-0 z-20 -mx-3 flex flex-col gap-3 bg-surface-page-alt/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 sm:static sm:mx-0 sm:gap-5 sm:bg-transparent sm:p-0">
          <div className="mx-auto w-full max-w-xs">
            {ready ? (
              <ReadyWaiting onUnready={() => { setReady(false); onPick(picked, false); }} />
            ) : (
              <AuctionPrimaryButton onClick={() => { setReady(true); onPick(picked, true); }}>{t('auction2.ready')}</AuctionPrimaryButton>
            )}
          </div>
          <Clock endsAtMs={endsAtMs} serverOffsetMs={serverOffsetMs} totalMs={15_000} />
        </div>
      </div>
    </AuctionScreen>
  );
}

function PitchCard({ footballer, slot, delay, pending, fresh, price }: {
  footballer: Auction2Footballer | null;
  /** The slot's own position, shown while it is empty and under a player who does not play it. */
  slot: Auction2Position | null;
  delay: number;
  /** Signed, but still on his way from the auction block: the slot waits for him. */
  pending: boolean;
  /** He has just landed. */
  fresh: boolean;
  price?: string;
}) {
  const shown = pending ? null : footballer;
  const short = shown ? (shown.name.includes(' ') ? shown.name.slice(shown.name.lastIndexOf(' ') + 1) : shown.name) : '';
  const { t } = useLocale();
  const misplaced = Boolean(shown?.outOfPosition);
  const played = shown ? playedRating(shown) : null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -26, scale: 0.6 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, type: 'spring', stiffness: 320, damping: 22 }}
      className="flex w-[19%] max-w-20 flex-col items-center"
    >
      <div className="relative flex size-11 items-center justify-center" data-squad-slot={footballer?.id}>
        {shown ? (
          <motion.div
            key={shown.id}
            initial={fresh ? { scale: 1.45 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 14 }}
            className="relative"
          >
            <FootballerPhoto footballer={shown} size={44} className={misplaced ? 'ring-2 ring-[#FF6660]' : 'ring-2 ring-white/90'} />
            {played !== null && (
              <span className="absolute -bottom-1 -right-2"><RatingChip rating={played} size="sm" /></span>
            )}
            {misplaced && (
              <span
                className="absolute -right-2.5 -top-1.5 rounded-md bg-tictactoe px-1 text-xs leading-4 text-white shadow"
                style={poppins}
                title={t('auction2.outOfPosition', { slot: shown.slot ?? slot ?? '', position: shown.position ?? '' })}
              >
                −{shown.penalty ?? OUT_OF_POSITION_PENALTY}
              </span>
            )}
            <span className="absolute -left-1.5 -top-1"><VersionMark version={shown.version} /></span>
            {fresh && (
              <motion.span
                initial={{ opacity: 0.9, scale: 0.8 }}
                animate={{ opacity: 0, scale: 2.4 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-full border-4 border-brand-yellow"
              />
            )}
          </motion.div>
        ) : (
          <motion.div
            animate={pending ? { scale: [1, 1.18, 1], borderColor: ['rgba(255,255,255,0.4)', '#FFC800', 'rgba(255,255,255,0.4)'] } : { scale: 1 }}
            transition={pending ? { duration: 0.8, repeat: Infinity } : undefined}
            className="grid size-11 place-items-center rounded-full border-2 border-dashed border-line text-xs text-white/70"
            style={poppins}
          >
            {slot}
          </motion.div>
        )}
      </div>
      <span className="mt-1 w-full truncate pb-[0.25em] -mb-[0.25em] rounded bg-black/55 px-1 text-center text-xs text-white" style={poppins}>{short || '\u00a0'}</span>
      {misplaced && shown && (
        <span className="mt-0.5 rounded bg-[#FF6660]/90 px-1 text-xs leading-3 text-white" style={poppins}>
          <span className="sr-only">{t('auction2.outOfPosition', { slot: shown.slot ?? slot ?? '', position: shown.position ?? '' })}</span>
          <span aria-hidden="true">{shown.position} → {shown.slot ?? slot}</span>
        </span>
      )}
      {price !== undefined && <span className="h-3 text-xs tabular-nums text-white/70" style={poppins}>{shown ? price : ''}</span>}
    </motion.div>
  );
}

/** A seat's eleven laid out in its formation. Empty slots wait for the players still to be bought. */
export function SquadOnPitch({ seat, required, pendingId = null, freshId = null, priceOf, wide = false }: {
  /** A wider, squarer pitch, so the names have room. */
  wide?: boolean;
  seat: Auction2Seat;
  required: Record<PositionGroup, number>;
  pendingId?: string | null;
  freshId?: string | null;
  priceOf?: (footballer: Auction2Footballer) => string;
}) {
  let order = 0;
  return (
    <div className={`relative w-full overflow-hidden rounded-3xl bg-[#2A8334] shadow-inner ${wide ? 'aspect-[23/20]' : 'aspect-[4/5]'}`}>
      <div className="absolute inset-0" style={{ background: 'repeating-linear-gradient(180deg, rgba(255,255,255,0.05) 0 12.5%, transparent 12.5% 25%)' }} />
      <PitchLines />
      <div className="absolute inset-0 flex flex-col justify-around py-[4%]">
        {ROWS.map((position) => (
          <div key={position} className="flex items-start justify-around px-[2%]">
            {lineBySlot(seat, position, required[position]).map((footballer, at) => {
              return (
                <PitchCard
                  key={at}
                  footballer={footballer}
                  slot={slotNames(seat.formation, position, required[position])[at]}
                  delay={0.04 * order++}
                  pending={footballer !== null && footballer.id === pendingId}
                  fresh={footballer !== null && footballer.id === freshId}
                  price={priceOf ? (footballer ? priceOf(footballer) : '') : undefined}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

const TACTICS: { id: Auction2Tactic; icon: typeof Scale; title: 'auction2.tacticBalanced' | 'auction2.tacticCounter' | 'auction2.tacticAggressive'; body: 'auction2.tacticBalancedDesc' | 'auction2.tacticCounterDesc' | 'auction2.tacticAggressiveDesc' }[] = [
  { id: 'balanced', icon: Scale, title: 'auction2.tacticBalanced', body: 'auction2.tacticBalancedDesc' },
  { id: 'counter', icon: Shield, title: 'auction2.tacticCounter', body: 'auction2.tacticCounterDesc' },
  { id: 'aggressive', icon: Swords, title: 'auction2.tacticAggressive', body: 'auction2.tacticAggressiveDesc' },
];

/** A seat's tactic in words: one of the three, or his manager's style. */
export function tacticLabel(t: ReturnType<typeof useLocale>['t'], tactic: Auction2Tactic, manager?: Auction2Manager | null): string {
  if (tactic === 'manager') return manager ? styleName(manager.style) : t('auction2.coach');
  return t(tactic === 'balanced' ? 'auction2.tacticBalanced' : tactic === 'counter' ? 'auction2.tacticCounter' : 'auction2.tacticAggressive');
}

/** The three ways to play, as a radio group. */
export function TacticPicker({ value, disabled = false, manager = null, onPick }: {
  value: Auction2Tactic;
  disabled?: boolean;
  /** The manager the seat bought: his style is offered as a fourth way to play. */
  manager?: Auction2Manager | null;
  onPick: (tactic: Auction2Tactic) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-label={t('auction2.tacticsTitle')}>
      {manager && (
        <button
          type="button"
          role="radio"
          aria-checked={value === 'manager'}
          disabled={disabled}
          onClick={() => onPick('manager')}
          className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition-colors disabled:opacity-60 ${value === 'manager' ? 'border-white bg-raised' : 'border-line bg-black/30'}`}
        >
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${value === 'manager' ? 'bg-white text-black' : 'bg-line/50 text-white'}`}>
            <ClipboardList className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm text-white sm:text-base" style={poppins}>{styleName(manager.style)}</span>
            <span className="mt-1 block text-xs text-white/70 sm:text-xs" style={{ ...poppins, lineHeight: 1.35 }}>{manager.name} · {styleEffect(manager.style)}</span>
          </span>
          {value === 'manager' && <Check className="size-5 shrink-0 text-brand-yellow" aria-hidden="true" />}
        </button>
      )}
      {TACTICS.map((entry) => {
        const active = entry.id === value;
        const Icon = entry.icon;
        return (
          <button
            key={entry.id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onPick(entry.id)}
            className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition-colors disabled:opacity-60 ${active ? 'border-white bg-raised' : 'border-line bg-black/30'}`}
          >
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-white text-black' : 'bg-line/50 text-white'}`}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-white sm:text-base" style={poppins}>{t(entry.title)}</span>
              <span className="mt-1 block text-xs text-white/70 sm:text-xs" style={{ ...poppins, lineHeight: 1.35 }}>{t(entry.body)}</span>
            </span>
            {active && <Check className="size-5 shrink-0 text-brand-yellow" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

/** After the last lot: the finished eleven on the pitch, and how it will play. */
/** The lineup a manager starts from: what the server already holds for him, or the squad as it was bought. */
function startingLineup(seat: Auction2Seat | null, required: Record<PositionGroup, number>, held: { formation: string; order: string[] } | null | undefined): { formation: LineupFormation; order: Auction2Footballer[] } | null {
  if (!seat) return null;
  const squad = squadInOrder(seat, required);
  if (held && isLineupFormation(held.formation)) {
    const byId = new Map(squad.map((footballer) => [footballer.id, footballer]));
    const order = held.order.map((id) => byId.get(id)).filter((footballer): footballer is Auction2Footballer => Boolean(footballer));
    if (order.length === squad.length && new Set(order).size === squad.length && order.length === lineupSlots(held.formation).length) return { formation: held.formation, order };
  }
  const formation = isLineupFormation(seat.formation) ? seat.formation : null;
  // Only a full eleven can be moved around; a squad with a gap plays as the server lays it out.
  return formation && squad.length === lineupSlots(formation).length ? { formation, order: squad } : null;
}

export function Auction2TacticsScreen({ seat, rivals = [], required, endsAtMs, serverOffsetMs, onTactic, onLineup, initialLineup = null, initialTactic = 'balanced', initialReady = false }: {
  /** The shape and the player in each of its slots, sent on every change. */
  onLineup?: (formation: string, order: string[]) => void;
  initialLineup?: { formation: string; order: string[] } | null;
  /** What the server already holds for this manager, when the screen is reopened after a reconnect. */
  initialTactic?: Auction2Tactic;
  initialReady?: boolean;
  seat: Auction2Seat | null;
  /** The other managers: their squads are shown, their tactics are not. */
  rivals?: Auction2Seat[];
  required: Record<PositionGroup, number>;
  endsAtMs: number | null;
  serverOffsetMs: number;
  onTactic: (tactic: Auction2Tactic, ready: boolean) => void;
}) {
  const { t } = useLocale();
  const [tactic, setTactic] = useState<Auction2Tactic>(initialTactic);
  const [ready, setReady] = useState(initialReady);
  const [lineup, setLineup] = useState(() => (onLineup ? startingLineup(seat, required, initialLineup) : null));
  const strength = lineup ? lineupStrength(lineup.order, lineup.formation) : null;
  const line = (position: PositionGroup) => {
    if (strength) return strength[position];
    const ratings = (seat?.squad[position] ?? []).map(playedRating).filter((rating): rating is number => rating !== null);
    return ratings.length ? Math.round(ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) : null;
  };
  return (
    <AuctionScreen glow={SCREEN_GLOW.win} className="flex flex-col">
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-3 pb-8 pt-14 sm:px-6 sm:pt-8">
        <div className="text-center">
          <h1 className="text-xl text-white sm:text-2xl" style={poppins}>{t('auction2.tacticsTitle')}</h1>
          <p className="mt-1 text-xs text-white/70 sm:text-sm" style={poppins}>{t('auction2.tacticsHint')}</p>
        </div>
        {/* How much is riding on this choice, said the first time a manager makes it. */}
        <FirstHint id="tactic" show text={t('auction2.hintTactic')} className="mx-auto w-full max-w-xl" />
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-2">
            {lineup ? (
              <Auction2LineupEditor
                formation={lineup.formation}
                order={lineup.order}
                disabled={ready}
                onChange={(formation, order) => {
                  setLineup({ formation, order });
                  onLineup?.(formation, order.map((footballer) => footballer.id));
                }}
              />
            ) : seat && <SquadOnPitch seat={seat} required={required} />}
            <div className="flex justify-around rounded-2xl bg-black/30 px-2 py-2">
              {(['GK', 'DEF', 'MID', 'FWD'] as PositionGroup[]).map((position) => {
                const value = line(position);
                return (
                  <span key={position} className="flex items-center gap-1.5">
                    <PositionBadge position={position} small />
                    {value !== null && <RatingChip rating={value} size="sm" />}
                  </span>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <TacticPicker value={tactic} disabled={ready} manager={seat?.manager ?? null} onPick={(next) => { setTactic(next); onTactic(next, false); }} />
            {ready ? (
              <ReadyWaiting onUnready={() => { setReady(false); onTactic(tactic, false); }} />
            ) : (
              <AuctionPrimaryButton onClick={() => { setReady(true); onTactic(tactic, true); }}>{t('auction2.ready')}</AuctionPrimaryButton>
            )}
            <Clock endsAtMs={endsAtMs} serverOffsetMs={serverOffsetMs} totalMs={90_000} />
          </div>
        </div>
        {rivals.length > 0 && (
          <div className={`grid gap-3 sm:grid-cols-3 ${rivals.length > 3 ? 'lg:grid-cols-4' : ''}`}>
            {rivals.map((rival) => (
              <div key={rival.seatId} className="flex flex-col gap-2 rounded-3xl bg-black/30 p-3">
                <p className="flex items-center justify-between gap-2 px-1 text-sm text-white" style={poppins}>
                  <span className="truncate">{rival.displayName}</span>
                  <span className="shrink-0 text-xs text-white/70">{rival.formation ?? ''}</span>
                </p>
                <SquadOnPitch seat={rival} required={rival.required ?? required} />
              </div>
            ))}
          </div>
        )}
      </div>
    </AuctionScreen>
  );
}

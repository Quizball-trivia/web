'use client';

import { useState } from 'react';
import { ArrowLeftRight, Search } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { formatMoney } from '@/features/auction/data';
import { poppins } from '@/features/auction/constants/auction.constants';
import { PositionBadge, RatingChip } from './Auction2Bits';
import { fill, transferWindowCopy } from '../transferWindow.copy';
import type { Auction2Footballer, Auction2Seat, Auction2State, Auction2TransferOffer, Auction2TransferPlayer, PositionGroup } from '../types';

const LINES: readonly PositionGroup[] = ['GK', 'DEF', 'MID', 'FWD'];
type Pick = { in: Auction2TransferPlayer; out: Auction2Footballer | null } | 'none' | null;

/** What the server holds, as this screen shows it: a signing found in his spin and squad, nobody, or no pick yet. */
function heldPick(offer: Auction2TransferOffer | null, seat: Auction2Seat, held: { inId: string; outId: string } | null | undefined): Pick {
  if (held === null) return 'none';
  if (!held || !offer) return null;
  const incoming = offer.players.find((player) => player.id === held.inId);
  const out = LINES.flatMap((line) => seat.squad[line] ?? []).find((footballer) => footballer.id === held.outId);
  return incoming && out ? { in: incoming, out } : null;
}

/**
 * The January transfer window, shown in the team talk between the two rounds. The manager's scouts have spun one
 * club and season; he may sign one of its players in place of one of his own (a slot the newcomer plays), paid from
 * the money he kept back in the auction, or sign nobody. What he picks is sent at once and can be changed until the
 * window shuts; the server makes the signing when it does.
 */
export function Auction2TransferWindow({
  offer,
  selfSeat,
  onTransfer,
  held,
  refused = false,
}: {
  offer: Auction2TransferOffer | null;
  selfSeat: Auction2Seat;
  onTransfer: (choice: { inId: string; outId: string } | null) => void;
  /** His pick as the server holds it: absent = none yet, null = he signs nobody. The screen starts from it. */
  held?: { inId: string; outId: string } | null;
  /** The server has just refused his last pick (the parent remounts this window then, so it starts from `held`). */
  refused?: boolean;
}) {
  const { locale } = useLocale();
  const c = transferWindowCopy(locale);
  const [pick, setPick] = useState<Pick>(() => heldPick(offer, selfSeat, held));
  const money = selfSeat.budget;
  const ownIn = (lines: readonly PositionGroup[]) => LINES.filter((line) => lines.includes(line)).flatMap((line) => selfSeat.squad[line] ?? []);

  const choose = (incoming: Auction2TransferPlayer, out: Auction2Footballer) => {
    setPick({ in: incoming, out });
    onTransfer({ inId: incoming.id, outId: out.id });
  };
  const skip = () => {
    setPick('none');
    onTransfer(null);
  };

  return (
    <section className="flex flex-col gap-3 rounded-[20px] border-2 border-brand-yellow/60 bg-surface-page-alt/95 p-3 sm:p-4" aria-label={c.title}>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-yellow text-black" aria-hidden="true">
          <ArrowLeftRight className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base uppercase leading-tight text-white" style={{ ...poppins, fontWeight: 900 }}>{c.title}</h2>
          <p className="mt-0.5 text-xs leading-snug text-white/70" style={poppins}>{c.hint}</p>
        </div>
      </div>

      {refused && <p className="rounded-xl bg-brand-red/15 px-3 py-2 text-sm text-white" style={poppins} role="alert">{c.refused}</p>}

      {offer ? (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2">
          <span className="flex min-w-0 items-center gap-2 text-sm text-white" style={poppins}>
            <Search className="size-4 shrink-0 text-brand-yellow" aria-hidden="true" />
            <span className="truncate">{offer.club}</span>
            <span className="shrink-0 text-white/60">{offer.season}</span>
          </span>
          <span className="shrink-0 text-xs tabular-nums text-brand-yellow" style={poppins}>{fill(c.money, { amount: formatMoney(money) })}</span>
        </div>
      ) : (
        <p className="rounded-xl bg-white/5 px-3 py-2 text-center text-sm text-white/70" style={poppins}>{c.noOffer}</p>
      )}

      {offer && pick && pick !== 'none' && pick.out && (
        <div className="flex flex-col gap-2 rounded-xl border-2 border-brand-green/60 bg-brand-green/10 p-3" role="status">
          <p className="text-sm text-white" style={poppins}>{fill(c.picked, { in: pick.in.name, out: pick.out.name, fee: formatMoney(pick.in.fee) })}</p>
          <button type="button" onClick={() => setPick(null)} className="self-start rounded-lg bg-white/10 px-3 py-1.5 text-xs uppercase text-white transition hover:bg-white/15" style={poppins}>{c.change}</button>
        </div>
      )}
      {pick === 'none' && (
        <div className="flex flex-col gap-2 rounded-xl bg-white/5 p-3" role="status">
          <p className="text-sm text-white/80" style={poppins}>{c.skipped}</p>
          {offer && <button type="button" onClick={() => setPick(null)} className="self-start rounded-lg bg-white/10 px-3 py-1.5 text-xs uppercase text-white transition hover:bg-white/15" style={poppins}>{c.change}</button>}
        </div>
      )}

      {offer && pick && pick !== 'none' && !pick.out && (
        // Step two: who makes way. Only the men of a line the newcomer plays.
        <div className="flex flex-col gap-2">
          <p className="text-xs uppercase text-white/70" style={poppins}>{fill(c.pickOut, { name: pick.in.name })}</p>
          <ul className="flex flex-col gap-1.5">
            {ownIn(pick.in.lines).map((footballer) => (
              <li key={footballer.id}>
                <button
                  type="button"
                  onClick={() => choose(pick.in, footballer)}
                  className="flex min-h-11 w-full items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-left text-sm text-white transition hover:bg-white/10"
                  style={poppins}
                >
                  <PositionBadge position={footballer.positionGroup} small />
                  <span className="min-w-0 flex-1 truncate">{footballer.name}</span>
                  {typeof footballer.rating === 'number' && <RatingChip rating={footballer.rating} size="sm" />}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setPick(null)} className="self-start rounded-lg bg-white/10 px-3 py-1.5 text-xs uppercase text-white transition hover:bg-white/15" style={poppins}>{c.change}</button>
        </div>
      )}

      {offer && pick === null && (
        <div className="flex flex-col gap-2">
          <p className="text-xs uppercase text-white/70" style={poppins}>{c.pickPlayer}</p>
          <ul className="flex max-h-[44vh] flex-col gap-1.5 overflow-y-auto pr-1">
            {offer.players.map((player) => {
              const dear = player.fee > money;
              return (
                <li key={player.id}>
                  <button
                    type="button"
                    disabled={dear}
                    onClick={() => setPick({ in: player, out: null })}
                    aria-label={`${player.name}, ${player.rating}, ${dear ? c.tooDear : fill(c.signFor, { fee: formatMoney(player.fee) })}`}
                    className="flex min-h-12 w-full items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-left text-white transition hover:bg-white/10 disabled:opacity-50 disabled:hover:bg-white/5"
                    style={poppins}
                  >
                    <RatingChip rating={player.rating} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-sm">{player.name}</span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-1">
                        {player.lines.map((line) => <PositionBadge key={line} position={line} small />)}
                        <span className="ms-1 text-[11px] text-white/60">{fill(c.apps, { apps: player.apps, goals: player.goals })}</span>
                      </span>
                    </span>
                    <span className={`shrink-0 text-right text-xs tabular-nums ${dear ? 'text-brand-red' : 'text-brand-yellow'}`}>
                      {dear ? c.tooDear : formatMoney(player.fee)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={skip} className="min-h-11 rounded-xl border-2 border-white/15 px-3 text-sm uppercase text-white transition hover:bg-white/10" style={poppins}>{c.skip}</button>
        </div>
      )}

      <p className="text-[11px] leading-snug text-white/55" style={poppins}>{c.rule}</p>
    </section>
  );
}

/** The window's deals, once it has closed: who came and who went, for every manager. */
export function Auction2TransferNews({ state }: { state: Auction2State }) {
  const { locale } = useLocale();
  const c = transferWindowCopy(locale);
  const deals = state.transferWindow?.deals;
  if (!deals) return null;
  const nameOf = (seatId: string) => state.seats.find((seat) => seat.seatId === seatId)?.displayName ?? '';
  return (
    <section className="rounded-[20px] border-2 border-white/10 bg-surface-page-alt/95 p-3" aria-label={c.news}>
      <h3 className="mb-2 flex items-center gap-2 text-sm uppercase text-white" style={{ ...poppins, fontWeight: 900 }}>
        <ArrowLeftRight className="size-4 text-brand-yellow" aria-hidden="true" />
        {c.news}
      </h3>
      {deals.length === 0 ? (
        <p className="text-xs text-white/70" style={poppins}>{c.noDeals}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {deals.map((deal) => (
            <li key={deal.seatId} className="flex flex-col rounded-xl bg-white/5 px-3 py-2" style={poppins}>
              <span className="text-xs text-white/60">{nameOf(deal.seatId)} · {deal.club} {deal.season}</span>
              <span className="text-sm text-white">{fill(c.dealLine, { in: deal.in.name, out: deal.out.name, fee: formatMoney(deal.fee) })}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

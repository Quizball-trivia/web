import type { BoardCopy } from "../board.copy";
import { l10n, type PackIndex } from "../board.rules";
import { poppins } from "../board.style";
import { LeagueMark } from "./LeagueMark";

/** One footballer you can sign: points, name and club, price (struck full price when cheaper), clause tag, and a tag when it completes a set. */
export function PlayerOffer({ idx, copy, locale, playerId, price, fullPrice, afford, anyLeague, clauseFrom, setBonus, clauseNote, after, onSign }: {
  idx: PackIndex; copy: BoardCopy; locale: string; playerId: string; price: number; fullPrice: number; afford: boolean; anyLeague: boolean; clauseFrom?: string;
  /** This signing completes a league set worth that many extra points. */
  setBonus?: number;
  /** A release clause: what the seller loses and gets. */
  clauseNote?: string;
  /** Your points after this signing. */
  after?: number; onSign: () => void;
}) {
  const player = idx.players.get(playerId)!;
  return (
    <button type="button" disabled={!afford} aria-label={`${copy.sign} ${player.name} · ${copy.money(price)}`} onClick={onSign}
      className="flex w-full items-center gap-3 rounded-xl bg-white/10 p-3 text-left transition hover:bg-white/5 disabled:opacity-40">
      {anyLeague && <LeagueMark league={player.league} short={idx.leagues.get(player.league)!.short} className="size-9 shrink-0 p-0.5" />}
      <span className="flex size-10 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-blue text-white">
        <span className="text-base font-black leading-none" style={poppins}>{player.points}</span>
        <span className="text-[8px] font-black uppercase leading-none">{copy.ptsShort}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-black leading-tight">{player.name}</span>
        <span className="block text-xs text-white/60">{player.club}{anyLeague ? ` · ${l10n(idx.leagues.get(player.league)!.name, locale)}` : ""}</span>
        {clauseFrom !== undefined && <span className="mt-0.5 inline-block rounded-full bg-brand-yellow px-1.5 py-px text-[10px] font-black uppercase text-black">{copy.clauseTag(clauseFrom)}</span>}
        {clauseNote && <span className="mt-0.5 block text-[10px] text-white/60">{clauseNote}</span>}
        {setBonus ? <span className="ml-1 mt-0.5 inline-block rounded-full bg-brand-green px-1.5 py-px text-[10px] font-black uppercase text-black">{copy.setTag} +{setBonus}</span> : null}
      </span>
      <span className="text-right">
        {price < fullPrice && <span className="block text-[10px] text-white/45 line-through">{copy.money(fullPrice)}</span>}
        <span className="block text-sm font-black text-brand-yellow" style={poppins}>{copy.money(price)}</span>
        {afford && after !== undefined && <span className="block text-[10px] font-bold text-white/60">{copy.afterSigning(after)}</span>}
        {afford ? <span className="mt-0.5 inline-block rounded-md bg-brand-green px-1.5 py-px text-[10px] font-black uppercase text-black">{copy.signCue}</span>
          : <span className="block text-[10px] text-brand-red-light">{copy.cantAfford}</span>}
      </span>
    </button>
  );
}

import { Coins } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import { BOARD, l10n, setsOf, type BoardState, type PackIndex } from "../board.rules";
import { poppins, secondaryButton } from "../board.style";
import { LeagueMark } from "./LeagueMark";
import { PlayerOffer } from "./PlayerOffer";

type BuyPhase = Extract<BoardState["phase"], { k: "buy" }>;

/** A league square (or the transfer window, or the new-season window): up to three footballers to sign, or pass. */
export function BuyPanel({ state, idx, mySeat, copy, locale, phase, onBuy }: { state: BoardState; idx: PackIndex; mySeat: number; copy: BoardCopy; locale: string; phase: BuyPhase; onBuy: (playerId: string | null) => void }) {
  const me = state.seats[mySeat];
  const c = state.config;
  const sq = BOARD[phase.square];
  const league = idx.leagues.get(sq.league ?? "")!;
  const anyLeague = phase.note === "market" || phase.note === "season";
  // Image rights paid on landing here this turn (the rent events since the last roll).
  const lastRoll = state.events.findLastIndex((e) => e.k === "roll");
  const rents = state.events.slice(lastRoll + 1).filter((e): e is Extract<typeof e, { k: "rent" }> => e.k === "rent" && e.seat === mySeat);
  const rentPaid = rents.reduce((sum, e) => sum + e.money, 0);
  const rentTo = rents.map((e) => (rents.length > 1 ? `${state.seats[e.to].name} ${copy.money(e.money)}` : state.seats[e.to].name)).join(" · ");
  // A release clause can break the seller's set: they lose its bonus too.
  const sellerLoss = (playerId: string, from: number) => {
    const p = idx.players.get(playerId)!;
    const breaks = setsOf(state, idx, from).includes(p.league) && state.seats[from].owned.filter((id) => idx.players.get(id)!.league === p.league).length === c.setSize;
    return p.points + (breaks ? c.setBonus : 0);
  };
  const completesSet = (playerId: string) => {
    const l = idx.players.get(playerId)!.league;
    if (!c.leagueSets || l === "LEG") return false;
    return me.owned.filter((id) => idx.players.get(id)!.league === l).length === c.setSize - 1;
  };
  const title = phase.note === "market" ? copy.marketTitle : phase.note === "season" ? copy.seasonTitle : copy.buyTitle(sq.kind === "legend" ? copy.squares.legend : l10n(league.name, locale));
  return (
    <div className="rounded-2xl bg-surface-page-alt p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-black uppercase" style={poppins}>{sq.league && !anyLeague && <LeagueMark league={sq.league} short={league?.short ?? ""} className="size-7 shrink-0 p-0.5" />}{title}</p>
        {phase.note !== "list" && <span className="shrink-0 rounded-full bg-brand-yellow px-2 py-0.5 text-[10px] font-black uppercase text-black">{phase.note === "market" ? copy.marketNote : phase.note === "season" ? copy.seasonNote : copy.scoutedNote}</span>}
      </div>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-white/60"><Coins className="size-3.5" />{copy.money(me.money)} · {copy.points(me.points)}</p>
      {rentPaid > 0 && <p className="mt-1 text-xs font-bold text-brand-red-light">{copy.rentPaid(rentPaid, rentTo)}</p>}
      <ul className="mt-3 grid gap-2">
        {phase.offers.map((o) => (
          <li key={o.playerId}>
            <PlayerOffer idx={idx} copy={copy} locale={locale} playerId={o.playerId} price={o.price} fullPrice={Math.round(idx.players.get(o.playerId)!.points * c.pricePerPoint)}
              afford={me.money >= o.price} anyLeague={anyLeague} clauseFrom={o.from !== undefined ? state.seats[o.from].name : undefined}
              setBonus={completesSet(o.playerId) ? c.setBonus : undefined}
              clauseNote={o.from !== undefined ? copy.clauseEffect(sellerLoss(o.playerId, o.from), Math.round(idx.players.get(o.playerId)!.points * c.pricePerPoint)) : undefined}
              after={me.points + idx.players.get(o.playerId)!.points + (completesSet(o.playerId) ? c.setBonus : 0)} onSign={() => onBuy(o.playerId)} />
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => onBuy(null)} className={cn(secondaryButton, "mt-2 w-full")}>{copy.pass}</button>
    </div>
  );
}

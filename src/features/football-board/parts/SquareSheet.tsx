"use client";

import { motion } from "motion/react";
import type { BoardCopy } from "../board.copy";
import { BOARD, setsOf, type BoardState, type PackIndex } from "../board.rules";
import { poppins } from "../board.style";
import { squareInfo } from "../board.text";
import { LeagueMark } from "./LeagueMark";

/** Tapping a square explains it under these rules, with footballers left and who owns some there. */
export function SquareSheet({ square, state, idx, copy, locale, onClose }: { square: number; state: BoardState; idx: PackIndex; copy: BoardCopy; locale: string; onClose: () => void }) {
  const info = squareInfo(square, idx, copy, locale, state.config);
  const league = BOARD[square].league;
  const owners = league ? state.seats.map((seat, i) => {
    const n = seat.owned.filter((id) => idx.players.get(id)!.league === league).length;
    return n ? `${seat.name} ×${n}${setsOf(state, idx, i).includes(league) ? ` (${copy.setTag})` : ""}` : null;
  }).filter(Boolean).join(", ") : "";
  return (
    <motion.button type="button" onClick={onClose} aria-label={copy.close} className="absolute inset-0 z-40 flex items-center justify-center p-3"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.span initial={{ scale: 0.9, y: 8 }} animate={{ scale: 1, y: 0 }} className="flex max-w-[16rem] flex-col items-center rounded-2xl bg-brand-blue px-4 pb-4 pt-3 text-center lg:max-w-xs">
        {info.art ? <img src={info.art} alt="" className="size-16 object-contain lg:size-24" /> : <LeagueMark league={BOARD[square].league!} short={info.short ?? ""} className="mt-1 size-16 lg:size-20" />}
        <span className="mt-2 text-base font-black uppercase leading-tight lg:text-lg" style={poppins}>{info.label}</span>
        <span className="mt-1 text-xs font-semibold leading-snug text-white/90 lg:text-sm">{info.help}</span>
        {league && <span className="mt-2 text-xs font-black text-brand-yellow">{copy.squareLeft(state.stock[league]?.length ?? 0)}</span>}
        {owners && <span className="mt-0.5 text-xs font-bold text-white">{copy.squareOwners(owners)}</span>}
        <span className="mt-3 rounded-full bg-surface-page px-3 py-1 text-[11px] font-black uppercase text-brand-yellow" style={poppins}>{copy.close}</span>
      </motion.span>
    </motion.button>
  );
}

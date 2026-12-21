"use client";

import { motion } from "motion/react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: one group found (yellow band), two of the next picked. */
export const SNAPSHOT_AT = 7;

const TILES: [string, string][] = [
  ["Tomás", "Okafor"], ["Iker", "Marín"], ["Bruno", "Haddad"], ["Nico", "Vidal"],
  ["Dante", "Kowal"], ["Lucas", "Sørby"], ["Mateo", "Ibarra"], ["Julián", "Tavane"],
  ["Santi", "Drago"], ["Álvaro", "Morrow"], ["Emi", "Ulkari"], ["Fede", "Esteve"],
  ["Gael", "Romandi"], ["Hugo", "Fenwick"], ["Ignacio", "Quillon"], ["Joaquín", "Petrescu"],
];
const GROUP = [1, 6, 11, 12];
const NEXT = [3, 8];

/** Football Connections' solo board: Poppins name tiles (white when picked), found groups fold into a band. */
export function Connections() {
  const s = useLoop(10, 520);
  const solved = s >= 5;
  const picked = solved ? NEXT.slice(0, Math.max(0, s - 5)) : GROUP.slice(0, Math.min(4, s));
  const tiles = TILES.map((_, i) => i).filter((i) => !(solved && GROUP.includes(i)));
  return (
    <div className="flex h-full flex-col gap-[5px] px-3 pt-2.5">
      <header className="flex h-[18px] items-center gap-2">
        <span className="flex size-[18px] items-center justify-center rounded-full bg-white/10"><X className="size-2.5 text-white" /></span>
        <span className="flex-1 text-[10px] font-black uppercase tracking-tight text-white">Football <span className="text-brand-green-light">Connections</span></span>
        <Presence>
          {s === 5 || s === 6 ? (
            <motion.span key="ok" initial={{ y: -4, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className="mr-9 rounded-full bg-brand-green px-2 py-px text-[8px] font-black uppercase tracking-wide text-black">Connected!</motion.span>
          ) : null}
        </Presence>
      </header>
      <div className="grid grid-cols-4 gap-[5px]">
        <Presence initial={false}>
          {solved && (
            <motion.div key="band" layout initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="col-span-4 flex h-[36px] flex-col items-center justify-center rounded-[11px] bg-brand-yellow text-center text-black">
              <span className="text-[10.5px] font-black uppercase leading-tight tracking-wide">Played in Valdora</span>
              <span className="text-[8px] font-semibold leading-tight opacity-80">{GROUP.map((i) => `${TILES[i][0]} ${TILES[i][1]}`).join(" · ")}</span>
            </motion.div>
          )}
        </Presence>
        {tiles.map((i) => {
          const on = picked.includes(i);
          return (
            <motion.div key={i} layout transition={{ type: "spring", stiffness: 500, damping: 38 }}
              className={cn("flex h-[36px] min-w-0 flex-col items-center justify-center rounded-[11px] px-0.5 text-center leading-tight", on ? "bg-white text-black" : "bg-white/[0.09] text-white")}>
              <span className="text-[7.5px] font-semibold opacity-70">{TILES[i][0]}</span>
              <span className="max-w-full truncate text-[10px] font-black uppercase">{TILES[i][1]}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

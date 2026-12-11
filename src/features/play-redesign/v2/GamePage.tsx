"use client";

import { ChevronLeft, Star, Wifi } from "lucide-react";

import { cn } from "@/lib/utils";
import { ArtPanel } from "./ArtPanel";
import { HowItPlays } from "./GamePreview";
import { KIND_LABEL, type ProtoGame } from "../fixtures";
import { KIND_COLOR, useFavs } from "../InkFinder";
import { GameDetailBody, poppins } from "../parts";

export function GamePage({ game, onBack, onTable }: { game: ProtoGame; onBack: () => void; onTable: () => void }) {
  const { favs, toggle } = useFavs();
  const fav = favs.includes(game.slug);
  const color = KIND_COLOR[game.kind];
  return (
    <div className="mx-auto max-w-4xl px-4 pt-2 md:px-6 lg:pt-6">
      <button type="button" onClick={onBack} className="inline-flex h-8 items-center gap-1 rounded-full bg-white/[0.07] pl-1.5 pr-3 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/80 hover:bg-white/[0.12]">
        <ChevronLeft className="size-4" />All games
      </button>

      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:items-center md:gap-6">
      <div className="flex min-w-0 items-center gap-4 md:gap-5">
        <ArtPanel slug={game.slug} className="size-24 shrink-0 rounded-[20px] md:size-32 lg:size-36" artClassName="size-[80%]" sizes="160px" />
        <div className="min-w-0 flex-1">
          <span className="font-poppins text-[10px] font-black uppercase tracking-[0.16em] md:text-[11px]" style={{ color }}>{KIND_LABEL[game.kind]}</span>
          <h1 className="mt-0.5 text-[24px] uppercase leading-[1.02] text-white md:text-4xl lg:text-[44px]" style={poppins}>{game.title}</h1>
          <p className="mt-1.5 font-poppins text-[12px] leading-snug text-white/60 md:text-sm">{game.description}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 items-center gap-1 rounded-full bg-white/[0.07] px-2.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/70">
              <Wifi className="size-3 text-brand-green-light" />{game.online.toLocaleString()} playing
            </span>
            <button type="button" onClick={() => toggle(game.slug)} aria-pressed={fav}
              className={cn("inline-flex h-7 items-center gap-1 rounded-full px-2.5 font-poppins text-[10px] font-bold uppercase tracking-wide transition-colors", fav ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/70 hover:bg-white/[0.12]")}>
              <Star className={cn("size-3.5", fav && "fill-current")} />{fav ? "Favourite" : "Add to favourites"}
            </button>
          </div>
        </div>
      </div>
      <HowItPlays game={game} />
      </div>

      <div className="mt-5" onClickCapture={(e) => { if ((e.target as HTMLElement).closest("[data-full-table]")) onTable(); }}>
        <GameDetailBody game={game} />
      </div>
    </div>
  );
}

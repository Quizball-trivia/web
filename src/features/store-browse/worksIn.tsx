"use client";

/**
 * "Works in": where each slot shows and what each game makes of it (docs/season3/SHARED-LOCKER-PER-GAME.md §3–§4).
 * Lines are prototype English; the final per-game copy comes with each game's build. Each line has a tiny scene of
 * that game's own device (flights, silks, a pennant, a paddle…) drawn from the item, all static SVG/img.
 */

import { memo, useId, useMemo } from "react";

import { Pennant, SilksDef, SkinnedDart, TifoPatch } from "@/features/locker-games/art";
import { ballSrc, celebrationSignature, tifoSignature } from "@/features/locker-games/items";
import { YOU } from "@/features/locker-games/fixtures";
import type { FlairCopy } from "@/features/flair/copy/en";
import type { BrowseItem, SlotId } from "./catalog";

type Device =
  | "match-ball" | "flights" | "net" | "centre-spot" | "slider" | "feet"
  | "stand" | "stunt" | "walk-on" | "silks" | "paddle" | "pennant" | "banner"
  | "mark" | "surface";

export interface WorksLine {
  /** flair copy `games` key, or an English name for games it doesn't list. */
  game: string;
  art: string;
  how: string;
  device: Device;
}

const ART = (slug: string) => `/assets/play-redesign/art/${slug}.webp`;

const LINES: Partial<Record<SlotId, WorksLine[]>> = {
  balls: [
    { game: "zone_match", art: ART("quiz-match"), how: "Every match ball in your view", device: "match-ball" },
    { game: "darts501", art: ART("football-darts-501"), how: "Printed on your dart flights", device: "flights" },
    { game: "football_race", art: ART("football-horserace"), how: "Your flag knocks it into the net at the finish", device: "net" },
    { game: "draft", art: ART("football-draft"), how: "On your centre spot through the season", device: "centre-spot" },
    { game: "Football Chess", art: ART("football-chess"), how: "The match ball, in your view", device: "match-ball" },
    { game: "Stat Sniper", art: ART("closest-wins"), how: "Rolls along the slider to your guess", device: "slider" },
    { game: "VS · lobby", art: ART("tenable"), how: "At your feet on your seat card", device: "feet" },
  ],
  entrances: [
    { game: "zone_match", art: ART("quiz-match"), how: "Goes up on your half of the stadium", device: "stand" },
    { game: "tenable", art: ART("tenable"), how: "Card stunt on the empty rows of a list you open", device: "stunt" },
    { game: "darts501", art: ART("football-darts-501"), how: "Walk-on: your scoreboard row in your colours", device: "walk-on" },
    { game: "football_race", art: ART("football-horserace"), how: "Becomes your racing silks", device: "silks" },
    { game: "auction", art: ART("auction"), how: "Printed on your bidder's paddle", device: "paddle" },
    { game: "football_grid", art: ART("mini-football-grid"), how: "Your captain's pennant in the corner", device: "pennant" },
    { game: "VS · lobby", art: ART("tenable"), how: "A banner behind your card", device: "banner" },
  ],
  celebrations: [
    { game: "zone_match", art: ART("quiz-match"), how: "Your scorer does it in the goal beat", device: "mark" },
    { game: "tenable", art: ART("tenable"), how: "On your list-end tile when you find #10", device: "mark" },
    { game: "darts501", art: ART("football-darts-501"), how: "Game shot: on the oche after a checkout", device: "mark" },
    { game: "football_grid", art: ART("mini-football-grid"), how: "Your mark stamped on the winning line", device: "mark" },
    { game: "auction", art: ART("auction"), how: "The gavel falls in your move's rhythm", device: "mark" },
    { game: "football_race", art: ART("football-horserace"), how: "A lap of honour on the results", device: "mark" },
    { game: "Every online game", art: ART("pistas"), how: "The winner's card on the result", device: "mark" },
  ],
  cardAnimations: [
    { game: "Profile", art: ART("missing-xi"), how: "Your profile card, for every visitor", device: "surface" },
    { game: "Search · lobby", art: ART("tenable"), how: "Plays while you wait; never inside a game", device: "surface" },
  ],
  frames: [
    { game: "Profile · VS · results", art: ART("quiz-match"), how: "Around your card wherever it shows", device: "surface" },
    { game: "Leaderboards", art: ART("tenable"), how: "A ring around your avatar in rows", device: "surface" },
  ],
  titles: [
    { game: "Seat cards · standings", art: ART("tenable"), how: "One line under your name", device: "surface" },
    { game: "Profile", art: ART("missing-xi"), how: "Under your name on your card", device: "surface" },
  ],
  kit: [{ game: "Every game", art: ART("quiz-match"), how: "Your figure on every card, in every game", device: "surface" }],
  helplines: [{ game: "zone_match", art: ART("quiz-match"), how: "Picked before a match, up to 3; used up when played", device: "surface" }],
};

/** Games where a slot has no honest place (PER-GAME rule 3: "not used", nothing stands in). */
const NOT_USED: Partial<Record<SlotId, string[]>> = {
  balls: ["tenable", "football_grid", "auction", "codenames", "conexiones", "name_chain", "pistas", "ultimo", "buscaminas", "dato_falso", "aproximado"],
  entrances: ["minuto", "pistas", "ultimo", "dato_falso", "Football Chess"],
};

export const worksLines = (slot: SlotId) => LINES[slot] ?? [];
export const notUsedIn = (slot: SlotId) => NOT_USED[slot] ?? [];
export const gameName = (flair: FlairCopy, key: string) => (flair.games as Record<string, string>)[key] ?? key;

/** One game's device, drawn from the item (56×40). */
export const GameMini = memo(function GameMini({ line, item }: { line: WorksLine; item: BrowseItem }) {
  const pid = useId().replace(/:/g, "");
  const sig = useMemo(() => (item.art.kind === "tifo" ? tifoSignature(item.art.id, YOU.colors) : null), [item.art]);
  const ball = item.art.kind === "ball" ? item.art.id : null;
  const mark = item.art.kind === "celebration" ? celebrationSignature(item.art.id) : null;
  const d = line.device;
  return (
    <span className="relative block h-10 w-14 shrink-0 overflow-hidden rounded-[8px] bg-surface-card-deeper ring-1 ring-white/10" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- small static game art */}
      <img src={line.art} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover opacity-45" />
      <span className="absolute inset-0 flex items-center justify-center">
        {ball && d === "match-ball" && (
          <span className="flex h-full w-full items-end justify-center bg-[linear-gradient(180deg,transparent_40%,rgba(30,120,60,0.85)_40%)] pb-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ballSrc(ball)} alt="" className="size-5" />
          </span>
        )}
        {ball && d === "flights" && <SkinnedDart ball={ball} size={30} />}
        {ball && d === "net" && (
          <span className="relative flex h-7 w-11 items-center justify-center rounded-t-[3px] border-2 border-b-0 border-white/90 bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.25)_0_1px,transparent_1px_5px),repeating-linear-gradient(-45deg,rgba(255,255,255,0.25)_0_1px,transparent_1px_5px)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ballSrc(ball)} alt="" className="size-4" />
          </span>
        )}
        {ball && d === "centre-spot" && (
          <span className="flex size-8 items-center justify-center rounded-full border-2 border-white/80 bg-[#1f7a3c]/80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ballSrc(ball)} alt="" className="size-4" />
          </span>
        )}
        {ball && d === "slider" && (
          <span className="relative h-1.5 w-11 rounded-full bg-white/50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ballSrc(ball)} alt="" className="absolute -top-[7px] left-[60%] size-5" />
          </span>
        )}
        {ball && d === "feet" && (
          <span className="flex h-8 w-6 flex-col items-center justify-end rounded-[4px] bg-white/15 pb-0.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ballSrc(ball)} alt="" className="size-3.5" />
          </span>
        )}
        {sig && d === "stand" && <TifoPatch sig={sig} cols={44} rows={13} className="h-full w-full" />}
        {sig && d === "stunt" && <TifoPatch sig={sig} cols={10} rows={10} className="h-9 w-7 rounded-[2px]" />}
        {sig && d === "walk-on" && <TifoPatch sig={sig} cols={30} rows={4} gap={false} className="h-3 w-12 rounded-[2px]" />}
        {sig && d === "silks" && (
          <svg viewBox="0 0 24 24" className="size-8">
            <defs>
              <SilksDef id={`${pid}s`} sig={sig} />
            </defs>
            <circle cx="12" cy="12" r="10" fill={`url(#${pid}s)`} stroke="#0B0F18" strokeWidth="1.2" />
          </svg>
        )}
        {sig && d === "paddle" && (
          <span className="relative flex flex-col items-center">
            <span className="size-6 overflow-hidden rounded-full ring-2 ring-white/80">
              <TifoPatch sig={sig} cols={sig.sprite ? 22 : 10} rows={sig.sprite ? 13 : 8} gap={false} className="size-full" />
            </span>
            <span className="h-2.5 w-1 rounded-b bg-[#8a5a2b]" />
          </span>
        )}
        {sig && d === "pennant" && <Pennant sig={sig} size={26} />}
        {sig && d === "banner" && (
          <span className="relative flex h-8 w-10 items-end justify-center">
            <TifoPatch sig={sig} cols={22} rows={13} gap={false} className="absolute inset-x-0 top-0 h-5 w-10 rounded-[2px] opacity-90" />
            <span className="relative h-5 w-3.5 rounded-t-full bg-white/80" />
          </span>
        )}
        {mark && (
          <span className="flex size-6 items-center justify-center rounded-full shadow-[0_0_0_2px_rgba(0,0,0,0.45)]" style={{ background: mark.accent }}>
            <mark.icon className="size-3.5 text-black" strokeWidth={3} />
          </span>
        )}
      </span>
    </span>
  );
});

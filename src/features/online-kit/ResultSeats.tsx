"use client";

import type { ReactNode } from "react";
import { CardRig } from "@/features/card-animations/CardFigure";
import { PORTRAIT_POSE } from "@/features/card-animations/moves";
import type { Flair } from "@/features/flair/api";
import { SeatFlairTitle } from "@/features/flair/SeatFlair";
import type { AvatarCustomization } from "@/types/game";
import { SeatFriendButton } from "./SeatFriendButton";
import { cn } from "@/lib/utils";

interface Player {
  name: string;
  avatar?: AvatarCustomization | null;
  flair?: Flair | null;
  /** The account to offer "Add friend" for (seatFriendId); shown under the rival only. */
  friendId?: string | null;
}

type Outcome = "win" | "loss" | "draw" | "cancelled";

/** Presentation only. The game owns the verdict (including forfeits), score units, review and ranked settlement. */
export function ResultSeats({ seats, me, rival, youLabel, outcome, scores, heading, emotes, children }: {
  seats: readonly Player[];
  me: number;
  rival: number;
  youLabel: string;
  outcome?: Outcome;
  scores?: readonly [ReactNode, ReactNode];
  heading?: string;
  /** Over each player's head: what he says. */
  emotes?: (side: "me" | "rival") => ReactNode;
  children?: ReactNode;
}) {
  const winner = outcome === "win" ? me : outcome === "loss" ? rival : null;
  const player = (index: number) => {
    const seat = seats[index];
    if (!seat) return <div />;
    const won = winner === index;
    const figure = (
      <div className={cn("flex min-w-0 flex-col items-center", winner !== null && !won && "scale-95 opacity-70 grayscale-[45%]")}>
        <div className="relative mt-4 w-full max-w-36">
          {won && (
            <>
              <div aria-hidden className="absolute inset-0 rounded-full bg-brand-yellow/15 blur-xl" />
              <svg aria-hidden viewBox="0 0 48 32" className="absolute left-1/2 top-[3%] z-10 w-[30%] -translate-x-1/2 fill-brand-yellow drop-shadow-[0_0_9px_#ffe50080]">
                <path d="M4 26 2 7 14 16 24 3 34 16 46 7 44 26Z" />
                <rect x="4" y="27.5" width="40" height="3.5" rx="1.75" />
              </svg>
            </>
          )}
          <CardRig customization={seat.avatar ?? {}} ballId={seat.flair?.ball ?? null} frame={PORTRAIT_POSE} className={cn("w-full", index === rival && "-scale-x-100")} />
        </div>
        <span dir="auto" className="w-full truncate text-center text-sm font-black uppercase">{index === me ? youLabel : seat.name}</span>
        <SeatFlairTitle flair={seat.flair} className="mt-1 justify-center rounded-full bg-black/55 px-2 py-[3px]" />
      </div>
    );
    if (!seats[rival]?.friendId && !emotes) return figure;
    // Outside the figure, so a beaten player's dimming never greys them; both columns stay level at the top.
    return (
      <div className="relative min-w-0 self-start">
        {emotes && <div className={cn("pointer-events-none absolute inset-x-0 top-4 z-30", won ? "[--say-x:68%] [--say-y:-2px]" : "[--say-x:68%] [--say-y:6px]")}>{emotes(index === me ? "me" : "rival")}</div>}
        {figure}
        {index === rival && <SeatFriendButton friendId={seat.friendId} name={seat.name} className="mt-2" />}
      </div>
    );
  };
  return (
    <div className="@container mx-auto w-full max-w-2xl text-center font-poppins text-white" data-duel-result-seats>
      {heading && <h2 className={cn("break-words text-3xl font-black uppercase", outcome === "win" ? "text-brand-green" : outcome === "loss" ? "text-brand-red" : "text-brand-yellow")}>{heading}</h2>}
      <div className="grid grid-cols-2 items-center gap-x-3 @md:grid-cols-[1fr_auto_1fr]">
        {player(me)}
        {scores && (
          <div className="scoreline col-span-2 row-start-1 mx-auto mt-3 flex max-w-full flex-wrap items-center justify-center gap-1 rounded-[20px] bg-brand-blue px-5 py-2 text-2xl font-bold tabular-nums @md:col-span-1 @md:col-start-2 @md:text-3xl">
            {scores[0]}<span>:</span>{scores[1]}
          </div>
        )}
        {player(rival)}
      </div>
      {children}
    </div>
  );
}

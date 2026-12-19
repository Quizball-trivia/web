"use client";

import { useState } from "react";
import { BOARD } from "../board.rules";
import { BoardCell } from "./BoardCell";
import { BoardCenter } from "./BoardCenter";
import { Tokens } from "./Tokens";
import type { RingProps } from "./types";

/** The whole board: 20 squares round a 6×6 grid, the middle, and the seat tokens on top. */
export function BoardRing(props: RingProps) {
  const { state, avatars, mySeat, fx } = props;
  const turnPos = state.seats[state.turn]?.pos;
  const [info, setInfo] = useState<number | null>(null);
  return (
    <section aria-label="board" className="relative aspect-square w-full rounded-2xl bg-brand-blue p-1 lg:p-1.5">
      {/* The tokens, the arrows and the walk are placed from the left: the squares must not mirror in Arabic. */}
      <div dir="ltr" className="relative grid size-full grid-cols-6 grid-rows-6 gap-0.5">
        {BOARD.map((_, square) => <BoardCell key={square} square={square} {...props} occupied={props.shown.seats.some((s) => !s.left && s.pos === square)} active={square === turnPos && state.phase.k !== "over" && !props.held} onInfo={(sq) => setInfo(info === sq ? null : sq)} />)}
        <BoardCenter {...props} info={info} onInfo={setInfo} />
        <Tokens state={state} mySeat={mySeat} avatars={avatars} walk={fx?.walk ?? null} />
      </div>
    </section>
  );
}

"use client";

/** The Daily Grid on Tic Tac Toe's goal wall: you alone in front of the nine squares, which stay hidden until you kick off. */

import { useMemo } from "react";
import { GridWallStage, type GridWallStageProps } from "@/features/football-grid/stage/GridWallStage";
import type { StageSeat } from "@/features/stage/MatchStage";
import { useMyLoadout } from "@/features/stage/myLoadout";
import type { FootballGridState } from "@/lib/realtime/socket.types";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";

const NO_LOOK: AvatarCustomization = {};

export function DailyGridStage(props: Omit<GridWallStageProps, "seats" | "theme" | "solo" | "tense">) {
  const user = useAuthStore((s) => s.user);
  const mine = useMyLoadout((user?.avatar_customization as AvatarCustomization | null | undefined) ?? NO_LOOK);
  const seats = useMemo<StageSeat[]>(
    () => [{ name: "", look: mine.look, items: { celebration: mine.celebration, ball: mine.ball, tifo: mine.tifo } }],
    [mine.look, mine.celebration, mine.ball, mine.tifo],
  );
  return (
    <div className="fixed inset-0 z-40 text-white" data-solo-stage>
      <GridWallStage {...props} solo tense={false} seats={seats} theme={mine.theme} itemsReady={mine.ready} />
    </div>
  );
}

const NOBODY = (userId: string, seat: 1 | 2): FootballGridState["players"][number] => ({ userId, seat, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 0 });

/** The run before its kick-off: the server has not sent the squares yet. */
export function hiddenState(day: string, userId: string): FootballGridState {
  return {
    matchId: `daily:${day}`, status: "active", phase: "countdown",
    board: { rows: [], columns: [] } as unknown as FootballGridState["board"],
    players: [NOBODY(userId, 1), NOBODY("daily-none", 2)], openerUserId: userId, currentPlayerUserId: null, winnerUserId: null, turnNumber: 0, stateVersion: 0, claims: [],
    phaseDeadlineAt: null, turnDeadlineAt: null, turnRemainingMs: null, pausedAt: null, reconnectDeadlineAt: null, completionReason: null,
  };
}

/** The wall with its clues and squares covered: the same boxes as the real board, so nothing jumps at the kick-off. */
export function HiddenBoard() {
  return (
    <div aria-hidden dir="ltr" data-grid-anchor="board" className="grid grid-cols-4 gap-1.5 sm:gap-2">
      {Array.from({ length: 16 }, (_, i) => {
        const row = Math.floor(i / 4) - 1;
        const column = (i % 4) - 1;
        if (row < 0 && column < 0) return <div key={i} className="min-h-[96px] sm:min-h-[104px]" />;
        const cell = row >= 0 && column >= 0 ? row * 3 + column : null;
        return (
          <div key={i} data-grid-anchor={cell === null ? undefined : `cell-${cell}`}
            className={cell === null
              ? "grid min-h-[96px] w-full place-items-center rounded-[18px] bg-surface-card/80 font-poppins text-3xl font-black text-brand-yellow sm:min-h-[104px]"
              : "aspect-square min-h-[96px] w-full rounded-[18px] border-2 border-white/10 sm:min-h-[104px] sm:rounded-[20px]"}>
            {cell === null ? "?" : null}
          </div>
        );
      })}
    </div>
  );
}

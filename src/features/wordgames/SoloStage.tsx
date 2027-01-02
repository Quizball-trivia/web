"use client";

import { useMemo, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import { useAuthStore } from "@/stores/auth.store";
import type { StageTierChoice } from "@/features/stage/stageTier";
import type { ServerClock } from "./daily/useWordDaily";
import { RoomStage, type RoomStageSpec } from "./RoomStage";

/**
 * A daily played alone, on the same show set as its matches: a room of one. The game turns its run into the view its
 * room uses (one seat, yours), so the centre piece, the shots and the celebrations are the very same code.
 */
export function SoloStage<V>({ spec, plays = "daily", view, run, locale, clock, tier, children }: {
  spec: RoomStageSpec<V>; view: V;
  /** The game for the analytics. */
  plays?: string;
  /** The run on screen: another day starts the set afresh. */
  run: string;
  locale: string;
  /** The server's clock, for a run with a deadline. */
  clock?: ServerClock;
  tier?: StageTierChoice; children: ReactNode;
}) {
  const user = useAuthStore((s) => s.user);
  const userId = user?.id ?? "guest";
  const snapshot = useMemo<RoomStatePayload>(() => ({
    matchId: run, lobbyId: null, game: "darts501", stateVersion: 1, status: "active", phaseToken: 1, phaseDeadlineAt: null, serverNow: "",
    me: { userId, admitted: true, active: true, seat: 0, slot: 0, ready: true },
    seats: [{ seat: 0, slot: 0, userId, username: "", avatarUrl: user?.avatar_url ?? null, avatarCustomization: user?.avatar_customization ?? null, isGuest: !user, ready: true, connected: true, admitted: true, active: true }],
    view: null, result: null,
  }), [run, userId, user]);
  const nowMs = useMemo(() => (clock ? () => clock.serverMs + (performance.now() - clock.perfMs) : undefined), [clock]);
  if (!SEASON_3_ENABLED) return children;
  return (
    <MotionConfig reducedMotion="user">
    <div className="fixed inset-0 z-40" data-solo-stage>
      <RoomStage key={run} solo plays={plays} spec={spec} snapshot={snapshot} view={view} wide={false} locale={locale} nowMs={nowMs} tier={tier}>{children}</RoomStage>
    </div>
    </MotionConfig>
  );
}

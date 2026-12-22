import { useEffect, useRef } from "react";
import { takePageReload } from "@/lib/realtime/pageReload";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import type { useRoomQueue } from "./useRoomQueue";

/**
 * One search per visit, started once the connection is up and the server has said the player has none running (a reload
 * or a second tab picks the running search up instead). A reload while the player is in a room, joined in another tab,
 * starts nothing: a search would take them out of it.
 */
export function useStartOnOpen({ ready, synced, phase, start }: Pick<ReturnType<typeof useRoomQueue>, "ready" | "synced" | "phase" | "start">, leave: () => void): void {
  const started = useRef(false);
  const reloaded = useRef(false);
  const leaveRef = useRef(leave);
  useEffect(() => { if (takePageReload()) reloaded.current = true; }, []);
  useEffect(() => { leaveRef.current = leave; }, [leave]);
  useEffect(() => {
    if (!ready || !synced || started.current) return;
    started.current = true;
    if (phase !== "idle") return;
    if (reloaded.current && useRealtimeMatchStore.getState().sessionState?.waitingLobbyId) leaveRef.current();
    else start({ resume: reloaded.current });
  }, [ready, synced, phase, start]);
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { getSocket } from "@/lib/realtime/socket-client";
import type { LobbyKickResult, LobbyMember } from "@/lib/realtime/socket.types";

const ACK_TIMEOUT_MS = 8_000;

const REFUSAL_KEY: Partial<Record<Extract<LobbyKickResult, { ok: false }>["code"], MessageKey>> = {
  NOT_MEMBER: "lobbyHost.gone",
  LOBBY_NOT_WAITING: "lobbyHost.removeNotWaiting",
  NOT_HOST: "lobbyHost.removeNotHost",
  LOBBY_BUSY: "lobbyHost.busy",
  RATE_LIMITED: "lobbyHost.busy",
};

/** The host removes a player from the room. `noteRemoval` keeps "opponent left" quiet for the player being removed. */
export function useKickMember(
  lobbyId: string | null,
  members: readonly LobbyMember[],
  noteRemoval: (userId: string, removing: boolean) => void,
) {
  const { t } = useLocale();
  const [removing, setRemoving] = useState<string | null>(null);
  const membersRef = useRef(members);
  useEffect(() => {
    membersRef.current = members;
  }, [members]);

  /** Resolves true once the player is out of the room. */
  const kick = useCallback((userId: string) => new Promise<boolean>((resolve) => {
    if (!lobbyId || removing !== null) {
      resolve(false);
      return;
    }
    const name = membersRef.current.find((member) => member.userId === userId)?.username ?? "";
    const socket = getSocket();
    // Never queued for a reconnect: a removal reported as failed must not happen later.
    const offline = !socket.connected;
    setRemoving(userId);
    noteRemoval(userId, true);
    let settled = false;
    // The room's own state can say it first, or alone when the answer was lost.
    const onState = (state: { lobbyId: string; members: LobbyMember[] }) => {
      if (state.lobbyId === lobbyId && !state.members.some((member) => member.userId === userId)) finish({ ok: true });
    };
    const timer = window.setTimeout(() => finish(null), offline ? 0 : ACK_TIMEOUT_MS);
    const finish = (result: LobbyKickResult | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      socket.off("lobby:state", onState);
      setRemoving(null);
      if (result?.ok) {
        toast.success(t("lobbyHost.removed", { name }));
      } else {
        noteRemoval(userId, false);
        toast.error(t((result && REFUSAL_KEY[result.code]) || "lobbyHost.removeFailed", { name }));
      }
      resolve(result?.ok === true);
    };
    if (offline) return;
    socket.on("lobby:state", onState);
    socket.volatile.emit("lobby:kick", { lobbyId, userId }, finish);
  }), [lobbyId, noteRemoval, removing, t]);

  return { kick, removing };
}

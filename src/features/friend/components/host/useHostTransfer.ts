"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { getSocket } from "@/lib/realtime/socket-client";
import type { LobbyMember, LobbyTransferHostResult } from "@/lib/realtime/socket.types";

const ACK_TIMEOUT_MS = 8_000;

const REFUSAL_KEY: Partial<Record<Extract<LobbyTransferHostResult, { ok: false }>["code"], MessageKey>> = {
  MEMBER_AWAY: "lobbyHost.away",
  NOT_MEMBER: "lobbyHost.gone",
  LOBBY_NOT_WAITING: "lobbyHost.notWaiting",
  NOT_HOST: "lobbyHost.notHost",
  LOBBY_BUSY: "lobbyHost.busy",
  RATE_LIMITED: "lobbyHost.busy",
};

/** The host hands the room to another member; everyone in the room is told who hosts now. */
export function useHostTransfer(lobbyId: string | null, myUserId: string | null, members: readonly LobbyMember[]) {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const membersRef = useRef(members);
  useEffect(() => {
    membersRef.current = members;
  }, [members]);

  useEffect(() => {
    if (!lobbyId) return;
    const socket = getSocket();
    const onChanged = (data: { lobbyId: string; toUserId: string; username: string }) => {
      if (data.lobbyId !== lobbyId) return;
      if (data.toUserId === myUserId) toast.success(t("lobbyHost.youNowHost"));
      else toast.message(t("lobbyHost.nowHost", { name: data.username }));
    };
    socket.on("lobby:host_changed", onChanged);
    return () => {
      socket.off("lobby:host_changed", onChanged);
    };
  }, [lobbyId, myUserId, t]);

  /** Resolves true once the server made `toUserId` the host. */
  const transfer = useCallback((toUserId: string) => new Promise<boolean>((resolve) => {
    if (!lobbyId || busy) {
      resolve(false);
      return;
    }
    const name = membersRef.current.find((member) => member.userId === toUserId)?.username ?? "";
    setBusy(true);
    let settled = false;
    const socket = getSocket();
    // Never queued for a reconnect: a hand-over reported as failed must not happen later. A late answer is covered by
    // the room's own state push, which shows who hosts.
    const offline = !socket.connected;
    const timer = window.setTimeout(() => finish(null), offline ? 0 : ACK_TIMEOUT_MS);
    const finish = (result: LobbyTransferHostResult | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      setBusy(false);
      if (result?.ok) {
        resolve(true);
        return;
      }
      const key = (result && REFUSAL_KEY[result.code]) || "lobbyHost.failed";
      toast.error(t(key, { name }));
      resolve(false);
    };
    if (!offline) socket.volatile.emit("lobby:transfer_host", { lobbyId, toUserId }, finish);
  }), [lobbyId, busy, t]);

  return { transfer, busy };
}

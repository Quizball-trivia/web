"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { getSocket } from "@/lib/realtime/socket-client";
import { serverNowMs } from "@/lib/realtime/serverClock";
import type { LobbyMember, LobbyTransferHostResult } from "@/lib/realtime/socket.types";

const ACK_TIMEOUT_MS = 8_000;
/** The server's last moment to save it, ahead of the wait's end: its commit and answer still get here in time. */
const SERVER_DEADLINE_MS = ACK_TIMEOUT_MS - 2_000;
/** No answer in time: the room's next state (sent after every saved hand-over) says how it ended. */
const STATE_WAIT_MS = 3_000;

const REFUSAL_KEY: Partial<Record<Extract<LobbyTransferHostResult, { ok: false }>["code"], MessageKey>> = {
  MEMBER_AWAY: "lobbyHost.away",
  NOT_MEMBER: "lobbyHost.gone",
  LOBBY_NOT_WAITING: "lobbyHost.notWaiting",
  NOT_HOST: "lobbyHost.notHost",
  LOBBY_BUSY: "lobbyHost.busy",
  RATE_LIMITED: "lobbyHost.busy",
  EXPIRED: "lobbyHost.failed",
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
    // A state update can arrive before the ack timeout, including when a reconnect lost the ack itself.
    const onState = (state: { lobbyId: string; hostUserId: string | null }) => {
      if (state.lobbyId === lobbyId && state.hostUserId === toUserId) finish({ ok: true });
    };
    const timer = window.setTimeout(() => finish(null), offline ? 0 : ACK_TIMEOUT_MS + STATE_WAIT_MS);
    const finish = (result: LobbyTransferHostResult | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      socket.off("lobby:state", onState);
      setBusy(false);
      if (!result?.ok) {
        const key = (result && REFUSAL_KEY[result.code]) || "lobbyHost.failed";
        toast.error(t(key, { name }));
      }
      resolve(result?.ok === true);
    };
    if (!offline) socket.on("lobby:state", onState);
    // The server refuses it once this page has stopped waiting, so a request a dying connection delivers late is not
    // carried out after the player was told it failed.
    const now = serverNowMs();
    const deadline = now === null ? {} : { deadlineAt: Math.floor(now + SERVER_DEADLINE_MS) };
    if (!offline) socket.volatile.emit("lobby:transfer_host", { lobbyId, toUserId, ...deadline }, finish);
  }), [lobbyId, busy, t]);

  return { transfer, busy };
}

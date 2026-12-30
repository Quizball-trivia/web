"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/lib/realtime/socket-client";
import { useAuthStore } from "@/stores/auth.store";

/** Loads the marks for an account whose own profile says it may have them; for everybody else, nothing. */
export function AccountKinds() {
  const client = useQueryClient();
  const allowedId = useAuthStore(({ user }) => ((user as { account_kinds?: boolean } | null)?.account_kinds === true ? user!.id : null));

  useEffect(() => {
    if (!allowedId) return;
    let remove: (() => void) | null = null;
    let gone = false;
    // A match that is rejoined names its players once: what the socket says while the file loads is kept for it.
    const early: unknown[] = [];
    const socket = getSocket();
    const keep = (_event: string, ...args: unknown[]) => { early.push(args); };
    socket.onAny(keep);
    import("./marks")
      .then(({ installMarks }) => { if (!gone) remove = installMarks(client, allowedId, early); })
      .catch(() => undefined)
      .finally(() => socket.offAny(keep));
    return () => {
      gone = true;
      socket.offAny(keep);
      remove?.();
    };
  }, [allowedId, client]);

  return null;
}

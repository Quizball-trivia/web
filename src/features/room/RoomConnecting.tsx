"use client";

import { connectSocket } from "@/lib/realtime/socket-client";
import { reloadGame } from "@/lib/reloadGame";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { aproximadoCopy } from "@/features/aproximado/aproximado.copy";
import { ensureGuestPrincipal, type RealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { useAuthStore } from "@/stores/auth.store";

const poppins = { fontFamily: "'Poppins', sans-serif" } as const;
const quiet = "h-11 rounded-full bg-line/50 px-6 text-sm font-bold ";

/** How long an identified player's room may take to send its first state before Retry/Exit is offered. */
export const ROOM_LOADING_LIMIT_MS = 8_000;
/**
 * While the player is still being identified (the profile read failed for a passing reason and is being retried, or a
 * guest session is resolving) the room has not even started to connect: it keeps saying "connecting" this much longer,
 * so a slow or rate-limited profile after a reload never looks like a lost match.
 */
export const ROOM_IDENTITY_LIMIT_MS = 60_000;

export interface RoomConnectingProps {
  error: string | null;
  fatal: string | null;
  connected: boolean;
  resync: () => void;
  principal: RealtimePrincipal;
  guestStatus: string;
  locale: string;
  onExit: () => void;
  /** Over a game scene (RoomGameScreens.backdrop): a small pill at the foot of the screen, a panel once stuck. */
  overlay?: boolean;
}

/** A room match before its first state: "connecting", and Retry/Exit only once it is clearly stuck. */
export function RoomConnecting({ error, fatal, connected, resync, principal, guestStatus, locale, onExit, overlay = false }: RoomConnectingProps) {
  const copy = aproximadoCopy(locale);
  const identifying = principal.kind === "none" && guestStatus !== "refused";
  // Stalled for the wait it timed: once the player is identified, the room gets its own full wait to connect.
  const stage = identifying ? "identity" : "room";
  const [stalledAt, setStalledAt] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (fatal) return;
    const id = window.setTimeout(() => setStalledAt(stage), stage === "identity" ? ROOM_IDENTITY_LIMIT_MS : ROOM_LOADING_LIMIT_MS);
    return () => window.clearTimeout(id);
  }, [fatal, stage, tries]);
  const stalled = stalledAt === stage;
  // Retry asks again without reloading while the player is still being identified (a reload only adds to the requests
  // that slowed it down); otherwise it asks the room again, or reloads a dead connection.
  const retry = () => {
    setStalledAt(null);
    setTries((n) => n + 1);
    if (connected) resync();
    else if (identifying) void useAuthStore.getState().bootstrap({ force: true });
    // (A partner's page cannot be reloaded: its sign-in works once.)
    else if (principal.kind === "partner") connectSocket();
    else reloadGame();
  };
  // The internet is back: try again by itself. A guest whose sign-in failed offline has nothing else that would retry it;
  // a socket reconnects on its own and only needs its full wait again.
  useEffect(() => {
    if (fatal) return;
    const onOnline = () => {
      setStalledAt(null);
      setTries((n) => n + 1);
      if (connected) resync();
      else if (guestStatus === "refused") void ensureGuestPrincipal(locale);
      // Still signing in since before the internet came back: that attempt may yet fail, so one more follows it.
      else if (guestStatus === "resolving") void ensureGuestPrincipal(locale).then((guest) => guest ?? ensureGuestPrincipal(locale));
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [fatal, connected, resync, guestStatus, locale]);
  const stuck = fatal ?? (error || stalled || guestStatus === "refused" ? error ?? "default" : null);
  if (overlay && !stuck) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(20px,env(safe-area-inset-bottom))] flex justify-center" data-room-connecting>
        <p className="flex items-center gap-2 rounded-full bg-black/55 px-4 py-2 text-xs font-bold text-white/70 backdrop-blur" style={poppins}>
          <Loader2 className="size-3.5 animate-spin" aria-hidden />{copy.connecting}
        </p>
      </div>
    );
  }
  return (
    <div className={overlay ? "m-auto flex flex-col items-center gap-4 rounded-2xl bg-black/65 p-6 text-center backdrop-blur" : "flex flex-1 flex-col items-center justify-center gap-4 text-center"} data-room-connecting>
      {stuck ? <p className="text-white/70">{stuck === "default" ? copy.connectFailed : copy.errors[stuck] ?? copy.connectFailed}</p> : <Loader2 className="size-8 animate-spin text-white/70" />}
      {!stuck && <p className="text-sm text-white/70">{copy.connecting}</p>}
      {stuck && (
        <div className="flex gap-2">
          <button type="button" onClick={retry} className={quiet} style={poppins}>{copy.retry}</button>
          <button type="button" onClick={onExit} className={quiet} style={poppins}>{copy.exit}</button>
        </div>
      )}
    </div>
  );
}

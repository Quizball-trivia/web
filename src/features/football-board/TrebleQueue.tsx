"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { seatAvatar } from "@/features/duel/DuelAvatar";
import { onlineCopy } from "@/features/online-kit/copy";
import type { OnlineGameEntry } from "@/features/online-kit/onlineGames";
import { useRoomQueue } from "@/features/online-kit/useRoomQueue";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { boardCopy } from "./board.copy";
import { poppins, primaryButton, secondaryButton } from "./board.style";
import { playBoardSfx, preloadBoardSfx } from "./board.sounds";
import { BoardFrame } from "./parts/BoardFrame";
import { TableScene, type TableSeat } from "./parts/TableScene";
import { Brand } from "./parts/Brand";
import { CoinsLine } from "./parts/CoinsLine";

const TABLE_SEATS = 4;
/** The found moment: everyone seated shows who they are, the places still empty fill one by one, then kick-off. */
const FIRST_POP_MS = 400;
const POP_GAP_MS = [450, 900] as const;
const KICKOFF_MS = 500;
/** Long enough for the slowest found moment above (3 places at the widest gap), then the room opens. */
export const TABLE_FOUND_MS = FIRST_POP_MS + 3 * POP_GAP_MS[1] + KICKOFF_MS + 1_400;

/** A steady gap per match (a reload replays the same moment), never a hint of who sat down when. */
function popGaps(matchId: string, n: number): number[] {
  let h = 2166136261;
  for (const ch of matchId) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return Array.from({ length: n }, () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return POP_GAP_MS[0] + (h % (POP_GAP_MS[1] - POP_GAP_MS[0]));
  });
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * The online table's search: a table with our board on it and four chairs. While searching, a chair fills for every person
 * who would sit at this table (the server sends a count, never who); once found, the names appear, the chairs still
 * empty fill one by one and the room opens. Nothing tells a computer player apart.
 */
export function TrebleQueue({ game }: { game: OnlineGameEntry }) {
  const router = useRouter();
  const { locale } = useLocale();
  const copy = boardCopy(locale);
  const queue = useRoomQueue(game.id, { foundMs: TABLE_FOUND_MS });
  const principal = useRealtimePrincipal();
  const authUser = useAuthStore((state) => state.user);
  const me = principal.kind === "guest"
    ? { userId: principal.userId, avatarCustomization: principal.guest.avatarCustomization ?? null, avatarUrl: null, isGuest: true }
    : { userId: principal.userId ?? "me", avatarCustomization: authUser?.avatar_customization ?? null, avatarUrl: authUser?.avatar_url ?? null, isGuest: false };

  const started = useRef(false);
  const { ready, synced, start, phase } = queue;
  useEffect(() => {
    if (!ready || !synced || started.current) return;
    started.current = true;
    if (phase === "idle") start();
  }, [ready, synced, phase, start]);

  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (ready) return;
    const id = window.setTimeout(() => setStuck(true), 12_000);
    return () => window.clearTimeout(id);
  }, [ready]);

  const [, setTick] = useState(0);
  useEffect(() => {
    if (phase !== "searching") return;
    const id = window.setInterval(() => setTick((t) => t + 1), 500);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => { preloadBoardSfx(); }, []);

  const found = phase === "found";
  const joined = Math.min(TABLE_SEATS, Math.max(1, queue.seated ?? 1));
  // A chair filling while searching is a person who just joined: a pop, never for the screen's first count.
  const lastJoined = useRef<number | null>(null);
  useEffect(() => {
    if (phase !== "searching") return;
    if (lastJoined.current !== null && joined > lastJoined.current) playBoardSfx("card");
    lastJoined.current = joined;
  }, [joined, phase]);

  // The found moment, step by step: chairs filled, then kick-off.
  const [moment, setMoment] = useState<{ chairs: number; kickoff: boolean } | null>(null);
  const foundMatch = found ? queue.matchId : null;
  useEffect(() => {
    if (!foundMatch) { setMoment(null); return; }
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    // The count the search last showed stays with the hook once found: those places light up at once.
    const start = joined;
    setMoment({ chairs: start, kickoff: false });
    let t = FIRST_POP_MS;
    popGaps(foundMatch, TABLE_SEATS - start).forEach((gap, k) => {
      at(t, () => { setMoment((m) => m && { ...m, chairs: start + k + 1 }); playBoardSfx("card"); });
      t += gap;
    });
    at(t - POP_GAP_MS[0] + KICKOFF_MS, () => { setMoment((m) => m && { ...m, chairs: TABLE_SEATS, kickoff: true }); playBoardSfx("lap"); });
    return () => timers.forEach((id) => window.clearTimeout(id));
    // The moment is planned once per found table; later counts do not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foundMatch]);
  const ended = phase === "idle" && !queue.settling;
  const searching = !found && !ended;
  const elapsed = queue.searchingForMs();
  const errorText = (code: string) => copy.online.errors[code === "no_opponent" ? "expired" : code] ?? copy.online.errors.default;
  const headline = found ? (moment?.kickoff ? copy.online.starting : copy.online.found)
    : ended && queue.error ? errorText(queue.error)
    : ended && queue.attempts > 0 ? copy.online.cancelled
    : !ready ? (stuck ? copy.online.errors.default : copy.online.searching)
    : copy.online.searching;

  const exit = () => router.push(game.home);
  const shownChairs = found ? (moment?.chairs ?? joined) : searching ? joined : 1;
  const seats: TableSeat[] = [
    { key: "me", name: copy.online.you, customization: seatAvatar(me), joined: true, hidden: false },
    ...Array.from({ length: TABLE_SEATS - 1 }, (_, i): TableSeat => {
      const o = found && i + 1 < shownChairs ? queue.opponents[i] : undefined;
      if (o) return { key: o.userId, name: o.username, customization: seatAvatar(o) as AvatarCustomization | null, joined: true, hidden: false };
      return { key: `seat-${i}`, name: null, customization: null, joined: i + 1 < shownChairs, hidden: true };
    }),
  ];

  return (
    <BoardFrame>
      <header className="flex h-10 items-center">
        {!found && (
          <button type="button" onClick={exit} aria-label={onlineCopy(locale).back} className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
            <ArrowLeft className="size-5" aria-hidden />
          </button>
        )}
      </header>
      <div className="m-auto flex w-full max-w-xl flex-col items-center gap-4 pb-4 text-center" data-online-queue={phase} data-seated={joined}>
        <div>
          <Brand copy={copy} className="text-4xl" />
          <p className="mt-2 text-xs font-black uppercase tracking-[0.2em] text-brand-yellow" style={poppins}><CoinsLine text={copy.online.coins} /></p>
          {me.isGuest && <p className="mt-1 text-xs font-bold text-white/60" style={poppins}>{copy.online.guestCoins}</p>}
        </div>

        {/* As big as the screen allows with the brand, the status line and the button still in view. */}
        <div className="w-full" style={{ maxWidth: "max(16rem, min(34rem, calc((100dvh - 20rem) / 0.92)))" }}>
        <TableScene seats={seats} searching={searching} found={found} throwHint={copy.throwHint} />
        </div>

        <div aria-live="polite" className="h-16">
          <p className={cn("text-2xl font-black uppercase", found && "text-brand-green-light")} style={poppins}>{headline}</p>
          {searching && <p className="mt-1 text-sm font-bold text-white/60">{copy.online.players(joined, TABLE_SEATS)}{elapsed !== null && <> · <span className="tabular-nums">{clock(elapsed)}</span></>}</p>}
        </div>

        <div className="min-h-[3.25rem] w-full max-w-xs">
          {searching && <button type="button" onClick={queue.cancel} className={cn(secondaryButton, "w-full")}>{copy.online.cancel}</button>}
          {ended && ready && queue.attempts > 0 && <button type="button" onClick={queue.start} className={cn(primaryButton, "w-full")}>{copy.online.play}</button>}
          {ended && (queue.attempts > 0 || stuck) && <button type="button" onClick={exit} className={cn(secondaryButton, "mt-3 w-full")}>{onlineCopy(locale).back}</button>}
        </div>
      </div>
    </BoardFrame>
  );
}

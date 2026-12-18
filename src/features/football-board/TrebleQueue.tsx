"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { DuelAvatar, seatAvatar } from "@/features/duel/DuelAvatar";
import { onlineCopy } from "@/features/online-kit/copy";
import type { OnlineGameEntry } from "@/features/online-kit/onlineGames";
import { useRoomQueue } from "@/features/online-kit/useRoomQueue";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { boardCopy } from "./board.copy";
import { poppins, primaryButton, secondaryButton, seatTone } from "./board.style";
import { BoardFrame } from "./parts/BoardFrame";
import { Brand } from "./parts/Brand";

const TABLE_SEATS = 4;

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * The online table's search: you at a table of four, the other chairs empty until the table is found, then everyone
 * for a moment before the board opens. The screen never shows how many are waiting or who is a computer player.
 */
export function TrebleQueue({ game }: { game: OnlineGameEntry }) {
  const router = useRouter();
  const { locale } = useLocale();
  const copy = boardCopy(locale);
  const queue = useRoomQueue(game.id);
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

  const found = phase === "found";
  const ended = phase === "idle" && !queue.settling;
  const searching = !found && !ended;
  const elapsed = queue.searchingForMs();
  const errorText = (code: string) => copy.online.errors[code === "no_opponent" ? "expired" : code] ?? copy.online.errors.default;
  const headline = found ? copy.online.found
    : ended && queue.error ? errorText(queue.error)
    : ended && queue.attempts > 0 ? copy.online.cancelled
    : !ready ? (stuck ? copy.online.errors.default : copy.online.searching)
    : copy.online.searching;

  const exit = () => router.push(game.home);
  const others = found ? queue.opponents : [];
  const chairs: Array<{ key: string; name: string | null; customization: AvatarCustomization | null }> = [
    { key: "me", name: copy.online.you, customization: seatAvatar(me) },
    ...Array.from({ length: TABLE_SEATS - 1 }, (_, i) => {
      const o = others[i];
      return o ? { key: o.userId, name: o.username, customization: seatAvatar(o) } : { key: `empty-${i}`, name: null, customization: null };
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
      <div className="m-auto flex w-full max-w-md flex-col items-center gap-6 py-6 text-center" data-online-queue={phase}>
        <div>
          <Brand copy={copy} className="text-4xl" />
          <p className="mt-2 text-xs font-black uppercase tracking-[0.2em] text-brand-yellow" style={poppins}>{copy.online.coins}</p>
          {me.isGuest && <p className="mt-1 text-xs font-bold text-white/60" style={poppins}>{copy.online.guestCoins}</p>}
        </div>

        <ul className="grid w-full max-w-xs grid-cols-2 gap-3">
          {chairs.map((chair, i) => (
            <li key={chair.key} className={cn("flex min-w-0 flex-col items-center gap-2 rounded-2xl p-3", chair.customization ? seatTone(i) : "border-2 border-dashed border-white/20")}>
              {chair.customization ? (
                <motion.div initial={i === 0 ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i === 0 ? 0 : 0.15 * i, type: "spring", stiffness: 320, damping: 22 }}>
                  <DuelAvatar size="md" customization={chair.customization} />
                </motion.div>
              ) : (
                <span className="flex size-14 items-center justify-center rounded-full bg-white/5">
                  {searching ? <Loader2 className="size-5 animate-spin text-white/40 motion-reduce:animate-none" aria-hidden /> : <span className="text-lg font-black text-white/30">?</span>}
                </span>
              )}
              <span className={cn("w-full break-words text-xs font-black leading-tight [overflow-wrap:anywhere]", !chair.name && "text-white/40")} style={poppins}>
                {chair.name ?? "…"}
              </span>
            </li>
          ))}
        </ul>

        <div aria-live="polite" className="min-h-16">
          <p className={cn("text-2xl font-black uppercase", found && "text-brand-green-light")} style={poppins}>{headline}</p>
          {searching && elapsed !== null && <p className="mt-1 text-sm font-bold tabular-nums text-white/60">{clock(elapsed)}</p>}
        </div>

        <div className="w-full max-w-xs">
          {searching && <button type="button" onClick={queue.cancel} className={cn(secondaryButton, "w-full")}>{copy.online.cancel}</button>}
          {ended && ready && queue.attempts > 0 && <button type="button" onClick={queue.start} className={cn(primaryButton, "w-full")}>{copy.online.play}</button>}
          {ended && (queue.attempts > 0 || stuck) && <button type="button" onClick={exit} className={cn(secondaryButton, "mt-3 w-full")}>{onlineCopy(locale).back}</button>}
        </div>
      </div>
    </BoardFrame>
  );
}

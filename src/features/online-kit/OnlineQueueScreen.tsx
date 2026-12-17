"use client";

import { OnlineSearchScene } from "./OnlineSearchScene";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { DuelAvatar, seatAvatar } from "@/features/duel/DuelAvatar";
import type { Flair } from "@/features/flair/api";
import { useOwnedBall } from "@/features/zone-match/api/zoneItems";
import { SeatFlairAvatar, SeatFlairTitle } from "@/features/flair/SeatFlair";
import { Brand, Frame, GreenButton, QuietButton, poppins } from "@/features/wordgames/ui";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { onlineCopy, onlineErrorText } from "./copy";
import { GameBrief } from "./GameBrief";
import type { OnlineGameEntry } from "./onlineGames";
import { useRankedOpenState } from "./useRankState";
import { useRoomQueue } from "./useRoomQueue";

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * The ranked 1v1 search of a room game: you on one side, an empty seat on the other until an opponent is found, then
 * both for a moment before the match opens. The search starts by itself (the page is the queue); leaving it cancels.
 * `brand` is the game's two-word name as its own screens draw it.
 */
export function OnlineQueueScreen({ game, brand }: { game: OnlineGameEntry; brand: readonly string[] }) {
  const router = useRouter();
  const { locale } = useLocale();
  const c = onlineCopy(locale);
  const state = useRankedOpenState(game.id);
  // Nothing of the queue is mounted (no connection, no listeners) until the backend says this game's ranked queue is open.
  if (state === "open") return <OpenQueue game={game} brand={brand} />;
  return (
    <Frame lang={locale}>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center" data-online-queue={state}>
        {state === "unknown"
          ? <Loader2 className="size-8 animate-spin text-white/60 motion-reduce:animate-none" aria-label={c.connecting} />
          : <p className="text-lg font-bold text-white/85">{c.notAvailable}</p>}
        {state === "closed" && <div className="w-full max-w-xs"><QuietButton onClick={() => router.push("/play")}>{c.back}</QuietButton></div>}
      </div>
    </Frame>
  );
}

function OpenQueue({ game, brand }: { game: OnlineGameEntry; brand: readonly string[] }) {
  const router = useRouter();
  const { locale } = useLocale();
  const c = onlineCopy(locale);
  const reduced = useReducedMotion() ?? false;
  const queue = useRoomQueue(game.id);
  const principal = useRealtimePrincipal();
  const ballId = useOwnedBall(principal.kind !== "guest");
  const authUser = useAuthStore((state) => state.user);
  const me = principal.kind === "guest"
    ? { userId: principal.userId, name: principal.guest.nickname ?? c.you, avatarCustomization: principal.guest.avatarCustomization ?? null, avatarUrl: null, isGuest: true }
    : { userId: principal.userId ?? "me", name: authUser?.nickname ?? c.you, avatarCustomization: authUser?.avatar_customization ?? null, avatarUrl: authUser?.avatar_url ?? null, isGuest: false };

  // One search per visit, started once the connection is up and the server has said the player has none running (a
  // reload or a second tab picks the running search up instead of starting another).
  const started = useRef(false);
  const { ready, synced, start, phase } = queue;
  useEffect(() => {
    if (!ready || !synced || started.current) return;
    started.current = true;
    if (phase === "idle") start();
  }, [ready, synced, phase, start]);

  // No identity after a while (a guest session that was refused, no connection): say so instead of "Connecting" for ever.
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
  const elapsed = queue.searchingForMs();

  const exit = () => router.push("/play");
  const searching = phase === "searching" || phase === "starting" || queue.settling;
  const found = phase === "found";
  const idleError = phase === "idle" && !queue.settling && queue.error;
  const headline = found ? c.found : idleError ? onlineErrorText(c, queue.error!) : !queue.ready ? (stuck ? c.errors.default : c.connecting)
    : phase === "idle" && !queue.settling && queue.attempts > 0 ? c.ranked : elapsed !== null && elapsed > 15_000 ? c.stillSearching : c.searching;

  return (
    <MotionConfig reducedMotion="user">
      <Frame lang={locale}>
        <header className="flex h-10 items-center">
          {!found && (
            <button type="button" onClick={exit} aria-label={c.back} className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
              <ArrowLeft className="size-5" aria-hidden />
            </button>
          )}
        </header>
        <div className="flex flex-1 flex-col items-center justify-center gap-8 py-6 text-center" data-online-queue={phase}>
          <div>
            <Brand words={brand} className="text-4xl leading-none" />
            <p className="mt-3 text-xs font-black uppercase tracking-[0.2em] text-brand-yellow" style={poppins}>{c.ranked} · 1v1</p>
          </div>

          <div className="grid w-full max-w-sm grid-cols-[1fr_auto_1fr] items-center gap-3">
            <Seat name={c.you} sub={me.name === c.you ? null : me.name} avatar={<SeatAvatar customization={seatAvatar(me)} ballId={found && queue.selfFlair ? queue.selfFlair.ball : ballId} flair={found ? queue.selfFlair : undefined} />} flair={found ? queue.selfFlair : null} highlight />
            <span className="text-lg font-black uppercase text-white/50" style={poppins}>vs</span>
            <AnimatePresence mode="wait" initial={false}>
              {found && queue.opponent ? (
                <motion.div key="opponent" initial={reduced ? false : { opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }}>
                  <Seat name={queue.opponent.username} sub={null} avatar={<SeatAvatar customization={seatAvatar(queue.opponent)} flair={queue.opponent.flair} />} flair={queue.opponent.flair} />
                </motion.div>
              ) : (
                <motion.div key="empty" exit={{ opacity: 0 }}>
                  <Seat name="" sub={null} avatar={<EmptySeat active={searching} reduced={reduced} />} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <OnlineSearchScene gameId={game.id} active={searching} reduced={Boolean(reduced)} />

          <div aria-live="polite" className="min-h-16">
            <p className={cn("text-2xl font-black uppercase", found && "text-brand-green-light")} style={poppins}>{headline}</p>
            {searching && elapsed !== null && <p className="mt-1 text-sm font-bold tabular-nums text-white/60">{clock(elapsed)}</p>}
            {searching && <p className="mx-auto mt-2 max-w-xs text-sm text-white/60">{c.rankedHint}</p>}
          </div>

          {(searching || found) && <GameBrief game={game.id} locale={locale} />}

          <div className="w-full max-w-xs">
            {searching && <QuietButton onClick={queue.cancel}>{c.cancel}</QuietButton>}
            {/* A search that ended (cancelled here, or by the server) leaves the screen with a way to search again. */}
            {phase === "idle" && !searching && queue.ready && queue.attempts > 0 && <GreenButton onClick={queue.start}>{c.result.findNew}</GreenButton>}
            {phase === "idle" && !searching && (queue.attempts > 0 || stuck) && <QuietButton className="mt-3" onClick={exit}>{c.back}</QuietButton>}
          </div>
        </div>
      </Frame>
    </MotionConfig>
  );
}

/** The 96 px avatar, or (Season 3) the player's frame in a box of the same height. */
function SeatAvatar({ customization, flair, ballId }: { ballId?: string | null; customization: AvatarCustomization; flair: Flair | null | undefined }) {
  return <SeatFlairAvatar ballId={ballId} customization={customization} flair={flair} width={68} fallback={<DuelAvatar size="lg" customization={customization} />} />;
}

function Seat({ name, sub, avatar, flair = null, highlight = false }: { name: string; sub: string | null; avatar: React.ReactNode; flair?: Flair | null; highlight?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2">
      {avatar}
      <span className={cn("w-full truncate text-sm font-black", highlight && "text-brand-green-light")} style={poppins}>{name || " "}</span>
      {sub && <span className="-mt-1.5 w-full truncate text-xs font-bold text-white/55">{sub}</span>}
      <SeatFlairTitle flair={flair} className="-mt-1 justify-center" />
    </div>
  );
}

/** The seat still to be filled: a quiet ring that breathes while the search runs. */
function EmptySeat({ active, reduced }: { active: boolean; reduced: boolean }) {
  return (
    <motion.span
      className="flex size-24 items-center justify-center rounded-full border-2 border-dashed border-white/30 bg-white/5"
      animate={active && !reduced ? { opacity: [0.55, 1, 0.55] } : { opacity: 0.7 }}
      transition={active && !reduced ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
    >
      {active ? <Loader2 className="size-7 animate-spin text-white/60 motion-reduce:animate-none" aria-hidden /> : <span className="text-3xl font-black text-white/40" style={poppins}>?</span>}
    </motion.span>
  );
}

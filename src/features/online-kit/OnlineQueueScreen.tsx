"use client";

import { SearchStage } from "@/features/search-stage/SearchStage";
import { searchSceneFor } from "@/features/search-stage/scenes";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "motion/react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { seatAvatar } from "@/features/duel/DuelAvatar";
import type { Flair } from "@/features/flair/api";
import { useOwnedBall } from "@/features/zone-match/api/zoneItems";
import { SeatFlairTitle } from "@/features/flair/SeatFlair";
import { Brand, Frame, GreenButton, QuietButton, poppins } from "@/features/wordgames/ui";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { onlineCopy, onlineErrorText } from "./copy";
import { GameBrief } from "./GameBrief";
import type { OnlineGameEntry } from "./onlineGames";
import { useRankedOpenState } from "./useRankState";
import { useRoomQueue, type QueuePhase } from "./useRoomQueue";
import { useStartOnOpen } from "./useStartOnOpen";
import { HomeStadiumBackdrop } from "@/features/stadiums/HomeStadiumBackdrop";
import { SponsorQueueLine } from "@/features/ads/sponsors/SponsorCards";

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
  const queue = useRoomQueue(game.id);
  const principal = useRealtimePrincipal();
  const ballId = useOwnedBall(principal.kind !== "guest");
  const authUser = useAuthStore((state) => state.user);
  const me = principal.kind === "guest"
    ? { userId: principal.userId, name: principal.guest.nickname ?? c.you, avatarCustomization: principal.guest.avatarCustomization ?? null, avatarUrl: null, isGuest: true }
    : { userId: principal.userId ?? "me", name: authUser?.nickname ?? c.you, avatarCustomization: authUser?.avatar_customization ?? null, avatarUrl: authUser?.avatar_url ?? null, isGuest: false };

  const { ready, phase } = queue;
  useStartOnOpen(queue, () => router.replace("/play"));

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

  const exit = () => router.push(game.home);
  const found = phase === "found";
  const idleError = phase === "idle" && !queue.settling && queue.error;
  const headline = found ? c.found : idleError ? onlineErrorText(c, queue.error!) : !queue.ready ? (stuck ? c.errors.default : c.connecting)
    : phase === "idle" && !queue.settling && queue.attempts > 0 ? c.ranked : elapsed !== null && elapsed > 15_000 ? c.stillSearching : c.searching;

  return (
    <OnlineQueueView
      gameId={game.id}
      brand={brand}
      phase={queue.settling && phase === "idle" ? "searching" : phase}
      headline={headline}
      elapsedMs={elapsed}
      me={{ label: c.you, sub: me.name === c.you ? null : me.name, customization: seatAvatar(me), ballId: found && queue.selfFlair ? queue.selfFlair.ball : ballId, flair: found ? queue.selfFlair : null }}
      // The room handles the reveal. Keep the search still while navigation completes.
      opponent={null}
      onExit={exit}
      onCancel={queue.cancel}
      onRetry={phase === "idle" && !queue.settling && queue.ready && queue.attempts > 0 ? queue.start : undefined}
      onBack={phase === "idle" && !queue.settling && (queue.attempts > 0 || stuck) ? exit : undefined}
    />
  );
}

export interface QueueSeatView {
  label: string;
  sub?: string | null;
  customization: AvatarCustomization;
  ballId?: string | null;
  flair?: Flair | null;
}

/**
 * What the search screen draws, from plain values: the live queue above, and the dev match-intro page with made-up
 * players. `opponent` is shown once `phase` is "found".
 */
export function OnlineQueueView({ gameId, brand, phase, headline, elapsedMs, me, opponent, onExit, onCancel, onRetry, onBack }: {
  gameId: string;
  brand: readonly string[];
  phase: QueuePhase;
  headline: string;
  elapsedMs: number | null;
  me: QueueSeatView;
  opponent: { name: string; customization: AvatarCustomization; flair?: Flair | null } | null;
  onExit: () => void;
  onCancel: () => void;
  onRetry?: () => void;
  onBack?: () => void;
}) {
  const { locale } = useLocale();
  const c = onlineCopy(locale);
  const searching = phase === "searching" || phase === "starting";
  const found = phase === "found";
  return (
    <MotionConfig reducedMotion="user">
      <Frame lang={locale} wide>
        <HomeStadiumBackdrop />
        <header className="flex h-10 items-center">
          {!found && (
            <button type="button" onClick={onExit} aria-label={c.back} className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
              <ArrowLeft className="size-5" aria-hidden />
            </button>
          )}
        </header>
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6 text-center" data-online-queue={phase}>
          <div>
            <Brand words={brand} fit className="leading-none" />
            <p className="mt-3 text-xs font-black uppercase tracking-[0.2em] text-brand-yellow" style={poppins}>{c.ranked} · 1v1</p>
          </div>

          <SearchStage
            scene={searchSceneFor(gameId)}
            me={{
              name: me.label,
              customization: me.customization,
              extra: (
                <>
                  {me.sub && <span dir="auto" className="max-w-full truncate text-xs font-bold text-white/55">{me.sub}</span>}
                  <SeatFlairTitle flair={found ? me.flair ?? null : null} className="justify-center" />
                </>
              ),
            }}
            opponent={opponent ? { name: opponent.name, customization: opponent.customization, ballId: opponent.flair?.ball, extra: <SeatFlairTitle flair={opponent.flair ?? null} className="justify-center" /> } : null}
            found={found && Boolean(opponent)}
            waitingLabel={c.searching}
          />

          <div aria-live="polite" className="min-h-16">
            <p className={cn("text-2xl font-black uppercase", found && "text-brand-green-light")} style={poppins}>{headline}</p>
            {searching && elapsedMs !== null && <p className="mt-1 text-sm font-bold tabular-nums text-white/60">{clock(elapsedMs)}</p>}
            {searching && <p className="mx-auto mt-2 max-w-xs text-sm text-white/60">{c.rankedHint}</p>}
          </div>
          {/* Outside the live region above: a screen reader hears the search's state, not the sponsor, on each change. */}
          {searching && <SponsorQueueLine className="-mt-3" />}

          {(searching || found) && <GameBrief game={gameId} locale={locale} />}

          <div className="w-full max-w-xs">
            {searching && <QuietButton onClick={onCancel}>{c.cancel}</QuietButton>}
            {/* A search that ended (cancelled here, or by the server) leaves the screen with a way to search again. */}
            {onRetry && <GreenButton onClick={onRetry}>{c.result.findNew}</GreenButton>}
            {onBack && <QuietButton className="mt-3" onClick={onBack}>{c.back}</QuietButton>}
          </div>
        </div>
      </Frame>
    </MotionConfig>
  );
}

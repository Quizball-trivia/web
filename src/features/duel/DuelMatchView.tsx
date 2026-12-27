"use client";

import { GAME_DISCONNECT_NOTICE_MS, useLongDisconnect } from "@/lib/realtime/use-long-disconnect";
import { SoundButton } from "@/features/auction/components/shared/AuctionAudioControl";
import { LeaveMatchModal } from "@/features/room/LeaveMatchModal";
import { AnimatePresence, motion } from "motion/react";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/locale";
import type { DuelSeatPayload, DuelStatePayload } from "@/lib/realtime/socket.types";
import type { DuelCopy } from "./duel.copy";
import { SEAT_BG, SEAT_LABEL } from "./duel.seats";
import type { BuscaminasDuelView, DuelCommand, MinutoDuelView, PistasDuelView, Seat, UltimoDuelView } from "./duel.views";
import type { ShowsCommand } from "./useDuel";
import { BuscaminasDuelBoard } from "./BuscaminasDuelBoard";
import { PistasDuelBoard } from "./PistasDuelBoard";
import { UltimoDuelBoard } from "./UltimoDuelBoard";
import { MinutoDuelBoard } from "./MinutoDuelBoard";
import { OffSet } from "@/features/stage/set/OffSet";
import { buscaminasReview, minutoReview, pistasReview, type BuscaminasReview, type MinutoReview, type PistasReview, type ReviewRow } from "@/features/online-kit/reviewRows";
import { MatchReview } from "@/features/online-kit/MatchReview";
import { endedEarly } from "@/features/online-kit/endedEarly";
import { DuelStage } from "./DuelStage";
import { DuelIntro } from "./DuelIntro";
import { ResultSeats } from "@/features/online-kit/ResultSeats";
import { seatFriendId } from "@/features/online-kit/SeatFriendButton";
import { DuelAvatar, seatAvatar } from "./DuelAvatar";
import { ReportFoot, ReportScope, reportGameOf } from "@/features/report";

const poppins = { fontFamily: "'Poppins', sans-serif" } as const;

export interface DuelMatchViewProps {
  snapshot: DuelStatePayload;
  locale: Locale;
  copy: DuelCopy;
  /** Seconds left on the current deadline (the screen ticks it; the playground holds it still). */
  secondsLeft: number | null;
  /** This screen's own connection (false shows the "no connection" strip). */
  connected: boolean;
  /** A command is still being judged: the board holds its input. */
  busy: boolean;
  error: string | null;
  confirmLeave: boolean;
  onSend: (command: DuelCommand, shows?: ShowsCommand) => void;
  /** The X button: asks to confirm a forfeit while the match is live, else leaves. */
  onExit: () => void;
  onConfirmForfeit: () => void;
  onCancelForfeit: () => void;
  onRoom: () => void;
  onLeave: () => void;
  /** The server's clock, for the stage's own. */
  nowMs?: () => number;
}

/**
 * The duel screen as a pure view: header + clock, connection strip, scoreboard, the game's board, pause overlay, result
 * sheet and the forfeit confirmation, all from the snapshot and a few flags. The live screen (DuelScreen) and the games
 * playground render this same component.
 */
export function DuelMatchView({ snapshot, locale, copy, secondsLeft, connected, busy, error, confirmLeave, onSend, onExit, onConfirmForfeit, onCancelForfeit, onRoom, onLeave, nowMs }: DuelMatchViewProps) {
  const live = snapshot.status === "active" || snapshot.status === "countdown" || snapshot.status === "paused";
  const offline = useLongDisconnect(connected, GAME_DISCONNECT_NOTICE_MS);
  const mySeat = snapshot.mySeat as Seat;
  const names = seatNames(snapshot, copy);
  const view = snapshot.view as BuscaminasDuelView | PistasDuelView | UltimoDuelView | MinutoDuelView | null;
  const turnSeat = (snapshot.game === "buscaminas" || snapshot.game === "ultimo") && view && (view as BuscaminasDuelView | UltimoDuelView).phase === "turn"
    ? (view as BuscaminasDuelView | UltimoDuelView).turn : null;
  // The clock is shown only while someone can act; a reveal's few seconds are not a countdown to worry about.
  const actionable = snapshot.status === "active" && !!view && (
    ((snapshot.game === "buscaminas" || snapshot.game === "ultimo") && (view as BuscaminasDuelView | UltimoDuelView).phase === "turn")
    || (snapshot.game === "pistas" && (view as PistasDuelView).phase === "clue")
    || (snapshot.game === "minuto" && (view as MinutoDuelView).phase === "guess"));
  const introPhase = snapshot.status === "ready" || snapshot.status === "countdown" || (snapshot.status === "paused" && snapshot.pausedFrom === "countdown");
  const awaySeat = snapshot.status === "paused" ? snapshot.seats.find((s) => !s.connected) : undefined;
  const finished = snapshot.status === "completed" || snapshot.status === "cancelled";
  // Último has no idle rule: a seat that stops answering simply loses each category to the clock.
  const idle = !view || snapshot.game === "ultimo" ? 0
    : snapshot.game === "buscaminas" ? (view as BuscaminasDuelView).timeouts[mySeat] : (view as PistasDuelView | MinutoDuelView).idle[mySeat] >= 2 ? 1 : 0;

  const avatarOf = (seat: Seat) => seatAvatar(snapshot.seats.find((s) => s.seat === seat) ?? { userId: `seat-${seat}`, avatarCustomization: null, avatarUrl: null, isGuest: true });
  // Minuto spreads out on desktop like the stream: a panel per player either side of the goal (scores live there).
  const wide = snapshot.game === "minuto";

  return (
    <DuelStage snapshot={snapshot} locale={locale} nowMs={nowMs}>
    <Shell wide={wide}>
      <header className="relative z-40 flex items-center gap-3">
        <button type="button" onClick={onExit} aria-label={live ? copy.forfeit.button : copy.result.exit} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X className="size-4" /></button>
        <p className="min-w-0 flex-1 truncate text-[13px] font-black uppercase tracking-wide" style={poppins}>{copy.games[snapshot.game]}</p>
        <SoundButton className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70" />
        {live && actionable && secondsLeft !== null && <Clock seconds={secondsLeft} copy={copy} />}
      </header>

      {offline && live && <p role="status" className="mt-2 rounded-xl bg-brand-orange/15 px-3 py-2 text-center text-xs font-semibold text-brand-orange-light">{copy.offline}</p>}

      {!introPhase && <OffSet><div className={cn(wide && "lg:hidden")}><Scoreboard snapshot={snapshot} names={names} turnSeat={turnSeat} copy={copy} /></div></OffSet>}

      {live && idle > 0 && <p className="mt-2 rounded-xl bg-brand-orange/15 px-3 py-2 text-center text-xs font-semibold text-brand-orange-light">{copy.idleWarning}</p>}

      <div className="mt-3 flex flex-1 flex-col">
        {introPhase && <DuelIntro snapshot={snapshot} names={names} copy={copy} locale={locale} secondsLeft={snapshot.status === "countdown" ? secondsLeft : null} />}
        {view && !introPhase && snapshot.game === "buscaminas" && (
          <BuscaminasDuelBoard view={view as BuscaminasDuelView} mySeat={mySeat} names={names} copy={copy} finished={finished || snapshot.status === "paused"}
            onPick={(cardId) => onSend({ type: "pick", round: (view as BuscaminasDuelView).round, at: (view as BuscaminasDuelView).pickIndex, cardId })} />
        )}
        {view && !introPhase && snapshot.game === "ultimo" && (
          <UltimoDuelBoard key={(view as UltimoDuelView).category} view={view as UltimoDuelView} mySeat={mySeat} names={names} copy={copy} finished={finished || snapshot.status === "paused"}
            secondsLeft={secondsLeft} busy={busy}
            onAnswer={(text) => {
              const { category, k } = view as UltimoDuelView;
              // Held until a snapshot shows the answer judged (a new attempt, another category, or the end).
              onSend({ type: "answer", cat: category, k, text }, (next) => {
                const shownView = next.view as UltimoDuelView | null;
                return !shownView || shownView.category !== category || shownView.k !== k || shownView.phase !== "turn";
              });
            }} />
        )}
        {view && !introPhase && snapshot.game === "minuto" && (
          <MinutoDuelBoard key={(view as MinutoDuelView).round} view={view as MinutoDuelView} mySeat={mySeat} names={names} avatars={[avatarOf(0), avatarOf(1)]} copy={copy} locale={locale}
            finished={finished} paused={snapshot.status === "paused"} busy={busy}
            onGuess={(minute) => {
              const { round } = view as MinutoDuelView;
              // Held until a snapshot shows the guess stored (or the round over).
              onSend({ type: "guess", round, minute }, (next) => {
                const shownView = next.view as MinutoDuelView | null;
                return !shownView || shownView.round !== round || shownView.phase !== "guess" || shownView.me?.answered === true;
              });
            }} />
        )}
        {view && !introPhase && snapshot.game === "pistas" && (
          <PistasDuelBoard key={(view as PistasDuelView).round} view={view as PistasDuelView} mySeat={mySeat} names={names} copy={copy} locale={locale} finished={finished || snapshot.status === "paused"}
            onGuess={(text) => onSend({ type: "guess", round: (view as PistasDuelView).round, text })}
            onPass={() => onSend({ type: "pass", round: (view as PistasDuelView).round, clue: (view as PistasDuelView).clue })} />
        )}
      </div>

      <AnimatePresence>
        {error && (
          <motion.p key={error} role="alert" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-sm rounded-xl bg-brand-red-soft/90 px-3 py-2 text-center text-sm font-semibold text-white">
            {copy.errors[error] ?? copy.errors.default}
          </motion.p>
        )}
      </AnimatePresence>

      {awaySeat && (
        <PauseOverlay mine={awaySeat.seat === mySeat} name={names[awaySeat.seat]} copy={copy} secondsLeft={secondsLeft} />
      )}

      {(snapshot.status === "completed" || snapshot.status === "cancelled") && (
        <ResultCard snapshot={snapshot} names={names} copy={copy} locale={locale} onRoom={onRoom} onExit={onLeave} />
      )}

      <LeaveMatchModal open={confirmLeave && live} onStay={onCancelForfeit} onForfeit={onConfirmForfeit} />
    </Shell>
    </DuelStage>
  );
}

export function Shell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-dvh bg-surface-page-alt text-white">
      <div className={cn("mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-4 pt-[max(env(safe-area-inset-top),16px)]", wide && "lg:max-w-7xl")}>{children}</div>
    </div>
  );
}

function seatNames(snapshot: DuelStatePayload, copy: DuelCopy): [string, string] {
  const name = (seat: DuelSeatPayload | undefined) => seat?.username?.trim() || copy.you;
  return [name(snapshot.seats.find((s) => s.seat === 0)), name(snapshot.seats.find((s) => s.seat === 1))];
}

function Scoreboard({ snapshot, names, turnSeat, copy }: { snapshot: DuelStatePayload; names: [string, string]; turnSeat: Seat | null; copy: DuelCopy }) {
  const view = snapshot.view as { scores?: [number, number] } | null;
  const scores = snapshot.result?.scores ?? view?.scores ?? [0, 0];
  const order: Seat[] = [snapshot.mySeat, snapshot.mySeat === 0 ? 1 : 0];
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      {order.map((seat) => {
        const me = seat === snapshot.mySeat;
        const side = me ? "me" : "rival";
        return (
          <div key={seat} className={cn("flex items-center gap-2.5 rounded-2xl px-3 py-2 transition-colors", turnSeat === seat ? SEAT_BG[side] : "bg-white/[0.05]", !me && "flex-row-reverse text-right")}>
            <DuelAvatar size="xs" flair={snapshot.seats.find(s => s.seat === seat)?.flair}
              customization={seatAvatar(snapshot.seats.find((s) => s.seat === seat) ?? { userId: `seat-${seat}`, avatarCustomization: null, avatarUrl: null, isGuest: true })} />
            <div className="min-w-0 flex-1">
              <p className={cn("truncate text-xs font-bold", SEAT_LABEL[side])}>{me ? copy.you : names[seat]}</p>
              <p className="text-2xl font-black leading-none tabular-nums" style={poppins}>{scores[seat]}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Quiet until the last 10 seconds: the clock is there so a match ends, not to rush anyone. */
function Clock({ seconds, copy }: { seconds: number; copy: DuelCopy }) {
  const urgent = seconds <= 10;
  return (
    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-black tabular-nums transition-colors", urgent ? "bg-brand-red-soft/20 text-brand-red-light" : "bg-white/[0.06] text-white/50")} style={poppins}>
      {copy.secondsLeft(seconds)}
    </span>
  );
}

/** A seat has gone (the server paused the match): the clock is its reconnect window, not a game clock. */
function PauseOverlay({ mine, name, copy, secondsLeft }: { mine: boolean; name: string; copy: DuelCopy; secondsLeft: number | null }) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-6" role="status" aria-live="polite">
      <div className="w-full max-w-sm rounded-3xl bg-brand-blue p-6 text-center text-white shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
        <Loader2 className="mx-auto size-7 animate-spin text-white" />
        {mine ? (
          <p className="mt-3 text-base font-bold">{copy.pause.reconnecting}</p>
        ) : (
          <>
            <p className="mt-3 text-lg font-black" style={poppins}>{copy.pause.rivalGone(name)}</p>
            <p className="mt-1 text-sm text-white/85">{copy.pause.waiting}</p>
            {secondsLeft !== null && <p className="mt-3 text-4xl font-black tabular-nums text-white" style={poppins}>{`0:${String(secondsLeft).padStart(2, "0")}`}</p>}
            <p className="mt-2 text-xs text-white/85">{copy.pause.ifNotBack}</p>
          </>
        )}
      </div>
    </div>
  );
}

/** The finished match's rounds (Último keeps none). */
function reviewRows(snapshot: DuelStatePayload, locale: Locale, copy: DuelCopy): ReviewRow[] {
  const who = { me: snapshot.mySeat, locale };
  const view = snapshot.view as { review?: unknown } | null;
  if (!view?.review) return [];
  if (snapshot.game === "minuto") return minutoReview(view.review as MinutoReview, who);
  if (snapshot.game === "pistas") return pistasReview(view.review as PistasReview, who);
  return snapshot.game === "buscaminas" ? buscaminasReview(view.review as BuscaminasReview, { ...who, random: copy.bm.random }) : [];
}

function ResultCard({ snapshot, names, copy, locale, onRoom, onExit }: { snapshot: DuelStatePayload; names: [string, string]; copy: DuelCopy; locale: Locale; onRoom: () => void; onExit: () => void }) {
  const result = snapshot.result;
  const me = snapshot.mySeat;
  const rows = reviewRows(snapshot, locale, copy);
  const game = result && result.reason !== "cancelled" ? reportGameOf(snapshot.game) : null;
  const headline = !result || result.reason === "cancelled" ? copy.result.cancelled
    : result.winnerSeat === null ? copy.result.draw
    : result.winnerSeat === me ? copy.result.win : copy.result.lose;
  const left = result?.leftSeat ?? null;
  const leftName = left === null ? "" : left === me ? copy.you : names[left];
  const byMe = left === me;
  const reason = !result || left === null ? null
    : result.reason === "forfeit" ? (byMe ? copy.result.youForfeit : copy.result.forfeit(leftName))
    : result.reason === "idle" ? (byMe ? copy.result.youIdle : copy.result.idle(leftName))
    : result.reason === "disconnect" ? (byMe ? copy.result.youDisconnect : copy.result.disconnect(leftName))
    : result.reason === "cancelled" ? (byMe ? copy.result.youNoShow : copy.result.noShow(leftName)) : null;
  return (
    <ReportScope target={game && { game, place: "duel", context: snapshot.matchId }} locale={locale} typed={snapshot.game === "pistas" || snapshot.game === "ultimo"} rounds={result && result.reason !== "cancelled" ? rows.length : 0}>
    <div aria-hidden className="fixed inset-0 z-50 bg-black/55" />
    <motion.div role="dialog" aria-modal="true" initial={{ y: 40 }} animate={{ y: 0 }}
      className="fixed inset-x-0 bottom-0 z-[51] mx-auto max-h-[min(88dvh,100%)] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface-page px-5 pt-5 text-white shadow-[0_-12px_40px_rgba(0,0,0,0.5)]">
      <ResultSeats
        seats={names.map((name, index) => {
          const seat = snapshot.seats.find((entry) => entry.seat === index);
          return { name, avatar: seat && seatAvatar(seat), flair: seat?.flair, friendId: index === me || snapshot.status !== "completed" ? null : seatFriendId(seat, "") };
        })}
        me={me} rival={1 - me} youLabel={copy.you} heading={headline}
        outcome={!result || result.reason === "cancelled" ? "cancelled" : result.winnerSeat === null ? "draw" : result.winnerSeat === me ? "win" : "loss"}
        scores={result && result.reason !== "cancelled" ? [result.scores[me], result.scores[1 - me]] : undefined}
      />
      {reason && <p className="mt-3 text-center text-sm text-white/85">{reason}</p>}
      <MatchReview rows={rows} locale={locale} rivalName={names[me === 0 ? 1 : 0]} early={left === null && endedEarly((snapshot.view ?? {}) as Parameters<typeof endedEarly>[0])} />
      <div className="sticky bottom-0 mt-5 bg-surface-page pt-2 pb-[max(env(safe-area-inset-bottom,0px),20px)]">
        <button type="button" onClick={onRoom} className="h-14 w-full rounded-full bg-brand-green text-base font-black uppercase tracking-wide text-white hover:bg-brand-green-deep" style={poppins}>{copy.result.backToRoom}</button>
        <button type="button" onClick={onExit} className="mt-2 h-11 w-full rounded-full bg-white/15 text-sm font-bold uppercase text-white hover:bg-black/15" style={poppins}>{copy.result.exit}</button>
        <ReportFoot />
      </div>
    </motion.div>
    </ReportScope>
  );
}

export { Shell as DuelShell };

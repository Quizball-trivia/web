"use client";

import { LeaveMatchModal } from "@/features/room/LeaveMatchModal";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { aproximadoCopy } from "@/features/aproximado/aproximado.copy";
import { OffSet } from "@/features/stage/set/OffSet";
import { GameBrief } from "@/features/online-kit/GameBrief";
import { countdownReview } from "@/features/online-kit/reviewRows";
import { wordSharedCopy } from "@/features/wordgames/copy";
import type { RoomConnection, RoomGameScreens } from "@/features/wordgames/RoomGameShell";
import { AnswerBox, CountIn, TimeBar, TopBar, poppins, useResendRetained } from "@/features/wordgames/ui";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import { cn } from "@/lib/utils";
import { brandOf, claimCopy } from "./claimDuel.copy";
import { countdownDuelStage } from "./claimDuel.cues";
import { ClaimResults, DuelSeats, useMsLeft, DuelReview } from "./ClaimDuelParts";
import type { CountdownDuelCommand, CountdownDuelView } from "./countdownDuel.view";

interface BoardProps { view: CountdownDuelView; snapshot: RoomStatePayload; room: RoomConnection<CountdownDuelCommand>; locale: string; error: string | null }

function Board({ view, snapshot, room, locale, error }: BoardProps) {
  const c = wordSharedCopy(locale);
  const t = claimCopy(locale).countdown;
  const errors = aproximadoCopy(locale).errors;
  const me = view.mySeat;
  const msLeft = useMsLeft(view.deadline, room.nowMs);
  const secs = Math.ceil(msLeft / 1000);
  const [leaving, setLeaving] = useState(false);
  useResendRetained(room);
  const refused = error ? (t.refused as Record<string, string>)[error] ?? null : null;
  const open = view.phase === "list";
  const here = (seat: number) => view.seats.find((s) => s.seat === seat)?.here ?? 0;
  const list = useRef<HTMLUListElement>(null);
  const count = view.claims.length;
  useEffect(() => { list.current?.scrollTo({ top: 0, behavior: "smooth" }); }, [count]);

  const send = (text: string) => {
    const name = text.trim();
    if (!name || !view.current) return;
    room.send({ type: "name", list: view.list, n: here(me), text: name.slice(0, 60) });
  };

  return (
    <div className="flex flex-1 flex-col">
      <TopBar wrap brand={t.brand} seconds={open ? secs : null} exitLabel={c.leave} onExit={() => setLeaving(true)}
        right={<span className="shrink-0 text-[11px] font-black uppercase tracking-wide text-white/55 tabular-nums" style={poppins}>{t.listOf(view.list + 1, view.totalLists)}</span>} />
      <OffSet><DuelSeats snapshot={snapshot} seats={view.seats} me={me} locale={locale} /></OffSet>
      {view.phase === "intro" && (
        <>
          <CountIn label={c.startsIn} value={Math.max(1, secs)} />
          <GameBrief game="countdown" locale={locale} />
        </>
      )}
      {open && <OffSet><TimeBar className="mt-3" share={msLeft / view.listMs} urgent={msLeft <= 10_000} /></OffSet>}
      {view.current && view.phase !== "over" && (
        <>
          <div className="mt-4 rounded-[20px] bg-brand-blue px-5 py-4 text-center" data-cd-prompt>
            <p className="text-lg font-black leading-snug" style={poppins}>{view.current.prompt}</p>
            <p className="mt-2 text-xs font-bold text-white/75 tabular-nums">{t.found(count, view.current.answers)}</p>
          </div>
          {view.phase === "reveal" && (
            <div className="mt-3 rounded-2xl bg-white/[0.07] px-4 py-3 text-center" data-cd-reveal>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-white/60" style={poppins}>{view.missed?.length === 0 ? t.cleared : t.closed}</p>
              <p className="mt-1 text-3xl font-black tabular-nums" style={poppins}><span className="text-brand-green-light">{here(me)}</span> – <span className="text-brand-blue-light">{view.seats.find((s) => s.seat !== me)?.here ?? 0}</span></p>
              <p className="mt-1 text-xs font-bold text-white/60">{view.list + 1 < view.totalLists ? t.next : t.last}</p>
            </div>
          )}
          <ul ref={list} className="mt-3 flex max-h-[34vh] flex-wrap content-start gap-1.5 overflow-y-auto" aria-live="polite">
            <AnimatePresence initial={false}>
              {[...view.claims].reverse().map((claim) => (
                <motion.li key={claim.name} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 24 }} data-cd-claim={claim.seat === me ? "you" : "rival"}
                  className={cn("rounded-full px-3 py-1.5 text-sm font-bold", claim.seat === me ? "bg-brand-green text-white" : "bg-brand-blue text-white")}>
                  <span className="sr-only">{claim.seat === me ? c.you : c.rival}: </span>{claim.name}
                </motion.li>
              ))}
            </AnimatePresence>
            {open && count === 0 && <li className="w-full py-2 text-center text-sm font-semibold text-white/50">{t.nothing}</li>}
          </ul>
          {view.missed && view.missed.length > 0 && (
            <div className="mt-4" data-cd-missed>
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-white/55" style={poppins}>{t.missed}</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {view.missed.map((name, i) => <li key={`${i}-${name}`} className="flex items-center gap-1 rounded-full border border-dashed border-white/25 px-2.5 py-1 text-xs font-semibold text-white/75"><X className="size-3 text-white/40" aria-hidden />{name}</li>)}
              </ul>
            </div>
          )}
        </>
      )}
      <div className="flex-1" />
      <p role="status" className={cn("min-h-6 text-center text-sm font-bold", error ? "text-brand-red-light" : "text-transparent")} data-cd-refused={refused ? error : undefined}>
        {error && open ? (refused ? (room.refused ? `${room.refused.text}: ${refused}` : refused) : errors[error] ?? errors.default) : ""}
      </p>
      {open && <AnswerBox key={view.list} placeholder={t.placeholder} say={c.say} disabled={!room.connected} note={c.offline} onSubmit={send} className="mt-1" />}
      <LeaveMatchModal open={leaving} onStay={() => setLeaving(false)} onForfeit={() => room.leave()} />
    </div>
  );
}

export const countdownDuelScreens: RoomGameScreens<CountdownDuelView, CountdownDuelCommand> = {
  stage: countdownDuelStage,
  brand: (locale) => brandOf(claimCopy(locale).countdown.brand),
  Board,
  Results: (props) => {
    const t = claimCopy(props.locale).countdown;
    const { view } = props;
    const rival = view.mySeat === 0 ? 1 : 0;
    return (
      <ClaimResults {...props} game="countdown" brand={t.brand} stat={t.stat}>
        {view.review ? <DuelReview rows={countdownReview(view.review, { me: view.mySeat, locale: props.locale })} snapshot={props.snapshot} seats={view.seats} me={view.mySeat} locale={props.locale} /> : (
        <ul className="mt-4 space-y-1.5">
          {view.results.map((r, i) => (
            <li key={i} className="flex items-center justify-between rounded-xl bg-white/[0.07] px-4 py-2 text-sm font-bold">
              <span className="text-white/70">{t.listOf(i + 1, view.totalLists)}</span><span className="tabular-nums" style={poppins}>{r[view.mySeat]} – {r[rival]}</span>
            </li>
          ))}
        </ul>
        )}
      </ClaimResults>
    );
  },
  wide: () => false,
};

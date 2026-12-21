"use client";

import { LeaveMatchModal } from "@/features/room/LeaveMatchModal";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { aproximadoCopy } from "@/features/aproximado/aproximado.copy";
import { OffSet } from "@/features/stage/set/OffSet";
import { useStageSet } from "@/features/stage/set/stageSet";
import { CareerChip } from "@/features/weekend-league/gauntlet/RoundViews";
import { GameBrief } from "@/features/online-kit/GameBrief";
import { careerReview } from "@/features/online-kit/reviewRows";
import { wordSharedCopy } from "@/features/wordgames/copy";
import type { RoomConnection, RoomGameScreens } from "@/features/wordgames/RoomGameShell";
import { AnswerBox, CountIn, Dots, TimeBar, TopBar, poppins, useResendRetained } from "@/features/wordgames/ui";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import { cn } from "@/lib/utils";
import { brandOf, claimCopy } from "./claimDuel.copy";
import { careerDuelStage } from "./claimDuel.cues";
import { ClaimResults, DuelSeats, useMsLeft, DuelReview } from "./ClaimDuelParts";
import type { CareerDuelCommand, CareerDuelView } from "./careerDuel.view";

interface BoardProps { view: CareerDuelView; snapshot: RoomStatePayload; room: RoomConnection<CareerDuelCommand>; locale: string; error: string | null }

function Board({ view, snapshot, room, locale, error }: BoardProps) {
  const c = wordSharedCopy(locale);
  const t = claimCopy(locale).career;
  const errors = aproximadoCopy(locale).errors;
  const me = view.seats.find((s) => s.seat === view.mySeat)!;
  const rival = view.seats.find((s) => s.seat !== view.mySeat)!;
  const msLeft = useMsLeft(view.deadline, room.nowMs);
  const secs = Math.ceil(msLeft / 1000);
  const [leaving, setLeaving] = useState(false);
  const unconfirmed = useResendRetained(room);
  const busy = room.inFlight > 0 || unconfirmed;
  const open = view.phase === "career";
  const left = view.maxTries - me.tries;
  // Beside the stage's own road of crests the column needs no second one; on a phone the club names are read here.
  const onSet = useStageSet() !== null;
  const { reveal } = view;

  return (
    <div className="flex flex-1 flex-col">
      <TopBar wrap brand={t.brand} seconds={open ? secs : null} exitLabel={c.leave} onExit={() => setLeaving(true)}
        right={<span className="shrink-0 text-[11px] font-black uppercase tracking-wide text-white/55 tabular-nums" style={poppins}>{t.careerOf(view.career + 1, view.totalCareers)}</span>} />
      <OffSet><DuelSeats snapshot={snapshot} seats={view.seats} me={view.mySeat} locale={locale} outLabel={t.rivalOut} /></OffSet>
      {view.phase === "intro" && (
        <>
          <CountIn label={c.startsIn} value={Math.max(1, secs)} />
          <GameBrief game="career_path" locale={locale} />
        </>
      )}
      {open && <OffSet><TimeBar className="mt-3" share={msLeft / view.careerMs} urgent={msLeft <= 5_000} /></OffSet>}
      {view.current && view.phase !== "over" && (
        <>
          <p className="mt-4 text-center text-lg font-black" style={poppins}>{t.question}</p>
          <ol className={cn("mt-3 flex flex-wrap items-center justify-center gap-2", onSet && "min-[1600px]:hidden")} data-cp-clubs>
            {view.current.clubs.map((club, i) => (
              <li key={`${view.career}-${i}`} className="flex items-center gap-2">
                <CareerChip item={club} />
                {i < view.current!.clubs.length - 1 && <ArrowRight className="size-4 shrink-0 text-brand-yellow" aria-hidden />}
              </li>
            ))}
          </ol>
        </>
      )}
      {reveal && (
        <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 360, damping: 22 }} data-cp-reveal={reveal.winner === null ? "nobody" : reveal.winner === view.mySeat ? "you" : "rival"}
          className={cn("mt-5 rounded-[20px] px-5 py-4 text-center", reveal.winner === null ? "bg-white/10" : reveal.winner === view.mySeat ? "bg-brand-green" : "bg-brand-blue")}>
          <p className="text-xs font-bold text-white/85">{reveal.winner === null ? t.nobody : reveal.winner === view.mySeat ? t.you : t.rival}</p>
          <p className="mt-1 text-2xl font-black" style={poppins}>{reveal.name}</p>
          <p className="mt-1 text-xs font-bold text-white/65">{view.career + 1 < view.totalCareers ? t.next : t.last}</p>
        </motion.div>
      )}
      <div className="flex-1" />
      {open && (me.out ? (
        <p className="mt-4 rounded-2xl bg-white/[0.07] px-4 py-4 text-center text-sm font-bold text-white/80" role="status" data-cp-out>{me.passed ? t.passed : t.out}</p>
      ) : (
        <>
          <div className="mt-3 flex items-center gap-2">
            <Dots filled={left} total={view.maxTries} tone="you" />
            <span role="status" className={cn("text-sm font-bold", me.tries > 0 ? "text-brand-red-light" : "text-white/70")} data-cp-tries={left}>{me.tries > 0 ? t.wrong(left) : t.tries(left)}</span>
            <button type="button" disabled={busy || !room.connected} onClick={() => room.send({ type: "pass", career: view.career })}
              className="ml-auto min-h-11 shrink-0 rounded-full bg-white/10 px-4 text-xs font-black uppercase tracking-wide text-white hover:bg-white/15 disabled:opacity-50" style={poppins}>{t.pass}</button>
          </div>
          {rival.out && <p className="mt-1 text-center text-xs font-bold text-brand-green-light">{t.rivalOut}</p>}
          <AnswerBox key={view.career} placeholder={c.placeholder} say={c.say} disabled={busy || !room.connected} note={room.connected ? null : c.offline}
            onSubmit={(text) => room.send({ type: "guess", career: view.career, n: me.tries, text: text.trim().slice(0, 60) })} />
        </>
      ))}
      {error && <p role="alert" className="mt-2 text-center text-sm font-semibold text-brand-red-light">{errors[error] ?? errors.default}</p>}
      <LeaveMatchModal open={leaving} onStay={() => setLeaving(false)} onForfeit={() => room.leave()} />
    </div>
  );
}

export const careerDuelScreens: RoomGameScreens<CareerDuelView, CareerDuelCommand> = {
  stage: careerDuelStage,
  brand: (locale) => brandOf(claimCopy(locale).career.brand),
  Board,
  Results: (props) => {
    const t = claimCopy(props.locale).career;
    const { view } = props;
    return (
      <ClaimResults {...props} game="career_path" brand={t.brand} stat={t.stat}>
        {view.review ? <DuelReview rows={careerReview(view.review, { me: view.mySeat, locale: props.locale })} snapshot={props.snapshot} seats={view.seats} me={view.mySeat} locale={props.locale} /> : (
        <ol className="mt-4 space-y-1.5">
          {view.results.map((r) => (
            <li key={r.career} className="flex items-center gap-3 rounded-xl bg-white/[0.07] px-4 py-2 text-sm font-bold">
              <span className={cn("size-2.5 shrink-0 rounded-full", r.winner === null ? "bg-white/25" : r.winner === view.mySeat ? "bg-brand-green-light" : "bg-brand-blue")} aria-hidden />
              <span className="min-w-0 flex-1 truncate">{r.name}</span>
              <span className="shrink-0 text-xs text-white/60">{r.winner === null ? "—" : r.winner === view.mySeat ? wordSharedCopy(props.locale).you : wordSharedCopy(props.locale).rival}</span>
            </li>
          ))}
        </ol>
        )}
      </ClaimResults>
    );
  },
  wide: () => false,
};

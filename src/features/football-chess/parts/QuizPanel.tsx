"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Answer } from "../engine/types";
import css from "../chess.module.css";
import type { ChessController, QuizView } from "../game/controller";
import type { Copy } from "../game/copy";
import { QUIZ_T, ROUNDS, allowed } from "../game/helpers";
import { poppins } from "./Panels";

const shell = "fixed inset-0 z-50 grid place-items-center bg-[rgba(3,6,20,.66)] p-3 backdrop-blur-[3px]";
const card = "relative w-full max-w-[560px] rounded-[20px] bg-surface-page-alt p-[18px] ring-1 ring-white/15 shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)]";

/** Seconds since the question appeared, ticking while it is open. */
function useElapsed(start: number, running: boolean) {
  const [el, setEl] = useState(0);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const tick = () => { setEl((performance.now() - start) / 1000); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [start, running]);
  return el;
}

function Question({ ctl, copy, q }: { ctl: ChessController; copy: Copy; q: QuizView }) {
  const g = copy.g;
  const el = Math.min(QUIZ_T, useElapsed(q.start, !q.verdict));
  const v = q.verdict;
  return (
    <div className={cn(card, css.qin)} style={poppins} role="dialog" aria-labelledby="fc-qtext" data-chess-quiz onClick={() => v && ctl.skipVerdict()}>
      <div className="mb-2.5 flex items-center justify-between gap-2.5 text-[12px] text-white/50">
        <b className="text-[13px] font-extrabold uppercase tracking-wider text-brand-blue-light">{g("quiz.question")}</b>
        <span>{g("quiz.roundOf", { n: q.round, total: ROUNDS })}</span>
      </div>
      <h2 id="fc-qtext" className="mb-3.5 text-[clamp(18px,4.4vw,24px)] font-semibold leading-tight text-white">{q.q.prompt}</h2>
      <div className="relative mb-1.5">
        <div className="h-[5px] overflow-hidden rounded bg-white/10"><i className={css.qbar} style={{ transform: `scaleX(${Math.max(0, 1 - el / QUIZ_T)})` }} /></div>
        {q.marks.map((w) => (
          <span key={w} className={cn(css.tmark, el > w && css.gone)} style={{ left: `${((1 - w / QUIZ_T) * 100).toFixed(1)}%` }}><b>{g("quiz.shotMark", { s: w })}</b></span>
        ))}
      </div>
      <div className={cn("mb-3 flex justify-between text-[12px] tabular-nums text-white/50", q.marks.length && "mt-4")}>
        <span className="text-[15px] font-extrabold text-white" data-chess-timeleft>{Math.max(0, Math.ceil(QUIZ_T - el))}</span>
        <span>{q.marks.length ? g("quiz.beatGold") : g("quiz.rightMoves")}</span>
      </div>
      <div className="grid grid-cols-1 gap-2 min-[521px]:grid-cols-2">
        {q.opts.map((o, k) => {
          const right = !!v && o.ok, wrong = !!v && !o.ok && q.picked === k;
          return (
            <button key={k} type="button" disabled={q.picked != null} onClick={(e) => { e.stopPropagation(); ctl.answer(k); }} data-chess-answer={k}
              className={cn("relative flex min-h-[52px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-[15.5px] font-semibold leading-tight text-white transition-colors",
                right ? "border-brand-green-light bg-brand-green/25" : wrong ? cn("border-brand-red-light bg-brand-red/20", css.wrongShake) : "border-white/20 bg-white/[0.05] enabled:hover:border-brand-blue-soft enabled:hover:bg-brand-blue/25")}>
              <span className={cn("grid size-[22px] shrink-0 place-items-center rounded-md text-[12px] font-bold", right ? "bg-brand-green-light text-black" : wrong ? "bg-brand-red-light text-white" : "bg-white/10 text-white/55")} aria-hidden>{k + 1}</span>
              <span>{o.a}</span>
            </button>
          );
        })}
      </div>
      {v && <Verdict copy={copy} you={v.you} cpu={v.cpu} ns={q.ns} marks={q.marks} />}
    </div>
  );
}

function Verdict({ copy, you, cpu, ns, marks }: { copy: Copy; you: Answer; cpu: Answer; ns: [number, number]; marks: number[] }) {
  const g = copy.g, al2 = allowed(you, cpu);
  const mid = you.ok && cpu.ok ? g(you.t <= cpu.t ? "quiz.youFirst" : "quiz.rivalFirst") : you.ok ? g("quiz.yourMoves") : cpu.ok ? g("quiz.rivalMoves") : g("quiz.nothing");
  const side = (who: string, a: Answer, k: number) => (
    <div className={cn("rounded-[10px] bg-black/25 px-2.5 py-2 text-center text-[13px] font-bold tabular-nums", a.ok ? "text-brand-green-light" : "text-brand-red-light")} data-chess-verdict={k}>
      {who} {a.ok ? <><Check className="inline size-3.5" strokeWidth={3} /> {a.t.toFixed(1)}s</> : <X className="inline size-3.5" strokeWidth={3} />}
      <br /><small className="text-[11.5px] font-semibold text-white/65">{copy.moveCount(a, al2[k], ns[k])}</small>
    </div>
  );
  const need = marks.length ? marks[0] : 0;
  return (
    <>
      <div className="mt-3.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        {side(copy.cap1(g("feed.you")), you, 0)}
        <div className="text-center text-[16px] font-black uppercase leading-tight text-brand-yellow">{mid}</div>
        {side(copy.cap1(g("feed.rival")), cpu, 1)}
      </div>
      {!!need && you.ok && (
        <div className="mt-2 text-center text-[13px] text-white/70">
          {g("quiz.shotNeeded", { s: need })} <b className={you.t <= need ? "text-brand-green-light" : "text-brand-red-light"}>{g(you.t <= need ? "quiz.inTime" : "quiz.tooSlow")}</b>
        </div>
      )}
      <div className="mt-2.5 text-center text-[11.5px] text-white/45">{g("quiz.tapSkip")}</div>
    </>
  );
}

function FullTime({ ctl, copy }: { ctl: ChessController; copy: Copy }) {
  const g = copy.g, s = ctl.s!, st = ctl.stats!;
  const [a, b] = s.sc;
  const stat = (v: string, label: string) => <div className="rounded-xl bg-black/25 px-1.5 py-2.5"><b className="block text-[22px] font-black">{v}</b><small className="text-[11.5px] text-white/50">{label}</small></div>;
  return (
    <div className={cn(card, css.qin, "text-center")} style={poppins} role="dialog" aria-label={g("end.title")} data-chess-fulltime>
      <div className="mb-2.5 flex items-center justify-between gap-2.5 text-[12px] text-white/50">
        <b className="text-[13px] font-extrabold uppercase tracking-wider text-brand-blue-light">{g("end.title")}</b>
        <span>{g("end.sub", { know: copy.knowName(ctl.know), tact: copy.tactName(ctl.tact) })}</span>
      </div>
      <h2 className={cn("text-[44px] font-black uppercase leading-none", a > b ? "text-brand-yellow" : "text-white")}>{g(a > b ? "end.win" : a < b ? "end.lose" : "end.draw")}</h2>
      <div className="mb-3.5 mt-1.5 text-[56px] font-black leading-none tabular-nums">{a} – {b}</div>
      <div className="mb-3.5 grid grid-cols-3 gap-2">
        {stat(`${st.right}/${st.asked}`, g("end.right"))}
        {stat(st.right ? `${(st.time / st.right).toFixed(1)}s` : "–", g("end.speed"))}
        {stat(String(st.moves), g("end.moves"))}
      </div>
      <p className="mb-3.5 text-[13px] text-white/50">{g("end.rivalGot", { n: st.cpuRight, total: ROUNDS })}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => ctl.startMatch()} className="rounded-xl bg-brand-green px-5 py-3 text-[15px] font-extrabold uppercase text-white hover:bg-brand-green-deep" data-chess-again>{g("end.again")}</button>
        <button type="button" onClick={() => ctl.backToLobby()} className="rounded-xl border border-white/20 px-5 py-3 text-[15px] font-extrabold uppercase text-white hover:bg-white/5">{g("end.change")}</button>
      </div>
    </div>
  );
}

export function QuizOverlay({ ctl, copy }: { ctl: ChessController; copy: Copy }) {
  if (ctl.mode === "over" && ctl.s && ctl.stats) return <div className={shell}><FullTime ctl={ctl} copy={copy} /></div>;
  if (!ctl.quiz) return null;
  return <div className={shell}><Question key={ctl.quiz.key} ctl={ctl} copy={copy} q={ctl.quiz} /></div>;
}

"use client";

import { footballText } from '@/components/game/FootballText';
import { latinDigits } from "@/lib/i18n/digits";
import { useState } from "react";
import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { isLongAnswerSet } from "@/components/game/AdaptiveAnswerText";
import type { BoardCopy } from "../board.copy";
import { l10n, type Answer, type Challenge, type ListProgress } from "../board.rules";
import { poppins, primaryButton, ranked } from "../board.style";

const promptFont = { ...poppins, fontWeight: 700, fontSize: "clamp(15px, 4.2vw, 22px)" } as const;
const answerFont = { ...poppins, fontWeight: 600, fontSize: "clamp(14px, 3.8vw, 18px)" } as const;
/** Each answer fades in this long after the one before it (s). */
const ANSWER_STAGGER_S = 0.08;

/** After the card is settled: the viewer's result (null = they did not answer this card) and what it paid. */
export interface Reveal { right: boolean | null; gain: string; note?: string }

/**
 * A question, in the ranked match's look: a blue title pill and timer pill, the prompt box, then the answers
 * (2×2 when short, stacked when long or odd), a year box or a list box. It stays up after you answer (`waiting`), and
 * once the card is settled it shows the right answer and your result (`reveal`).
 */
export function QuestionCard({ card, title, help, copy, locale, onAnswer, secondsLeft, locked, waiting, reveal, progress, onGuess, tight }: {
  card: Challenge; title: string; help?: string; copy: BoardCopy; locale: string; onAnswer: (a: Answer) => void; secondsLeft?: number | null;
  locked?: boolean; waiting?: string; reveal?: Reveal;
  /** A list card: this seat's guesses as the server judged them, and how to send the next one. */
  progress?: Pick<ListProgress, "tried" | "right">; onGuess?: (text: string) => void;
  /** A low screen: small gaps and no line about the stakes, so the question, the clock and four long answers fit. */
  tight?: boolean;
}) {
  const [year, setYear] = useState("");
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const [sentHere, setSent] = useState(false);
  const sent = sentHere || !!locked || !!reveal;
  const answer = (a: Answer) => { if (!sent) { setSent(true); onAnswer(a); } };
  const tried = progress?.tried ?? [];
  const found = progress?.right.filter(Boolean).length ?? 0;
  const options = card.kind === "choice" || card.kind === "false" ? card.options.map((o) => l10n(o, locale)) : [];
  const stacked = options.length % 2 === 1 || isLongAnswerSet(options);
  const correctIndex = card.kind === "choice" || card.kind === "false" ? card.answer : -1;
  const solution = card.kind === "year" ? String(card.answer) : card.kind === "list" ? card.accepted.map((a) => a[0]).join(", ") : null;

  return (
    <motion.section aria-label={title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }} className={cn("grid", tight ? "gap-1.5" : "gap-2.5")}>
      <div className="flex items-stretch gap-2">
        <div className={cn(ranked.pill, "min-w-0 flex-1 px-4 text-center font-black uppercase leading-tight", tight ? "min-h-[34px] py-1 text-sm" : "min-h-[44px] py-2 text-xs sm:text-sm")} style={poppins}>{title}</div>
        {!reveal && secondsLeft !== undefined && secondsLeft !== null && (
          <div className={cn(ranked.pill, "w-16 shrink-0 text-base font-black tabular-nums", secondsLeft <= 5 && "bg-brand-red")} style={poppins}>{secondsLeft}</div>
        )}
      </div>
      {reveal && reveal.right !== null && (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className={cn("flex items-center justify-center gap-2 rounded-[16px] px-4 py-2.5 text-base font-black uppercase", reveal.right ? "bg-brand-green text-black" : "bg-brand-red text-white")} style={poppins}>
          {reveal.right ? <Check className="size-5" /> : <X className="size-5" />}
          <span>{reveal.right ? copy.reveal.right : !sentHere && !locked ? copy.reveal.timeUp : copy.reveal.wrong}</span>
          {reveal.gain && <span className="tabular-nums">· {reveal.gain}</span>}
        </motion.div>
      )}
      {reveal?.note && <p className="px-1 text-center text-xs font-bold text-white/80">{reveal.note}</p>}
      {help && !reveal && !tight && <p className="px-1 text-xs font-semibold text-white/70">{help}</p>}
      <div className={cn(ranked.prompt, tight ? "rounded-[18px] px-3.5 py-2.5" : "min-h-[108px]")} style={promptFont}><p dir="auto" className="min-w-0 leading-snug [overflow-wrap:anywhere]">{footballText(l10n(card.prompt, locale))}</p></div>
      {card.kind === "false" && <p className="px-1 text-xs font-semibold text-white/70">{copy.pickFalse}</p>}

      {options.length > 0 && (
        <div className={cn(tight ? "gap-1.5" : "gap-2.5", stacked ? "flex flex-col" : "grid grid-cols-2 items-stretch")}>
          {options.map((o, i) => (
            <motion.button key={i} type="button" data-answer-option disabled={sent}
              onClick={() => { setPicked(i); answer({ kind: "index", value: i }); }}
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: reveal ? (i === correctIndex || i === picked ? 1 : 0.35) : picked !== null && picked !== i ? 0.4 : 1, y: 0 }} transition={{ duration: 0.25, delay: picked === null && !reveal ? i * ANSWER_STAGGER_S : 0 }}
              className={cn(ranked.answer, tight && "min-h-[48px] px-2.5 py-1", picked === i && ranked.answerPicked, reveal && i === correctIndex && cn(ranked.answerRight, "text-black"), reveal && picked === i && i !== correctIndex && ranked.answerWrong)} style={answerFont}>
              {picked === i && <motion.span aria-hidden initial={{ x: -14, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="absolute left-0 top-1/2 h-12 w-1.5 -translate-y-1/2 rounded-r-md bg-white" />}
              <span dir="auto" className="block w-full leading-tight [overflow-wrap:anywhere]">{footballText(o)}</span>
            </motion.button>
          ))}
        </div>
      )}

      {card.kind === "year" && (
        <>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = Number(year); if (year.length === 4 && Number.isFinite(v)) answer({ kind: "year", value: v }); }}>
            <input inputMode="numeric" maxLength={4} value={year} onChange={(e) => setYear(latinDigits(e.target.value).replace(/\D/g, ""))} placeholder={copy.yearPlaceholder} aria-label={copy.yearPlaceholder} disabled={sent}
              className={cn(ranked.input, "w-32 text-center text-lg tabular-nums")} style={poppins} />
            <button type="submit" disabled={sent || year.length !== 4} className={cn(primaryButton, "flex-1 rounded-[16px]")}>{copy.send}</button>
          </form>
          <p className="px-1 text-xs font-semibold text-white/70">{copy.yearHelp}</p>
        </>
      )}

      {card.kind === "list" && (
        <div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim() && onGuess) { onGuess(typed.trim()); setTyped(""); } }}>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={copy.listPlaceholder} aria-label={copy.listPlaceholder} disabled={sent}
              className={cn(ranked.input, "min-w-0 flex-1 text-sm")} style={poppins} />
            <button type="submit" disabled={sent || !typed.trim()} className={cn(primaryButton, "rounded-[16px] px-4")}>{copy.add}</button>
            <span className={cn(ranked.pill, "px-3 text-sm font-black tabular-nums")} style={poppins}>{copy.listProgress(found, card.need)}</span>
          </form>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {tried.map((n, i) => {
              const ok = progress?.right[i] === true;
              return (
                <li key={i} className={cn("flex min-w-0 max-w-full items-center gap-1 [overflow-wrap:anywhere] rounded-full px-2 py-1 text-xs font-bold text-white", ok ? "bg-brand-green text-black" : "bg-brand-red")}>
                  {ok ? <Check className="size-3" /> : <X className="size-3" />}{n}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {reveal && solution && (
        <p className="rounded-[16px] bg-brand-green px-4 py-2.5 text-center text-sm font-black text-black" style={poppins}>{copy.reveal.correctIs}: {solution}</p>
      )}
      {sent && !reveal && <p className="text-center text-xs font-bold text-white/70">{waiting ?? copy.answered}</p>}
    </motion.section>
  );
}

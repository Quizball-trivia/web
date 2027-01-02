"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";

import { playSfx } from "@/lib/sounds/gameSounds";
import type { BonusAsk, BonusSource } from "./bonus";
import s from "./keeperToy.module.css";

export interface BonusCopy { title: string; line: string; skip: string; right: (amount: string) => string; wrong: string; lost: string; go: string }

/** One question after the whistle: right doubles what was won, wrong takes nothing. The server knows the answer, this page does not. */
export function BonusQuestion({ ask, source, copy, doubled, calm, onDone }: { ask: BonusAsk; source: BonusSource; copy: BonusCopy; doubled: string; calm: boolean; onDone: (right: boolean) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [answer, setAnswer] = useState<{ right: boolean; id: string } | "lost" | null>(null);
  const go = useRef<HTMLButtonElement>(null);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  useEffect(() => { if (answer) go.current?.focus(); }, [answer]);
  const pick = (id: string) => {
    if (picked) return;
    setPicked(id);
    playSfx("kickoffLock");
    source.check(ask, id).then((result) => {
      if (!live.current) return;
      setAnswer(result);
      playSfx(result.right ? "draftCoins" : "wrongAnswer");
    }, () => { if (live.current) setAnswer("lost"); });
  };
  const right = answer !== null && answer !== "lost" && answer.right;
  return (
    <section className={`${s.game} ${s.bonus}`} data-keeper-bonus={answer === null ? "asking" : answer === "lost" ? "lost" : right ? "right" : "wrong"}>
      <motion.div initial={calm ? false : { y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 240, damping: 21 }}>
        <p className={s.bonusTag}>{copy.title}</p>
        <p className={s.bonusLine}>{copy.line}</p>
        <p className={s.topic}>{ask.topic}</p>
        <h1>{ask.prompt}</h1>
        <div className={s.options}>
          {ask.options.map(({ id, text }) => (
            <button key={id} type="button" disabled={picked !== null} onClick={() => pick(id)}
              data-state={answer && answer !== "lost" ? (id === answer.id ? "right" : id === picked ? "wrong" : "rest") : id === picked ? "picked" : undefined}>{text}</button>
          ))}
        </div>
        <p className={s.verdict} role="status" data-right={right || undefined}>{answer === null ? "" : answer === "lost" ? copy.lost : right ? copy.right(doubled) : copy.wrong}</p>
        {answer
          ? <button ref={go} type="button" className={s.go} onClick={() => onDone(right)}>{copy.go}</button>
          : <button type="button" className={s.skip} disabled={picked !== null} onClick={() => onDone(false)}>{copy.skip}</button>}
      </motion.div>
    </section>
  );
}

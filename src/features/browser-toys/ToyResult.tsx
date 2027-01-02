"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";
import { RotateCcw, Share2 } from "lucide-react";

import s from "./toyResult.module.css";

/** The card at the end of a small game: a big number, the name it gets, one picture with a line, three facts. Share, again, and the way on. */
export function ToyResult({ small, big, title, line, picture, back, facts, calm, shareLabel, againLabel, onShare, onAgain, children }: {
  small: string; big: string; title: string; line: string | null; picture: string; /** What lies behind the card. */ back: string; facts: ReadonlyArray<{ name: string; value: string }>;
  calm: boolean; shareLabel: string; againLabel: string; onShare: () => void; onAgain: () => void; children: ReactNode;
}) {
  const top = useRef<HTMLElement>(null);
  // The question before it may have been scrolled down.
  useEffect(() => { top.current?.closest('[role="dialog"]')?.scrollTo(0, 0); top.current?.focus({ preventScroll: true }); }, []);
  return (
    <section ref={top} tabIndex={-1} aria-label={`${small}: ${big}. ${title}`} className={s.end} style={{ "--toy-back": `url("${back}")` } as CSSProperties} data-toy-result>
      <motion.article className={s.card} initial={calm ? false : { scale: 0.86, rotate: -2, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 190, damping: 17 }}>
        <small>{small}</small>
        <strong>{big}</strong>
        <h2>{title}</h2>
        <div className={s.silly}>
          <motion.img src={picture} alt="" initial={calm ? false : { scale: 0, rotate: -160 }} animate={{ scale: 1, rotate: -8 }} transition={{ type: "spring", stiffness: 160, damping: 13, delay: 0.25 }} />
          {line && <p>{line}</p>}
        </div>
        <dl className={s.facts}>{facts.map(({ name, value }) => <div key={name}><dd>{value}</dd><dt>{name}</dt></div>)}</dl>
        <footer>quizball.io</footer>
      </motion.article>
      <div className={s.after}>
        <button type="button" className={s.share} onClick={onShare}><Share2 aria-hidden />{shareLabel}</button>
        <button type="button" className={s.again} onClick={onAgain}><RotateCcw aria-hidden />{againLabel}</button>
      </div>
      {children}
    </section>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { RotateCcw, Share2 } from "lucide-react";

import { loadPicture } from "@/features/browser-toys/sharePicture";
import { useShareCard } from "@/features/browser-toys/useShareCard";
import { playSfx } from "@/lib/sounds/gameSounds";
import { rankIndex, sillyGoal, type Score, type ThingKind } from "./keeperRules";
import { ART } from "./keeperScene";
import type { KeeperCopy } from "./KeeperToy";
import s from "./keeperToy.module.css";

const PICTURE: Partial<Record<ThingKind, string>> = { teapot: "teapot", watermelon: "watermelon", slipper: "slipper", simit: "simit" };

export function KeeperResult({ copy, score, calm, onAgain, next }: { copy: KeeperCopy; score: Score; calm: boolean; onAgain: () => void; next: ReactNode }) {
  const [shown, setShown] = useState(calm ? score.money : 0);
  const still = useRef(calm);
  const rank = copy.ranks[rankIndex(score.money)] ?? "";
  const silly = sillyGoal(score.past);
  const line = silly ? copy.silly[silly]! : score.conceded === 0 ? copy.clean : null;
  const picture = ART + (silly ? PICTURE[silly] : score.conceded === 0 ? "gold-ball" : "glove-open") + ".webp";
  useEffect(() => {
    playSfx(score.money >= 8_000 ? "openingCrowdRoar" : "draftCoins");
    if (still.current) return;
    let frame = 0;
    const start = performance.now();
    const run = (now: number) => {
      const k = Math.min(1, (now - start) / 1200);
      setShown(Math.round((score.money * (1 - (1 - k) ** 3)) / 50) * 50);
      if (k < 1) frame = requestAnimationFrame(run); else setShown(score.money);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [score.money]);
  const facts = [{ name: copy.saves, value: String(score.saved) }, { name: copy.row, value: String(score.best) }, { name: copy.goals, value: String(score.conceded) }];
  const { share, sheet } = useShareCard({
    make: async () => {
      const [back, hero] = await Promise.all([loadPicture(`${ART}pitch.webp`), loadPicture(picture)]);
      return {
        small: copy.earned, big: copy.money(score.money), title: rank, facts: line ? [...facts, { name: silly ? copy.over : copy.sum, value: line }] : facts, game: `${copy.title} · quizball.io`,
        paint: { picture: back }, hero: (g, x, y, size) => { if (hero) g.drawImage(hero, x - size / 2, y - size / 2, size, size); },
      };
    },
    text: `${copy.shareText(copy.money(score.money), rank)} ${typeof window === "undefined" ? "" : window.location.origin + window.location.pathname}`,
    name: "kaleci", copy: copy.sheet,
  });
  return (
    <section className={`${s.game} ${s.end}`} data-keeper-result={score.money}>
      <motion.article className={s.card} initial={calm ? false : { scale: 0.86, rotate: -2, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 190, damping: 17 }}>
        <small>{copy.earned}</small>
        <strong>{copy.money(shown)}</strong>
        <h2>{rank}</h2>
        <div className={s.silly}>
          <motion.img src={picture} alt="" initial={calm ? false : { scale: 0, rotate: -160 }} animate={{ scale: 1, rotate: -8 }} transition={{ type: "spring", stiffness: 160, damping: 13, delay: 0.25 }} />
          {line && <p>{line}</p>}
        </div>
        <dl className={s.facts}>{facts.map(({ name, value }) => <div key={name}><dd>{value}</dd><dt>{name}</dt></div>)}</dl>
        <footer>quizball.io</footer>
      </motion.article>
      <div className={s.after}>
        <button type="button" className={s.share} onClick={share}><Share2 aria-hidden />{copy.share}</button>
        <button type="button" className={s.again} onClick={onAgain}><RotateCcw aria-hidden />{copy.again}</button>
      </div>
      {next}
      {sheet}
    </section>
  );
}

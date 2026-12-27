"use client";

import { motion, useReducedMotion } from "motion/react";
import { footballText } from "@/components/game/FootballText";
import type { QuizBoardTileOwner } from "@/features/mini-games/components/quizBoardUi";
import { cn } from "@/lib/utils";
import { PaperCheck, PaperCross } from "../../game-kit/play/shapes";
import type { QuizBoardQuestion } from "./quizBoardApi";

const ROWS = 3;

/** Lilac headings over paper tiles; a tile taken is turned into its points or a cross. */
export function PaperBoard({ categories, tiles, canPick, onPick }: {
  categories: string[];
  tiles: Array<{ tile: number; value: number; owner: QuizBoardTileOwner }>;
  canPick: boolean;
  onPick: (tile: number) => void;
}) {
  const still = useReducedMotion() ?? false;
  const byIndex = new Map(tiles.map((t) => [t.tile, t]));
  return (
    <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-[auto_repeat(3,minmax(64px,1fr))] gap-2.5 max-lg:max-h-[560px] lg:max-h-[460px] lg:gap-3.5" data-testid="quiz-board-grid">
      {categories.map((category, i) => (
        <div key={`${i}-${category}`} className="flex min-h-16 items-center justify-center rounded-[16px] bg-[var(--lilac)] px-2 py-2 text-center text-[13px] font-extrabold leading-tight text-[var(--navy)] [overflow-wrap:anywhere] max-[359px]:px-1 max-[359px]:text-[11px] lg:text-lg">{category}</div>
      ))}
      {Array.from({ length: ROWS }, (_, row) => categories.map((_, column) => {
        const index = column * ROWS + row;
        const tile = byIndex.get(index);
        if (!tile) return <div key={index} />;
        const used = tile.owner !== null;
        const won = tile.owner === "player";
        return (
          <motion.button
            key={index}
            type="button"
            disabled={!canPick || used}
            onClick={() => onPick(index)}
            data-testid={`quiz-board-tile-${index}`}
            data-owner={tile.owner ?? "open"}
            initial={still ? false : { rotateY: 90, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            transition={{ duration: 0.25, delay: (row + column) * 0.045 }}
            className={cn(
              "relative flex items-center justify-center rounded-[20px] font-black tabular-nums transition-[background-color,rotate,scale] duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70",
              won ? "bg-[var(--leaf)] text-2xl text-[var(--navy)]"
                : used ? "bg-white/[0.07] text-white/35"
                : "bg-[var(--cream)] text-4xl text-[var(--navy)] enabled:hover:-rotate-2 enabled:hover:scale-[1.03] enabled:hover:bg-[var(--sun)] enabled:active:scale-95 lg:text-5xl",
            )}
          >
            {won ? `+${tile.value}` : used ? <PaperCross className="size-8" /> : tile.value}
          </motion.button>
        );
      }))}
    </div>
  );
}

/** The open question: the picked tile grown to a full sheet. `correctIndex` null = not answered yet. */
export function PaperQuestion({ question, selected, correctIndex, locked, onAnswer }: {
  question: QuizBoardQuestion;
  selected: number | null;
  correctIndex: number | null;
  locked: boolean;
  onAnswer: (choice: number) => void;
}) {
  const still = useReducedMotion() ?? false;
  return (
    <motion.div initial={still ? false : { scale: 0.5, rotate: -7, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 21 }} className="flex min-h-0 flex-1 flex-col gap-3 lg:grid lg:max-h-[440px] lg:grid-cols-2 lg:gap-5">
      <div className="relative flex min-h-[130px] flex-1 flex-col items-center justify-center gap-3 rounded-[28px] bg-[var(--sun)] px-6 py-5 text-center text-[var(--navy)]">
        <span className={cn("rounded-full bg-[var(--navy)] px-4 py-1 text-lg font-black tabular-nums text-[var(--sun)]", correctIndex !== null && "opacity-0")}>{question.value}</span>
        {question.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={question.image.url} alt="" className="min-h-[88px] max-h-40 flex-[1_1_88px] rounded-xl object-contain" />
        )}
        <p className={cn("text-balance font-extrabold leading-snug [overflow-wrap:anywhere]", question.prompt.length > 110 ? "text-lg" : "text-xl lg:text-2xl")}>{footballText(question.prompt)}</p>
      </div>
      <div className="grid shrink-0 auto-rows-fr gap-2.5">
        {question.options.map((option, i) => {
          const picked = selected === i;
          const state = correctIndex === null ? (picked ? "picked" : selected === null ? "idle" : "dim") : i === correctIndex ? "correct" : picked ? "wrong" : "dim";
          return (
            <motion.button
              key={i}
              type="button"
              data-testid={`quiz-board-option-${i}`}
              data-state={state}
              disabled={locked || selected !== null || correctIndex !== null}
              onClick={() => onAnswer(i)}
              animate={state === "correct" && !still ? { scale: [1, 1.04, 1] } : state === "wrong" && !still ? { x: [0, -8, 7, -4, 0] } : { scale: 1, x: 0 }}
              transition={{ duration: 0.32 }}
              className={cn(
                "flex min-h-[60px] [@media(max-height:640px)]:min-h-12 items-center justify-between gap-3 rounded-[18px] px-5 py-2.5 text-left text-[17px] font-extrabold leading-tight text-[var(--navy)] transition-[background-color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70",
                state === "correct" ? "bg-[var(--leaf)]" : state === "wrong" ? "bg-[var(--coral)]" : state === "picked" ? "bg-white" : "bg-[var(--cream)] enabled:hover:bg-white",
                state === "dim" && "opacity-35",
              )}
            >
              <span className="[overflow-wrap:anywhere]">{option}</span>
              {state === "correct" && <PaperCheck className="size-6 shrink-0" />}
              {state === "wrong" && <PaperCross className="size-6 shrink-0" />}
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}

"use client";

/**
 * A new title is words, not a picture: it is revealed where it will live — under the member's name — instead of on the
 * tall item card. Before the reveal the plate shows the name over an empty line in the rarity colour; the reveal pops
 * the seal and wipes the words in from the left, then a rule underlines them.
 */
import { motion } from "motion/react";
import type { CollectionEntry } from "@/features/profile/season3/collection/api";
import { GoldMark, type SealMetal } from "@/features/flair/PlayerTitle";
import { titleView } from "@/features/flair/display";
import { useFlairCopy } from "@/features/flair/copy";
import { TICKET_STRIPES } from "@/features/season-road/SeasonRoadBanners";

const NAVY = "#0E1B3D";
const SEAL_INK: Record<SealMetal, string> = { gold: "#FFE58A", animated: "#FFE58A", silver: "#E3E8EF", bronze: "#E9B98C" };

export function TitleReveal({ title, name, color, shown, reduce, onDone }: {
  title: NonNullable<CollectionEntry["title"]>;
  name: string;
  /** The rarity colour (ring, empty line, underline). */
  color: string;
  shown: boolean;
  reduce: boolean;
  onDone: () => void;
}) {
  const { copy, locale } = useFlairCopy();
  const view = titleView(title, copy, locale);
  const seal = (view.seal ?? "gold") as SealMetal;
  const ink = SEAL_INK[seal] ?? SEAL_INK.gold;
  return (
    <div
      className="relative w-[min(86vw,340px)] overflow-hidden rounded-[18px] px-6 pb-7 pt-6 ring-2"
      style={{ backgroundColor: NAVY, backgroundImage: TICKET_STRIPES, ["--tw-ring-color" as string]: shown ? color : "rgba(255,255,255,0.15)" }}
      data-title-reveal={shown ? "shown" : "waiting"}
    >
      <p className="truncate font-poppins text-[26px] font-black uppercase leading-none text-white">{name}</p>
      <div className="relative mt-4 flex min-h-[34px] items-center gap-2.5">
        {!shown && (
          <motion.span
            className="h-[3px] w-full rounded-full"
            style={{ backgroundColor: color }}
            animate={reduce ? undefined : { opacity: [0.35, 0.9, 0.35] }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
        )}
        {shown && (
          <>
            <motion.span
              className="shrink-0"
              initial={reduce ? false : { scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 14 }}
            >
              <GoldMark size={30} metal={seal} />
            </motion.span>
            <motion.span
              className="min-w-0 font-poppins text-[22px] font-extrabold uppercase leading-tight tracking-[0.05em] [overflow-wrap:anywhere]"
              style={{ color: ink }}
              initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
              animate={{ clipPath: "inset(0 0% 0 0)" }}
              transition={{ delay: reduce ? 0 : 0.25, duration: reduce ? 0 : 0.7, ease: [0.4, 0, 0.2, 1] }}
              onAnimationComplete={onDone}
            >
              {view.text}
            </motion.span>
          </>
        )}
      </div>
      {shown && (
        <motion.span
          className="absolute bottom-4 left-6 h-[2px] rounded-full"
          style={{ backgroundColor: color }}
          initial={reduce ? false : { width: 0 }}
          animate={{ width: "calc(100% - 3rem)" }}
          transition={{ delay: reduce ? 0 : 0.85, duration: reduce ? 0 : 0.4 }}
        />
      )}
    </div>
  );
}

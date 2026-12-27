"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Play } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { PartnerGameArt } from "../components/PartnerGameArt";
import { playSfx, stopSfx } from "@/lib/sounds/gameSounds";
import { cn } from "@/lib/utils";
import type { PartnerGameId, PartnerGameTile } from "../api/partnerApi.types";
import { formatPartnerPoints, partnerTileState } from "../components/PartnerGameCard";
import { PartnerPointsCount } from "../components/PartnerPointsCount";
import { PAPER } from "./play/PlayFrame";
import { partnerCopy, toPartnerLocale } from "../partnerCopy";
import { FREECROCO_HOME_PATH, partnerGamePath, partnerGameTitle } from "../partnerGames";
import type { PartnerFinishedPlay } from "./types";

/** The next open game after this one in the home's order, round to the start; the match only when all the others are done. */
export function nextPartnerGame(games: PartnerGameTile[], gameId: PartnerGameId): PartnerGameTile | null {
  const at = games.findIndex((g) => g.gameId === gameId);
  const order = [...games.slice(at + 1), ...games.slice(0, Math.max(at, 0))].filter((g) => partnerTileState(g) === "playable");
  return order.find((g) => g.gameId !== "ranked") ?? order[0] ?? null;
}

/** "+N points" once the server has scored the play; delivery to Freecroco happens server-side (contract §6). */
export function PartnerPlayResult({ gameId, play, games, listedAt }: { gameId: PartnerGameId; play: PartnerFinishedPlay; games: PartnerGameTile[]; /** When the list was read. */ listedAt: number }) {
  const { locale } = useLocale();
  const partnerLocale = toPartnerLocale(locale);
  const copy = partnerCopy(partnerLocale);
  const still = useReducedMotion() ?? false;
  const max = games.find((g) => g.gameId === gameId)?.maxScore ?? null;
  const share = max ? play.score / max : null;
  const mood = play.score === 0 ? "zero" : share !== null && share >= 0.6 ? "great" : "some";
  const next = nextPartnerGame(games, gameId);
  const solos = games.filter((g) => g.gameId !== "ranked" && g.available && g.playsLimit > 0);
  // A list read before this play ended does not know it yet: until the next one its game counts as done.
  const [openedAt] = useState(() => Date.now());
  const unlisted = listedAt <= openedAt;
  const done = solos.filter((g) => (unlisted && g.gameId === gameId) || g.lastResult !== null || partnerTileState(g) === "done").length;

  useEffect(() => {
    const sound = mood === "zero" ? "gameZero" : mood === "great" ? "gameWin" : "gameBank";
    playSfx(sound);
    return () => stopSfx(sound);
  }, [mood]);

  return (
    <div style={PAPER} className="mx-auto mt-5 flex w-full max-w-md flex-col gap-3 font-poppins lg:mt-8 lg:max-w-4xl lg:flex-row lg:items-stretch lg:gap-5" data-testid="partner-result" data-mood={mood}>
      <motion.section
        initial={still ? false : { opacity: 0, y: 14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className={cn("relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-[26px] px-5 py-8 text-center text-[var(--navy)] lg:min-h-[340px]", mood === "great" ? "bg-[var(--sun)]" : mood === "some" ? "bg-[var(--cream)]" : "bg-[var(--lilac)]")}
      >
        {mood === "great" && !still && <Burst />}
        <p className="text-sm font-extrabold">{partnerGameTitle(gameId, partnerLocale)}</p>
        <h1 className="mt-1 text-2xl font-black">{copy.resultHeadline[mood]}</h1>
        <PartnerPointsCount score={play.score} locale={partnerLocale} delayMs={200} className="mt-3 text-[72px] font-black leading-none text-[var(--navy)]" />
        <p className="mt-2 text-sm font-extrabold">{copy.pointsLabel}</p>
        {max !== null && (
          <div className="mt-5 w-full max-w-[260px]">
            <div className="h-3 overflow-hidden rounded-full bg-[var(--navy)]/20" aria-hidden>
              <motion.div className="h-full rounded-full bg-[var(--navy)]" initial={still ? false : { width: 0 }} animate={{ width: `${Math.min(1, play.score / max) * 100}%` }} transition={{ delay: 0.3, duration: 0.8, ease: "easeOut" }} />
            </div>
            <p className="mt-1.5 text-xs font-bold">{copy.upToPoints(formatPartnerPoints(max, partnerLocale))}</p>
          </div>
        )}
      </motion.section>

      <div className="flex flex-col gap-3 lg:w-[340px]">
        {solos.length > 1 && (
          <div className="rounded-2xl bg-white/[0.07] px-4 py-3">
            <p className="text-xs font-bold text-white/85">{copy.gamesDoneToday(String(done), String(solos.length))}</p>
            <div className="mt-2 flex gap-1" aria-hidden>{solos.map((g, i) => <span key={g.gameId} className={cn("h-2 flex-1 rounded-full", i < done ? "bg-[var(--leaf)]" : "bg-white/15")} />)}</div>
          </div>
        )}
        {next && (
          <Link href={partnerGamePath(next.gameId)} data-testid="partner-next-game" className="group flex flex-1 flex-col overflow-hidden rounded-2xl bg-white/[0.07] transition-colors hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
            <span className="relative block h-28 w-full overflow-hidden lg:h-auto lg:min-h-28 lg:flex-1"><PartnerGameArt gameId={next.gameId} className="absolute inset-0 size-full transition-transform duration-300 group-hover:scale-105" /></span>
            <span className="flex items-center gap-3 p-3">
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-white/70">{copy.nextGame}</span><span className="block truncate text-base font-black text-white">{partnerGameTitle(next.gameId, partnerLocale)}</span></span>
              <span className="flex h-12 shrink-0 items-center gap-1.5 rounded-full bg-[var(--sun)] px-5 text-sm font-black text-[var(--navy)]"><Play className="size-4 fill-current" aria-hidden />{copy.play}</span>
            </span>
          </Link>
        )}
        <Link href={FREECROCO_HOME_PATH} className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-white/10 px-5 text-sm font-bold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
          <ArrowLeft className="size-4" aria-hidden />{copy.backToGames}
        </Link>
      </div>
    </div>
  );
}

const COLORS = ["bg-[var(--navy)]", "bg-[var(--leaf)]", "bg-white", "bg-[var(--coral)]"];
function Burst() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 22 }, (_, i) => {
        const turn = (i / 22) * Math.PI * 2;
        const reach = 130 + (i % 4) * 34;
        return (
          <motion.span
            key={i}
            className={cn("absolute left-1/2 top-[45%] h-2.5 w-1.5 rounded-[2px]", COLORS[i % 4])}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(turn) * reach, y: [0, Math.sin(turn) * reach - 40, Math.sin(turn) * reach + 90], opacity: [1, 1, 0], rotate: 260 + i * 40 }}
            transition={{ duration: 1.5, delay: 0.5, ease: "easeOut" }}
          />
        );
      })}
    </div>
  );
}

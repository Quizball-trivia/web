"use client";

import { motion } from "motion/react";
import { Shield } from "lucide-react";

/**
 * A game's own motif on the search screen, drawn while an opponent is being looked for. Games without one draw
 * nothing. Decorative only: hidden from screen readers and still under reduced motion.
 */
export function OnlineSearchScene({ gameId, active, reduced }: { gameId: string; active: boolean; reduced: boolean }) {
  if (gameId === "draft") {
    // Football Draft: a team sheet filling up, place by place.
    return (
      <div aria-hidden className="flex items-end justify-center gap-1.5" data-search-scene="draft">
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.span key={i} className="h-7 w-5 rounded-md border border-white/15 bg-white/5"
            animate={active && !reduced ? { opacity: [0.25, 1, 0.25], y: [0, -3, 0] } : { opacity: 0.6 }} transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }} />
        ))}
      </div>
    );
  }
  if (gameId === "darts501") {
    // Football Darts 501: a board's rings, pulsing outwards.
    return (
      <div aria-hidden className="relative flex size-14 items-center justify-center" data-search-scene="darts501">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="absolute rounded-full border border-white/25" style={{ width: 16 + i * 18, height: 16 + i * 18 }}
            animate={active && !reduced ? { opacity: [0.2, 0.9, 0.2] } : { opacity: 0.5 }} transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.25, ease: "easeInOut" }} />
        ))}
        <span className="size-2 rounded-full bg-brand-yellow" />
      </div>
    );
  }
  if (gameId === "aproximado") {
    // Closest Wins: two guesses closing in on a mark.
    return (
      <div aria-hidden className="relative flex h-10 w-40 items-center" data-search-scene="aproximado">
        <span className="h-px w-full bg-white/20" />
        <span className="absolute left-1/2 h-4 w-px -translate-x-1/2 bg-brand-yellow" />
        {[-1, 1].map((side) => (
          <motion.span key={side} className="absolute left-1/2 size-2.5 rounded-full bg-white/70" style={{ marginLeft: -5 }}
            animate={active && !reduced ? { x: [side * 62, side * 14, side * 62] } : { x: side * 30 }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut", delay: side > 0 ? 0.4 : 0 }} />
        ))}
      </div>
    );
  }
  if (gameId === "countdown") {
    // Countdown: a ring of marks going out one by one.
    return (
      <div aria-hidden className="relative size-14" data-search-scene="countdown">
        {Array.from({ length: 12 }, (_, i) => (
          <motion.span key={i} className="absolute left-1/2 top-1/2 h-2.5 w-1 rounded-full bg-brand-yellow" style={{ transform: `translate(-50%, -50%) rotate(${i * 30}deg) translateY(-22px)` }}
            animate={active && !reduced ? { opacity: [1, 0.2, 1] } : { opacity: 0.7 }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.2, ease: "linear" }} />
        ))}
      </div>
    );
  }
  if (gameId === "career_path") {
    // Career Path: club after club, up to the player nobody has named yet.
    return (
      <div aria-hidden className="flex items-center gap-1.5" data-search-scene="career_path">
        {[0, 1, 2, 3].map((i) => (
          <motion.span key={i} className={i === 3 ? "size-5 rounded-md border-2 border-brand-yellow" : "size-4 rounded-full bg-white/40"}
            animate={active && !reduced ? { opacity: [0.25, 1, 0.25] } : { opacity: 0.7 }} transition={{ duration: 2, repeat: Infinity, delay: i * 0.3, ease: "easeInOut" }} />
        ))}
      </div>
    );
  }
  if (gameId === "minuto") {
    // What Minute?: a match clock's hand going round.
    return (
      <div aria-hidden className="relative flex size-12 items-center justify-center rounded-full border border-white/25" data-search-scene="minuto">
        <motion.span className="absolute left-1/2 top-1/2 h-4 w-px origin-bottom -translate-x-1/2 -translate-y-full bg-brand-yellow"
          animate={active && !reduced ? { rotate: 360 } : { rotate: 40 }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }} />
        <span className="size-1.5 rounded-full bg-white/70" />
      </div>
    );
  }
  if (gameId === "buscaminas") {
    // Football Minesweeper: a small grid of cards turning over one by one.
    return (
      <div aria-hidden className="grid grid-cols-4 gap-1" data-search-scene="buscaminas">
        {Array.from({ length: 8 }, (_, i) => (
          <motion.span key={i} className="size-4 rounded-[5px] border border-white/15 bg-white/5"
            animate={active && !reduced ? { opacity: [0.25, 1, 0.25] } : { opacity: 0.6 }} transition={{ duration: 2, repeat: Infinity, delay: (i * 5 % 8) * 0.2, ease: "easeInOut" }} />
        ))}
      </div>
    );
  }
  if (gameId === "dato_falso") {
    // Football Odd One Out: five options, one of them the odd one.
    return (
      <div aria-hidden className="flex items-center gap-1.5" data-search-scene="dato_falso">
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.span key={i} className={i === 3 ? "size-3 rounded-full bg-brand-yellow" : "size-3 rounded-full bg-white/40"}
            animate={active && !reduced ? { y: [0, i === 3 ? -6 : -2, 0] } : { y: 0 }} transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }} />
        ))}
      </div>
    );
  }
  if (gameId === "name_chain") {
    // Name Chain: links joining one after another.
    return (
      <div aria-hidden className="flex items-center" data-search-scene="name_chain">
        {[0, 1, 2, 3].map((i) => (
          <motion.span key={i} className="-ml-1.5 h-4 w-7 rounded-full border-2 border-white/40 first:ml-0"
            animate={active && !reduced ? { opacity: [0.2, 1, 0.2] } : { opacity: 0.6 }} transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.25, ease: "easeInOut" }} />
        ))}
      </div>
    );
  }
  if (gameId === "conexiones") {
    // Football Connections: four tiles of a group lighting up together.
    return (
      <div aria-hidden className="grid grid-cols-4 gap-1" data-search-scene="conexiones">
        {Array.from({ length: 8 }, (_, i) => (
          <motion.span key={i} className="h-3.5 w-6 rounded-[5px] border border-white/15 bg-white/5"
            animate={active && !reduced ? { opacity: i < 4 ? [0.25, 1, 0.25] : [1, 0.25, 1] } : { opacity: 0.6 }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }} />
        ))}
      </div>
    );
  }
  if (gameId !== "shared_player") return null;
  // Played for Both: two clubs drifting together, the footballer they share between them.
  const drift = (from: number) => (active && !reduced ? { x: [from, 0, from] } : { x: 0 });
  return (
    <div aria-hidden className="flex items-center justify-center gap-3 text-white/70" data-search-scene="shared_player">
      <motion.span animate={drift(-10)} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} className="flex size-11 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
        <Shield className="size-5" />
      </motion.span>
      <span className="text-sm font-black text-brand-yellow">×</span>
      <motion.span animate={drift(10)} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} className="flex size-11 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
        <Shield className="size-5" />
      </motion.span>
    </div>
  );
}

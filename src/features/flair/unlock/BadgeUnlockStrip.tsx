"use client";

/**
 * New badges after a result (the reward sheet): grants made or raised in the last minutes and not seen yet, each once
 * per (badge, grade) in this browser session; marked seen once shown, so the cabinet's dot clears too. Own only.
 */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import { SEASON_3_ENABLED } from "@/lib/config";
import { BadgeMedal } from "../BadgeMedal";
import { useNewBadges } from "../api";
import { useFlairCopy } from "../copy";
import { badgeArtOf, badgeGradeOf, badgeName } from "../display";
import { scopeParamsOf } from "./scope";

const SHOWN_KEY = "qb.badges.shown";
const shownSet = (): Set<string> => {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(SHOWN_KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
};
const remember = (keys: string[]) => {
  try {
    sessionStorage.setItem(SHOWN_KEY, JSON.stringify([...shownSet(), ...keys].slice(-200)));
  } catch {
    // Session only.
  }
};

export function BadgeUnlockStrip({ className }: { className?: string }) {
  const { copy, locale } = useFlairCopy();
  const reduced = useReducedMotion();
  const { badges, markSeen } = useNewBadges(SEASON_3_ENABLED);
  const [already] = useState<Set<string>>(shownSet);
  const fresh = useMemo(
    () => badges.filter((b) => !already.has(`${b.ref}|${b.grade}`) && badgeArtOf(b.badge)),
    [badges, already],
  );
  useEffect(() => {
    if (fresh.length === 0) return;
    remember(fresh.map((b) => `${b.ref}|${b.grade}`));
    void markSeen(fresh.map((b) => b.ref));
  }, [fresh, markSeen]);
  if (fresh.length === 0) return null;
  return (
    <div className={className} data-badge-unlocks>
      <ul className="flex flex-col gap-2 rounded-2xl border border-brand-yellow/25 bg-brand-yellow/[0.06] p-3">
        {fresh.map((b, i) => {
          const params = Object.keys(b.params ?? {}).length > 0 ? b.params : scopeParamsOf(b.scope);
          const name = badgeName({ badge: b.badge, params }, copy, locale);
          return (
            <motion.li key={`${b.ref}|${b.grade}`} className="flex items-center gap-3"
              initial={reduced ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduced ? 0 : 0.12 * i, type: "spring", stiffness: 260, damping: 20 }}>
              <BadgeMedal art={badgeArtOf(b.badge)!} grade={badgeGradeOf(b.badge, b.grade)} size={40} label={name} />
              <div className="min-w-0 flex-1">
                <div className="font-poppins text-[10px] font-black uppercase tracking-[0.14em] text-brand-yellow">{b.grade > 1 ? copy.ui.gradeUp : copy.ui.newBadge}</div>
                <div className="truncate font-poppins text-[14px] font-bold uppercase text-white">{name}</div>
              </div>
            </motion.li>
          );
        })}
      </ul>
      <Link href="/badges" className="mt-1.5 inline-block font-poppins text-[11px] font-bold uppercase tracking-wide text-brand-yellow hover:underline">{copy.ui.seeAll}</Link>
    </div>
  );
}

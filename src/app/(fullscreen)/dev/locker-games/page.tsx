"use client";

/**
 * Dev prototype: the shared locker's items expressed per game (docs/season3/SHARED-LOCKER-PER-GAME.md). `?c=` celebration,
 * `&b=` ball, `&t=` entrance, `&mode=full|short|off` preselect (screenshots). Guarded by NODE_ENV.
 */

import { notFound, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import type { PlayMode } from "@/features/locker-games/clock";
import { BALLS, CELEBRATIONS, ENTRANCES } from "@/features/locker-games/items";
import { LockerGamesLab } from "@/features/locker-games/LockerGamesLab";

/** A known catalogue id, or nothing (an unknown one would show a raw id). */
const known = (list: { id: string }[], id: string | null) => (id && list.some((i) => i.id === id) ? id : undefined);

export default function DevLockerGamesPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense>
      <Lab />
    </Suspense>
  );
}

function Lab() {
  const q = useSearchParams();
  const mode = q.get("mode");
  return (
    <LockerGamesLab
      initial={{
        celebration: known(CELEBRATIONS, q.get("c")),
        ball: known(BALLS, q.get("b")),
        tifo: known(ENTRANCES, q.get("t")),
        mode: mode === "short" || mode === "off" || mode === "full" ? (mode as PlayMode) : undefined,
      }}
    />
  );
}

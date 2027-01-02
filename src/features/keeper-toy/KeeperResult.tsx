"use client";

import { useEffect, type ReactNode } from "react";

import { loadPicture } from "@/features/browser-toys/sharePicture";
import { ToyResult } from "@/features/browser-toys/ToyResult";
import { useCountUp } from "@/features/browser-toys/useCountUp";
import { useShareCard } from "@/features/browser-toys/useShareCard";
import { playSfx } from "@/lib/sounds/gameSounds";
import { rankIndex, sillyGoal, type Score, type ThingKind } from "./keeperRules";
import { ART } from "./keeperScene";
import type { KeeperCopy } from "./KeeperToy";

const PICTURE: Partial<Record<ThingKind, string>> = { teapot: "teapot", watermelon: "watermelon", slipper: "slipper", simit: "simit" };
const BACK = `${ART}pitch.webp`;

export function KeeperResult({ copy, score, calm, onAgain, next }: { copy: KeeperCopy; score: Score; calm: boolean; onAgain: () => void; next: ReactNode }) {
  const shown = useCountUp(score.money, 50, calm);
  const rank = copy.ranks[rankIndex(score.money)] ?? "";
  const silly = sillyGoal(score.past);
  const line = silly ? copy.silly[silly]! : score.conceded === 0 ? copy.clean : null;
  const picture = ART + (silly ? PICTURE[silly] : score.conceded === 0 ? "gold-ball" : "glove-open") + ".webp";
  useEffect(() => { playSfx(score.money >= 8_000 ? "openingCrowdRoar" : "draftCoins"); }, [score.money]);
  const facts = [{ name: copy.saves, value: String(score.saved) }, { name: copy.row, value: String(score.best) }, { name: copy.goals, value: String(score.conceded) }];
  const { share, sheet } = useShareCard({
    make: async () => {
      const [back, hero] = await Promise.all([loadPicture(BACK), loadPicture(picture)]);
      return {
        small: copy.earned, big: copy.money(score.money), title: rank, facts: line ? [...facts, { name: silly ? copy.over : copy.sum, value: line }] : facts, game: `${copy.title} · quizball.io`,
        paint: { picture: back }, hero: (g, x, y, size) => { if (hero) g.drawImage(hero, x - size / 2, y - size / 2, size, size); },
      };
    },
    text: `${copy.shareText(copy.money(score.money), rank)} ${typeof window === "undefined" ? "" : window.location.origin + window.location.pathname}`,
    name: "kaleci", copy: copy.sheet,
  });
  return (
    <ToyResult small={copy.earned} big={copy.money(shown)} title={rank} line={line} picture={picture} back={BACK} facts={facts} calm={calm} shareLabel={copy.share} againLabel={copy.again} onShare={share} onAgain={onAgain}>
      {next}
      {sheet}
    </ToyResult>
  );
}

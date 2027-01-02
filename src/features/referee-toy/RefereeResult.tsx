"use client";

import { useEffect, type ReactNode } from "react";

import { loadPicture } from "@/features/browser-toys/sharePicture";
import { ToyResult } from "@/features/browser-toys/ToyResult";
import { useCountUp } from "@/features/browser-toys/useCountUp";
import { useShareCard } from "@/features/browser-toys/useShareCard";
import { playSfx } from "@/lib/sounds/gameSounds";
import { favourite, mistakes, rankOf, type Decision } from "./refereeRules";
import { ART } from "./refereeScene";
import type { RefereeCopy } from "./RefereeToy";

const BACK = `${ART}side.webp`;

export function RefereeResult({ copy, decisions, mark, videos, calm, onAgain, next }: { copy: RefereeCopy; decisions: readonly Decision[]; mark: number; videos: number; calm: boolean; onAgain: () => void; next: ReactNode }) {
  const shown = useCountUp(mark, 1, calm);
  const rank = copy.ranks[rankOf(mark)] ?? "";
  const wrong = mistakes(decisions), fans = favourite(decisions);
  const line = wrong === 0 ? copy.clean : fans ? copy.fans[fans] : copy.even;
  const picture = ART + (wrong === 0 ? "whistle-hand" : rankOf(mark) === copy.ranks.length - 1 ? "cat-ball" : fans === "blue" ? "dance-blue" : fans === "red" ? "dance" : "granny-ball") + ".webp";
  useEffect(() => { playSfx(mark >= 85 ? "openingCrowdRoar" : "draftCoins"); }, [mark]);
  const facts = [{ name: copy.good, value: String(decisions.length - wrong) }, { name: copy.bad, value: String(wrong) }, { name: copy.video, value: String(videos) }];
  const { share, sheet } = useShareCard({
    make: async () => {
      const [back, hero] = await Promise.all([loadPicture(BACK), loadPicture(picture)]);
      return {
        small: copy.earned, big: copy.mark(mark), title: rank, facts, game: `${copy.title} · quizball.io`, paint: { picture: back },
        hero: (g, x, y, size) => { if (!hero) return; const k = size / Math.max(hero.naturalWidth, hero.naturalHeight), w = hero.naturalWidth * k, h = hero.naturalHeight * k; g.drawImage(hero, x - w / 2, y - h / 2, w, h); },
      };
    },
    text: `${copy.shareText(copy.mark(mark), rank)} ${typeof window === "undefined" ? "" : window.location.origin + window.location.pathname}`,
    name: "hakem", copy: copy.sheet,
  });
  return (
    <ToyResult small={copy.earned} big={copy.mark(shown)} title={rank} line={line} picture={picture} back={BACK} facts={facts} calm={calm} shareLabel={copy.share} againLabel={copy.again} onShare={share} onAgain={onAgain}>
      {next}
      {sheet}
    </ToyResult>
  );
}

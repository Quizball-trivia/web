"use client";

import { useEffect, type ReactNode } from "react";

import { loadPicture } from "@/features/browser-toys/sharePicture";
import { ToyResult } from "@/features/browser-toys/ToyResult";
import { useShareCard } from "@/features/browser-toys/useShareCard";
import { playSfx } from "@/lib/sounds/gameSounds";
import { LEVELS } from "./headBot";
import { winnerOf, type Match, type Side } from "./headRules";
import { ART, headPicture, type Team } from "./headScene";
import type { HeadCopy, Tally } from "./HeadToy";
import s from "./headToy.module.css";

const BACK = `${ART}stadium.webp`;

export function HeadResult({ copy, match, teams, people, round, tally, calm, next, onAgain, onChange }: {
  copy: HeadCopy; match: Match; teams: Record<Side, Team>; people: 1 | 2; round: number; tally: Tally; calm: boolean; next: ReactNode; onAgain: () => void; onChange: () => void;
}) {
  const { left, right } = match.score, best = winnerOf(match) ?? "left", cup = people === 1 && tally.wins === LEVELS.length;
  const title = people === 2 ? copy.winner(teams[best].club.name) : cup ? copy.cup : copy.out(copy.rounds[round]!);
  const line = people === 1 ? (cup ? copy.cupLine : copy.outLine) : match.golden ? copy.goldenLine : Math.abs(left - right) >= 4 ? copy.bigLine : copy.closeLine;
  const big = `${left}–${right}`, picture = headPicture(teams[people === 1 ? "left" : best].face, people === 1 && !cup ? "hit" : "joy");
  const fastest = match.goals.reduce((low, { at }, i) => Math.min(low, at - (match.goals[i - 1]?.at ?? 0)), Infinity);
  const facts = people === 1
    ? [{ name: copy.wins, value: `${tally.wins}/${LEVELS.length}` }, { name: copy.scored, value: String(tally.scored) }, { name: copy.conceded, value: String(tally.conceded) }]
    : [{ name: copy.headers, value: `${match.players.left.headers}–${match.players.right.headers}` }, { name: copy.kicks, value: `${match.players.left.kicks}–${match.players.right.kicks}` }, { name: copy.fastest, value: copy.seconds(Math.max(1, Math.round(fastest / 1000))) }];
  const small = people === 2 || !cup ? `${teams.left.club.name} – ${teams.right.club.name}` : copy.final;
  useEffect(() => { playSfx(people === 2 || cup ? "openingCrowdRoar" : "draftConceded"); }, [people, cup]);
  const { share, sheet } = useShareCard({
    make: async () => {
      const [back, hero] = await Promise.all([loadPicture(BACK), loadPicture(picture)]);
      return {
        small, big, title, facts, game: `${copy.title} · quizball.io`, paint: { picture: back },
        hero: (g, x, y, size) => { if (!hero) return; const k = size / Math.max(hero.naturalWidth, hero.naturalHeight), w = hero.naturalWidth * k, h = hero.naturalHeight * k; g.drawImage(hero, x - w / 2, y - h / 2, w, h); },
      };
    },
    text: `${people === 1 ? copy.shareCup(teams.left.club.name, cup ? null : copy.rounds[round]!) : copy.shareMatch(`${teams.left.club.name} ${big} ${teams.right.club.name}`)} ${typeof window === "undefined" ? "" : window.location.origin + window.location.pathname}`,
    name: "kafa-futbolu", copy: copy.sheet,
  });
  return (
    <ToyResult small={small} big={big} title={title} line={line} picture={picture} back={BACK} facts={facts} calm={calm} shareLabel={copy.share} againLabel={people === 2 ? copy.rematch : copy.again} onShare={share} onAgain={onAgain}>
      <button type="button" className={s.change} onClick={onChange}>{copy.change}</button>
      {next}
      {sheet}
    </ToyResult>
  );
}

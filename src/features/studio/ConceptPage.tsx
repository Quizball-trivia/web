"use client";

import { Play } from "lucide-react";
import { flowPath } from "./protocol";
import { studioGames } from "./catalogue";

/** What someone sees who was sent a concept: the game's name and the ways to play it against bots. */
export function ConceptPage() {
  const game = studioGames()[0];
  if (!game) return <main className="grid min-h-dvh place-items-center bg-surface-page font-poppins text-white">This concept has no game to play.</main>;
  return (
    <main className="grid min-h-dvh place-items-center bg-surface-page px-5 py-10 font-poppins text-white">
      <div className="w-full max-w-md">
        <p className="text-sm font-semibold text-white/60">Concept from the Quizball games team</p>
        <h1 className="mt-1 text-4xl font-black leading-tight">{game.name}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-white/75">Play it against bots. It runs on sample data in your browser: no account, and nothing is saved.</p>
        <ul className="mt-7 space-y-2.5">
          {game.flows.map((flow, i) => (
            <li key={flow.id}>
              <a href={flowPath(game, flow)} className={`flex min-h-14 items-center gap-3 rounded-2xl px-4 py-3 font-bold transition ${i === 0 ? "bg-brand-yellow text-black hover:bg-brand-yellow/90" : "bg-white/10 hover:bg-white/15"}`}>
                <Play className="size-4 shrink-0 fill-current" aria-hidden />
                <span className="min-w-0 flex-1">{flow.name}</span>
                <span className={`text-xs font-semibold ${i === 0 ? "text-black/60" : "text-white/55"}`}>{flow.group}</span>
              </a>
              {flow.hint && <p className="mt-1.5 px-4 text-[13px] leading-snug text-white/60">{flow.hint}</p>}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

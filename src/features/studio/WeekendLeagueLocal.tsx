"use client";

import { CLUB, PLAYERS } from "@/features/playground/fixtures/universe";
import type { SimQuestion } from "@/features/weekend-league/live/useWlSimulated";
import { WlLiveSimFlow } from "@/features/weekend-league/live/WlLiveSimFlow";

const both = (en: string, ka: string) => ({ en, ka });
const same = (text: string) => both(text, text);
const { aurora, brisa, nube } = CLUB;
const [path, hidden] = PLAYERS as readonly string[];
const surname = (name: string) => name.split(" ").at(-1)!.toLowerCase();

/** Invented, one of each round: what the answer is can be worked out from the question, or is said in it. */
const QUESTIONS: SimQuestion[] = [
  { kind: "true_false", points: 100, question: { prompt: both(`${aurora} won 3–1, so four goals were scored.`, `${aurora} 3–1 მოიგო, ანუ ოთხი გოლი გავიდა.`) }, evaluation: { correct_id: "true" } },
  {
    kind: "put_in_order", points: 100,
    question: {
      prompt: both("Order these invented finals, oldest first.", "დაალაგე ეს გამოგონილი ფინალები, ჯერ ყველაზე ძველი."), instruction: both("Oldest first", "ჯერ ყველაზე ძველი"), direction: "asc",
      items: [["c", `${nube} 1990`], ["a", `${aurora} 1950`], ["d", `${aurora} 2010`], ["b", `${brisa} 1970`]].map(([id, label]) => ({ id, label: same(label), emoji: null })),
    },
    evaluation: { order: ["a", "b", "c", "d"] },
  },
  {
    kind: "mcq", points: 100,
    question: { prompt: both(`${nube} have 5 wins and 2 draws. How many points is that?`, `${nube}: 5 მოგება და 2 ფრე. რამდენი ქულაა?`), options: [["a", "15"], ["b", "17"], ["c", "12"], ["d", "19"]].map(([id, text]) => ({ id, text: same(text) })), image: null },
    evaluation: { correct_id: "b" },
  },
  { kind: "career_path", points: 100, question: { clubs: [aurora, brisa, nube, `${path} (sample)`].map(same) }, evaluation: { display_answer: same(path), accepted_answers: [path.toLowerCase(), surname(path)] } },
  {
    kind: "who_am_i", points: 100,
    question: { clues: [both("I am invented.", "მე გამოგონილი ვარ."), both(`I began at ${aurora}.`, `დავიწყე კლუბში ${aurora}.`), both(`I captained ${brisa}.`, `ვიყავი კაპიტანი: ${brisa}.`), both("I wore number 10.", "მეცვა 10 ნომერი."), both(`My name is ${hidden}.`, `ჩემი სახელია ${hidden}.`)].map((content) => ({ content })) },
    evaluation: { display_answer: same(hidden), accepted_answers: [hidden.toLowerCase(), surname(hidden)] },
  },
];

/** One game of a league night, with a simulated crowd. */
export function WeekendLeagueLocal({ onExit }: { onExit: () => void }) {
  return <WlLiveSimFlow onExit={onExit} questions={QUESTIONS} games={1} showControls={false} checkInWindowMs={8_000} />;
}

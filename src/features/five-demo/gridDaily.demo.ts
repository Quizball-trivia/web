/** Dev: a server for the Daily Grid that lives in the page (clubs × countries, a few right names each). */

import type { gridDailyApi, GridDailyGuess, GridDailyRun } from "@/features/grid-daily/gridDaily.api";
import { addDays, releaseDay } from "@/features/grid-daily/gridDaily.logic";
import { normalizeGridAnswerText } from "@/lib/football-grid/typeahead";
import type { FootballGridBoardView, FootballGridCriterionView } from "@/lib/realtime/socket.types";

export const DEMO_DAY = addDays(releaseDay(), -1);
const side = (family: "club" | "country", key: string, labelEn: string, labelKa: string, assetKey: string | null = null): FootballGridCriterionView => ({ id: key, key, family, labelEn, labelKa, assetKey, difficulty: "normal" });

const BOARD: FootballGridBoardView = {
  boardId: "demo", boardVersion: 1, checksum: "demo",
  rows: [side("club", "barcelona", "Barcelona", "ბარსელონა", "fc-barcelona"), side("club", "real-madrid", "Real Madrid", "რეალ მადრიდი", "real-madrid-cf"), side("club", "juventus", "Juventus", "იუვენტუსი", "juventus")],
  columns: [side("country", "br", "Brazil", "ბრაზილია", "br"), side("country", "fr", "France", "საფრანგეთი", "fr"), side("country", "ar", "Argentina", "არგენტინა", "ar")],
};
/** Right names per square; the last word alone is enough. */
export const DEMO_ANSWERS: string[][] = [
  ["Ronaldinho", "Neymar", "Rivaldo", "Dani Alves", "Raphinha", "Romario"], ["Thierry Henry", "Antoine Griezmann", "Ousmane Dembele", "Eric Abidal", "Jules Kounde"], ["Lionel Messi", "Javier Mascherano", "Diego Maradona", "Javier Saviola"],
  ["Kaka", "Marcelo", "Roberto Carlos", "Vinicius Junior", "Rodrygo", "Casemiro", "Ronaldo"], ["Zinedine Zidane", "Karim Benzema", "Kylian Mbappe", "Raphael Varane", "Claude Makelele"], ["Angel Di Maria", "Gonzalo Higuain", "Fernando Redondo", "Alfredo Di Stefano"],
  ["Danilo", "Alex Sandro", "Arthur", "Gleison Bremer", "Emerson"], ["Paul Pogba", "David Trezeguet", "Michel Platini", "Patrice Evra", "Adrien Rabiot"], ["Paulo Dybala", "Carlos Tevez", "Gonzalo Higuain", "Mauro Camoranesi"],
];

export function demoGridDaily(): typeof gridDailyApi {
  let version = 1;
  let left = 9;
  let startedAt: number | null = null;
  let finishedAt: number | null = null;
  const cells: GridDailyRun["state"]["cells"] = Array.from({ length: 9 }, () => null);
  const run = (): GridDailyRun => {
    const score = cells.filter(Boolean).length;
    return {
      run: { id: "demo", version },
      state: { day: DEMO_DAY, number: null, boardId: "demo", cells: [...cells], guessesLeft: left, totalGuesses: 9, startedAt, finishedAt, done: finishedAt !== null, score, speed: 0, ranked: false },
      board: startedAt === null ? null : BOARD,
      serverNow: Date.now(),
    };
  };
  const step = () => { version += 1; return run(); };
  return {
    boards: async () => ({ days: { [DEMO_DAY]: 1, [releaseDay()]: 1 }, rankedFrom: DEMO_DAY }),
    start: async () => run(),
    kickOff: async () => { startedAt = Date.now(); return step(); },
    finish: async () => { finishedAt = Date.now(); return step(); },
    report: async () => true,
    leaderboard: async () => ({ day: DEMO_DAY, players: 0, top: [], me: null }),
    guess: async ({ cellIndex, text }): Promise<GridDailyGuess> => {
      const said = normalizeGridAnswerText(text);
      const name = DEMO_ANSWERS[cellIndex].find((n) => { const full = normalizeGridAnswerText(n); return full === said || full.split(" ").at(-1) === said; });
      const used = !!name && cells.some((c) => c?.name === name);
      left -= 1;
      if (name && !used) cells[cellIndex] = { playerId: `demo-${normalizeGridAnswerText(name)}`, name, nameKa: null, imageUrl: null };
      if (left === 0 || cells.every(Boolean)) finishedAt = Date.now();
      return { ...step(), outcome: used ? "already_used" : name ? "correct" : "wrong" };
    },
  };
}

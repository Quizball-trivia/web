/**
 * What the live games on the Ads site are played with: general football knowledge written for this page (none of it is
 * from the question bank) and the playground's invented footballers, so no real person stands next to an advertiser.
 */
import type { DemoNumber } from "@/features/five-demo/rivalGames";
import { PLAYERS } from "@/features/playground/fixtures/universe";
import type { SkyShotQuestions } from "@/features/studio/SkyShotLocal";
import type { TttBoard, TttCategory, TttContent } from "@/features/ttt-3d/ttt3d.fixtures";
import type { StorySeat } from "@/features/zone-match/storyboard/storyboard.fixtures";
import type { Category, Content } from "@/features/zone-match/zoneMatch.machine";

export const RIVAL_NAME = "Sam";

/* ── Kick Off ── */

export const CAST: Record<"player" | "opponent", StorySeat> = {
  player: { name: "Alex", avatarCustomization: { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" }, rankPoints: null },
  opponent: { name: RIVAL_NAME, avatarCustomization: { skin: "skin_male_dark", jersey: "jersey_red", hair: "hair_short_twists" }, rankPoints: null },
};

/** Category, its emoji, the question, the four options and which of them is right. */
const QUIZ: [string, string, string, [string, string, string, string], number][] = [
  ["World Cup hosts", "🌍", "Which country hosted the 2010 World Cup?", ["Germany", "South Africa", "Brazil", "Russia"], 1],
  ["Famous grounds", "🏟️", "In which city is the San Siro stadium?", ["Rome", "Turin", "Milan", "Naples"], 2],
  ["Nicknames", "💬", "Which national team is called the Azzurri?", ["Italy", "France", "Uruguay", "Greece"], 0],
  ["The laws", "📏", "How long is each half of extra time?", ["5 minutes", "10 minutes", "20 minutes", "15 minutes"], 3],
  ["European titles", "🏆", "Which country won Euro 2004?", ["Portugal", "Greece", "Spain", "Denmark"], 1],
  ["Kits", "👕", "Which national team plays in orange?", ["Netherlands", "Belgium", "Colombia", "Ecuador"], 0],
  ["Penalties", "🎯", "How far is the penalty spot from the goal line?", ["9 metres", "10 metres", "11 metres", "12 metres"], 2],
  ["Early days", "📜", "In which year was the first World Cup played?", ["1920", "1926", "1934", "1930"], 3],
  ["Derbies", "⚔️", "Which city stages the Superclásico?", ["Madrid", "Buenos Aires", "Montevideo", "Santiago"], 1],
  ["Referees", "🟨", "How many yellow cards add up to a sending-off?", ["Two", "Three", "Four", "Five"], 0],
];

export const KICK_OFF_CATEGORIES: Category[] = QUIZ.map(([name, icon], i) => ({ id: `ads-${i}`, name, icon, imageUrl: null }));
export const KICK_OFF_CONTENT: Content = {
  mcqByCategory: Object.fromEntries(QUIZ.map(([, , prompt, options, correctIndex], i) => [`ads-${i}`, [{ id: `ads-${i}-q`, prompt, options, correctIndex }]])),
  fallbackMcqs: [],
  numerics: [{ id: "ads-n", prompt: { en: "How many goals were scored at the 2018 World Cup?" }, unit: { en: "goals" }, value: 169, step: 1, precision: 0 }],
};

/* ── Tic Tac Toe ── */

const heading = (id: string, family: "country" | "wildcard" | "trophy_award", label: string, assetKey: string | null = null): TttCategory =>
  ({ id, label, kind: "honour", color: "#FFFFFF", real: { key: id, family, labelEn: label, labelKa: label, assetKey, difficulty: "normal" } });
const nation = (code: string, label: string) => heading(`country-${code}`, "country", label, code);
const [CUP, NUMBER_TEN, CAPTAIN] = [heading("won-cup", "trophy_award", "National cup"), heading("ten", "wildcard", "Wore number 10"), heading("captain", "wildcard", "Club captain")];

/** Every invented footballer fits every square: a refused answer would put a sheet over the picture. */
const boardOf = (cols: TttBoard["cols"], rows: TttBoard["rows"]): TttBoard => ({ cols, rows, answers: Array.from({ length: 9 }, () => [...PLAYERS]) });
export const TIC_TAC_TOE: TttContent = {
  boards: [
    boardOf([nation("es", "Spain"), nation("ar", "Argentina"), nation("uy", "Uruguay")], [NUMBER_TEN, CAPTAIN, CUP]),
    boardOf([nation("co", "Colombia"), nation("es", "Spain"), nation("cl", "Chile")], [CAPTAIN, CUP, NUMBER_TEN]),
    boardOf([nation("ar", "Argentina"), nation("mx", "Mexico"), nation("es", "Spain")], [CUP, NUMBER_TEN, CAPTAIN]),
  ],
  footballers: PLAYERS.map((name) => ({ name, clubs: [], honours: [] })),
  real: false,
};

/* ── Longshot ── */

export const LONGSHOT: SkyShotQuestions = [
  { question: "Name a country that won the World Cup in the 20th century.", answers: ["Brazil", "Argentina", "Germany", "Italy", "France", "England", "Uruguay"] },
  { question: "Name a country from the South American confederation.", answers: ["Brazil", "Argentina", "Uruguay", "Colombia", "Chile", "Peru", "Ecuador", "Paraguay", "Venezuela", "Bolivia"] },
  { question: "Name a country that won the European Championship by 2024.", answers: ["Spain", "Germany", "Italy", "France", "Portugal", "Netherlands", "Greece", "Denmark", "Soviet Union", "Czechoslovakia"] },
  { question: "Name a country that won the Copa América by 2024.", answers: ["Argentina", "Brazil", "Uruguay", "Chile", "Colombia", "Peru", "Paraguay", "Bolivia"] },
  { question: "Name a country that lost a World Cup final in the 20th century.", answers: ["Germany", "Italy", "Brazil", "Argentina", "Netherlands", "Sweden", "Hungary", "Czechoslovakia"] },
  { question: "Name a host of the World Cup from 1990 to 2022.", answers: ["Brazil", "Qatar", "Russia", "South Africa", "Germany", "France", "Japan", "South Korea", "United States", "Italy"] },
  { question: "Name an African team at the 2022 World Cup.", answers: ["Morocco", "Senegal", "Cameroon", "Ghana", "Tunisia"] },
];
/** What the player answers to each: rare ones, so the ball flies high. */
export const LONGSHOT_SAYS = ["England", "Bolivia", "Denmark", "Peru", "Hungary", "United States", "Tunisia"];

/* ── Closest Wins ── */

export const CLOSEST: DemoNumber[] = [
  { id: "ads-c1", kind: "goals", prompt: "How many goals were scored at the 2022 World Cup?", unit: "goals", precision: 0, exactWithin: 0, value: 172, rival: 145, auto: 168 },
  { id: "ads-c2", kind: "year", prompt: "In which year was the first World Cup played?", unit: "", precision: 0, exactWithin: 0, value: 1930, rival: 1926, auto: 1931 },
  { id: "ads-c3", kind: "goals", prompt: "How many goals were scored at the 2018 World Cup?", unit: "goals", precision: 0, exactWithin: 0, value: 169, rival: 175, auto: 169 },
];

import type { MessageKey } from "@/lib/i18n/messages";

export const ART = "/assets/play-redesign/grid-v2/";
/** The same pictures at 192 pixels, for tiles and rows up to 64 wide. */
export const SMALL_ART = `${ART}s/`;
export interface GameArt {
  slug: string;
  title: string;
  image: string;
  color: string;
}
export const ranked: GameArt[] = [
  { slug: "match", title: "Kick Off", image: "quiz-match.webp", color: "#1645FF" },
  { slug: "mini-football-grid", title: "Tic Tac Toe", image: "mini-football-grid.webp", color: "#FFD23F" },
  { slug: "auction", title: "Auction", image: "auction.webp", color: "#E76F51" },
];
/** The ranked games' names in the viewer's language. */
export const GAME_TITLE_KEY = {
  match: "playSeason3.quizMatch",
  "mini-football-grid": "leaderboard.tabTicTacToe",
  auction: "auction2.title",
} as const satisfies Record<string, MessageKey>;
/** The ranked games' Matchday posters for small tiles: the art, its own paper colour and the ink that reads on it. */
export const RANKED_POSTER: Record<string, { src: string; paper: string; ink: string }> = {
  match: { src: "/assets/play-redesign/matchday/flat/s/kick-off.webp", paper: "#37b209", ink: "#101d39" },
  "mini-football-grid": { src: "/assets/play-redesign/matchday/flat/s/tic-tac-toe.webp", paper: "#dd3f3f", ink: "#fff4da" },
  auction: { src: "/assets/play-redesign/matchday/flat/s/auction.webp", paper: "#6a28b1", ink: "#fff4da" },
};
export const library: GameArt[] = [
  { slug: "football-draft", title: "Football Draft", image: "football-draft.webp", color: "#FF6F61" },
  { slug: "football-darts-501", title: "Football Darts 501", image: "football-darts-501.webp", color: "#8E44AD" },
  { slug: "buscaminas", title: "Football Minesweeper", image: "buscaminas.webp", color: "#F4A261" },
  { slug: "tenable", title: "Football Tenable", image: "tenable.webp", color: "#9B5DE5" },
  {
    slug: "conexiones-futboleras",
    title: "Football Connections",
    image: "conexiones-futboleras.webp",
    color: "#F28AB2",
  },
  { slug: "shared-player", title: "Played for Both", image: "shared-player.webp", color: "#00A6E0" },
  { slug: "minuto", title: "What Minute?", image: "minuto.webp", color: "#F15BB5" },
  { slug: "name-chain", title: "Football Name Chain", image: "name-chain.webp", color: "#FEE440" },
  { slug: "football-horserace", title: "Football Horserace", image: "football-horserace.webp", color: "#C77DFF" },
  { slug: "dato-falso-futbolero", title: "Football Odd One Out", image: "dato-falso.webp", color: "#EF476F" },
  { slug: "pistas", title: "Who Am I?", image: "pistas.webp", color: "#7209B7" },
  { slug: "daily-statSniper", title: "Closest Wins", image: "closest-wins.webp", color: "#E63946" },
  { slug: "football-codenames", title: "Football Codenames", image: "football-codenames.webp", color: "#2A9D8F" },
  { slug: "football-treble", title: "Football Treble", image: "football-treble.webp", color: "#00B4D8" },
  { slug: "daily-careerPath", title: "Career Path", image: "career-path.webp", color: "#FF9F1C" },
  { slug: "daily-cardDetective", title: "Card Detective", image: "card-detective.webp", color: "#06D6A0" },
  { slug: "daily-passChain", title: "Pass Chain", image: "pass-chain.webp", color: "#FFBE0B" },
  { slug: "daily-moneyDrop", title: "Money Drop", image: "money-drop.webp", color: "#2EC4B6" },
  { slug: "daily-countdown", title: "Countdown", image: "countdown.webp", color: "#FF70A6" },
  { slug: "lab-missing-xi", title: "Missing XI", image: "missing-xi.webp", color: "#FB5607" },
  { slug: "mini-guess-the-goal", title: "Guess the Goal", image: "guess-the-goal.webp", color: "#8338EC" },
];

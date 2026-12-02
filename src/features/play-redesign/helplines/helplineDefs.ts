/** Quiz Match helplines: the three from the current build (50/50, Swap Question, Fog) plus the five new ones. */
export type HelplineId = "fifty" | "fans" | "freeze" | "second" | "swap" | "noise" | "shuffle" | "fog";

export interface HelplineDef {
  id: HelplineId;
  name: string;
  what: string;
  coins: number;
  /** Who it changes: your screen, your rival's, or both (Swap Question). */
  targets: "you" | "opponent" | "both";
  color: string;
  deep: string;
}

export const HELPLINES: HelplineDef[] = [
  { id: "fifty", name: "50/50", what: "Two wrong answers disappear", coins: 250, targets: "you", color: "#a78bfa", deep: "#4c1d95" },
  { id: "fans", name: "Ask the Fans", what: "See how the fans answered this question", coins: 200, targets: "you", color: "#3d6bff", deep: "#0e2a9e" },
  { id: "freeze", name: "Freeze Frame", what: "Your timer stops for 5 seconds", coins: 200, targets: "you", color: "#5cc8ff", deep: "#0b5f8a" },
  { id: "second", name: "Second Ball", what: "Answer wrong? You get one more try", coins: 300, targets: "you", color: "#2fd27a", deep: "#0b6b3a" },
  { id: "swap", name: "Swap Question", what: "A new question, for both of you", coins: 200, targets: "both", color: "#2dd4bf", deep: "#115e59" },
  { id: "noise", name: "Crowd Noise", what: "Your opponent's answers shake for 3 seconds", coins: 250, targets: "opponent", color: "#ff5a5a", deep: "#8a1620" },
  { id: "shuffle", name: "Shuffle Press", what: "Your opponent's answers swap places", coins: 250, targets: "opponent", color: "#ffb020", deep: "#8a4b00" },
  { id: "fog", name: "Fog", what: "Your opponent's answers are fogged until they swipe them clear", coins: 250, targets: "opponent", color: "#94a3b8", deep: "#334155" },
];

/** Art: illustrated icons made with Codex's image tool in the store's icon style. */
export const helplineArt = (id: HelplineId) => `/assets/helplines/${id}.webp`;
export const packArt = (packId: string) => `/assets/helplines/packs/${packId}.webp`;

export const HELPLINE_BY_ID = Object.fromEntries(HELPLINES.map((h) => [h.id, h])) as Record<HelplineId, HelplineDef>;

export const PICKS = 3;

export const HEX = "polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0% 50%)";

export function randomPicks(keep: HelplineId[] = []): HelplineId[] {
  const rest = HELPLINES.map((h) => h.id).filter((id) => !keep.includes(id)).sort(() => Math.random() - 0.5);
  return [...keep, ...rest].slice(0, PICKS);
}

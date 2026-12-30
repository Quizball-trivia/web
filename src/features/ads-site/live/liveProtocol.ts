import type { CreativeDraft } from "../api/adsTypes";

/**
 * The home page shows the real games, each playing itself, in a frame of this site (`/live-game/<id>`), so that a game
 * has a window of its own size and its styles stay out of the site's. The page tells the frame whose brand is on the
 * boards; the frame says when it is on screen, or that this device draws the games flat, without boards to show.
 */
export const LIVE_GAMES = [
  { id: "kick-off", label: "Kick Off", line: "One against one. A right answer moves you up the pitch; the next one can be a goal." },
  { id: "tic-tac-toe", label: "Tic Tac Toe", line: "Name a footballer who fits both headings to take the square. Three in a row wins." },
  { id: "longshot", label: "Longshot", line: "Seven kicks a day. The rarer the right answer, the higher the ball flies." },
  { id: "closest-wins", label: "Closest Wins", line: "Every answer is a number. Whoever gets closer takes the point." },
] as const;
export type LiveGameId = (typeof LIVE_GAMES)[number]["id"];
export const isLiveGame = (id: string): id is LiveGameId => LIVE_GAMES.some((game) => game.id === id);
export const LIVE_GAME_PATH = "/live-game";

export type BoardCreative = Required<Pick<CreativeDraft, "text" | "line" | "bg" | "fg">> & { imageUrl: string | null };
/** What the boards show for this creative: "YOUR BRAND" until there is a name or a logo. */
export const boardsOf = (creative: CreativeDraft): BoardCreative => ({
  text: creative.text.trim() || "YOUR BRAND", line: creative.line, bg: creative.bg, fg: creative.fg, imageUrl: creative.imageUrl ?? null,
});

const PAGE = "quizball-ads-page";
const GAME = "quizball-ads-game";
export type FromGame = "open" | "shown" | "flat";

export const toGame = (frame: Window, creative: BoardCreative) => frame.postMessage({ source: PAGE, creative }, window.location.origin);
export const toPage = (type: FromGame) => { if (window.parent !== window) window.parent.postMessage({ source: GAME, type }, window.location.origin); };

export function readFromGame(event: MessageEvent, frame: Window | null): FromGame | null {
  const data = event.data as { source?: unknown; type?: unknown } | null;
  if (!frame || event.source !== frame || event.origin !== window.location.origin || data?.source !== GAME) return null;
  return data.type === "open" || data.type === "shown" || data.type === "flat" ? data.type : null;
}

const HEX = /^#[0-9a-f]{6}$/i;
export function readFromPage(event: MessageEvent): BoardCreative | null {
  const data = event.data as { source?: unknown; creative?: Record<string, unknown> } | null;
  if (event.source !== window.parent || event.origin !== window.location.origin || data?.source !== PAGE || !data.creative) return null;
  const { text, line, bg, fg, imageUrl } = data.creative;
  if (typeof text !== "string" || typeof line !== "string" || typeof bg !== "string" || typeof fg !== "string" || !HEX.test(bg) || !HEX.test(fg)) return null;
  return { text, line, bg, fg, imageUrl: typeof imageUrl === "string" ? imageUrl : null };
}

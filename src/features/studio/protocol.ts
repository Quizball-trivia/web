import type { StudioFlow, StudioGame } from "./types";

/** Messages between the game pages and Game Studio in HQ (the CMS), which shows them in frames on another origin. */
export const STUDIO = "qb-studio";

export interface FeedFlow { id: string; name: string; kind: StudioFlow["kind"]; group: string; note?: string; hint?: string; shot?: number; path: string }
export interface FeedGame { key: string; name: string; cover?: StudioGame["cover"]; flows: FeedFlow[] }
/** `turn`: the number HQ asked for this screen with. None on a page that was loaded with its screen. */
export type StudioMessage = { turn?: number } & (
  | { type: "catalogue"; games: FeedGame[] }
  | { type: "ready"; game: string; flow: string; locale: string }
  | { type: "action"; action: string }
  | { type: "error"; message: string }
  /** A page loaded ahead (`?spare=1`): it waits for `{ source: "qb-hq", open: path, turn }`. */
  | { type: "spare" }
  /** It was asked, and is on its way to that screen. */
  | { type: "opening" });

export function flowPath(game: Pick<StudioGame, "key">, flow: Pick<StudioFlow, "id" | "params">): string {
  return `/dev/studio/play?${new URLSearchParams({ ...flow.params, game: game.key, flow: flow.id })}`;
}

export function feedOf(games: StudioGame[]): FeedGame[] {
  return games.map((g) => ({ key: g.key, name: g.name, cover: g.cover, flows: g.flows.map((f) => ({ id: f.id, name: f.name, kind: f.kind, group: f.group, note: f.note, hint: f.hint, shot: f.shot, path: flowPath(g, f) })) }));
}

/** Nothing here is private (names of screens), and the CSP already decides who may frame the page. */
export function tellStudio(message: StudioMessage): void {
  if (typeof window !== "undefined" && window.parent !== window) window.parent.postMessage({ source: STUDIO, ...message }, "*");
}

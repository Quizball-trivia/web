import type { ReactNode } from "react";
import type { ScenarioContext } from "@/features/playground/types";

export interface FlowContext extends ScenarioContext {
  /** Opened to have its picture taken, with nobody there to play. */
  cover?: boolean;
}

/** One thing to open for a game: a run you play against bots, or one screen held still. */
export interface StudioFlow {
  /** Unique within its game; part of the flow's address. */
  id: string;
  name: string;
  kind: "play" | "screen";
  /** The heading it is listed under ("1v1", "Results"). */
  group: string;
  note?: string;
  /** Said to whoever plays it, above the game: how to play on sample data, for one. */
  hint?: string;
  /** The second of it that its picture shows (else the sixth). */
  shot?: number;
  /** Extra query parameters its page reads. */
  params?: Record<string, string>;
  /** Built from a development harness: left out of staging and of shared concepts. */
  devOnly?: boolean;
  render: (ctx: FlowContext) => ReactNode;
}

export interface StudioGame {
  /** The game's key in HQ's games list (backend harness.games.ts), or its own key when HQ does not list it yet. */
  key: string;
  name: string;
  /** The picture on its card: this flow with the game well under way. `press`: how many times its main button is pressed first (Start). */
  cover?: { flow: string; press?: number; after: number };
  flows: StudioFlow[];
}

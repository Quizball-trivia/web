import { createContext, useContext } from "react";
import type { SessionKind } from "@/lib/analytics/public-games.analytics";

/** What a small game tells its page: a round has begun (the first touch), or is over. */
export type ToyEvent = { type: "start"; /** Against the computer, or a whole game (the usual). */ kind?: SessionKind } | { type: "over"; score: number };
export const ToyEvents = createContext<(event: ToyEvent) => void>(() => undefined);
export const useToyEvents = () => useContext(ToyEvents);

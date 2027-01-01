import { createContext, useContext } from "react";

/** What a small game tells its page: a round has begun (the first touch), or is over. */
export type ToyEvent = { type: "start" } | { type: "over"; score: number };
export const ToyEvents = createContext<(event: ToyEvent) => void>(() => undefined);
export const useToyEvents = () => useContext(ToyEvents);

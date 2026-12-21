import { createContext } from "react";

/** The opening's words; the real opening passes translations (the lab keeps English). */
export const PackLabelsContext = createContext({ fresh: "New", spare: "Spare", shiny: "Shiny", extra: "Extra · Gold" });

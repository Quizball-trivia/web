"use client";

import { createContext, useContext, type ComponentProps } from "react";
import { AnimatePresence } from "motion/react";

/**
 * How a snippet plays: from its first frame (no context), held still on its snapshot frame (`frozen`), or live from
 * that frame on (`resume`). `at` is the snippet's own unit: a loop step, or seconds for Quiz Match.
 */
export interface SnippetFrame {
  at: number;
  frozen: boolean;
}

export const SnippetFrameContext = createContext<SnippetFrame | null>(null);

export const useSnippetFrame = () => useContext(SnippetFrameContext);

/** AnimatePresence whose first children start at their end state when the snippet starts from its snapshot frame. */
export function Presence(props: ComponentProps<typeof AnimatePresence>) {
  const fromFrame = useSnippetFrame() !== null;
  return <AnimatePresence {...props} initial={fromFrame ? false : props.initial} />;
}

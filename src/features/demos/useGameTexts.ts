"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { keepLoading } from "@/lib/recovery/keepLoading";
import type { GameTexts } from "./texts/types";

/** The games' titles and descriptions in the language on screen, for `modeText`; undefined in English or before it loads. */
export function useGameTexts(): GameTexts | undefined {
  return useLocale().dictionary?.gameTexts;
}

type TextsOf = (slug: string) => string[];

/** Every language's texts of a game, loaded with the first search. */
export function useAllGameTexts(searching: boolean): TextsOf | null {
  const [textsOf, setTextsOf] = useState<TextsOf | null>(null);
  useEffect(() => {
    if (!searching || textsOf) return;
    let live = true;
    void keepLoading(() => import("./texts/all")).then((loaded) => { if (live) setTextsOf(() => loaded.allTextsOf); });
    return () => { live = false; };
  }, [searching, textsOf]);
  return textsOf;
}

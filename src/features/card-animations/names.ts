"use client";

import { useCallback } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { useRoadCopy } from "@/features/season-road/copy";
import { CARD_ANIMATION_NAME_KEY, isEarnedCardMove, type CardMoveId } from "./catalog";

/** A card move's name: the catalogue's, or for an earned Road move the Road's own reward name. */
export function useCardMoveName(): (id: CardMoveId) => string {
  const { t } = useLocale();
  const { copy } = useRoadCopy();
  return useCallback((id) => (isEarnedCardMove(id) ? copy.items[id] : t(CARD_ANIMATION_NAME_KEY[id])), [t, copy]);
}

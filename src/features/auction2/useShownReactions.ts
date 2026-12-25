import { useEffect, useRef, useState } from 'react';
import { EMOTE_SHOWN_MS, isEmote } from '@/features/emotes/emotes';
import type { Auction2ReactionKind, Auction2ReactionPayload } from './types';

export interface ShownReaction { key: string; seatId: string; kind: Auction2ReactionKind }

const keyOf = (reaction: Auction2ReactionPayload) => `${reaction.seatId}|${reaction.at}|${reaction.kind}`;

/**
 * The reactions on show now: each stays `shownMs` from when it reached this screen, whatever comes after it, and a
 * manager's new one replaces his last. A Dark Arts emote is a sentence or a small scene: it stays longer. What was sent before the screen opened is not shown as if it were new.
 */
export function useShownReactions(reactions: readonly Auction2ReactionPayload[] | undefined, shownMs: number): ShownReaction[] {
  const [shown, setShown] = useState<ShownReaction[]>([]);
  const seen = useRef<Set<string> | null>(null);
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const list = reactions ?? [];
    if (seen.current === null) { seen.current = new Set(list.map(keyOf)); return; }
    const fresh = list.filter((reaction) => !seen.current!.has(keyOf(reaction)));
    // Only what the list still holds has to be remembered.
    seen.current = new Set(list.map(keyOf));
    for (const reaction of fresh) {
      const key = keyOf(reaction);
      setShown((now) => [...now.filter((entry) => entry.seatId !== reaction.seatId), { key, seatId: reaction.seatId, kind: reaction.kind }]);
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        setShown((now) => now.filter((entry) => entry.key !== key));
      }, isEmote(reaction.kind) ? Math.max(shownMs, EMOTE_SHOWN_MS) : shownMs);
      timers.current.add(timer);
    }
  }, [reactions, shownMs]);
  useEffect(() => {
    const running = timers.current;
    return () => { for (const timer of running) window.clearTimeout(timer); running.clear(); };
  }, []);
  return shown;
}

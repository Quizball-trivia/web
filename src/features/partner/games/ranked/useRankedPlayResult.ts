import { useEffect, useRef, useState } from "react";
import type { PartnerGameApi, PartnerGameScreenProps } from "../../game-kit/types";

export interface PartnerRankedResult {
  playId: string;
  matchId: string | null;
  state: "searching" | "playing" | "settled" | "cancelled";
  score: number | null;
  outcome: "win" | "loss" | "draw" | null;
  terminalCause: string | null;
  refunded: boolean;
}

const RESULT_POLL_MS = 1_500;
const RESULT_POLL_ATTEMPTS = 40;
/** However slow each answer is. */
const RESULT_WAIT_MS = 60_000;

/** What a finished ranked match (`matchId`) was worth, asked for until the server has settled it, and told to the host once. */
export function useRankedPlayResult(api: PartnerGameApi, matchId: string | null, onFinished: PartnerGameScreenProps["onFinished"]) {
  const [result, setResult] = useState<PartnerRankedResult | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (!matchId) return;
    let active = true;
    let attempts = 0;
    const startedAt = performance.now();
    const giveUp = window.setTimeout(() => { if (active) setGaveUp(true); }, RESULT_WAIT_MS);
    let timer: number | undefined;
    const poll = async () => {
      attempts += 1;
      try {
        const next = await api.get<PartnerRankedResult>(`matches/${matchId}/result`);
        if (!active) return;
        setResult(next);
        if (next.state === "settled" || next.state === "cancelled") {
          window.clearTimeout(giveUp);
          setGaveUp(false);
          return;
        }
      } catch {
        // Not settled yet or a transient failure: poll again.
      }
      if (!active) return;
      if (attempts >= RESULT_POLL_ATTEMPTS || performance.now() - startedAt >= RESULT_WAIT_MS) setGaveUp(true);
      else timer = window.setTimeout(() => void poll(), RESULT_POLL_MS);
    };
    void poll();
    return () => {
      active = false;
      window.clearTimeout(giveUp);
      window.clearTimeout(timer);
    };
  }, [api, matchId]);

  useEffect(() => {
    if (result?.state !== "settled" || result.score === null || finishedRef.current) return;
    finishedRef.current = true;
    onFinished({ playId: result.playId, score: result.score }, { ownResultScreen: true });
  }, [onFinished, result]);

  return { result, gaveUp };
}

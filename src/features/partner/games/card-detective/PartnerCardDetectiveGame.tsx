"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { ClueKey, DetectiveCardData } from "@/features/fifa-universe/components/DetectiveCard";
import { QuitGameDialog } from "@/features/daily/QuitGameDialog";
import { playSfx } from "@/lib/sounds/gameSounds";
import { PartnerApiError } from "../../api/partnerApiClient";
import { PartnerGameIntro } from "../../game-kit/PartnerGameIntro";
import { AnswerBar } from "../../game-kit/play/AnswerBar";
import { PlayFrame, Rays } from "../../game-kit/play/PlayFrame";
import { partnerCopy, toPartnerLocale } from "../../partnerCopy";
import type { PartnerGameScreenProps } from "../../game-kit/types";
import type { CdPlayState } from "./cardDetectivePartner.types";
import { useCardDetectiveCopy } from "./cardDetectivePartnerCopy";
import { DetectivePaper, WorthMeter } from "./DetectivePaper";

type Phase = "loading" | "intro" | "deal" | "play" | "result" | "error";

/** A resolved card held on screen before the next one is dealt. */
interface Shown {
  card: DetectiveCardData;
  solved: boolean;
  points: number;
}

function newNonce(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replaceAll("-", "")
    : `${Date.now()}${Math.random().toString(36).slice(2)}`;
}

/** The board for the card being played: only what the server has opened, inert placeholders elsewhere. */
function boardCard(current: NonNullable<CdPlayState["current"]>): DetectiveCardData {
  const c = current.clues;
  return {
    editionLabel: "",
    name: "",
    overall: c.rating ?? 0,
    position: c.position ?? "",
    nation: c.nation?.name ?? "",
    nationCode: c.nation?.code ?? "",
    league: c.league ?? "",
    club: c.club ?? "",
    stats: { pac: c.pac ?? 0, sho: c.sho ?? 0, pas: c.pas ?? 0, dri: c.dri ?? 0, def: c.def ?? 0, phy: c.phy ?? 0 },
    faceUrl: null,
  };
}

/**
 * FIFA Card Detective for Freecroco: a paper player card driven by the server. Every clue purchase,
 * guess and give-up is a request; the browser never holds a card's identity before the server resolves it.
 */
export function PartnerCardDetectiveGame({ api, onFinished, onExit }: PartnerGameScreenProps) {
  const { locale } = useLocale();
  const copy = useCardDetectiveCopy();
  const [phase, setPhase] = useState<Phase>("loading");
  const [play, setPlay] = useState<CdPlayState | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [guessText, setGuessText] = useState("");
  const [showQuit, setShowQuit] = useState(false);
  const [misses, setMisses] = useState(0);
  const streakRef = useRef(0);
  const nonceRef = useRef<string | null>(null);
  const advanceRef = useRef<number | null>(null);
  const reportedRef = useRef(false);

  // The host hands over new callbacks on every render; they must not read the play again.
  const host = useRef({ onFinished, onExit });
  useEffect(() => { host.current = { onFinished, onExit }; });

  const report = useCallback(
    (state: CdPlayState) => {
      if (!state.finished || reportedRef.current) return;
      reportedRef.current = true;
      // A play cancelled by a block (sent: false) has no points to show.
      if (state.finished.sent) host.current.onFinished({ playId: state.finished.playId, score: state.finished.score });
      else host.current.onExit();
    },
    [],
  );

  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; if (advanceRef.current) window.clearTimeout(advanceRef.current); };
  }, []);

  const adopt = useCallback(
    (state: CdPlayState, dealNext: boolean) => {
      setPlay(state);
      setWrong(null);
      // Already over (a retried start, or the idle deadline passed): straight to the host's result.
      if (state.finished) {
        report(state);
        return;
      }
      if (dealNext) {
        setGuessText("");
        setMisses(0);
        setPhase(state.current ? "deal" : "result");
      }
    },
    [report],
  );

  const reload = useCallback(async () => {
    try {
      const { play: open } = await api.get<{ play: CdPlayState | null }>("current");
      setShown(null);
      if (open) adopt(open, true);
      else setPhase("intro");
    } catch {
      setPhase("error");
    }
  }, [adopt, api]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** After a refused or lost action the play itself (finished included) is the truth: show it, or its result. */
  const reconcile = useCallback(
    async (playId: string, shownRef: string | undefined): Promise<boolean> => {
      try {
        const state = await api.get<CdPlayState>(`plays/${playId}`);
        setShown(null);
        adopt(state, state.current?.ref !== shownRef);
        return true;
      } catch {
        return false;
      }
    },
    [adopt, api],
  );

  const fail = useCallback(
    async (err: unknown, playing?: CdPlayState) => {
      if (playing && !(err instanceof PartnerApiError && err.status < 500 && err.code === "invalid_request")) {
        // stale_version / play_not_active, or no answer at all (it may have committed): ask the play.
        if (await reconcile(playing.playId, playing.current?.ref)) return;
      }
      setError(err instanceof PartnerApiError && err.code === "quota_exhausted" ? copy.noPlaysLeft : copy.somethingWrong);
    },
    [copy, reconcile],
  );

  const start = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    if (!nonceRef.current) nonceRef.current = newNonce();
    try {
      adopt(await api.post<CdPlayState>("start", { clientNonce: nonceRef.current }), true);
    } catch (err) {
      if (err instanceof PartnerApiError && err.status < 500) nonceRef.current = null;
      await fail(err);
    } finally {
      setBusy(false);
    }
  };

  /** Shows the card that just resolved, then deals the next one (or ends the play). */
  const resolve = useCallback(
    (state: CdPlayState, solved: boolean) => {
      const done = state.resolved[state.resolved.length - 1];
      setPlay(state);
      setWrong(null);
      if (done) {
        setShown({ card: done.card, solved, points: done.points });
        streakRef.current = solved ? streakRef.current + 1 : 0;
        if (solved) playSfx("playReveal", { rate: 1 + Math.min(4, streakRef.current - 1) * 0.03 });
        else playSfx("playWrong");
      }
      setPhase("result");
      if (advanceRef.current) window.clearTimeout(advanceRef.current);
      advanceRef.current = window.setTimeout(() => {
        advanceRef.current = null;
        if (state.finished) {
          report(state);
          return;
        }
        setShown(null);
        // A name typed while the last answer was on its way is not for this card.
        setGuessText("");
        setMisses(0);
        setPhase("deal");
      }, solved ? 1600 : 2400);
    },
    [report],
  );

  const act = async <T,>(path: string, body: Record<string, unknown>, then: (result: T) => void) => {
    if (!play?.current || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.post<T>(`plays/${play.playId}/${path}`, { ref: play.current.ref, version: play.version, ...body });
      if (!gone.current) then(result);
    } catch (err) {
      await fail(err, play);
    } finally {
      setBusy(false);
    }
  };

  const reveal = (clue: ClueKey) => {
    if (phase !== "play") return;
    void act<CdPlayState>("reveal", { clue }, (state) => {
      playSfx("playPrint", { rate: clue.length === 3 ? 1.2 : 0.95 });
      adopt(state, false);
    });
  };

  const guess = (name: string) => {
    if (phase !== "play" || busy || !name.trim()) return;
    setGuessText("");
    void act<{ correct: boolean; state: CdPlayState }>("guess", { name: name.trim() }, ({ correct, state }) => {
      if (correct) resolve(state, true);
      else {
        adopt(state, false);
        playSfx("playWrong");
        setWrong(name.trim());
        setMisses((n) => n + 1);
      }
    });
  };

  const giveUp = () => {
    if (phase !== "play") return;
    void act<CdPlayState>("skip", {}, (state) => resolve(state, false));
  };

  const quit = async () => {
    setShowQuit(false);
    if (!play || play.state === "finished") return onExit();
    try {
      report(await api.post<CdPlayState>(`plays/${play.playId}/finish`, {}));
    } catch {
      onExit();
    }
  };

  const current = play?.current ?? null;
  const open = useMemo(() => new Set<ClueKey>(current?.open ?? []), [current]);
  if (phase === "loading") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-white/50" aria-hidden />
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="mt-10 flex flex-col items-center gap-4 text-center">
        <p className="font-poppins text-sm text-white/70">{copy.somethingWrong}</p>
        <button type="button" onClick={() => { setPhase("loading"); void reload(); }} className="h-11 rounded-full bg-white px-5 font-poppins text-sm font-semibold text-black">
          {copy.tryAgain}
        </button>
      </div>
    );
  }

  if (phase === "intro") {
    return (
      <PartnerGameIntro
        gameId="card-detective"
        title={copy.title}
        rules={copy.rules}
        startLabel={copy.start}
        backLabel={copy.back}
        busy={busy}
        error={error}
        onStart={start}
        onBack={onExit}
        startTestId="cd-start"
      />
    );
  }

  const boardData = shown?.card ?? (current ? boardCard(current) : null);

  const marks = Array.from({ length: play?.cardCount ?? 10 }, (_, i) => {
    const done = play?.resolved[i];
    return done ? (done.solved ? ("right" as const) : ("wrong" as const)) : null;
  });
  const at = Math.max(0, (play?.resolved.length ?? 0) - (shown ? 1 : 0));

  return (
    <PlayFrame onBack={() => setShowQuit(true)} backLabel={copy.quit} steps={{ index: at, marks }} score={play?.score ?? 0} scoreTestId="cd-score" scoreLabel={partnerCopy(toPartnerLocale(locale)).pointsLabel} locale={toPartnerLocale(locale)} data-testid="cd-play">
      <div className="relative flex min-h-0 flex-1 flex-col gap-3 lg:grid lg:grid-cols-[400px_minmax(0,440px)] lg:content-center lg:items-center lg:justify-center lg:gap-16">
        <div className="contents lg:order-2 lg:flex lg:flex-col lg:gap-5">
          {!shown && current ? <WorthMeter key={current.ref} points={current.points} start={play?.startPoints ?? 100} label={copy.cardPoints(current.points)} /> : <div className="h-6 shrink-0 lg:hidden" />}
          <div className="order-3 shrink-0 lg:order-none">
            {shown ? (
              <motion.p initial={{ scale: 0.92 }} animate={{ scale: 1 }} role="status" className={`relative flex h-16 items-center justify-center gap-3 rounded-[20px] px-4 text-center text-xl font-black leading-tight text-[var(--navy)] ${shown.solved ? "bg-[var(--leaf)]" : "bg-[var(--coral)]"}`}>
                <Rays show={shown.solved} />
                <span className="text-2xl tabular-nums">{shown.points > 0 ? `+${shown.points}` : 0}</span>
              </motion.p>
            ) : (
              <AnswerBar value={guessText} onChange={setGuessText} onSubmit={() => guess(guessText)} placeholder={copy.namePlayer} submitLabel={copy.send} waiting={busy || phase !== "play"} miss={misses} testId="cd-guess-input" />
            )}
            <div className="mt-2 flex min-h-11 items-center justify-between gap-3 lg:mt-3">
              {!shown && (
                <>
                  <span className="line-clamp-2 min-w-0 text-sm font-bold leading-tight text-[var(--coral)]">
                    {error ?? (wrong ? copy.wrongGuess(wrong, play?.wrongGuessCost ?? 15) : null)}
                  </span>
                  <button type="button" onClick={giveUp} disabled={busy || phase !== "play"} data-testid="cd-give-up" className="h-11 shrink-0 rounded-full bg-white/10 px-4 text-sm font-bold text-white transition-colors hover:bg-white/20 disabled:opacity-40">
                    {copy.giveUp}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="relative order-2 min-h-0 flex-1 max-lg:mx-1 max-lg:max-h-[540px] lg:order-1 lg:h-[min(560px,calc(100dvh-130px))] lg:flex-none">
          <AnimatePresence mode="wait">
            {boardData && (
              <DetectivePaper
                key={shown ? play?.resolved[play.resolved.length - 1]?.ref : current?.ref}
                card={boardData}
                open={open}
                costs={play!.clueCosts}
                points={current?.points ?? 0}
                outcome={shown ? (shown.solved ? "solved" : "missed") : null}
                names={copy.clues}
                busy={busy || phase !== "play"}
                onReveal={reveal}
                dealing={phase === "deal"}
                onDealt={() => setPhase((p) => (p === "deal" ? "play" : p))}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
      <QuitGameDialog open={showQuit} onOpenChange={setShowQuit} description={copy.quitBody} onQuit={() => void quit()} />
    </PlayFrame>
  );
}

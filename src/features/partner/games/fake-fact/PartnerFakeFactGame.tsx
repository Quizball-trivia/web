"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { useLocale } from "@/contexts/LocaleContext";
import { datoFalsoCopy } from "@/features/dato-falso/datoFalso.copy";
import { localCard } from "@/features/dato-falso/datoFalso.daily";
import { playSfx } from "@/lib/sounds/gameSounds";
import { PartnerApiError } from "../../api/partnerApiClient";
import { PartnerGameIntro } from "../../game-kit/PartnerGameIntro";
import { PaperButton } from "../../game-kit/play/PaperButton";
import { PlayFrame } from "../../game-kit/play/PlayFrame";
import { partnerCopy, toPartnerLocale } from "../../partnerCopy";
import { serverOffset } from "../quiz-board/quizBoardApi";
import type { PartnerGameScreenProps } from "../../game-kit/types";
import type { FakeFactState } from "./fakeFactPartner.types";
import { useFakeFactCopy } from "./fakeFactPartnerCopy";
import { FakeFactPaper } from "./FakeFactPaper";

type Phase = "loading" | "intro" | "play" | "error";

const STEP_RANK: Record<FakeFactState["step"], number> = { card1: 0, between: 1, card2: 2, done: 3 };
/** How far a play has got: a play only moves forward, so a lower rank is an older response. An ended play is final
 *  (a cancelled one carries no results). */
const progress = (state: FakeFactState) => (state.finished ? 1_000 : state.results.length * 10 + STEP_RANK[state.step]);

function newNonce(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replaceAll("-", "")
    : `${Date.now()}${Math.random().toString(36).slice(2)}`;
}

/** Seconds left to `deadline` on the server's clock (`offset` = server minus this device), ticking. */
function useSecondsLeft(deadline: string | null, offset: number): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!deadline) return;
    const tick = () => setNow(Date.now() + offset);
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 250);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [deadline, offset]);
  return deadline && now !== null ? Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000)) : null;
}

/**
 * Fake Fact for Freecroco: Dato falso's card (claim, five facts, verdict) driven by the server. Card 1 is worth 100;
 * a right card 1 opens a bonus card worth 40. The browser never holds a card's fake before the server settles it.
 */
export function PartnerFakeFactGame({ api, onFinished, onExit }: PartnerGameScreenProps) {
  const { locale } = useLocale();
  const copy = useFakeFactCopy();
  const df = datoFalsoCopy(locale);
  const [phase, setPhase] = useState<Phase>("loading");
  const [play, setPlay] = useState<FakeFactState | null>(null);
  const [offset, setOffset] = useState(0);
  const [selection, setSelection] = useState<{ card: string; option: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Verdicts already shown in full; a new one is told fact by fact first. */
  const [told, setTold] = useState(0);
  /** The last card played on this screen (its clock stays up, stopped, during the verdict). */
  const [opened, setOpened] = useState<string | null>(null);
  const nonceRef = useRef<string | null>(null);
  const reportedRef = useRef(false);
  const playRef = useRef<FakeFactState | null>(null);
  // Today's latest ended play: shown when a start finds no plays left (the sweeper settled it while we were away).
  const lastRef = useRef<FakeFactState | null>(null);

  const offsetRef = useRef<number | null>(null);

  /** `sentAt`: when the request left, so a slow response never makes the countdown show time the server has not got. */
  const adopt = useCallback((state: FakeFactState, sentAt: number) => {
    offsetRef.current = serverOffset(offsetRef.current, state.serverNow, sentAt, Date.now());
    const shown = playRef.current;
    // A slow response from before a newer one (e.g. an expiry read overtaken by opening the bonus) is dropped.
    if (shown && shown.playId === state.playId && progress(state) < progress(shown)) return;
    // A verdict on a card this screen never had open (settled while away) is not told fact by fact.
    const missed = shown !== null && state.results.length > shown.results.length && state.results[state.results.length - 1].card.id !== shown.card?.id;
    if (shown?.playId !== state.playId || missed) setTold(state.results.length);
    if (state.card) setOpened(state.card.id);
    playRef.current = state;
    setOffset(offsetRef.current);
    setPlay(state);
    setPhase("play");
  }, []);

  const report = useCallback(() => {
    if (!play?.finished || reportedRef.current) return;
    reportedRef.current = true;
    // A play cancelled by a block (sent: false) has no points to show.
    if (play.finished.sent) onFinished({ playId: play.finished.playId, score: play.finished.score });
    else onExit();
  }, [onExit, onFinished, play]);

  const reload = useCallback(async () => {
    const sentAt = Date.now();
    try {
      const { play: open, last } = await api.get<{ play: FakeFactState | null; last?: FakeFactState | null }>("current");
      lastRef.current = last ?? null;
      if (open) adopt(open, sentAt);
      else setPhase("intro");
    } catch {
      setPhase("error");
    }
  }, [adopt, api]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** After a refused or lost request the play itself is the truth. */
  const reconcile = useCallback(
    async (playId: string): Promise<FakeFactState | null> => {
      const sentAt = Date.now();
      try {
        const state = await api.get<FakeFactState>(`plays/${playId}`);
        adopt(state, sentAt);
        return state;
      } catch {
        setError(copy.somethingWrong);
        return null;
      }
    },
    [adopt, api, copy.somethingWrong],
  );

  const send = async (path: string, body?: unknown) => {
    if (!play || busy) return;
    setBusy(true);
    setError(null);
    const sentAt = Date.now();
    try {
      adopt(await api.post<FakeFactState>(`plays/${play.playId}/${path}`, body), sentAt);
    } catch (err) {
      if (err instanceof PartnerApiError && err.status < 500 && err.code === "invalid_request") setError(copy.somethingWrong);
      else await reconcile(play.playId);
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    if (!nonceRef.current) nonceRef.current = newNonce();
    const sentAt = Date.now();
    try {
      adopt(await api.post<FakeFactState>("start", { client_nonce: nonceRef.current }), sentAt);
    } catch (err) {
      if (err instanceof PartnerApiError && err.status < 500) nonceRef.current = null;
      if (err instanceof PartnerApiError && err.code === "quota_exhausted" && lastRef.current) {
        adopt(lastRef.current, sentAt);
        return;
      }
      setError(err instanceof PartnerApiError && err.code === "quota_exhausted" ? copy.noPlaysLeft : copy.somethingWrong);
    } finally {
      setBusy(false);
    }
  };

  const seconds = useSecondsLeft(play?.deadline ?? null, offset);
  const playId = play?.playId;
  const deadline = play?.deadline;
  // Failed asks for the same deadline; a new deadline starts again from 0.
  const [expiryMisses, setExpiryMisses] = useState<{ deadline: string | null; n: number }>({ deadline: null, n: 0 });
  const misses = expiryMisses.deadline === deadline ? expiryMisses.n : 0;
  // At 0 the server settles the card (after its 1 s grace): ask for the play then, and again (slower) if that fails.
  useEffect(() => {
    if (!playId || !deadline || seconds !== 0 || misses >= 6) return;
    const id = window.setTimeout(async () => {
      const state = await reconcile(playId);
      // Failed, or answered before the server's own deadline passed (the card is still open): ask again.
      if (!state || (!state.finished && state.deadline === deadline)) setExpiryMisses({ deadline, n: misses + 1 });
    }, 1_300 * (misses + 1));
    return () => window.clearTimeout(id);
  }, [deadline, misses, playId, reconcile, seconds]);

  const hurry = play?.card && seconds !== null && seconds > 0 && seconds <= 5 ? seconds : null;
  useEffect(() => {
    if (hurry !== null) playSfx("gameTick");
  }, [hurry]);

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

  if (phase === "intro" || !play) {
    return (
      <PartnerGameIntro
        gameId="fake-fact"
        title={copy.title}
        rules={copy.rules}
        startLabel={copy.start}
        backLabel={copy.back}
        busy={busy}
        error={error}
        onStart={start}
        onBack={onExit}
        startTestId="ff-start"
      />
    );
  }

  // A pick belongs to the card it was made on: a new card starts with none.
  const selected = selection && selection.card === play.card?.id ? selection.option : null;
  const settled = play.results[play.results.length - 1];
  const onCard = play.card !== null;
  const cardIndex: 0 | 1 = play.step === "card2" || (!onCard && play.results.length === 2) ? 1 : 0;
  const card = onCard ? localCard(play.card!, locale) : settled ? localCard(settled.card, locale) : null;
  const reveal = !onCard && settled ? { fake: String(settled.fake), explain: settled.explain[locale as keyof typeof settled.explain] ?? settled.explain.en } : null;
  const pick = settled?.pick == null ? null : String(settled.pick);
  const fakeLabel = reveal && card ? card.options.find((o) => o.id === reveal.fake)?.label ?? "" : "";
  const isTold = told >= play.results.length;
  const right = settled?.right ?? false;
  const tell = () => {
    setTold(play.results.length);
    if (right) playSfx(play.results.length === 2 ? "playPerfect" : "playBusted");
    else playSfx(settled?.timedOut ? "playTimeup" : "playWrong");
  };
  const marks = [0, 1].map((i) => (i < Math.min(told, play.results.length) ? (play.results[i].right ? ("right" as const) : ("wrong" as const)) : null));

  return (
    <PlayFrame
      onBack={onExit}
      backLabel={copy.back}
      steps={{ index: cardIndex, marks }}
      score={isTold ? play.score : play.score - (settled?.points ?? 0)}
      scoreTestId="ff-score"
      scoreLabel={partnerCopy(toPartnerLocale(locale)).pointsLabel}
      locale={toPartnerLocale(locale)}
      clock={card && opened === card.id ? { left: onCard ? seconds ?? play.cardSeconds : 0, total: play.cardSeconds, stopped: !onCard, key: cardIndex } : null}
      data-testid="ff-play"
    >
      <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-clip px-1.5 pt-1 lg:justify-center">
        <p className="mb-2.5 shrink-0 text-sm font-extrabold text-[var(--lilac)] max-[359px]:hidden lg:text-center">{cardIndex === 0 ? copy.mainCard : copy.bonusCard}</p>
        {card && (
          <FakeFactPaper
            key={card.id}
            card={card}
            copy={df}
            selected={selected}
            reveal={reveal}
            pick={pick}
            disabled={busy || !onCard}
            onSelect={(option) => play.card && setSelection({ card: play.card.id, option })}
            onTold={tell}
          />
        )}
        {onCard ? (
          <div className="mt-auto shrink-0 pt-4 lg:mx-auto lg:mt-0 lg:w-full lg:pt-6 lg:max-w-[420px]">
            {error && <p className="mb-2 text-sm font-semibold text-[var(--coral)]">{error}</p>}
            {seconds === 0 && misses >= 6 && (
              <button type="button" onClick={() => setExpiryMisses({ deadline: deadline ?? null, n: 0 })} className="mb-2 h-11 w-full rounded-full bg-white/10 text-sm font-semibold text-white hover:bg-white/20">
                {copy.tryAgain}
              </button>
            )}
            <PaperButton
              disabled={!selected || busy || seconds === 0}
              onClick={() => {
                if (!selected) return;
                playSfx("playLock");
                void send("answer", { card: cardIndex, option: Number(selected) });
              }}
            >
              {busy ? df.sending : selected ? df.lockIn : df.pickHint}
            </PaperButton>
          </div>
        ) : settled && reveal ? (
          isTold && (
            <motion.section
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              aria-live="polite"
              data-df-verdict={right ? "right" : "wrong"}
              className="mt-3 shrink-0 rounded-[22px] max-lg:mt-auto bg-[var(--cream)] p-4 text-[var(--navy)] max-[359px]:p-3 lg:mt-5 lg:flex lg:items-center lg:gap-6 lg:p-5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-lg font-black leading-tight">{right ? copy.right(settled.points) : pick === null ? df.timeUp(fakeLabel) : df.wrong(fakeLabel, settled.points)}</p>
                <p className="mt-1 text-[15px] font-medium leading-snug max-[359px]:text-[13px]">{reveal.explain}</p>
              </div>
              <div className="mt-3 lg:mt-0 lg:w-[300px]">
                {play.step === "between" ? (
                  <>
                    <PaperButton className="h-14" disabled={busy} onClick={() => { playSfx("playSwipe"); void send("next"); }}>
                      {copy.openBonus} · +40
                    </PaperButton>
                    {seconds !== null && <p className="mt-1.5 text-center text-[13px] font-semibold tabular-nums opacity-80">{copy.bonusWaits(seconds)}</p>}
                  </>
                ) : (
                  <PaperButton className="h-14" onClick={report}>{copy.seeResult}</PaperButton>
                )}
              </div>
            </motion.section>
          )
        ) : (
          <PaperButton className="mt-6" onClick={report}>{copy.seeResult}</PaperButton>
        )}
      </div>
    </PlayFrame>
  );
}

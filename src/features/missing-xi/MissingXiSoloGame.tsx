"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";
import { DailyGameStage } from "@/features/daily/components/DailyGameStage";
import { DailyChallengeHeader } from "@/features/daily/components/DailyChallengeHeader";
import { DailyAnswerInput } from "@/features/daily/components/DailyAnswerInput";
import { DailyChallengeCompleteModal } from "@/features/daily/components/DailyChallengeCompleteModal";
import { QuitGameDialog } from "@/features/daily/QuitGameDialog";
import { fuzzyMatchesAnswer } from "@/lib/answerMatching";
import { footballGridAssetUrl } from "@/lib/football-grid/assets";
import { optimizeSupabaseImage } from "@/lib/images/optimizeSupabaseImage";
import type { MissingXiSession } from "@/lib/domain/dailyChallenge";
import { ARROW_DIRECTIONS, nextOpenSlotId, slotInDirection } from "./missingXi.navigation";
import { LoadingScreen } from "@/components/shared/LoadingScreen";
import { useDailyAttempt } from "@/features/daily/verified/useDailyAttempt";

type XiSquad = MissingXiSession["squads"][number];
type XiSlot = XiSquad["slots"][number];

const MAX_MISSES = 3;
/** Why a squad is over. */
type EndReason = "complete" | "misses" | "time" | "skipped";
const poppins = { fontFamily: "'Poppins', sans-serif" } as const;

/** Face served from the Grid bucket, resized at the storage edge like the
 *  Grid portraits; null (silhouette-free disc) when there is no photo. */
function faceSrc(imageUrl: string | null): string | null {
  // Sources are 320×320; both dimensions are required or the edge resizer
  // returns a 128×320 strip (see the resize note in optimizeSupabaseImage).
  return optimizeSupabaseImage(footballGridAssetUrl(imageUrl), { width: 128, height: 128, quality: 75, format: "webp", resize: "cover" });
}

/** "Rodrigo De Paul" → "De Paul", "Lionel Messi" → "Messi". */
function shortName(name: string): string {
  const tokens = name.split(" ");
  return tokens.length > 2 ? tokens.slice(-2).join(" ") : tokens[tokens.length - 1];
}

/** Solo Missing XI: one squad at a time, tap a shirt, type the starter. */
export function MissingXiSoloGame({
  session,
  onBack,
  onComplete,
  practice = false,
}: {
  session: MissingXiSession;
  onBack: () => void;
  onComplete: (score: number, nextPath?: string) => void;
  /** Sample rounds: skip the member completion modal. */
  practice?: boolean;
}) {
  const { t } = useLocale();
  // Season 3: a server-verified attempt — names are judged on the server; a shirt's name and face arrive once it is
  // named (or the squad is over). null = legacy session.
  const verified = useDailyAttempt(session, { waitsForFirst: true });
  const squads: Array<XiSquad | null> = verified
    ? Array.from({ length: verified.attempt.itemCount }, (_, i) => {
      const view = verified.item<XiSquad>(i);
      if (!view) return null;
      const reveal = verified.reveal<{ slots: Array<{ id: string; name: string; imageUrl: string | null }> }>(i);
      if (!reveal) return view;
      const byId = new Map(reveal.slots.map((slot) => [slot.id, slot]));
      return { ...view, slots: view.slots.map((slot) => ({ ...slot, ...(byId.get(slot.id) ?? {}) })) };
    })
    : session.squads;
  const SECONDS_PER_SQUAD = session.secondsPerSquad;
  const [index, setIndex] = useState(() => verified?.startIndex ?? 0);
  const [claimed, setClaimed] = useState<Record<string, true>>(() => (verified
    ? Object.fromEntries((verified.item<{ claimed?: string[] }>(verified.startIndex)?.claimed ?? []).map((id) => [id, true as const]))
    : {}));
  const [pending, setPending] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [misses, setMisses] = useState(() => (verified ? verified.item<{ misses?: number }>(verified.startIndex)?.misses ?? 0 : 0));
  const [endReason, setEndReason] = useState<EndReason | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(() => verified?.startSeconds(SECONDS_PER_SQUAD) ?? SECONDS_PER_SQUAD);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "miss"; text: string } | null>(null);
  const [totalNamed, setTotalNamed] = useState(() => verified?.pointsBefore(verified.startIndex) ?? 0);
  const [showQuit, setShowQuit] = useState(false);
  const [done, setDone] = useState(false);
  const advanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Keyboard flow: the answer field keeps focus across guesses, arrows walk the shirts.
  const inputWrapRef = useRef<HTMLDivElement | null>(null);
  const shirtRefs = useRef(new Map<string, HTMLButtonElement>());
  const [focusTick, setFocusTick] = useState(0);

  const squad = squads[index];
  const named = Object.keys(claimed).length;
  const selectedSlot = squad?.slots.find((slot) => slot.id === selected) ?? null;

  /** Verified: the server's word that the squad on screen is over. */
  const closing = useRef<ReturnType<NonNullable<typeof verified>["end"]> | null>(null);
  const [advancing, setAdvancing] = useState(false);
  /** Rolling on by itself did not work: the button is there for it. */
  const [stalled, setStalled] = useState(false);
  const stall = () => { setAdvancing(false); setStalled(true); };
  /** The last squad that was ended: a verdict that comes after a skip ends nothing twice. */
  const ended = useRef(-1);
  const advance = async () => {
    if (advancing) return;
    if (advanceRef.current) clearTimeout(advanceRef.current);
    let finished = index + 1 >= squads.length;
    if (verified) {
      setAdvancing(true);
      // A failed one is tried again with each press; the line-up stays until the server has it.
      const over = (await closing.current) ?? (await (closing.current = verified.end(index)));
      if (!over) {
        stall();
        return;
      }
      finished ||= over.state === "finished";
    }
    if (finished) {
      setDone(true);
      return;
    }
    const next = () => {
      closing.current = null;
      setAdvancing(false);
      setStalled(false);
      setIndex(index + 1);
      setClaimed({});
      setRevealed(false);
      setEndReason(null);
      setMisses(0);
      setFeedback(null);
      setTimeLeft(SECONDS_PER_SQUAD);
    };
    // Verified: the next squad is served (and its clock started) only now.
    if (verified) void verified.open(index + 1).then((served) => (served.state === "finished" ? setDone(true) : next()), stall);
    else next();
  };

  // A solved squad rolls on by itself; a skipped, timed-out or missed-out one
  // stays revealed until the player has looked at the line-up and taps Next.
  const finishSquad = (reason: EndReason, alreadyClosed = false) => {
    if (revealed || ended.current >= index) return;
    ended.current = index;
    setRevealed(true);
    setEndReason(reason);
    setFeedback(null);
    setSelected(null);
    setAnswer("");
    // Verified: a squad the player ends (skip, time) ends on the server too, which then names the rest.
    if (verified && !alreadyClosed) closing.current = verified.end(index);
    if (reason === "complete") advanceRef.current = setTimeout(() => void advance(), 2200);
  };

  // Countdown per squad; the tick itself ends the squad at zero so no
  // effect has to react to state (which would set state inside an effect).
  // The clock starts with the squad, not while it is on its way.
  const here = squad != null;
  const finishRef = useRef(finishSquad);
  useEffect(() => {
    finishRef.current = finishSquad;
  });
  // One whose answer was slow, or got lost and was asked for again, has less than the full time left.
  const msLeft = verified?.msLeft;
  useEffect(() => {
    const left = here ? msLeft?.(index) ?? null : null;
    if (left !== null) queueMicrotask(() => setTimeLeft((prev) => Math.min(prev, Math.ceil(left / 1000))));
  }, [here, index, msLeft]);
  useEffect(() => {
    if (revealed || done || !here) return;
    const id = setInterval(() => {
      setTimeLeft((s) => {
        if (s <= 1) {
          clearInterval(id);
          setTimeout(() => finishRef.current("time"), 0);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [revealed, done, index, here]);
  useEffect(() => () => { if (advanceRef.current) clearTimeout(advanceRef.current); }, []);
  // After every guess (and whenever the selected shirt changes) the cursor
  // goes back into the answer field, so a run of names never needs the mouse.
  useEffect(() => {
    inputWrapRef.current?.querySelector("input")?.focus();
  }, [focusTick, selected]);

  // Warm the 11 faces while the squad is being played so the reveal flip
  // shows photos, not loading gaps.
  useEffect(() => {
    if (!squad) return;
    for (const slot of squad.slots) {
      const src = faceSrc(slot.imageUrl);
      if (src) new Image().src = src;
    }
  }, [squad]);

  const isOpenSlot = (slot: XiSlot) => !claimed[slot.id];

  const onAnswerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!squad || !selectedSlot) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setSelected(null);
      shirtRefs.current.get(selectedSlot.id)?.focus();
      return;
    }
    // ↑ moves to the formation line ahead (towards attack), ↓ to the line behind; ←/→ stay with the caret.
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    // Same moves as on the pitch: they stop at its ends (only the post-answer "next empty shirt" wraps round).
    const nextId = slotInDirection(squad.slots, isOpenSlot, selectedSlot.id, event.key === "ArrowUp" ? "up" : "down");
    if (nextId) setSelected(nextId);
  };

  const onShirtKeyDown = (event: KeyboardEvent<HTMLButtonElement>, slotId: string) => {
    const direction = ARROW_DIRECTIONS[event.key];
    if (!squad || !direction) return;
    event.preventDefault();
    const targetId = slotInDirection(squad.slots, isOpenSlot, slotId, direction);
    if (targetId) shirtRefs.current.get(targetId)?.focus();
  };

  const submit = () => {
    if (!squad || !selectedSlot || revealed || !answer.trim() || pending) return;
    if (verified) {
      const text = answer.trim();
      const slot = selectedSlot;
      setAnswer("");
      setPending(true);
      void verified.act<{ ok: boolean; slotId?: string; name?: string; misses?: number; stale?: boolean }>(index, { type: "name", slotId: slot.id, text })
        .then((step) => {
          if (step.feedback?.ok) {
            const next = { ...claimed, [slot.id]: true as const };
            setClaimed(next);
            setTotalNamed((n) => n + 1);
            setFeedback({ kind: "ok", text: `${step.feedback.name ?? ""} · ${slot.position}` });
            if (step.resolved) finishSquad("complete", true);
            else setSelected(nextOpenSlotId(squad.slots, (s) => !next[s.id], slot.id));
          } else if (step.feedback && !step.feedback.stale) {
            setMisses(step.feedback.misses ?? misses + 1);
            setFeedback({ kind: "miss", text: t("missingXi.wrongGuess") });
            if (step.resolved) finishSquad("misses", true);
          } else {
            // The verdict got lost on the way, or the server closed the squad first: what it has now counts.
            const has = (step.attempt.items[index] as { claimed?: string[]; misses?: number } | null) ?? {};
            const names = has.claimed ?? [];
            if (names.length > named) {
              setClaimed(Object.fromEntries(names.map((id) => [id, true as const])));
              setTotalNamed((n) => n + names.length - named);
              if (names.includes(slot.id)) setSelected(nextOpenSlotId(squad.slots, (s) => !names.includes(s.id), slot.id));
            }
            setMisses((n) => Math.max(n, has.misses ?? 0));
            if (step.resolved) finishSquad(names.length === squad.slots.length ? "complete" : (has.misses ?? 0) >= MAX_MISSES ? "misses" : "time", true);
          }
        })
        .catch(() => undefined)
        .finally(() => {
          setPending(false);
          setFocusTick((n) => n + 1);
        });
      return;
    }
    const ok = fuzzyMatchesAnswer(answer, selectedSlot.acceptedAnswers);
    setAnswer("");
    if (ok) {
      const next = { ...claimed, [selectedSlot.id]: true as const };
      setClaimed(next);
      setTotalNamed((n) => n + 1);
      setFeedback({ kind: "ok", text: `${selectedSlot.name} · ${selectedSlot.position}` });
      if (Object.keys(next).length === squad.slots.length) finishSquad("complete");
      // Straight on to the next empty shirt instead of back to "tap a shirt".
      else setSelected(nextOpenSlotId(squad.slots, (slot) => !next[slot.id], selectedSlot.id));
    } else {
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setFeedback({ kind: "miss", text: t("missingXi.wrongGuess") });
      if (nextMisses >= MAX_MISSES) finishSquad("misses");
    }
    setFocusTick((n) => n + 1);
  };

  const complete = (open: boolean) => (
    <DailyChallengeCompleteModal
      attempt={verified?.attempt}
      practice={practice}
      challengeType={session.challengeType}
      open={open}
      title={t("play.missingXiTitle")}
      correct={verified?.attempt.result?.score ?? totalNamed}
      total={squads.reduce((n, s) => n + (s?.slots.length ?? 11), 0)}
      onDone={(next) => onComplete(verified?.attempt.result?.score ?? totalNamed, next)}
    />
  );
  // On its way from the server; or its time ran out there before it got here.
  if (!squad) return verified?.attempt.state === "finished" ? complete(true) : <LoadingScreen className="bg-surface-page-alt" />;

  return (
    <>
      <DailyGameStage
        header={
          <DailyChallengeHeader
            onQuit={() => setShowQuit(true)}
            currentIndex={index}
            total={squads.length}
            timeLeft={Math.max(0, timeLeft)}
            className="px-0 pt-0"
          />
        }
      >
        <div className="w-full">
          <div className="text-center">
            <p className="text-lg font-bold text-white md:text-xl" style={poppins}>{squad.team}</p>
            <p className="text-sm text-white/70 md:text-sm" style={poppins}>vs {squad.opponent} · {squad.matchLabel} · {squad.formation}</p>
          </div>

          {/* Progress — centred above the pitch, brand yellow. */}
          <div className="mt-3 flex items-center justify-center gap-4">
            <span className="rounded-full bg-brand-yellow px-3.5 py-1 text-sm font-black tabular-nums text-black" style={poppins}>
              {named}/{squad.slots.length}
            </span>
            <span className="flex items-center gap-1" aria-label={t("missingXi.misses")}>
              {Array.from({ length: MAX_MISSES }).map((_, i) => (
                <span key={i} className={cn("size-2.5 rounded-full", i < misses ? "bg-tictactoe" : "bg-line/80")} />
              ))}
            </span>
          </div>

          {/* The pitch: vertical, drawn in CSS in the ranked turf green so the
              markings match the formation (the stadium photo is landscape). */}
          <div
            className="relative mx-auto mt-3 aspect-[3/4] w-full max-w-sm overflow-hidden rounded-2xl border border-line"
            style={{ background: "repeating-linear-gradient(180deg, #3f8f2f 0px, #3f8f2f 12.5%, #46992f 12.5%, #46992f 25%)" }}
          >
            {/* Markings: touchlines, halfway line, centre circle + spot, both boxes. */}
            <div className="pointer-events-none absolute inset-3 rounded-sm border-2 border-white/70" />
            <div className="pointer-events-none absolute left-3 right-3 top-1/2 h-0.5 -translate-y-1/2 bg-white/70" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 size-[26%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/70" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80" />
            <div className="pointer-events-none absolute left-1/2 top-3 h-[18%] w-[58%] -translate-x-1/2 border-2 border-t-0 border-white/70" />
            <div className="pointer-events-none absolute left-1/2 top-3 h-[7%] w-[28%] -translate-x-1/2 border-2 border-t-0 border-white/70" />
            <div className="pointer-events-none absolute bottom-3 left-1/2 h-[18%] w-[58%] -translate-x-1/2 border-2 border-b-0 border-white/70" />
            <div className="pointer-events-none absolute bottom-3 left-1/2 h-[7%] w-[28%] -translate-x-1/2 border-2 border-b-0 border-white/70" />
            {squad.slots.map((slot: XiSlot, slotIndex: number) => {
              const isClaimed = Boolean(claimed[slot.id]);
              const isSelected = selected === slot.id;
              const showName = isClaimed || revealed;
              const face = showName ? faceSrc(slot.imageUrl) : null;
              return (
                <button
                  key={slot.id}
                  ref={(node) => {
                    if (node) shirtRefs.current.set(slot.id, node);
                    else shirtRefs.current.delete(slot.id);
                  }}
                  type="button"
                  disabled={isClaimed || revealed}
                  onClick={() => { setSelected(slot.id); setFeedback(null); }}
                  onKeyDown={(event) => onShirtKeyDown(event, slot.id)}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-black/40"
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                  aria-label={slot.number === null ? slot.position : `${slot.position} #${slot.number}`}
                  aria-pressed={isSelected}
                >
                  <motion.div
                    animate={
                      revealed && !isClaimed
                        ? { rotateY: [0, 90, 0], scale: 1 }
                        : isSelected ? { scale: [1, 1.12, 1] } : { scale: 1 }
                    }
                    transition={
                      revealed && !isClaimed
                        ? { duration: 0.5, delay: slotIndex * 0.06 }
                        : isSelected ? { repeat: Infinity, duration: 1.1 } : undefined
                    }
                    className={cn(
                      "relative flex size-11 flex-col items-center justify-center overflow-hidden rounded-full border-2 text-white shadow-lg",
                      !showName && !isSelected && "border-white/60 bg-black/60",
                      isSelected && "border-brand-yellow bg-black/70",
                      isClaimed && "border-brand-blue bg-brand-blue",
                      revealed && !isClaimed && "border-brand-red-soft/80 bg-brand-red-soft/70",
                    )}
                  >
                    {face ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={face} alt="" className="absolute inset-0 size-full object-cover" />
                    ) : (
                      <>
                        <span className="text-xs font-bold leading-none opacity-80" style={poppins}>{slot.position}</span>
                        <span className="text-xs font-extrabold leading-tight" style={poppins}>{slot.number}</span>
                      </>
                    )}
                  </motion.div>
                  <div className="mt-0.5 flex h-4 items-center justify-center">
                    {showName && (
                      <motion.span
                        initial={{ opacity: 0, y: 3 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={revealed && !isClaimed ? { delay: slotIndex * 0.06 + 0.25 } : undefined}
                        className="whitespace-nowrap rounded bg-black/60 px-1 text-xs font-bold text-white"
                        style={poppins}
                      >
                        {shortName(slot.name)}
                      </motion.span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {endReason && (
            <div role="status" data-missing-xi-end={endReason} className="mt-3 text-center" style={poppins}>
              <p className={cn("text-base font-bold", endReason === "complete" ? "text-brand-green-light" : "text-white")}>
                {endReason === "complete" ? t("missingXi.endComplete")
                  : endReason === "misses" ? t("missingXi.endMisses", { n: MAX_MISSES })
                    : endReason === "time" ? t("missingXi.endTime") : t("missingXi.endSkipped")}
              </p>
              {endReason !== "complete" && <p className="mt-0.5 text-sm font-semibold text-white/70">{t("missingXi.endNamed", { n: named, total: squad.slots.length })}</p>}
            </div>
          )}

          {feedback && (
            <p className={cn("mt-3 text-center text-sm font-semibold", feedback.kind === "ok" ? "text-brand-green-light" : "text-brand-red-soft")} style={poppins}>
              {feedback.text}
            </p>
          )}

          {!revealed && (
            selectedSlot ? (
              <div ref={inputWrapRef} onKeyDown={onAnswerKeyDown}>
                <DailyAnswerInput
                  value={answer}
                  onChange={setAnswer}
                  onSubmit={submit}
                  placeholder={t("missingXi.whoStarted", { position: selectedSlot.position, number: String(selectedSlot.number ?? "–") })}
                  submitLabel={t("common.submit")}
                />
                <p className="mt-2 hidden text-center text-xs text-white/50 md:block" style={poppins}>{t("missingXi.keyboardHint")}</p>
              </div>
            ) : (
              <p className="mt-4 text-center text-sm text-white/70" style={poppins}>{t("missingXi.tapShirt")}</p>
            )
          )}

          {!revealed && (
            <button
              type="button"
              onClick={() => finishSquad("skipped")}
              className="mx-auto mt-3 block text-sm font-semibold text-white/50 underline-offset-4 transition-colors hover:text-white/70 hover:underline"
              style={poppins}
            >
              {t("missingXi.skipSquad")}
            </button>
          )}

          {revealed && (endReason !== "complete" || stalled) && (
            <button
              type="button"
              autoFocus
              disabled={advancing}
              onClick={() => void advance()}
              className="font-poppins mt-4 h-14 w-full rounded-xl bg-raised text-white outline-none transition-colors hover:bg-line disabled:opacity-60"
              style={{ fontSize: 16, }}
            >
              {index + 1 >= squads.length ? t("missingXi.seeResults") : t("missingXi.nextSquad")}
            </button>
          )}
        </div>
      </DailyGameStage>

      <QuitGameDialog open={showQuit} onOpenChange={setShowQuit} onQuit={onBack} />
      {complete(done)}
    </>
  );
}

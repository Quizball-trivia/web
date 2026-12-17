"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { cn } from "@/lib/utils";
import { QuestionsGate } from "@/features/practice-questions/QuestionsGate";
import { useLoad } from "@/features/practice-questions/useLoad";
import css from "./chess.module.css";
import { AiClient } from "./engine/aiClient";
import { FootballChessPreview } from "./FootballChessPreview";
import { ChessController } from "./game/controller";
import { makeCopy, type Copy } from "./game/copy";
import { Board } from "./parts/Board";
import { LineupPanel, MatchSide, MovePanel, Scorebug, poppins } from "./parts/Panels";
import { QuizOverlay } from "./parts/QuizPanel";
import { bankSource, devPackSource, type ChessQuestion, type QuestionSource } from "./questions";

/** Football Chess against the computer: line-up, then 20 rounds of plan three moves, answer one question, watch it play out. */
export function FootballChessGame({ source }: { source?: QuestionSource }) {
  const { t, locale } = useLocale();
  const copy = useMemo(() => makeCopy(t, locale), [t, locale]);
  const load = useCallback(() => (source ?? devPackSource(bankSource(locale))).load(), [source, locale]);
  // The first set stays for the first match: a new language reaches the next one through `load`.
  const [first] = useState(() => load);
  const questions = useLoad(first);
  if (questions.status !== "ready") return <Frame copy={copy}><QuestionsGate failed={questions.status === "error"} onRetry={questions.retry} /></Frame>;
  return <Game questions={questions.data} load={load} loadedWith={first} copy={copy} />;
}

function Frame({ copy, onRules, children }: { copy: Copy; onRules?: () => void; children: React.ReactNode }) {
  return (
    <div className={cn(css.root, "min-h-dvh bg-surface-page pb-10 text-white")} style={poppins} data-football-chess-game>
      <header className="mx-auto flex max-w-[1180px] items-center gap-3 px-4 pb-2.5 pt-3">
        <Link href="/play" aria-label={copy.back} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-page-alt text-white/80 ring-1 ring-white/10 hover:text-white">
          <ArrowLeft className="size-4" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-[17px] font-black uppercase tracking-wide">{copy.title}</h1>
        {onRules && (
          <button type="button" onClick={onRules} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold text-white/75 ring-1 ring-white/15 hover:text-white" data-chess-rules>
            <BookOpen className="size-4" />{copy.g("rules")}
          </button>
        )}
      </header>
      {children}
    </div>
  );
}

function RulesSheet({ copy, onClose }: { copy: Copy; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={copy.g("rules")} className="fixed inset-0 z-[60] overflow-y-auto bg-surface-page text-white" data-chess-rules-sheet>
      <div className="sticky top-0 z-10 flex items-center justify-between bg-surface-page/95 px-4 py-2.5 backdrop-blur">
        <p className="text-sm font-black uppercase" style={poppins}>{copy.g("rules")}</p>
        <button type="button" onClick={onClose} aria-label={copy.g("close")} className="flex size-9 items-center justify-center rounded-full bg-surface-page-alt hover:bg-white/5"><X className="size-4" /></button>
      </div>
      <div className="px-4 md:px-6">
        <FootballChessPreview embedded />
        <p className="mx-auto max-w-5xl pb-10 font-poppins text-[12.5px] leading-snug text-white/55">{copy.g("controls")}</p>
      </div>
    </div>
  );
}

function Game({ questions, load, loadedWith, copy }: { questions: ChessQuestion[]; load: () => Promise<ChessQuestion[]>; loadedWith: () => Promise<ChessQuestion[]>; copy: Copy }) {
  const [ctl] = useState(() => new ChessController(() => new AiClient(), copy, questions));
  useSyncExternalStore(ctl.subscribe, ctl.getVersion, ctl.getVersion);
  const desktop = useIsDesktop();
  // Each match gets new questions: the next set loads while this one is played. Should that fail, a rematch reuses the
  // real questions it already has.
  const match = ctl.matches;
  const fetched = useRef({ match: 0, load: loadedWith });
  useEffect(() => {
    if (fetched.current.match === match && fetched.current.load === load) return;
    // A set already waiting was loaded in the old language: it never reaches the next match.
    if (fetched.current.load !== load) ctl.clearNextQuestions();
    fetched.current = { match, load };
    load().then((next) => { if (fetched.current.match === match && fetched.current.load === load) ctl.setNextQuestions(next); }, () => undefined);
  }, [ctl, match, load]);
  const [rules, setRules] = useState(false);
  useEffect(() => { ctl.setCopy(copy); }, [ctl, copy]);
  useEffect(() => () => ctl.dispose(), [ctl]);
  useEffect(() => {
    if (rules) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      ctl.onKey(e);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ctl, rules]);

  const lobby = ctl.mode === "lobby";
  const movePanel = !lobby && <MovePanel ctl={ctl} copy={copy} docked={!desktop} />;
  return (
    <Frame copy={copy} onRules={() => setRules(true)}>
      <main className="mx-auto grid max-w-[1180px] items-start justify-center gap-[18px] px-4 lg:grid-cols-[minmax(0,auto)_minmax(300px,380px)] lg:gap-[22px]">
        <section className={css.arena} aria-label={copy.title}>
          <Scorebug ctl={ctl} copy={copy} />
          <Board ctl={ctl} copy={copy} />
          {!desktop && movePanel}
        </section>
        <aside className="flex min-w-0 flex-col gap-3.5">
          {lobby ? <LineupPanel ctl={ctl} copy={copy} onRules={() => setRules(true)} /> : <>{desktop && movePanel}<MatchSide ctl={ctl} copy={copy} /></>}
        </aside>
      </main>
      <QuizOverlay ctl={ctl} copy={copy} />
      {rules && <RulesSheet copy={copy} onClose={() => setRules(false)} />}
    </Frame>
  );
}

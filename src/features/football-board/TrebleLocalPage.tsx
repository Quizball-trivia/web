"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/contexts/LocaleContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { isRoomGameEnabled } from "@/lib/lobby/lobbyModes";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { randomBotAvatar } from "@/features/auction/data/botAvatars";
import { inventedBoardPack } from "@/features/playground/fixtures/football-board";
import { loadPracticeSet, type PracticeQuestion } from "@/features/practice-questions/practiceQuestions";
import { QuestionsGate } from "@/features/practice-questions/QuestionsGate";
import { useLoad } from "@/features/practice-questions/useLoad";
import { BoardScreen } from "./BoardScreen";
import { botMove } from "./board.bots";
import { boardCopy } from "./board.copy";
import { act, BoardError, canAct, createGame, indexPack, lengthConfig, PARTY_RULES, presentMs, STANDARD_RULES, tick, type Action, type BoardConfig, type BoardPack, type BoardState, type Challenge, type GameLength } from "./board.rules";
import { buildView, fromView } from "./board.view";
import { BoardFrame } from "./parts/BoardFrame";
import { BoardIntro } from "./parts/BoardIntro";

/** You and three computer players. */
const SEATS = 4;
const BOT_SKILL = 0.6;
const BOT_NAMES = ["Golazo 88", "Rabona 77", "Catenaccio 3", "Tiki Taka 22", "El Pibe 10"];
/** The local private pack (gitignored, development only). */
const DEV_PACK_URL = "/dev-data/football-board.json";

/** The question's one language also stands in for every other: a game keeps the language it was dealt in. */
const toCard = (q: PracticeQuestion): Challenge => ({ id: q.id, kind: "choice", prompt: { en: q.prompt }, options: q.options.map((o) => ({ en: o })), answer: q.answer });

/** One game's pack: the published bank's questions on the fixture's leagues and footballers. Rejects without questions. */
async function loadPack(locale: string): Promise<BoardPack> {
  if (process.env.NODE_ENV === "development") {
    const pack = await fetch(DEV_PACK_URL).then((r) => (r.ok ? (r.json() as Promise<BoardPack>) : null)).catch(() => null);
    if (pack) return pack;
  }
  const { questions, scouting } = await loadPracticeSet("treble", locale);
  return { ...inventedBoardPack(), challenges: questions.map(toCard), scouting: scouting.map(toCard) };
}

/**
 * Football Treble's page: Play online (a table of four), Play with friends (a room), or practice in the browser against
 * three computer players (the length and the extra rules, then the game).
 */
export function TrebleLocalPage() {
  const { locale } = useLocale();
  const router = useRouter();
  const [started, setStarted] = useState(false);
  // New questions for every game; the language is fixed once a game starts, so switching it never swaps a running game.
  const [deal, setDeal] = useState({ game: 0, locale });
  if (!started && deal.locale !== locale) setDeal({ ...deal, locale });
  const pack = useLoad(useCallback(() => loadPack(deal.locale), [deal]));
  const [length, setLength] = useState<GameLength>("normal");
  const [extras, setExtras] = useState(false);
  const [practice, setPractice] = useState(false);
  const principal = useRealtimePrincipal();
  // Online and friends only while the room game is switched on (its kill switch leaves practice alone).
  const live = isRoomGameEnabled("football_treble");
  if (!practice && live) {
    return (
      <BoardIntro locale={locale} seats={SEATS} onStart={() => router.push("/online/football-treble")} onBack={() => router.push("/play")}
        online={{ onFriends: () => router.push("/friend/room/new?room=football_treble"), onPractice: () => setPractice(true), guest: principal.kind === "guest" || principal.kind === "none" }} />
    );
  }
  if (!started) {
    return <BoardIntro locale={locale} seats={SEATS} party length={length} onLength={setLength} extras={extras} onExtras={setExtras} onStart={() => setStarted(true)}
      onBack={live ? () => setPractice(false) : () => router.push("/play")} />;
  }
  if (pack.status !== "ready") return <BoardFrame><QuestionsGate failed={pack.status === "error"} onRetry={pack.retry} /></BoardFrame>;
  return <LocalGame key={deal.game} pack={pack.data} length={length} extras={extras} locale={locale} onPlayAgain={() => setDeal((d) => ({ game: d.game + 1, locale }))} onLeave={() => router.push("/play")} />;
}

export function LocalGame({ pack, length, extras, locale, onPlayAgain, onLeave }: { pack: BoardPack; length: GameLength; extras: boolean; locale: string; onPlayAgain: () => void; onLeave: () => void }) {
  const { player } = usePlayer();
  const idx = useMemo(() => indexPack(pack), [pack]);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const you = player.username?.trim() || boardCopy(locale).you;
  const names = useMemo(() => [you, ...Array.from({ length: SEATS - 1 }, (_, i) => BOT_NAMES[(seed + i) % BOT_NAMES.length])], [you, seed]);
  const avatars = useMemo(() => names.map((_, i) => (i === 0 && player.avatarCustomization ? player.avatarCustomization : randomBotAvatar(`treble-seat-${seed}-${i}`))), [names, player.avatarCustomization, seed]);
  const [state, setState] = useState<BoardState>(() => {
    const config: Partial<BoardConfig> = { ...(extras ? PARTY_RULES : STANDARD_RULES), ...lengthConfig(SEATS, length) };
    return createGame(pack, names, seed, Date.now(), config);
  });
  const [now, setNow] = useState(() => Date.now());
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);
  // A bot's thinking time is keyed to the decision it is making, so one seat answering does not restart the others' clocks.
  const plans = useRef(new Map<number, { key: string; at: number }>());
  const seedRef = useRef(seed * 7 + 3);
  // Bots wait for the screen to finish the die, the walk and the moment cards, like a person would.
  const seenRef = useRef({ version: state.version, nextId: state.nextEventId, until: 0 });

  // While the rules sheet is open the clock and the bots stop; on close every deadline moves by the time it was open.
  const pausedAt = useRef<number | null>(null);
  const onPause = (paused: boolean) => {
    if (paused) { pausedAt.current ??= Date.now(); return; }
    if (pausedAt.current === null) return;
    const gap = Date.now() - pausedAt.current;
    pausedAt.current = null;
    const s = { ...stateRef.current, deadline: stateRef.current.deadline === Number.MAX_SAFE_INTEGER ? stateRef.current.deadline : stateRef.current.deadline + gap };
    for (const plan of plans.current.values()) plan.at += gap;
    seenRef.current = { ...seenRef.current, until: seenRef.current.until + gap };
    stateRef.current = s;
    setState(s);
  };

  useEffect(() => {
    const random = () => { seedRef.current = (seedRef.current * 1664525 + 1013904223) >>> 0; return seedRef.current / 4294967296; };
    const timer = setInterval(() => {
      if (pausedAt.current !== null) return;
      const t = Date.now();
      setNow(t);
      let s = tick(stateRef.current, idx, t);
      const seenNow = seenRef.current;
      if (s.version !== seenNow.version) {
        const lag = presentMs(s.config, s.events.filter((e) => e.id >= seenNow.nextId));
        seenRef.current = { version: s.version, nextId: s.nextEventId, until: Math.max(seenNow.until, t + lag) };
      }
      const after = Math.max(t, seenRef.current.until);
      for (let seat = 1; seat < s.seats.length; seat++) {
        if (!canAct(s, seat)) { plans.current.delete(seat); continue; }
        const plan = plans.current.get(seat);
        const p = s.phase;
        const key = `${s.round}:${s.turn}:${p.k}:${p.k === "challenge" || p.k === "scout" || p.k === "stake" ? p.card : s.version}`;
        if (!plan || plan.key !== key) {
          // A bot takes 1.5–3 s to "think", so a person can follow what it does.
          plans.current.set(seat, { key, at: after + 1500 + random() * 1500 });
          continue;
        }
        // Nobody moves while the screen is still playing the last move (a bot earlier in this loop may have just rolled).
        if (t < plan.at || t < seenRef.current.until) continue;
        const move = botMove(s, idx, seat, BOT_SKILL, random, "smart");
        plans.current.delete(seat);
        if (move) {
          try { s = act(s, idx, seat, move, t); } catch (e) { if (!(e instanceof BoardError)) throw e; }
          const seen = seenRef.current;
          if (s.version !== seen.version) seenRef.current = { version: s.version, nextId: s.nextEventId, until: Math.max(seen.until, t + presentMs(s.config, s.events.filter((e) => e.id >= seen.nextId))) };
        }
      }
      if (s !== stateRef.current) { stateRef.current = s; setState(s); }
    }, 200);
    return () => clearInterval(timer);
  }, [idx]);

  // The screen draws what an online player would get from the server, never the whole game (answers, decks, RNG).
  const seen = useMemo(() => fromView(buildView(state, pack, idx, 0, locale), state.seats.map((s) => s.name), 0, locale), [state, pack, idx, locale]);

  const onAction = (action: Action) => {
    try {
      const s = act(stateRef.current, idx, 0, action, Date.now());
      stateRef.current = s;
      setState(s);
    } catch (e) {
      if (!(e instanceof BoardError)) throw e;
    }
  };

  return <BoardScreen state={seen.state} pack={pack} idx={seen.idx} mySeat={0} locale={locale} now={now} avatars={avatars} onAction={onAction} onPlayAgain={onPlayAgain} onPause={onPause} onLeave={onLeave} />;
}

"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { FiveGame } from "@/features/five-demo/fiveGames";
import { SCENARIOS as TTT_SCREENS } from "@/features/football-grid/FootballGridDevPreview";
import { GAMES as PLAYGROUND } from "@/features/playground/registry";
import type { GameId, PlayMode } from "@/features/playground/types";
import { CHAPTERS, STEPS } from "@/features/zone-match/storyboard/storyboard.steps";
import { CONCEPT_GAME } from "@/lib/concept";
import { CONCEPTS } from "./concepts";
import type { FlowContext, StudioFlow, StudioGame } from "./types";

/**
 * Every game in Game Studio (HQ → Games → Studio): the runs you can play against bots, and every screen held still.
 * All of it is the real game code on the sample data the games are shown with, never real pool content. To show a new screen, add it to the game's scenarios in
 * features/playground (preferred) or as a flow here; the Studio picks it up by itself.
 */

const load = (name: string, from: () => Promise<Record<string, unknown>>) =>
  dynamic(() => from().then((m) => m[name] as React.ComponentType<Record<string, unknown>>), { ssr: false });
const page = (from: () => Promise<{ default: React.ComponentType }>) => dynamic(from, { ssr: false });

const Demo = load("DemoModeView", () => import("@/features/demos/DemoModeView"));
const TttScreen = load("ScenarioSurface", () => import("@/features/football-grid/FootballGridDevPreview"));
const KickOffStep = load("StepHost", () => import("@/features/zone-match/storyboard/QuizMatchStoryboard"));
const KickOffGame = load("ZoneMatchPrototype", () => import("@/features/zone-match/ZoneMatchPrototype"));
const ChessVsBot = load("ChessVsBot", () => import("./localGames"));
const TrebleVsBots = load("TrebleVsBots", () => import("./localGames"));
const SkyShotLocal = load("SkyShotLocal", () => import("./SkyShotLocal"));
const MinutoLocal = load("MinutoLocal", () => import("./MinutoLocal"));
const SharedPlayerLocal = load("SharedPlayerLocal", () => import("./WordDailiesLocal"));
const NameChainLocal = load("NameChainLocal", () => import("./WordDailiesLocal"));
const UltimoLocal = load("UltimoLocal", () => import("./UltimoLocal"));
const PartyQuizLocal = load("PartyQuizLocal", () => import("./PartyQuizLocal"));
const LiveShow = load("LiveShowSim", () => import("@/features/live-show/LiveShowSim"));
const WeekendLeague = load("WeekendLeagueLocal", () => import("./WeekendLeagueLocal"));
const AuctionScreens = page(() => import("@/app/(fullscreen)/dev/auction2-match/page"));
const PartyQuiz = page(() => import("@/app/(fullscreen)/dev/party-quiz/page"));
const MatchResults = page(() => import("@/app/(fullscreen)/dev/results/page"));
const Matchmaking = page(() => import("@/app/(fullscreen)/dev/matchmaking/page"));
const Showdown = page(() => import("@/app/(fullscreen)/dev/showdown/page"));
const SkyShotKicks = page(() => import("@/app/(fullscreen)/dev/sky-shot/page"));
const SkyShotResults = page(() => import("@/app/(fullscreen)/dev/sky-shot-results/page"));

const MODE_GROUP: Record<PlayMode, string> = { solo: "Solo", duel: "1v1", room: "Room" };
/** "▶ Play a 1v1 vs a bot" → "Play a 1v1 vs a bot". */
const plain = (name: string) => name.replace(/^▶\s*/, "").replace(/\s*\((lab|prototype)[^)]*\)/i, "");

/** Invented data also where the playground would open a developer's private pack. */
const invented = <T,>(data: T): T => (data && typeof data === "object" && (data as { data?: unknown }).data === "real" ? { ...data, data: "invented" } : data);

/** A playground game's runs and screens. */
function fromPlayground(id: GameId, prefix = ""): StudioFlow[] {
  const game = PLAYGROUND.find((g) => g.id === id);
  if (!game) return [];
  return (Object.keys(MODE_GROUP) as PlayMode[]).flatMap((mode) =>
    (game.scenarios[mode] ?? []).map((s): StudioFlow => ({
      id: `${id}.${mode}.${s.id}`,
      name: prefix + plain(s.name),
      kind: s.id.startsWith("live") || s.id.startsWith("daily") ? "play" : "screen",
      group: MODE_GROUP[mode],
      note: s.note,
      render: (ctx) => s.render(invented(s.data), ctx),
    })),
  );
}

const play = (id: string, name: string, group: string, render: (ctx: FlowContext) => ReactNode, extra: Partial<StudioFlow> = {}): StudioFlow => ({ id, name, group, kind: "play", render, ...extra });
const screen = (id: string, name: string, group: string, render: (ctx: FlowContext) => ReactNode, extra: Partial<StudioFlow> = {}): StudioFlow => ({ id, name, group, kind: "screen", render, ...extra });

/** The newest look of a game: its 3D stage, against a scripted rival. */
const stage = (id: string, name: string, group = "1v1") => play(`stage.${id}`, name, group, (ctx) => <FiveGame game={id} demo={null} tier="auto" locale={ctx.locale} />);
const demo = (slug: string, name: string, group = "Solo") => play(`demo.${slug}`, name, group, (ctx) => <Demo slug={slug} onExit={() => ctx.log("exit")} onEvent={(e: string) => ctx.log(e)} />);

/** Invented clubs and players have no answers anyone could know. */
const ANY_NAME = "Sample data: any first and last name counts as right, a single word as wrong.";

const auction = (id: string, name: string, group: string, params: Record<string, string>) =>
  screen(id, name, group, () => <AuctionScreens />, { params: { ...params, bar: "0" }, devOnly: true });

const ALL: StudioGame[] = [
  // ── the match ──
  { key: "ranked", name: "Kickoff", flows: [
    demo("match", "Play a match vs a bot", "1v1"),
    screen("matchmaking", "Finding an opponent", "Before the match", () => <Matchmaking />, { devOnly: true }),
    screen("showdown", "Showdown", "Before the match", () => <Showdown />, { devOnly: true }),
    screen("results", "Results", "After the match", () => <MatchResults />, { devOnly: true }),
  ] },
  { key: "zone-match", name: "Kick Off (Quiz Match)", flows: [
    play("match", "Play a match vs a bot", "1v1", () => <KickOffGame />),
    ...STEPS.map((step) => screen(`step.${step.id}`, step.title, (CHAPTERS.find((c) => c.id === step.chapter)?.title ?? "Match").replace(/ · .*/, ""), () => <KickOffStep step={step} as="you" />, { note: step.caption })),
  ] },
  { key: "football-grid", name: "Football Tic Tac Toe", flows: [
    stage("ttt", "Play a match vs a bot"),
    demo("mini-football-grid", "Play the guided training board", "Training"),
    // "packs" lists the backend's boards, and there is no backend here.
    ...TTT_SCREENS.filter((s) => s.id !== "packs").map((s) => screen(`screen.${s.id}`, s.label, s.group, () => <TttScreen scenario={s.id} />)),
  ] },
  { key: "auction", name: "Auction", flows: [
    demo("auction", "Play an auction vs three managers", "4 players"),
    auction("search", "Finding managers", "Before the auction", { screen: "search" }),
    auction("showdown", "Showdown", "Before the auction", { screen: "showdown" }),
    auction("formation", "Pick a formation", "Before the auction", { screen: "formation" }),
    auction("bidding", "Bidding", "The auction", { screen: "bidding" }),
    auction("tactics", "Tactics", "The tournament", { screen: "tactics" }),
    auction("squads", "Squads", "The tournament", { stop: "Squads" }),
    auction("matchday-1", "Matchday 1", "The tournament", { stop: "Matchday 1" }),
    auction("team-talk", "Team talk", "The tournament", { stop: "Team talk" }),
    auction("table", "League table", "The tournament", { stop: "Table" }),
    auction("final", "Final", "Results", { stop: "Final" }),
    auction("awards", "Awards", "Results", { stop: "Awards" }),
  ] },

  // ── daily games ──
  { key: "buscaminas", name: "Minesweeper", flows: [stage("mines", "Play a 1v1 vs a bot"), ...fromPlayground("buscaminas")] },
  { key: "pistas", name: "Football Clues", flows: [stage("clues", "Play a 1v1 vs a bot"), ...fromPlayground("pistas")] },
  { key: "tenable", name: "Football Tenable", flows: [stage("tenable", "Play on the 3D stage vs a bot"), ...fromPlayground("tenable")] },
  { key: "minuto", name: "What Minute?", flows: [
    stage("minute", "Play a 1v1 vs a bot"),
    play("daily", "Play the daily", "Solo", (ctx) => <MinutoLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />),
  ] },
  { key: "darts501", name: "Football Darts 501", flows: [stage("darts", "Play on the 3D stage vs a bot"), ...fromPlayground("football501")] },
  { key: "draft", name: "Football Draft", flows: fromPlayground("draft") },
  { key: "conexiones", name: "Football Connections", flows: fromPlayground("conexiones") },
  { key: "dato-falso", name: "Odd One Out", flows: [stage("odd", "Play on the 3D stage vs a bot"), ...fromPlayground("datofalso")] },
  { key: "codenames", name: "Football Codenames", flows: [...fromPlayground("codenames"), ...fromPlayground("codenames-words", "Words · ")] },
  { key: "football-race", name: "Football Horserace", flows: fromPlayground("carrera") },
  { key: "shared-player", name: "Played for Both", flows: [
    stage("both", "Play a 1v1 vs a bot"),
    play("daily", "Play the daily", "Solo", (ctx) => <SharedPlayerLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />, { hint: ANY_NAME }),
  ] },
  { key: "sky-shot", name: "Sky Shot", flows: [
    play("daily", "Play the daily", "Solo", (ctx) => <SkyShotLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />),
    screen("kicks", "The ball in flight: every height", "Scenes", () => <SkyShotKicks />, { devOnly: true }),
    screen("results", "Results", "Results", () => <SkyShotResults />, { devOnly: true }),
  ] },
  { key: "name-chain", name: "Name Chain", flows: [
    stage("chain", "Play a 1v1 vs a bot"),
    play("daily", "Play the daily", "Solo", (ctx) => <NameChainLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />, { hint: ANY_NAME }),
  ] },
  { key: "grid-daily", name: "Daily Tic Tac Toe", flows: [stage("ttt-daily", "Play the daily", "Solo")] },
  { key: "ultimo", name: "Last Answer Standing", flows: [
    play("daily", "Play the daily", "Solo", (ctx) => <UltimoLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />, { hint: ANY_NAME }),
    ...fromPlayground("ultimo"),
  ] },
  { key: "daily-challenges", name: "Daily challenges", flows: [
    demo("daily-moneyDrop", "Money Drop"), demo("daily-countdown", "Countdown"), demo("daily-careerPath", "Career Path"), demo("daily-cardDetective", "Card Detective"),
    demo("daily-missingXi", "Missing XI"), demo("daily-passChain", "Pass Chain"), demo("daily-statSniper", "Closest Wins"), demo("daily-trueFalse", "True or False"),
  ] },

  // ── with friends ──
  { key: "aproximado", name: "Closest Wins", flows: [stage("closest", "Play on the 3D stage vs a bot"), ...fromPlayground("aproximado")] },
  { key: "football-treble", name: "Football Treble", flows: [play("table", "Play a table vs three bots", "4 players", (ctx) => <TrebleVsBots locale={ctx.locale} />)] },
  { key: "football-chess", name: "Football Chess", flows: [play("match", "Play a match vs a bot", "1v1", () => <ChessVsBot />)] },
  { key: "party-quiz", name: "Party quiz", flows: [
    play("match", "Play with 3 bots", "Room", (ctx) => <PartyQuizLocal onExit={() => ctx.log("exit")} />),
    screen("party", "Lobby, match and results", "Room", () => <PartyQuiz />, { devOnly: true }),
  ] },
  { key: "duels", name: "Friend duels", flows: [stage("countdown-duel", "Countdown duel vs a bot"), stage("career-duel", "Career Path duel vs a bot")] },

  // ── solo coin games ──
  { key: "free-kicks", name: "Free Kicks", flows: [demo("mini-final-third", "Play")] },
  { key: "squad-spin", name: "Squad Spin", flows: [demo("mini-squad-spin", "Play")] },
  { key: "guess-the-goal", name: "Guess the Goal", flows: [demo("mini-guess-the-goal", "Play")] },
  { key: "road-to-goal", name: "Road to Goal", flows: [demo("mini-road-to-goal", "Play")] },
  { key: "trivia-mines", name: "Trivia Mines", flows: [demo("mini-trivia-mines", "Play")] },

  // ── live ──
  { key: "orshabatoba", name: "Orshabatoba (Monday live show)", flows: [play("night", "Play a whole show with a simulated crowd", "Live", () => <LiveShow />)] },
  { key: "weekend-league", name: "Weekend League", flows: [play("night", "Play a league night", "Live", (ctx) => <WeekendLeague onExit={() => ctx.log("exit")} />)] },
];

const dev = process.env.NODE_ENV === "development";
const visible: StudioGame[] = [...CONCEPTS, ...ALL]
  .filter((g) => !CONCEPT_GAME || g.key === CONCEPT_GAME)
  .map((g) => ({ ...g, flows: g.flows.filter((f) => (dev || !f.devOnly) && (!CONCEPT_GAME || f.kind === "play")) }))
  .filter((g) => g.flows.length > 0);

export const studioGames = (): StudioGame[] => visible;

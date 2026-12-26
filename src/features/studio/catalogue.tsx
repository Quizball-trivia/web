"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { FiveGame } from "@/features/five-demo/fiveGames";
import { SCENARIOS as TTT_SCREENS } from "@/features/football-grid/FootballGridDevPreview";
import { GAMES as PLAYGROUND } from "@/features/playground/registry";
import type { GameId, PlayMode } from "@/features/playground/types";
import { CHAPTERS, STEPS } from "@/features/zone-match/storyboard/storyboard.steps";
import { LAB_ENTRIES } from "@/features/zone-match/zoneMatch.lab";
import { CONCEPT_GAME } from "@/lib/concept";
import { CONCEPTS } from "./concepts";
import type { FlowContext, StudioFlow, StudioGame } from "./types";

/**
 * Every game in Game Studio (HQ → Games → Studio): the runs you can play against bots, and every screen held still.
 * All of it is the real game code on sample data, never real pool content.
 *
 * Only what players get today belongs here: the games on the Play page, in their current look. When a game changes or
 * leaves the site, its old screens go from this list too. `cover` is the picture of the game on its card, and it always
 * shows the game being played: never a search, a tutorial or a menu.
 */

const load = (name: string, from: () => Promise<Record<string, unknown>>) =>
  dynamic(() => from().then((m) => m[name] as React.ComponentType<Record<string, unknown>>), { ssr: false });
const page = (from: () => Promise<{ default: React.ComponentType }>) => dynamic(from, { ssr: false });

const Demo = load("DemoModeView", () => import("@/features/demos/DemoModeView"));
const TttScreen = load("ScenarioSurface", () => import("@/features/football-grid/FootballGridDevPreview"));
const Versus = load("Versus", () => import("./Versus"));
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
const AuctionLocal = load("AuctionLocal", () => import("./AuctionLocal"));
const AuctionRecordSample = load("AuctionRecordSample", () => import("./AuctionLocal"));
const BuscaminasLocal = load("BuscaminasLocal", () => import("./BuscaminasLocal"));
const PistasLocal = load("PistasLocal", () => import("./PistasLocal"));
const GuessTheGoalLocal = load("GuessTheGoalLocal", () => import("./GuessTheGoalLocal"));
const AuctionScreens = page(() => import("@/app/(fullscreen)/dev/auction2-match/page"));
const PartyQuiz = page(() => import("@/app/(fullscreen)/dev/party-quiz/page"));
const SkyShotKicks = page(() => import("@/app/(fullscreen)/dev/sky-shot/page"));
const SkyShotResults = page(() => import("@/app/(fullscreen)/dev/sky-shot-results/page"));

const MODE_GROUP: Record<PlayMode, string> = { solo: "Solo", duel: "1v1", room: "Room" };
/** "▶ Play a 1v1 vs a bot" → "Play a 1v1 vs a bot". */
const plain = (name: string) => name.replace(/^▶\s*/, "").replace(/\s*\((lab|prototype)[^)]*\)/i, "");

/** Invented data also where the playground would open a developer's private pack. */
const invented = <T,>(data: T): T => (data && typeof data === "object" && (data as { data?: unknown }).data === "real" ? { ...data, data: "invented" } : data);

/** A playground game's runs and screens, without the ones players no longer get (`drop`) and under better names (`names`), by "mode.id". */
function fromPlayground(id: GameId, { prefix = "", drop = [], names = {} }: { prefix?: string; drop?: readonly string[]; names?: Record<string, string> } = {}): StudioFlow[] {
  const game = PLAYGROUND.find((g) => g.id === id);
  if (!game) return [];
  return (Object.keys(MODE_GROUP) as PlayMode[]).flatMap((mode) =>
    (game.scenarios[mode] ?? []).filter((s) => !drop.includes(`${mode}.${s.id}`)).map((s): StudioFlow => ({
      id: `${id}.${mode}.${s.id}`,
      name: prefix + (names[`${mode}.${s.id}`] ?? plain(s.name)),
      kind: s.id.startsWith("live") || s.id.startsWith("daily") ? "play" : "screen",
      group: MODE_GROUP[mode],
      render: (ctx) => s.render(invented(s.data), ctx),
    })),
  );
}

const play = (id: string, name: string, group: string, render: (ctx: FlowContext) => ReactNode, extra: Partial<StudioFlow> = {}): StudioFlow => ({ id, name, group, kind: "play", render, ...extra });
const screen = (id: string, name: string, group: string, render: (ctx: FlowContext) => ReactNode, extra: Partial<StudioFlow> = {}): StudioFlow => ({ id, name, group, kind: "screen", render, ...extra });

/** A game on its live stage, against a scripted rival. For its picture your side plays too, so that there is a game to see. */
const stage = (id: string, name: string, group = "1v1") => play(`stage.${id}`, name, group, (ctx) => <FiveGame game={id} demo={ctx.cover ? "1" : null} tier="auto" locale={ctx.locale} />);
const demo = (slug: string, name = "Play the daily", group = "Solo") => play(`demo.${slug}`, name, group, (ctx) => <Demo slug={slug} onExit={() => ctx.log("exit")} onEvent={(e: string) => ctx.log(e)} />);

/** Invented clubs and players have no answers anyone could know. */
const ANY_NAME = "Sample data: any first and last name counts as right, a single word as wrong.";

const auction = (id: string, name: string, group: string, params: Record<string, string>, shot?: number) =>
  screen(id, name, group, () => <AuctionScreens />, { params: { ...params, bar: "0" }, devOnly: true, shot });

/** Kick Off is played without cards, and these show one (or, in the crowd's chapter, what no real match does yet). */
const KICK_OFF_CARDS = ["lab-card-fifty-fifty", "lab-card-substitution", "lab-card-fog", "lab-q-fifty", "lab-q-substitution", "lab-q-fog", "second-ball-room", "crowd-jeer"];
/** Its live queue opens on the search, its categories are always drafted, and its card belongs to the Play page. */
const KICK_OFF_RARE = ["categories", "play-card"];
const KICK_OFF_STEPS = STEPS.filter((step) => step.status === "live" && ![...KICK_OFF_CARDS, ...KICK_OFF_RARE].includes(step.id));

/** An animation plays over and over: two thirds into it is where it happens, once the stands had time to fill up. A scene starts again at `loop`. */
function shotOf(step: (typeof STEPS)[number]): number | undefined {
  const e = LAB_ENTRIES.find((l) => `lab-${l.id}` === step.id);
  if (!e) return step.loop && step.loop < 7_000 ? step.loop / 1_000 - 1 : undefined;
  const length = e.question?.length ?? e.scene?.("player").length ?? e.body?.loop ?? 3;
  const [lap, at] = [length + 0.4, length * (e.question ? 0.8 : 0.66)];
  return Math.ceil(6 / lap) * lap + 0.5 + at;
}

/** What you wear or ride at so many points. */
const SKY_HEIGHTS = [["grass", "On the grass", "0"], ["jetpack", "Jetpack", "20"], ["balloon", "Hot-air balloon", "100"], ["wings", "Wings", "200"], ["helmet", "Edge of space", "300"], ["saucer", "Flying saucer", "400"], ["rocket", "Riding the rocket", "600"], ["moon", "On the Moon", "700"]] as const;
const SKY_RUNS = [["great", "A great run"], ["perfect", "A perfect run"], ["misses", "A run with misses"]] as const;

const TTT_LIVE = ["searching", "pairing", "signed-out", "unavailable"];

const ALL: StudioGame[] = [
  // ── ranked games ──
  { key: "sky-shot", name: "Longshot", cover: { flow: "daily", press: 1, after: 6 }, flows: [
    play("daily", "Play the daily", "Solo", (ctx) => <SkyShotLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />),
    ...SKY_HEIGHTS.map(([id, name, rest]) => screen(`height.${id}`, name, "How high it goes", () => <SkyShotKicks />, { params: { rest, bar: "0" }, devOnly: true })),
    ...SKY_RUNS.map(([run, name]) => screen(`results.${run}`, name, "Results", () => <SkyShotResults />, { params: { run, bar: "0" }, devOnly: true })),
  ] },
  { key: "football-grid", name: "Football Tic Tac Toe", cover: { flow: "stage.ttt", after: 14 }, flows: [
    stage("ttt", "Play a match vs a bot"),
    screen("versus", "You against your rival", "Before the match", () => <Versus game="Tic Tac Toe" />),
    // Of the old flat boards' screens only those that the match on the goal wall still opens with.
    ...TTT_SCREENS.filter((s) => TTT_LIVE.includes(s.id)).map((s) => screen(`screen.${s.id}`, s.label, "Before the match", () => <TttScreen scenario={s.id} />)),
    // What the match says back to the player (a refusal, the rival's miss, the gap between boards), on the wall.
    ...TTT_SCREENS.filter((s) => s.group === "Feedback on the wall").map((s) => screen(`screen.${s.id}`, s.label, "Feedback", () => <TttScreen scenario={s.id} />, { devOnly: true })),
    screen("win", "Watch a match you win", "Results", (ctx) => <FiveGame game="ttt" demo="win" tier="auto" locale={ctx.locale} />, { shot: 24 }),
    screen("lose", "Watch a match you lose", "Results", (ctx) => <FiveGame game="ttt" demo="lose" tier="auto" locale={ctx.locale} />, { shot: 24 }),
  ] },
  { key: "auction", name: "Auction", cover: { flow: "bidding", after: 6 }, flows: [
    play("game", "Play an auction vs three managers", "4 players", (ctx) => <AuctionLocal onExit={() => ctx.log("exit")} />),
    play("bidding", "Play from the middle of the bidding", "4 players", (ctx) => <AuctionLocal start="bidding" onExit={() => ctx.log("exit")} />),
    play("away", "Bidding with a rival who loses his connection", "4 players", (ctx) => <AuctionLocal start="away" onExit={() => ctx.log("exit")} />),
    play("silent", "The silent auction", "4 players", (ctx) => <AuctionLocal start="silent" onExit={() => ctx.log("exit")} />),
    play("unsold", "A lot nobody bids on: who loses €3M", "4 players", (ctx) => <AuctionLocal start="unsold" onExit={() => ctx.log("exit")} />),
    play("friendly", "A friendly league: you are the host", "4 players", (ctx) => <AuctionLocal start="friendly" onExit={() => ctx.log("exit")} />),
    play("result", "The result, with everybody's Elo", "4 players", (ctx) => <AuctionLocal start="result" onExit={() => ctx.log("exit")} />),
    screen("record", "The game page: win rate and best squad", "Before the auction", () => <AuctionRecordSample />),
    play("tactics", "Play from the tactics", "4 players", (ctx) => <AuctionLocal start="tactics" onExit={() => ctx.log("exit")} />),
    play("tournament", "Play the tournament", "4 players", (ctx) => <AuctionLocal start="tournament" onExit={() => ctx.log("exit")} />),
    auction("screen-search", "Finding managers", "Before the auction", { screen: "search" }),
    auction("screen-showdown", "The table is full: four managers", "Before the auction", { screen: "showdown" }, 14),
    auction("screen-formation", "Pick a formation", "Before the auction", { screen: "formation" }),
    auction("screen-bidding", "Bidding", "The auction", { screen: "bidding" }),
    auction("screen-tactics", "Tactics", "The tournament", { screen: "tactics" }),
    auction("screen-squads", "Squads", "The tournament", { stop: "Squads" }),
    auction("screen-matchday-1", "Matchday 1", "The tournament", { stop: "Matchday 1" }),
    auction("screen-team-talk", "Team talk", "The tournament", { stop: "Team talk" }),
    auction("screen-table", "League table", "The tournament", { stop: "Table" }),
    auction("screen-final", "Final", "Results", { stop: "Final" }),
    auction("screen-awards", "Awards", "Results", { stop: "Awards" }),
  ] },
  { key: "zone-match", name: "Kick Off", cover: { flow: "step.question-open", after: 4 }, flows: [
    play("match", "Play a match vs a bot", "1v1", () => <KickOffGame asPlayed versus={(you: string, rival: string) => <Versus game="Kick Off" you={you} rival={rival} />} />),
    ...KICK_OFF_STEPS.map((step) => screen(`step.${step.id}`, step.title, (CHAPTERS.find((c) => c.id === step.chapter)?.title ?? "Match").replace(/ · .*/, ""), () => (step.id === "showdown" ? <Versus game="Kick Off" /> : <KickOffStep step={step} as="you" />), { note: step.caption.split(" Plays in the real match")[0], shot: shotOf(step) })),
  ] },

  // ── daily games, most of them also 1v1 and with friends ──
  { key: "draft", name: "Football Draft", cover: { flow: "draft.solo.mid", after: 2 }, flows: fromPlayground("draft", {
    // Every draft is a transfer budget now: no ratings-only and no hidden-ratings game.
    drop: ["solo.live-invented", "solo.live-classic", "solo.live-budget", "solo.live-knowledge", "solo.knowledge", "solo.budget", "solo.reveal"],
    names: { "solo.live": "Play the daily", "solo.live-free": "Free play: re-spins cost coins", "duel.live-duel": "Play a 1v1 vs a bot", "room.live-room": "Play with 3 bots" },
  }) },
  { key: "tenable", name: "Football Tenable", cover: { flow: "stage.tenable", after: 16 }, flows: [
    stage("tenable", "Play a 1v1 vs a bot"),
    ...fromPlayground("tenable", { drop: ["solo.live-2", "duel.live-1v1"], names: { "solo.live-1": "Play the daily", "room.live-6": "Play with 5 bots (one leaves)" } }),
  ] },
  { key: "shared-player", name: "Played for Both", cover: { flow: "stage.both", after: 19 }, flows: [
    stage("both", "Play a 1v1 vs a bot"),
    play("daily", "Play the daily", "Solo", (ctx) => <SharedPlayerLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />, { hint: ANY_NAME }),
  ] },
  { key: "aproximado", name: "Closest Wins", cover: { flow: "stage.closest", after: 14 }, flows: [
    stage("closest", "Play a 1v1 vs a bot"),
    ...fromPlayground("aproximado", { drop: ["duel.live-1v1"], names: { "solo.daily": "Play the daily", "solo.daily-board": "Play the daily, with the leaderboard", "room.live-4": "Play with 3 bots" } }),
  ] },
  { key: "name-chain", name: "Football Name Chain", cover: { flow: "stage.chain", after: 14 }, flows: [
    stage("chain", "Play a 1v1 vs a bot"),
    play("daily", "Play the daily", "Solo", (ctx) => <NameChainLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />, { hint: ANY_NAME }),
  ] },
  { key: "darts501", name: "Football Darts 501", cover: { flow: "stage.darts", after: 14 }, flows: [
    stage("darts", "Play a 1v1 vs a bot"),
    ...fromPlayground("football501", { drop: ["solo.live-pro", "duel.live-1v1"], names: { "solo.live": "Play the daily", "room.live-6": "Play with 5 bots (one leaves)" } }),
  ] },
  { key: "dato-falso", name: "Football Odd One Out", cover: { flow: "stage.odd", after: 10 }, flows: [
    stage("odd", "Play a 1v1 vs a bot"),
    ...fromPlayground("datofalso", { drop: ["duel.live-1v1"], names: { "solo.live": "Play the daily", "room.live-6": "Play with 5 bots (one leaves)" } }),
  ] },
  { key: "buscaminas", name: "Football Minesweeper", cover: { flow: "stage.mines", after: 14 }, flows: [
    stage("mines", "Play a 1v1 vs a bot"),
    play("daily", "Play the daily", "Solo", (ctx) => <BuscaminasLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />),
    ...fromPlayground("buscaminas"),
  ] },
  { key: "pistas", name: "Who Am I?", cover: { flow: "stage.clues", after: 14 }, flows: [
    stage("clues", "Play a 1v1 vs a bot"),
    play("daily", "Play the daily", "Solo", (ctx) => <PistasLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />),
    ...fromPlayground("pistas"),
  ] },
  { key: "conexiones", name: "Football Connections", cover: { flow: "conexiones.solo.right", after: 2 }, flows: fromPlayground("conexiones", { names: { "duel.live": "Play a 1v1 vs a bot", "duel.live-bot-first": "Play a 1v1, the bot starts" } }) },
  { key: "guess-the-goal", name: "Guess the Goal", cover: { flow: "daily", press: 1, after: 4 }, flows: [play("daily", "Play the daily", "Solo", (ctx) => <GuessTheGoalLocal onExit={() => ctx.log("exit")} />)] },
  { key: "career-path", name: "Career Path", cover: { flow: "stage.career-duel", after: 12 }, flows: [demo("daily-careerPath"), stage("career-duel", "Play a friend duel vs a bot")] },
  { key: "minuto", name: "What Minute?", cover: { flow: "stage.minute", after: 10 }, flows: [
    stage("minute", "Play a 1v1 vs a bot"),
    play("daily", "Play the daily", "Solo", (ctx) => <MinutoLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />),
  ] },
  { key: "countdown", name: "Countdown", cover: { flow: "stage.countdown-duel", after: 12 }, flows: [demo("daily-countdown"), stage("countdown-duel", "Play a friend duel vs a bot")] },
  { key: "grid-daily", name: "Daily Tic Tac Toe", cover: { flow: "stage.ttt-daily", press: 1, after: 5 }, flows: [stage("ttt-daily", "Play the daily", "Solo")] },
  { key: "missing-xi", name: "Missing XI", cover: { flow: "demo.daily-missingXi", after: 8 }, flows: [demo("daily-missingXi")] },
  { key: "money-drop", name: "Money Drop", cover: { flow: "demo.daily-moneyDrop", after: 8 }, flows: [demo("daily-moneyDrop")] },
  { key: "pass-chain", name: "Pass Chain", cover: { flow: "demo.daily-passChain", after: 8 }, flows: [demo("daily-passChain")] },
  { key: "card-detective", name: "Card Detective", cover: { flow: "demo.daily-cardDetective", after: 8 }, flows: [demo("daily-cardDetective")] },
  { key: "football-race", name: "Football Horserace", cover: { flow: "carrera.room.live-4", after: 28 }, flows: fromPlayground("carrera", {
    drop: ["solo.daily-tomorrow", "solo.invented", "duel.live-2-classic", "duel.live-2-copa", "duel.live-2-invented", "room.live-3-video", "room.live-4-invented"],
    names: { "solo.daily": "Play the daily", "duel.live-2": "Play a 1v1 vs a bot", "room.live-3": "Play with 2 bots", "room.live-4": "Play with 3 bots" },
  }) },

  // ── board games and rooms ──
  { key: "codenames", name: "Football Codenames", cover: { flow: "codenames-words.room.guess", after: 3 }, flows: fromPlayground("codenames-words", { drop: ["room.deck"], names: { "room.live-pictures": "Play a friend room, on pictures" } }) },
  { key: "football-treble", name: "Football Treble", cover: { flow: "table", press: 1, after: 10 }, flows: [play("table", "Play a table vs three bots", "4 players", (ctx) => <TrebleVsBots locale={ctx.locale} />)] },
  { key: "football-chess", name: "Football Chess", cover: { flow: "match", press: 1, after: 8 }, flows: [play("match", "Play a match vs a bot", "1v1", () => <ChessVsBot />)] },
  { key: "ultimo", name: "Last Answer Standing", cover: { flow: "ultimo.duel.my-turn", after: 3 }, flows: [
    play("daily", "Play alone", "Solo", (ctx) => <UltimoLocal locale={ctx.locale} onExit={() => ctx.log("exit")} />, { hint: ANY_NAME }),
    ...fromPlayground("ultimo"),
  ] },
  { key: "party-quiz", name: "Party quiz", cover: { flow: "match", after: 12 }, flows: [
    play("match", "Play with 3 bots", "Room", (ctx) => <PartyQuizLocal onExit={() => ctx.log("exit")} />),
    screen("lobby", "Friends' room", "Room", () => <PartyQuiz />, { params: { show: "lobby" }, devOnly: true }),
    screen("results", "Final table", "Room", () => <PartyQuiz />, { params: { show: "results" }, devOnly: true }),
  ] },

  // ── live ──
  { key: "orshabatoba", name: "Orshabatoba (Monday live show)", cover: { flow: "night", after: 14 }, flows: [
    play("night", "Play a show with a simulated crowd", "Live", (ctx) => <LiveShow cover={ctx.cover} only={ctx.cover ? undefined : "phone"} />),
    screen("host", "What the host shows on the stream", "Live", () => <LiveShow only="host" />),
    screen("controls", "Both at once, with buttons to go through the night", "Live", () => <LiveShow />),
  ] },
];

const dev = process.env.NODE_ENV === "development";
const visible: StudioGame[] = [...CONCEPTS, ...ALL]
  .filter((g) => !CONCEPT_GAME || g.key === CONCEPT_GAME)
  .map((g) => ({ ...g, flows: g.flows.filter((f) => (dev || !f.devOnly) && (!CONCEPT_GAME || f.kind === "play")) }))
  .map((g) => ({ ...g, cover: g.flows.some((f) => f.id === g.cover?.flow) ? g.cover : undefined }))
  .filter((g) => g.flows.length > 0);

export const studioGames = (): StudioGame[] => visible;

"use client";

import dynamic from "next/dynamic";
import type { EngineEventDetail } from "@/lib/analytics/public-games.analytics";
import type { CoinSampleGame } from "@/features/coin-samples/CoinSampleView";
import { DemoBackButton } from "@/features/demos/DemoBackButton";
import { findDemoMode } from "@/features/demos/demoModes";
import { isFifaSlug } from "@/features/fifa-universe/registry";

// Each engine is a file of its own: a visitor who plays one round downloads that one, without the other games or their questions.
const Wait = () => <div data-practice-loading className="m-6 h-40 animate-pulse rounded-2xl bg-line/30" />;
const CoinSampleView = dynamic(() => import("@/features/coin-samples/CoinSampleView").then((m) => m.CoinSampleView), { ssr: false, loading: Wait });
const DemoDailyChallenge = dynamic(() => import("@/features/demos/DemoDailyChallenge").then((m) => m.DemoDailyChallenge), { ssr: false, loading: Wait });
const DemoTraining = dynamic(() => import("@/features/demos/DemoTraining").then((m) => m.DemoTraining), { ssr: false, loading: Wait });
const DemoAuctionTraining = dynamic(() => import("@/features/demos/DemoAuctionTraining").then((m) => m.DemoAuctionTraining), { ssr: false, loading: Wait });
const DemoGridTraining = dynamic(() => import("@/features/demos/DemoGridTraining").then((m) => m.DemoGridTraining), { ssr: false, loading: Wait });
const FifaUniverseMode = dynamic(() => import("@/features/fifa-universe/FifaUniverseMode").then((m) => m.FifaUniverseMode), { ssr: false, loading: Wait });
const DemoPrototypes = dynamic(() => import("@/features/demos/DemoPrototypes").then((m) => m.DemoPrototypes), { ssr: false, loading: Wait });

const COIN_SAMPLE_SLUGS: Record<string, CoinSampleGame> = { "mini-trivia-mines": "trivia_mines", "mini-final-third": "free_kicks", "mini-road-to-goal": "road_to_goal", "mini-squad-spin": "squad_spin" };

/**
 * Renders one demo/practice engine by demo-mode slug. Shared by the investor
 * /demos playground and the public game pages, where a guest plays the mode's
 * practice round inline without an account.
 */
export function DemoModeView({ slug, backHref = "/demos", onExit, onEvent, coinSample }: {
  slug: string;
  backHref?: string;
  /** Public game pages: the coin games run their sneak-peek sample (practice coins, live rules) instead of the prototype. */
  coinSample?: { modeId: string; playPath: string; title?: string; onLeaveToRealGame: () => void };
  /** Embedded use: leave the practice round without navigating. */
  onExit?: () => void;
  onEvent?: (event: "start" | "complete" | "replay", detail?: EngineEventDetail) => void;
}) {
  const mode = findDemoMode(slug);
  if (!mode) return null;

  const coinGame = COIN_SAMPLE_SLUGS[mode.slug];
  if (coinSample && coinGame && onExit && onEvent) {
    return <CoinSampleView game={coinGame} modeId={coinSample.modeId} title={coinSample.title} backHref={backHref} playPath={coinSample.playPath} onExit={onExit} onEvent={onEvent} onLeaveToRealGame={coinSample.onLeaveToRealGame} />;
  }

  if (mode.dailyType) {
    return <DemoDailyChallenge type={mode.dailyType} backHref={backHref} onExit={onExit} onEvent={onEvent} />;
  }

  if (isFifaSlug(mode.slug)) {
    return <FifaUniverseMode slug={mode.slug} backHref={backHref} />;
  }

  switch (mode.slug) {
    case "match":
      // Inside a practice layer the training match owns its exit ("Skip training").
      return (
        <>
          {!onExit && <DemoBackButton href={backHref} />}
          <DemoTraining backHref={backHref} onExit={onExit} />
        </>
      );
    case "auction":
      // The guided training auction owns its exit ("Skip training"), like "match".
      return <DemoAuctionTraining backHref={backHref} onExit={onExit} />;
    case "mini-football-grid":
      // The guided training board owns its exit ("Skip training"), like "match" and "auction".
      return <DemoGridTraining backHref={backHref} onExit={onExit} />;
    default:
      return <DemoPrototypes slug={mode.slug} backHref={backHref} onExit={onExit} />;
  }
}

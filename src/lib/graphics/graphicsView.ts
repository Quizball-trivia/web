import { useEffect } from "react";
import { getInAppBrowserApp } from "@/lib/auth/in-app-browser";
import { lowEndDevice } from "@/lib/lowEndDevice";
import { trackEvent } from "@/lib/posthog";
import { graphicsVerdict, useSupports3D } from "./support3d";

/**
 * Which version of a game a player really saw, and why: the event `graphics_view`, when a game's play screen opens and
 * again whenever the version changes during it. A play screen calls useGraphicsView; its 3D scene holds a SceneSignal, which says when it has drawn. Our own events table only
 * (posthog-capture-policy).
 */
type Shown = "3d" | "2d" | "waiting";

/** A 3D scene that has drawn nothing for this long: the player has been looking at a backdrop. */
const LATE_MS = 15_000;
/** Gone sooner than this, a player was only passing through. */
const LOOKED_MS = 3_000;

interface Watch {
  game: string;
  /** One opening of the game: what happened in it is judged by itself. */
  id: string;
  since: number;
  shown: Shown | null;
  /** Its 3D has been on screen. */
  drew: boolean;
  /** Whether 3D was on when it opened; null until the page knows. */
  began: boolean | null;
  /** It opened flat because of a game before it in this tab. */
  earlier: boolean;
  quality?: string;
  /** When the player turned to another tab, until they are back, and how long they have been away in all (ms). */
  hiddenAt: number | null;
  away: number;
  changes: number;
  late: number;
}
let watch: Watch | null = null;
/** The one before: a match that changes its screen (Kick Off into penalties) goes on as the same opening. */
let before: { watch: Watch; at: number } | null = null;
const SAME_MATCH_MS = 2_000;
/** Best first. */
const QUALITY = ["high", "medium", "low", "reduced"];
/** The scene that has drawn: it may be up before the play screen that asks (Kick Off behind its coin toss). */
let drawn: { canvas: HTMLCanvasElement; quality?: string } | null = null;
/** A scene that keeps breaking and coming back is not reported for ever. */
const MAX_CHANGES = 20;
const newId = () => Math.random().toString(36).slice(2, 10);

function say(w: Watch, shown: Shown, reason: string, quality?: string): void {
  const was = w.shown;
  w.shown = shown;
  window.clearTimeout(w.late);
  if (shown === "3d") w.drew = true;
  if (was !== null && (w.changes += 1) > MAX_CHANGES) return;
  const report = {
    game: w.game,
    view: w.id,
    phase: was === null ? "start" : "change",
    shown,
    ...(was !== null && { shown_before: was }),
    reason,
    drew: w.drew,
    earlier: w.earlier,
    card: graphicsVerdict().card,
    weak_device: lowEndDevice(),
    after_ms: Math.round(performance.now() - w.since),
    in_app: getInAppBrowserApp() ?? "no",
    ...(quality && { quality }),
  };
  // Never inside the frame (or the page's last moment) it is called from.
  if (reason === "left_early") trackEvent("graphics_view", report);
  else window.setTimeout(() => trackEvent("graphics_view", report), 0);
}

/** How long the player has had the game in front of them (ms): a tab in the background draws nothing. */
const looked = (w: Watch) => (w.hiddenAt ?? performance.now()) - w.since - w.away;

/** Waits for the first picture. */
function waitFor(w: Watch, from = looked(w)): void {
  const left = LATE_MS - (looked(w) - from);
  w.late = window.setTimeout(() => {
    if (looked(w) - from < LATE_MS - 50) waitFor(w, from);
    else say(w, "waiting", "slow_load");
  }, Math.max(1_000, left));
}

/** Called by a game's play screen while it is on. */
export function useGraphicsView(game: string): void {
  const supports = useSupports3D();
  useEffect(() => {
    const now = performance.now();
    const last = game === "zone_match" && before?.watch.game === game && now - before.at < SAME_MATCH_MS ? before.watch : null;
    const mine: Watch = { game, id: last?.id ?? newId(), since: now, shown: last?.shown ?? null, quality: last?.quality, drew: last?.drew ?? false, began: null, earlier: false, hiddenAt: document.visibilityState === "hidden" ? now : null, away: 0, changes: last?.changes ?? 0, late: 0 };
    watch = mine;
    const turn = () => {
      const at = performance.now();
      if (document.visibilityState === "hidden") mine.hiddenAt ??= at;
      else if (mine.hiddenAt !== null) { mine.away += at - mine.hiddenAt; mine.hiddenAt = null; }
    };
    const leave = () => { if (mine.shown === null && looked(mine) > LOOKED_MS) say(mine, "waiting", "left_early"); };
    document.addEventListener("visibilitychange", turn);
    // (Before the analytics' own listener, which sends off what is there.)
    window.addEventListener("pagehide", leave, { capture: true });
    return () => {
      document.removeEventListener("visibilitychange", turn);
      window.removeEventListener("pagehide", leave, { capture: true });
      window.clearTimeout(mine.late);
      leave();
      before = { watch: mine, at: performance.now() };
      if (watch === mine) watch = null;
    };
  }, [game]);
  useEffect(() => {
    const w = watch;
    if (!w || w.game !== game || supports === null) return;
    window.clearTimeout(w.late);
    w.began ??= supports;
    if (!supports) {
      if (w.shown === "2d") return;
      const reason = graphicsVerdict().reason ?? "unknown";
      // Flat before this game's own 3D had a chance: another one in this tab gave it up.
      w.earlier = !w.began && !w.drew && (reason === "crawl" || reason === "crash");
      say(w, "2d", reason);
    } else if (drawn?.canvas.isConnected) scenePainted(drawn.canvas, drawn.quality);
    else if (w.shown !== "2d") waitFor(w);
  }, [game, supports]);
}

/** A scene has drawn a picture: its first, the first at another quality, or the first with the graphics card back. */
export function scenePainted(canvas: HTMLCanvasElement, quality?: string): void {
  drawn = { canvas, quality };
  if (!watch) return;
  window.clearTimeout(watch.late);
  const { shown, quality: was } = watch;
  watch.quality = quality;
  // Another scene of the same game (the darts board, then the stadium round it) is no news; a lower quality is.
  if (shown === "3d" && !(was && quality && QUALITY.indexOf(quality) > QUALITY.indexOf(was))) return;
  say(watch, "3d", shown === null ? "ok" : shown === "3d" ? "quality_changed" : "drawn", quality);
}

/** A scene that goes on with fewer pixels and a slower crowd. */
export function sceneLowered(): void {
  if (watch?.shown === "3d" && watch.quality !== "reduced") {
    watch.quality = "reduced";
    say(watch, "3d", "quality_changed", "reduced");
  }
}

/** The browser took the graphics card away from a scene that is on screen. */
export function sceneLost(canvas: HTMLCanvasElement): void {
  if (drawn?.canvas === canvas) drawn = null;
  if (watch) say(watch, "waiting", "context_lost");
}

/** The scene threw and is being built again. */
export function sceneBroke(): void {
  drawn = null;
  if (watch) say(watch, "waiting", "crash");
}

/** The flat version has taken over from a scene that broke, in a game that goes on. */
export function sceneReplaced(reason: "context_lost" | "crash"): void {
  if (watch && watch.shown !== "2d") say(watch, "2d", reason);
}

/** The scene has left the page. */
export function sceneGone(canvas: HTMLCanvasElement): void {
  if (drawn?.canvas === canvas) drawn = null;
}

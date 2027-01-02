import { useEffect } from "react";
import { getInAppBrowserApp } from "@/lib/auth/in-app-browser";
import { lowEndDevice } from "@/lib/lowEndDevice";
import { trackEvent } from "@/lib/posthog";
import { graphicsVerdict, useSupports3D } from "./support3d";

/**
 * Which version of a game a player really saw, and why: the event `graphics_view`, when a game's play screen opens and
 * again whenever the version changes during it (the same thing only once per page and day). A play screen calls
 * useGraphicsView; its 3D scene holds a SceneSignal, which says when it has drawn. Our own events table only
 * (posthog-capture-policy).
 */
type Shown = "3d" | "2d" | "waiting";

/** A 3D scene that has drawn nothing for this long: the player has been looking at a backdrop. */
const LATE_MS = 15_000;
/** Gone sooner than this, a player was only passing through. */
const LOOKED_MS = 3_000;

interface Watch { game: string; since: number; shown: Shown | null; quality?: string; late: number }
let watch: Watch | null = null;
/** The scene that has drawn: it may be up before the play screen that asks (Kick Off behind its coin toss). */
let drawn: { canvas: HTMLCanvasElement; quality?: string } | null = null;
const sent = new Set<string>();

function say(w: Watch, shown: Shown, reason: string, quality?: string): void {
  const before = w.shown;
  w.shown = shown;
  window.clearTimeout(w.late);
  const key = [new Date().toDateString(), w.game, before, shown, reason, quality].join("|");
  if (sent.has(key)) return;
  sent.add(key);
  trackEvent("graphics_view", {
    game: w.game,
    phase: before === null ? "start" : "change",
    shown,
    ...(before !== null && { shown_before: before }),
    reason,
    // It opens flat because of a game before it in this tab.
    earlier: before === null && (reason === "crawl" || reason === "crash"),
    card: graphicsVerdict().card,
    weak_device: lowEndDevice(),
    after_ms: Math.round(performance.now() - w.since),
    in_app: getInAppBrowserApp() ?? "no",
    ...(quality && { quality }),
  });
}

/** Called by a game's play screen while it is on. */
export function useGraphicsView(game: string): void {
  const supports = useSupports3D();
  useEffect(() => {
    const mine: Watch = { game, since: performance.now(), shown: null, late: 0 };
    watch = mine;
    return () => {
      window.clearTimeout(mine.late);
      if (mine.shown === null && performance.now() - mine.since > LOOKED_MS) say(mine, "waiting", "left_early");
      if (watch === mine) watch = null;
    };
  }, [game]);
  useEffect(() => {
    const w = watch;
    if (!w || w.game !== game || supports === null) return;
    window.clearTimeout(w.late);
    if (!supports) say(w, "2d", graphicsVerdict().reason ?? "unknown");
    else if (drawn?.canvas.isConnected) scenePainted(drawn.canvas, drawn.quality);
    else if (w.shown === null) w.late = window.setTimeout(() => say(w, "waiting", "slow_load"), LATE_MS);
  }, [game, supports]);
}

/** A scene has drawn a picture: its first, the first at another quality, or the first with the graphics card back. */
export function scenePainted(canvas: HTMLCanvasElement, quality?: string): void {
  drawn = { canvas, quality };
  if (!watch) return;
  const { shown, quality: was } = watch;
  if (shown === "3d" && was === quality) return;
  watch.quality = quality;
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

/** The flat version has taken over from a scene that broke, in a game that goes on. */
export function sceneReplaced(reason: "context_lost" | "crash"): void {
  if (watch && watch.shown !== "2d") say(watch, "2d", reason);
}

/** The scene has left the page. */
export function sceneGone(canvas: HTMLCanvasElement): void {
  if (drawn?.canvas === canvas) drawn = null;
}

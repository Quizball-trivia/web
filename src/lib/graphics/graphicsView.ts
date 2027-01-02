import { useEffect, useRef } from "react";
import { getInAppBrowserApp } from "@/lib/auth/in-app-browser";
import { lowEndDevice } from "@/lib/lowEndDevice";
import { trackEvent } from "@/lib/posthog";
import { graphicsVerdict, useSupports3D } from "./support3d";

/**
 * Which version of a game a player really saw, and why: the event `graphics_view`, when a game's play screen opens and
 * again whenever the version changes during it (an opening like one before it only once per page and day). A play screen
 * calls useGraphicsView; its 3D scene holds a SceneSignal, which says when it has drawn. Our own events table only
 * (posthog-capture-policy).
 */
type Shown = "3d" | "2d" | "waiting";

/** A 3D scene that has drawn nothing for this long: the player has been looking at a backdrop. */
const LATE_MS = 15_000;
/** Gone sooner than this, a player was only passing through. */
const LOOKED_MS = 3_000;

interface Watch { game: string; since: number; shown: Shown | null; /** Its 3D has been on screen. */ drew: boolean; /** It opened flat because of a game before it in this tab. */ earlier: boolean; quality?: string; late: number }
let watch: Watch | null = null;
/** The scene that has drawn: it may be up before the play screen that asks (Kick Off behind its coin toss). */
let drawn: { canvas: HTMLCanvasElement; quality?: string } | null = null;
const opened = new Set<string>();
/** The Georgia day, which the charts count by. */
const day = () => Math.floor((Date.now() + 4 * 3_600_000) / 86_400_000);
/** A scene that keeps breaking and coming back is not reported for ever. */
const MAX_CHANGES = 30;
let changes = 0;

function say(w: Watch, shown: Shown, reason: string, quality?: string): void {
  const before = w.shown;
  w.shown = shown;
  window.clearTimeout(w.late);
  if (shown === "3d") w.drew = true;
  if (before === null) {
    const key = [day(), w.game, shown, reason, quality].join("|");
    if (opened.has(key)) return;
    opened.add(key);
  } else if ((changes += 1) > MAX_CHANGES) return;
  const report = {
    game: w.game,
    phase: before === null ? "start" : "change",
    shown,
    ...(before !== null && { shown_before: before }),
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

/** Called by a game's play screen while it is on. */
export function useGraphicsView(game: string): void {
  const supports = useSupports3D();
  const flatAtOpening = useRef(supports === false);
  useEffect(() => {
    const mine: Watch = { game, since: performance.now(), shown: null, drew: false, earlier: false, late: 0 };
    watch = mine;
    const leave = () => { if (mine.shown === null && performance.now() - mine.since > LOOKED_MS) say(mine, "waiting", "left_early"); };
    // (Before the analytics' own listener, which sends off what is there.)
    window.addEventListener("pagehide", leave, { capture: true });
    return () => {
      window.removeEventListener("pagehide", leave, { capture: true });
      window.clearTimeout(mine.late);
      leave();
      if (watch === mine) watch = null;
    };
  }, [game]);
  useEffect(() => {
    const w = watch;
    if (!w || w.game !== game || supports === null) return;
    window.clearTimeout(w.late);
    if (!supports) {
      const reason = graphicsVerdict().reason ?? "unknown";
      // Flat before this game's own 3D had a chance: another one in this tab gave it up.
      if (flatAtOpening.current) w.earlier = w.shown === null && (reason === "crawl" || reason === "crash");
      say(w, "2d", reason);
    }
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

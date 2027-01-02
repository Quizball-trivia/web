import { useSyncExternalStore } from "react";

/**
 * Whether this device gets the 3D scenes at all, for every game: the one answer behind useWebGL (Kick Off, Auction,
 * darts, the showdown, the balls) and the stage's quality ladder (Tic Tac Toe, the room games, Sky Shot).
 *
 * 2D when the browser has no WebGL 2, when it only imitates a graphics card on the processor (a few frames a second,
 * with freezes of seconds: Kick Off 2026-12-21), or when a scene proved hopeless here earlier in this tab.
 */
const KEY = "qb.3d.off";
/** What the browsers call a graphics card that is not there. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen/i;

/** Why a device draws the 2D versions. `refused`: the browser knows WebGL 2, but gives none with the graphics card's help. */
export type FlatReason = "no_webgl2" | "refused" | "software" | "probe_error" | "crawl" | "crash" | "unknown";
const GAVE_UP: readonly FlatReason[] = ["crawl", "crash"];

let support: boolean | null = null;
let reason: FlatReason | null = null;
let cardName = "";
const listeners = new Set<() => void>();

export const isSoftwareRenderer = (name: string): boolean => SOFTWARE.test(name);

function gaveUpEarlier(): boolean {
  try {
    const stored = window.sessionStorage.getItem(KEY);
    if (stored === null) return false;
    reason = GAVE_UP.find((each) => each === stored) ?? "unknown";
    return true;
  } catch {
    return false;
  }
}

function probe(): boolean {
  if (gaveUpEarlier()) return false;
  try {
    const canvas = document.createElement("canvas");
    // Chrome and Firefox refuse this context when it would run without the graphics card; the name catches the rest.
    const gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) {
      reason = typeof WebGL2RenderingContext === "undefined" ? "no_webgl2" : "refused";
      return false;
    }
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cardName = name;
    if (!isSoftwareRenderer(name)) return true;
    reason = "software";
    return false;
  } catch {
    reason = "probe_error";
    return false;
  }
}

/** One throwaway context per page. */
export function supports3D(): boolean {
  return (support ??= probe());
}

/** 3D cannot run here (it failed, or crawls): every scene shows its 2D version, for the rest of this tab. */
export function giveUp3D(why: "crawl" | "crash"): void {
  if (support === false) return;
  support = false;
  reason = why;
  try {
    window.sessionStorage.setItem(KEY, why);
  } catch {
    // storage unavailable (private mode): this page still remembers
  }
  listeners.forEach((tell) => tell());
}

/** The maker of the graphics card, and nothing finer: enough to see a pattern, too little to know a device by. */
export function cardFamily(name: string): string {
  if (!name) return "hidden";
  if (isSoftwareRenderer(name)) return "software";
  return /nvidia|geforce|quadro/i.test(name) ? "nvidia" : /radeon|\bamd\b|\bati\b/i.test(name) ? "amd" : /intel/i.test(name) ? "intel"
    : /apple/i.test(name) ? "apple" : /adreno/i.test(name) ? "adreno" : /mali|immortalis/i.test(name) ? "mali" : /powervr/i.test(name) ? "powervr" : /xclipse/i.test(name) ? "xclipse" : "other";
}

/** What this page draws and why, for the analytics. */
export function graphicsVerdict(): { in3D: boolean; reason: FlatReason | null; card: string } {
  const in3D = supports3D();
  return { in3D, reason: in3D ? null : reason ?? "unknown", card: cardFamily(cardName) };
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};

/** null while server-rendering / hydrating, then whether to draw in 3D. */
export const useSupports3D = () => useSyncExternalStore(subscribe, supports3D, () => null);

/** Under 10 frames a second for this long, with nothing better in between: not a slow moment, a device that cannot. */
const CRAWL_MS = 100;
const CRAWL_FOR_MS = 6_000;
/** A longer gap is a hidden tab or a loading step, not a frame. */
const PAUSE_MS = 4_000;

/** Tab switches so far: a frame that spans one says nothing about the device. */
let tabSwitches = 0;
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { tabSwitches += 1; });

/** Counts drawn frames; true once the scene has crawled for too long. One per canvas and per stretch of continuous drawing. */
export function crawlWatch(): (frameMs: number) => boolean {
  let crawled = 0;
  let frames = 0;
  let seen = tabSwitches;
  return (ms) => {
    const switched = seen !== tabSwitches;
    seen = tabSwitches;
    // A hidden tab is slowed down on purpose.
    if (switched || ms > PAUSE_MS || ms < CRAWL_MS || document.visibilityState === "hidden") {
      crawled = 0;
      frames = 0;
      return false;
    }
    crawled += ms;
    frames += 1;
    return crawled >= CRAWL_FOR_MS && frames >= 6;
  };
}

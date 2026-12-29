"use client";

/**
 * Stage preview. The boards and the tifo: the game's own 3D stadium, live (StageLive), with the creative on it.
 * Matchmaking: a real game frame (public/assets/ads-site/stage) with the sponsor line drawn over it.
 */
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import sceneData from "../../../../public/assets/ads-site/stage/scenes.json";
import type { CreativeDraft } from "../api/adsTypes";
import { DEFAULT_BRAND } from "../context";
import type { SceneId } from "../lib/copy";
import { fitImage } from "../lib/inputs";
import type { LiveView } from "./StageLive";
import { Segmented } from "./ui";

type Point = [number, number];
type Quad = { len: number; u0: number; tl: Point; tr: Point; br: Point; bl: Point };
export type Scene = { w: number; h: number; quads: Quad[]; src: string; label: string; device: "desk" | "phone" };

/** Only matchmaking is still a frame; the boards and the tifo are the live stadium. */
export const SCENES = sceneData as unknown as Partial<Record<SceneId, Scene>>;

const PX = 48; // creative pixels per pitch unit
const PANEL = 5.5; // one board panel, in pitch units
const BOARD_H = 0.95;
const PANEL_W = PANEL * PX;
const PANEL_H = BOARD_H * PX;

const HOUSE: CreativeDraft = { text: "quizball", line: "PLAY ONLINE", bg: "#FB6A00", fg: "#FFFFFF", imageUrl: null };

/** Gaussian elimination, 8 × 8. */
function solve(matrix: number[][], vector: number[]): number[] {
  const size = 8;
  for (let i = 0; i < size; i++) {
    let pivot = i;
    for (let row = i + 1; row < size; row++) if (Math.abs(matrix[row][i]) > Math.abs(matrix[pivot][i])) pivot = row;
    [matrix[i], matrix[pivot]] = [matrix[pivot], matrix[i]];
    [vector[i], vector[pivot]] = [vector[pivot], vector[i]];
    for (let row = i + 1; row < size; row++) {
      const factor = matrix[row][i] / matrix[i][i];
      for (let col = i; col < size; col++) matrix[row][col] -= factor * matrix[i][col];
      vector[row] -= factor * vector[i];
    }
  }
  const out = new Array<number>(size);
  for (let i = size - 1; i >= 0; i--) {
    let sum = vector[i];
    for (let col = i + 1; col < size; col++) sum -= matrix[i][col] * out[col];
    out[i] = sum / matrix[i][i];
  }
  return out;
}

/** CSS transform that maps the rectangle (0,0,w,h) onto the quad [tl, tr, br, bl]. */
export function quadMatrix(w: number, h: number, quad: [Point, Point, Point, Point]): string {
  const source: Point[] = [[0, 0], [w, 0], [w, h], [0, h]];
  const matrix: number[][] = [];
  const vector: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = source[i];
    const [u, v] = quad[i];
    matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); vector.push(u);
    matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y]); vector.push(v);
  }
  const m = solve(matrix, vector);
  return `matrix3d(${m[0]},${m[3]},0,${m[6]},${m[1]},${m[4]},0,${m[7]},0,0,1,0,${m[2]},${m[5]},0,1)`;
}

type PanelSource = { bg: string; image?: HTMLImageElement; draw?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void };

/** Draws one board panel (the creative fitted in, LED seams, gloss) and returns a data URL. */
function panelTexture(panel: PanelSource): string | null {
  const w = Math.round(PANEL_W * 2), h = Math.round(PANEL_H * 2);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = panel.bg || "#0B1430";
  ctx.fillRect(0, 0, w, h);
  if (panel.image) {
    const image = panel.image;
    const fit = Math.min((w - 24) / image.width, (h - 12) / image.height);
    const dw = image.width * fit, dh = image.height * fit;
    ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
  } else if (panel.draw) panel.draw(ctx, w, h);
  const gloss = ctx.createLinearGradient(0, 0, 0, h);
  gloss.addColorStop(0, "rgba(255,255,255,0.16)"); gloss.addColorStop(0.45, "rgba(255,255,255,0)"); gloss.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = gloss; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
  ctx.fillStyle = "rgba(0,0,0,0.35)"; for (let seam = 0; seam < w; seam += w / 4) ctx.fillRect(seam, 0, 3, h);
  try {
    return canvas.toDataURL("image/png");
  } catch {
    // A picture from another origin without CORS headers cannot be read back: the caller falls back to the name.
    return null;
  }
}

function textPanel(text: string, bg: string, fg: string, scale: number, family: string): PanelSource {
  return {
    bg,
    draw: (ctx, w, h) => {
      const label = text.toUpperCase();
      let size = h * scale;
      const font = () => `800 ${size}px ${family}`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = fg;
      ctx.font = font();
      const wide = ctx.measureText(label).width;
      if (wide > w - 60) { size *= (w - 60) / wide; ctx.font = font(); }
      ctx.fillText(label, w / 2, h / 2 + size * 0.04);
    },
  };
}

const images = new Map<string, Promise<HTMLImageElement | null>>();
function loadImage(url: string): Promise<HTMLImageElement | null> {
  let pending = images.get(url);
  if (!pending) {
    pending = new Promise((resolve) => {
      const image = new Image();
      if (!url.startsWith("data:")) image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = url;
    });
    images.set(url, pending);
  }
  return pending;
}

const textureCache = new Map<string, string[]>();

/** Two panels shown in turn along the board: the name (or the uploaded picture), then the second line. */
function buildTextures(creative: CreativeDraft, family: string, image: HTMLImageElement | null): string[] {
  const nameText = textPanel(creative.text || "YOUR BRAND", creative.bg, creative.fg, 0.6, family);
  const first = (image ? panelTexture({ bg: creative.bg, image }) : null) ?? panelTexture(nameText);
  if (!first) return [];
  const second = creative.line ? panelTexture(textPanel(creative.line, creative.fg, creative.bg, 0.46, family)) ?? first : first;
  return [first, second];
}

/** The lettering of the game's own boards (`features/ads/sponsors/boardPanels`). */
const BOARD_FONT = "Poppins, Arial, sans-serif";

/** Board textures for a creative, redrawn when its words, colours or picture change and once the display font is in. */
export function useBoardTextures(creative: CreativeDraft | null): string[] {
  const shown = creative && (creative.text || creative.imageUrl) ? creative : creative ? { ...creative, text: creative.text || "YOUR BRAND" } : HOUSE;
  const { text, line, bg, fg } = shown;
  const imageUrl = shown.imageUrl ?? null;
  const [textures, setTextures] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const family = BOARD_FONT;
    const key = [text, line, bg, fg, imageUrl ? `${imageUrl.length}:${imageUrl.slice(-32)}` : "", family].join("|");
    const draw = (image: HTMLImageElement | null, final: boolean) => {
      if (!active) return;
      const cached = final ? textureCache.get(key) : undefined;
      const next = cached ?? buildTextures({ text, line, bg, fg }, family, image);
      if (final && next.length) textureCache.set(key, next);
      setTextures(next);
    };
    const cached = textureCache.get(key);
    if (cached) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- canvas textures exist only in the browser
      setTextures(cached);
      return;
    }
    const fonts = typeof document !== "undefined" && document.fonts ? document.fonts.load(`800 48px ${family}`).catch(() => []) : Promise.resolve([]);
    if (!imageUrl) draw(null, false);
    void Promise.all([fonts, imageUrl ? loadImage(imageUrl) : Promise.resolve(null)]).then(([, image]) => draw(image, true));
    return () => { active = false; };
  }, [text, line, bg, fg, imageUrl]);

  return textures;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type StageProps = {
  scene: Scene;
  creative: CreativeDraft | null;
  /** No scrolling: for thumbnails. */
  still?: boolean;
  alt: string;
  /** Extra artwork drawn in the frame's own pixel space (the sponsor line on the matchmaking screen). */
  overlay?: ReactNode;
};

export function Stage({ scene, creative, still, alt, overlay }: StageProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0);
  const textures = useBoardTextures(creative);

  useIsoLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const fit = () => setScale(node.clientWidth / scene.w);
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, [scene.w]);

  const loop = PANEL_W * Math.max(1, textures.length);
  const layer: CSSProperties = { width: scene.w, height: scene.h, transform: `scale(${scale})`, visibility: scale ? "visible" : "hidden" };

  return (
    <div className="stage" ref={ref} style={{ aspectRatio: `${scene.w} / ${scene.h}` }}>
      <div className="stage-inner" style={layer} aria-hidden="true">
        {textures.length ? scene.quads.map((quad, index) => {
          const width = quad.len * PX;
          const count = Math.ceil((width + loop * 2) / PANEL_W) + 1;
          return (
            <div className="stage-board" key={index} style={{ width, height: PANEL_H, transform: quadMatrix(width, PANEL_H, [quad.tl, quad.tr, quad.br, quad.bl]) }}>
              <div
                className={`stage-strip${still ? " still" : ""}`}
                style={{ ["--loop" as string]: `${loop}px`, width: width + loop * 2, left: -((quad.u0 * PX) % loop) - loop }}
              >
                {Array.from({ length: count }, (_, panel) => (
                  <i key={panel} style={{ backgroundImage: `url(${textures[panel % textures.length]})`, width: PANEL_W, height: PANEL_H }} />
                ))}
              </div>
            </div>
          );
        }) : null}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed-size game frame with transparent boards; it must sit exactly over the warped layer */}
      <img className="stage-frame" src={scene.src} alt={alt} draggable={false} width={scene.w} height={scene.h} />
      {overlay ? <div className="stage-inner" style={layer}>{overlay}</div> : null}
    </div>
  );
}

/** "with BRAND · SPONSORED" as it sits on the matchmaking screen. */
export function QueueOverlay({ creative }: { creative: CreativeDraft | null }) {
  return (
    <div className="stage-over" style={{ left: 800, top: 206, transform: "translateX(-50%)" }}>
      <div style={{ background: "#0b1430", border: "2px solid #ffdf1b", borderRadius: 999, padding: "7px 20px", font: "800 20px Poppins, sans-serif", color: "#fff", whiteSpace: "nowrap" }}>
        with <span style={{ color: "#ffdf1b" }}>{(creative?.text || "YOUR BRAND").toUpperCase()}</span>{" "}
        <span style={{ fontSize: 13, fontWeight: 600, opacity: 0.75, marginLeft: 6 }}>Sponsored</span>
      </div>
    </div>
  );
}

/** The creative as a flat run of board panels: thumbnails, and the stand-in while (or if) the 3D stadium cannot show. */
export function BoardStrip({ creative, still, label }: { creative: CreativeDraft | null; still?: boolean; label: string }) {
  const textures = useBoardTextures(creative);
  return (
    <div className="boardstrip" role="img" aria-label={label}>
      <div className={`boardstrip-run${still ? " still" : ""}`}>
        {textures.length ? Array.from({ length: 8 }, (_, panel) => (
          <i key={panel} style={{ backgroundImage: `url(${textures[panel % textures.length]})` }} />
        )) : null}
      </div>
    </div>
  );
}

/** The stadium with "YOUR BRAND" on the boards, captured from the live preview itself: what shows until it is drawn. */
export const STADIUM_STILL = "/assets/ads-site/placements/boards.webp";

const StageLive = dynamic(() => import("./StageLive"), { ssr: false });

type Tab = { id: string; label: string; live?: LiveView; still?: SceneId; phone?: boolean };

const BOARD_TABS: Tab[] = [
  { id: "touchline", label: "Pitchside", live: "touchline" },
  { id: "match", label: "Match camera", live: "match" },
  { id: "goal", label: "Behind the goal", live: "goal" },
  { id: "corner", label: "Corner", live: "corner" },
  { id: "above", label: "Aerial", live: "above" },
  { id: "phone", label: "On a phone", live: "phone", phone: true },
];

/** The views a set of placement screens turns into: the live stadium for the boards and the tifo, a frame for matchmaking. */
function tabsFor(scenes: SceneId[]): Tab[] {
  const tabs: Tab[] = [];
  if (scenes.some((id) => id !== "k-search" && id !== "k-attack")) tabs.push(...BOARD_TABS);
  if (scenes.includes("k-attack")) tabs.push({ id: "tifo", label: "Crowd tifo", live: "tifo" });
  if (scenes.includes("k-search")) tabs.push({ id: "k-search", label: "Matchmaking", still: "k-search" });
  return tabs;
}

const noSubscribe = () => () => {};
const webglWorks = (() => {
  let known: boolean | null = null;
  return () => {
    if (known === null) {
      try {
        const canvas = document.createElement("canvas");
        known = !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
      } catch {
        known = false;
      }
    }
    return known;
  };
})();

/** The 3D stadium once this box is near the screen and the page has settled; the flat boards until then. */
function LiveStage({ creative, view, label }: { creative: CreativeDraft | null; view: LiveView; label: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [armed, setArmed] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const calm = useSyncExternalStore(noSubscribe, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!webglWorks()) {
      setFailed(true);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    // Well after hydration, and only for a box the visitor is about to see: the stadium is a heavy download.
    const arm = () => { timer ??= setTimeout(() => setArmed(true), 350); };
    if (typeof IntersectionObserver === "undefined") { arm(); return () => { if (timer) clearTimeout(timer); }; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { arm(); observer.disconnect(); }
    }, { rootMargin: "300px" });
    observer.observe(node);
    return () => { observer.disconnect(); if (timer) clearTimeout(timer); };
  }, []);
  const unbranded = !!creative && !creative.text && !creative.imageUrl && !creative.line && creative.bg.toUpperCase() === DEFAULT_BRAND.bg;
  const shown: CreativeDraft = creative && (creative.text || creative.imageUrl) ? creative : creative ? { ...creative, text: "YOUR BRAND" } : HOUSE;
  return (
    <div className={`stage live${ready ? " on" : ""}`} ref={ref} role="img" aria-label={label}>
      <div className="stage-poster" aria-hidden="true">
        {unbranded && !failed && view !== "tifo" ? (
          // eslint-disable-next-line @next/next/no-img-element -- a small local still, replaced by the live stadium
          <img src={STADIUM_STILL} alt="" fetchPriority="high" />
        ) : (
          <>
            <BoardStrip creative={creative} label="" />
            <span>{failed ? "This browser cannot show the 3D stadium. These are your boards, flat." : "Opening the stadium…"}</span>
          </>
        )}
      </div>
      {armed && !failed ? <StageLive creative={shown} view={view} still={calm} onReady={() => setReady(true)} onFail={() => setFailed(true)} /> : null}
    </div>
  );
}

type StageBoxProps = {
  scenes: SceneId[];
  creative: CreativeDraft | null;
  caption?: string | false;
  /** Scenes that carry the matchmaking sponsor line. */
  queueLineOn?: SceneId[];
  /** The home page's large frame: the stadium fills a wide box and the views sit on the picture. */
  hero?: boolean;
};

/** A stage with tabs for the views a placement shows in. */
export function StageBox({ scenes, creative, caption, queueLineOn, hero }: StageBoxProps) {
  const tabs = tabsFor(scenes);
  const [picked, setPicked] = useState<string | null>(null);
  const tab = tabs.find((item) => item.id === picked) ?? tabs[0];
  if (!tab) return null;
  const still = tab.still ? SCENES[tab.still] : null;
  const stage = tab.live ? (
    <LiveStage creative={creative} view={tab.live} label={`${tab.label}: the stadium with the creative on its boards`} />
  ) : still ? (
    <Stage
      scene={still}
      creative={creative}
      alt={`${tab.label}: a game frame showing the creative`}
      overlay={tab.still && queueLineOn?.includes(tab.still) ? <QueueOverlay creative={creative} /> : undefined}
    />
  ) : null;
  const live = !!tab.live;
  // One box for every live view: the stadium stays loaded while the camera moves between them.
  const view = live ? <div className={tab.phone ? "phone tall" : "wide"}>{stage}</div> : stage;
  return (
    <div className={`stagebox${hero ? " hero-stage" : ""}`}>
      {tabs.length > 1 ? <Segmented label="Where it shows" value={tab.id} options={tabs} onPick={setPicked} /> : null}
      {hero ? <div className="viewport">{view}</div> : view}
      {caption === false || hero ? null : <div className="cap">{caption || (live ? "The game's own stadium, live. Drag to look around." : "A real frame from the game.")}</div>}
    </div>
  );
}

/**
 * Shrinks a chosen picture to board size and returns it as a data URL that fits the upload limit: PNG when that is
 * small enough (logos), otherwise WebP or JPEG, otherwise a smaller size. Refused here, not at save time, if nothing fits.
 */
export function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { reject(new Error("Use a PNG, JPG or WebP picture.")); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("That file is not a picture we can open."));
      image.onload = () => {
        const fit = Math.min(1, 1392 / image.width, 480 / image.height);
        let failed = false;
        const out = fitImage(({ type, quality, scale }) => {
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * fit * scale));
          canvas.height = Math.max(1, Math.round(image.height * fit * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) { failed = true; return null; }
          // JPEG has no transparency: put the picture on white instead of black.
          if (type === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL(type, quality);
        });
        if (failed) { reject(new Error("This browser cannot prepare the picture.")); return; }
        if (!out) { reject(new Error("This picture is too large to send, even made smaller. Use a simpler one, up to 2 MB.")); return; }
        resolve(out);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

"use client";

/**
 * Stage preview: a real game frame with the perimeter boards cut out, and a creative warped onto them.
 * The frames and their board geometry live in public/assets/ads-site/stage.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import sceneData from "../../../../public/assets/ads-site/stage/scenes.json";
import type { CreativeDraft } from "../api/adsTypes";
import type { SceneId } from "../lib/copy";
import { fitImage } from "../lib/inputs";

type Point = [number, number];
type Quad = { len: number; u0: number; tl: Point; tr: Point; br: Point; bl: Point };
export type Scene = { w: number; h: number; quads: Quad[]; src: string; label: string; device: "desk" | "phone" };

export const SCENES = sceneData as unknown as Record<SceneId, Scene>;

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
      const font = () => `700 ${size}px ${family}`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = fg;
      ctx.font = font();
      try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "4px"; } catch { /* older browsers */ }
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
  const nameText = textPanel(creative.text || "YOUR BRAND", creative.bg, creative.fg, 0.66, family);
  const first = (image ? panelTexture({ bg: creative.bg, image }) : null) ?? panelTexture(nameText);
  if (!first) return [];
  const second = creative.line ? panelTexture(textPanel(creative.line, creative.fg, creative.bg, 0.5, family)) ?? first : first;
  return [first, second];
}

function displayFamily(node: Element | null): string {
  const named = node ? getComputedStyle(node).getPropertyValue("--qba-font-display").trim() : "";
  return `${named ? `${named}, ` : ""}"Arial Narrow", Arial, sans-serif`;
}

/** Board textures for a creative, redrawn when its words, colours or picture change and once the display font is in. */
export function useBoardTextures(creative: CreativeDraft | null, host: React.RefObject<Element | null>): string[] {
  const shown = creative && (creative.text || creative.imageUrl) ? creative : creative ? { ...creative, text: creative.text || "YOUR BRAND" } : HOUSE;
  const { text, line, bg, fg } = shown;
  const imageUrl = shown.imageUrl ?? null;
  const [textures, setTextures] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const family = displayFamily(host.current);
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
    const fonts = typeof document !== "undefined" && document.fonts ? document.fonts.load(`700 48px ${family}`).catch(() => []) : Promise.resolve([]);
    if (!imageUrl) draw(null, false);
    void Promise.all([fonts, imageUrl ? loadImage(imageUrl) : Promise.resolve(null)]).then(([, image]) => draw(image, true));
    return () => { active = false; };
  }, [text, line, bg, fg, imageUrl, host]);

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
  const textures = useBoardTextures(creative, ref);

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
      <div style={{ background: "#0b1430", border: "2px solid #ffe500", borderRadius: 999, padding: "7px 20px", font: "800 20px Poppins, sans-serif", color: "#fff", whiteSpace: "nowrap" }}>
        with <span style={{ color: "#ffe500" }}>{(creative?.text || "YOUR BRAND").toUpperCase()}</span>{" "}
        <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.7, letterSpacing: "0.1em", marginLeft: 6 }}>SPONSORED</span>
      </div>
    </div>
  );
}

type StageBoxProps = {
  scenes: SceneId[];
  creative: CreativeDraft | null;
  dark?: boolean;
  caption?: string | false;
  /** Scenes that carry the matchmaking sponsor line. */
  queueLineOn?: SceneId[];
};

/** A stage with tabs for the screens a placement shows on. */
export function StageBox({ scenes, creative, dark, caption, queueLineOn }: StageBoxProps) {
  const [picked, setPicked] = useState<SceneId | null>(null);
  const current = picked && scenes.includes(picked) ? picked : scenes[0];
  const scene = SCENES[current];
  if (!scene) return null;
  const stage = (
    <Stage
      scene={scene}
      creative={creative}
      alt={`${scene.label}: a game frame with the boards showing the creative`}
      overlay={queueLineOn?.includes(current) ? <QueueOverlay creative={creative} /> : undefined}
    />
  );
  return (
    <div className={`stagebox${dark ? " dark" : ""}`}>
      {scenes.length > 1 ? (
        <div className="tabs" role="group" aria-label="Where it shows">
          {scenes.map((id) => (
            <button type="button" key={id} aria-pressed={id === current} onClick={() => setPicked(id)}>{SCENES[id]?.label ?? id}</button>
          ))}
        </div>
      ) : null}
      {scene.device === "phone" ? <div className="phone">{stage}</div> : stage}
      {caption === false ? null : <div className="cap">{caption || "A real frame from the game. The boards carry your creative exactly where people see them."}</div>}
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

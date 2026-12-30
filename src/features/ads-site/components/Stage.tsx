"use client";

/**
 * Creative previews. The boards and the tifo: the game's own 3D stadium, live (StageLive), with the creative on it.
 * The cards and the matchmaking line: the game's own screens (GameMock) with the sponsor's part drawn on them.
 */
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CardSpec, CreativeDraft } from "../api/adsTypes";
import { DEFAULT_BRAND } from "../context";
import { placementCopy } from "../lib/copy";
import { fitImage } from "../lib/inputs";
import { OptionalPart } from "./OptionalPart";
import { GameMock, MOCK_PLACEMENTS } from "./GameMock";
import type { LiveView } from "./StageLive";
import { Segmented } from "./ui";

/** One board panel, in pixels: the game's own proportions (`features/ads/sponsors/boardPanels`). */
const PANEL_W = 264;
const PANEL_H = 45.6;

const HOUSE: CreativeDraft = { text: "quizball", line: "PLAY ONLINE", bg: "#FB6A00", fg: "#FFFFFF", imageUrl: null };

type PanelSource = { bg: string; image?: HTMLImageElement; draw?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void };

/** Draws one board panel (the creative fitted in, a light LED texture) and returns a data URL. */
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
  gloss.addColorStop(0, "rgba(255,255,255,0.1)"); gloss.addColorStop(0.45, "rgba(255,255,255,0)"); gloss.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = gloss; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(0,0,0,0.05)"; for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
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

/** The creative's board panels, flat and whole: the name (or the picture), and the second panel under it when there is one. */
export function BoardPanels({ creative, label }: { creative: CreativeDraft | null; label: string }) {
  const textures = useBoardTextures(creative);
  const panels = textures.filter((texture, index) => textures.indexOf(texture) === index);
  return (
    <div className="boardpanels" role="img" aria-label={label}>
      {/* The first panel holds its place while the lettering loads. */}
      {(panels.length ? panels : [""]).map((texture, index) => <i key={index} style={texture ? { backgroundImage: `url(${texture})` } : undefined} />)}
    </div>
  );
}

/** The creative as a flat run of board panels: the stand-in while (or if) the 3D stadium cannot show. */
function BoardStrip({ creative }: { creative: CreativeDraft | null }) {
  const textures = useBoardTextures(creative);
  return (
    <div className="boardstrip">
      <div className="boardstrip-run">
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

type View = { id: string; label: string; group: string; live?: LiveView; screen?: string; phone?: boolean };

const BOARD_VIEWS: View[] = [
  { id: "touchline", label: "Pitchside", group: "Stadium boards", live: "touchline" },
  { id: "match", label: "Match camera", group: "Stadium boards", live: "match" },
  { id: "goal", label: "Behind the goal", group: "Stadium boards", live: "goal" },
  { id: "corner", label: "Corner", group: "Stadium boards", live: "corner" },
  { id: "above", label: "Aerial", group: "Stadium boards", live: "above" },
  { id: "phone", label: "On a phone", group: "Stadium boards", live: "phone", phone: true },
];
const TIFO_VIEW: View = { id: "tifo", label: "Kick-off tifo", group: "In the crowd", live: "tifo" };
const SCREEN_LABEL: Record<string, string> = { result: "Full-time card", home: "Home billboard", queue: "Matchmaking screen", daily: "Daily game" };

const KNOWN = ["boards", "tifo", ...MOCK_PLACEMENTS];

/** What there is to look at for a set of placements, in the order a player meets them. One this site does not know yet is shown as a card in the game. */
function viewsFor(placements: string[]): View[] {
  return [
    ...(placements.includes("boards") ? BOARD_VIEWS : []),
    ...(placements.includes("tifo") ? [TIFO_VIEW] : []),
    ...MOCK_PLACEMENTS.filter((id) => placements.includes(id)).map((id) => ({ id, label: SCREEN_LABEL[id] ?? id, group: "Game screens", screen: id })),
    ...placements.filter((id) => !KNOWN.includes(id)).map((id) => ({ id, label: placementCopy(id).name, group: "Game screens", screen: id })),
  ];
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
  const fail = () => { setReady(false); setFailed(true); };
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
        {unbranded && (failed ? view === "touchline" : view !== "tifo") ? (
          // eslint-disable-next-line @next/next/no-img-element -- a small local still, replaced by the live stadium
          <img src={STADIUM_STILL} alt="" fetchPriority="high" />
        ) : (
          <>
            <BoardStrip creative={creative} />
            <span>{failed ? "The 3D stadium could not be opened. This is the creative as the boards show it." : "Opening the stadium…"}</span>
          </>
        )}
      </div>
      {armed && !failed ? <OptionalPart onFail={fail}><StageLive creative={shown} view={view} still={calm} onReady={() => setReady(true)} onFail={fail} /></OptionalPart> : null}
    </div>
  );
}

type StageBoxProps = {
  /** The placements to show the creative in. */
  placements: string[];
  creative: CreativeDraft | null;
  /** What the cards say, and the company name the game writes on them. */
  card?: Partial<CardSpec>;
  brand?: string;
  caption?: string | false;
  /** The home page's large frame: the stadium fills a wide box and the views sit on the picture. */
  hero?: boolean;
  /** A narrow column: the views become one menu instead of a row of buttons. */
  compact?: boolean;
};

/** The creative in every place it was booked for, one view at a time. */
export function StageBox({ placements, creative, card = {}, brand, caption, hero, compact }: StageBoxProps) {
  const views = viewsFor(placements);
  const [picked, setPicked] = useState<string | null>(null);
  const view = views.find((item) => item.id === picked) ?? views[0];
  if (!view) return null;
  const groups = views.map((item) => item.group).filter((group, index, all) => all.indexOf(group) === index);
  // One box for every live view: the stadium stays loaded while the camera moves between them.
  const picture = view.live
    ? <div className={view.phone ? "phone tall" : "wide"}><LiveStage creative={creative} view={view.live} label={`${view.label}: the stadium with the creative on its boards`} /></div>
    : <GameMock placementId={view.screen ?? view.id} creative={creative ?? DEFAULT_BRAND} card={card} brand={brand} />;
  return (
    <div className={`stagebox${hero ? " hero-stage" : ""}`}>
      {views.length < 2 ? null : compact || groups.length > 1 ? (
        <select className="in" aria-label="Preview" value={view.id} onChange={(event) => setPicked(event.target.value)}>
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {views.filter((item) => item.group === group).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </optgroup>
          ))}
        </select>
      ) : <Segmented label="Where it shows" value={view.id} options={views} onPick={setPicked} />}
      {hero ? <div className="viewport">{picture}</div> : picture}
      {caption === false || hero ? null : <div className="cap">{caption || (view.live ? "The game’s own stadium, live. Drag to look around." : "The game’s own screen, with your card as players see it.")}</div>}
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

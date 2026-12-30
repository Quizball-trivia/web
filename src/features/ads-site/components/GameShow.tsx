"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSupports3D } from "@/lib/graphics/support3d";
import type { CreativeDraft } from "../api/adsTypes";
import { useHref } from "../context";
import { LIVE_GAMES, LIVE_GAME_PATH, boardsOf, readFromGame, toGame, type LiveGameId } from "../live/liveProtocol";
import { BoardStrip, LiveStage, isUnbranded } from "./Stage";

/** The smallest window a game is laid out for on a computer; a narrower box shows it scaled down. On a phone it is a phone. */
const DESK = { w: 1120, h: 620 };
const PHONE = { below: 640, w: 360, h: 600 };

const noSubscribe = () => () => {};
const calmNow = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One game in its frame: fits the box, hears about the brand, hides while it is off the screen (which stops its drawing). */
function LiveFrame({ id, creative, label, onFlat }: { id: LiveGameId; creative: CreativeDraft; label: string; /** The game has no 3D here after all. */ onFlat: () => void }) {
  const href = useHref();
  const box = useRef<HTMLDivElement | null>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [armed, setArmed] = useState(false);
  const [near, setNear] = useState(false);
  const [shown, setShown] = useState(false);
  const boards = boardsOf(creative);
  const { text, line, bg, fg, imageUrl } = boards;
  const latest = useRef(boards);
  useEffect(() => {
    latest.current = { text, line, bg, fg, imageUrl };
    const target = frame.current?.contentWindow;
    if (target) toGame(target, latest.current);
  }, [text, line, bg, fg, imageUrl]);

  useEffect(() => {
    const hear = (event: MessageEvent) => {
      const target = frame.current?.contentWindow ?? null;
      const said = readFromGame(event, target);
      if (said === "open" && target) toGame(target, latest.current);
      if (said === "shown") setShown(true);
      if (said === "flat") onFlat();
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [onFlat]);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => setSize({ w: node.clientWidth, h: node.clientHeight });
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    // The page comes first: a game is a heavy download, for a box the visitor is looking at.
    let timer = 0;
    const seen = new IntersectionObserver(([entry]) => {
      setNear(entry.isIntersecting);
      if (entry.isIntersecting) timer ||= window.setTimeout(() => setArmed(true), 350);
    }, { rootMargin: "160px" });
    seen.observe(node);
    return () => { watch.disconnect(); seen.disconnect(); window.clearTimeout(timer); };
  }, []);

  const small = !!size && size.w < PHONE.below;
  const least = small ? PHONE : DESK;
  const scale = size ? Math.min(1, size.w / least.w, size.h / least.h) : 1;
  return (
    <div className={`gameframe${shown ? " on" : ""}`} ref={box} role="img" aria-label={label}>
      <Poster id={id} creative={creative} />
      {armed && size && size.w > 0 ? (
        <iframe
          ref={frame} src={href(`${LIVE_GAME_PATH}/${id}`)} title={label} tabIndex={-1} aria-hidden="true" inert
          style={{ width: size.w / scale, height: size.h / scale, transform: `scale(${scale})`, display: near ? undefined : "none" }}
        />
      ) : null}
    </div>
  );
}

/** A still of the same game until it runs. It says "YOUR BRAND", so for a brand of one's own it steps back behind that brand's boards. */
function Poster({ id, creative, failed }: { id: LiveGameId; creative: CreativeDraft; failed?: boolean }) {
  const own = !isUnbranded(creative);
  return (
    <div className={`gameposter${own ? " own" : ""}`} aria-hidden="true">
      <picture>
        <source media={`(max-width: ${PHONE.below}px)`} srcSet={`/assets/ads-site/live/${id}-phone.webp`} />
        <img src={`/assets/ads-site/live/${id}.webp`} alt="" fetchPriority="high" />
      </picture>
      {own ? <BoardStrip creative={creative} /> : null}
      {failed ? null : <span className="opening">Opening the game…</span>}
    </div>
  );
}

/** The home page's picture: QuizBall's games, live, each playing itself with the visitor's brand on the boards round the pitch. */
export function GameShow({ creative }: { creative: CreativeDraft }) {
  const [id, setId] = useState<LiveGameId>(LIVE_GAMES[0].id);
  const game = LIVE_GAMES.find((item) => item.id === id) ?? LIVE_GAMES[0];
  const calm = useSyncExternalStore(noSubscribe, calmNow, () => false);
  // The games' own answer, so page and frame never disagree; a game that finds out later says so.
  const [flat, setFlat] = useState(false);
  const onFlat = useCallback(() => setFlat(true), []);
  const has3d = useSupports3D() !== false && !flat;
  const label = `${game.label}, a QuizBall game, with ${creative.text.trim() || "your brand"} on the boards round the pitch`;
  return (
    <div className="gameshow">
      <div className="gamebar">
        <div className="gametabs" role="group" aria-label="QuizBall games">
          {LIVE_GAMES.map((item) => <button type="button" key={item.id} aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.label}</button>)}
        </div>
        <p>{game.line}</p>
      </div>
      <div className="gameview">
        {/* Nothing that plays by itself for visitors who asked for less motion: the still, or their brand in the stadium. */}
        {!has3d || (calm && isUnbranded(creative)) ? <div className="gameframe" role="img" aria-label={label}><Poster id={id} creative={creative} failed /></div>
          : calm ? <LiveStage creative={creative} view="touchline" label={label} />
            : <LiveFrame key={id} id={id} creative={creative} label={label} onFlat={onFlat} />}
      </div>
    </div>
  );
}

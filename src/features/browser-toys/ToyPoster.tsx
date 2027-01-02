"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Play, X } from "lucide-react";
import { trackGameComplete, trackGameExit, trackGameReplay, trackGameStart, trackGameView, type SessionKind } from "@/lib/analytics/public-games.analytics";
import { useAuthStore } from "@/stores/auth.store";
import { ToyEvents, type ToyEvent } from "./toyEvents";
import s from "./toyPoster.module.css";

/** The keyboard stays in the uppermost window (the game, or its share picture); Escape goes one step back. */
function keepInside(event: KeyboardEvent, stage: HTMLElement | null): void {
  if (!stage) return;
  const top = [...stage.querySelectorAll<HTMLElement>('[aria-modal="true"]')].at(-1) ?? stage;
  if (event.key === "Escape") { event.preventDefault(); window.history.back(); return; }
  if (event.key !== "Tab") return;
  const stops = [...top.querySelectorAll<HTMLElement>('a[href], button, [tabindex]:not([tabindex="-1"])')].filter((one) => !one.hasAttribute("disabled") && one.getClientRects().length > 0);
  const first = stops[0], last = stops.at(-1), now = document.activeElement;
  if (!first || !last) { event.preventDefault(); return; }
  const inside = now instanceof HTMLElement && top.contains(now) && now !== top;
  // A heading may have the focus without being a stop itself: what counts is whether a stop is left on its way.
  const way = (to: HTMLElement) => (inside ? now.compareDocumentPosition(to) : 0);
  const none = event.shiftKey ? !stops.some((one) => way(one) & Node.DOCUMENT_POSITION_PRECEDING) : !stops.some((one) => way(one) & Node.DOCUMENT_POSITION_FOLLOWING);
  if (!inside || none) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
}

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** A small game on its public page: a picture with one button. A tap fills the screen with the game; Back or the cross returns to the page. */
export function ToyPoster({ modeId, locale, art, play, note, close, bar, wide, children }: {
  modeId: string; locale: string; /** One picture: everything of the game itself is fetched on Play. */ art: string; play: string; note: string; close: string;
  /** A name: the cross gets a bar of its own above the game. Without it, it lies on the game. */
  bar?: string;
  /** The game fills a wide screen too, so its bar does. */
  wide?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const round = useRef<{ id: string; at: number; over: boolean; kind: SessionKind } | null>(null);
  const access = useAuthStore((state) => (state.status === "authenticated" ? "member" : "guest"));
  const pending = useAuthStore((state) => state.status === "loading");
  const accessRef = useRef<"member" | "guest">(access);
  useEffect(() => { accessRef.current = access; }, [access]);
  const seen = useRef(false);
  useEffect(() => {
    if (pending || seen.current) return;
    seen.current = true;
    trackGameView({ modeId, locale, access });
  }, [modeId, locale, access, pending]);

  const onEvent = useCallback((event: ToyEvent) => {
    if (event.type === "start") {
      const before = round.current;
      if (before?.over) trackGameReplay({ modeId, previousSessionId: before.id });
      round.current = { id: newId(), at: Date.now(), over: false, kind: event.kind ?? "full_game" };
      trackGameStart({ modeId, access: accessRef.current, sessionId: round.current.id, sessionKind: round.current.kind });
    } else if (round.current && !round.current.over) {
      round.current.over = true;
      trackGameComplete({ modeId, sessionId: round.current.id, sessionKind: round.current.kind, durationMs: Date.now() - round.current.at, score: event.score });
    }
  }, [modeId]);

  // Back from the game's green button, or a reload in the game: its entry in the history has no game any more.
  const stepped = useRef(false);
  useEffect(() => {
    if (stepped.current) return;
    stepped.current = true;
    if (window.history.state?.toy) window.history.back();
  }, []);
  // Forward to it while the game is closed: the same.
  useEffect(() => {
    if (open) return;
    const forward = () => { if (window.history.state?.toy) window.history.back(); };
    window.addEventListener("popstate", forward);
    return () => window.removeEventListener("popstate", forward);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const opener = button.current;
    window.history.pushState({ ...window.history.state, toy: true }, "");
    // The share picture has an entry of its own on top of the game's.
    const back = () => { if (!window.history.state?.toy) setOpen(false); };
    const key = (event: KeyboardEvent) => keepInside(event, stage.current);
    document.addEventListener("keydown", key);
    window.addEventListener("popstate", back);
    const root = document.documentElement, scroll = root.style.overflow;
    root.style.overflow = "hidden";
    stage.current?.focus();
    return () => {
      window.removeEventListener("popstate", back);
      document.removeEventListener("keydown", key);
      root.style.overflow = scroll;
      const last = round.current;
      if (last) trackGameExit({ modeId, sessionId: last.id, sessionKind: last.kind, stage: last.over ? "results" : "playing", durationMs: Date.now() - last.at });
      round.current = null;
      opener?.focus();
    };
  }, [open, modeId]);

  const cross = <button type="button" className={s.close} aria-label={close} onClick={() => window.history.back()}><X aria-hidden /></button>;
  return (
    <>
      <button ref={button} type="button" className={s.poster} onClick={() => setOpen(true)}>
        <Image src={art} alt="" fill priority sizes="(min-width: 768px) 520px, 100vw" className="object-cover" />
        <span className={s.play}><Play aria-hidden />{play}</span>
      </button>
      <p className={s.note}>{note}</p>
      {/* On the body: the site's bottom menu must not lie over the game. */}
      {open && createPortal(
        <div ref={stage} tabIndex={-1} className={s.stage} role="dialog" aria-modal="true" aria-label={bar ?? play} data-bar={bar ? "" : undefined}>
          {bar && <div className={s.bar} data-wide={wide || undefined}><b>{bar}</b>{cross}</div>}
          <ToyEvents.Provider value={onEvent}>{children}</ToyEvents.Provider>
          {!bar && cross}
        </div>, document.body)}
    </>
  );
}

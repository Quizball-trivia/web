"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Play, X } from "lucide-react";
import { trackGameComplete, trackGameExit, trackGameReplay, trackGameStart, trackGameView } from "@/lib/analytics/public-games.analytics";
import { useAuthStore } from "@/stores/auth.store";
import { ToyEvents, type ToyEvent } from "./toyEvents";
import s from "./toyPoster.module.css";

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** A small game on its public page: a picture with one button. A tap fills the screen with the game; Back or the cross returns to the page. */
export function ToyPoster({ modeId, locale, art, play, note, close, bar, children }: {
  modeId: string; locale: string; art: ReactNode; play: string; note: string; close: string;
  /** A name: the cross gets a bar of its own above the game. Without it, it lies on the game. */
  bar?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const round = useRef<{ id: string; at: number; over: boolean } | null>(null);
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
      round.current = { id: newId(), at: Date.now(), over: false };
      trackGameStart({ modeId, access: accessRef.current, sessionId: round.current.id, sessionKind: "full_game" });
    } else if (round.current && !round.current.over) {
      round.current.over = true;
      trackGameComplete({ modeId, sessionId: round.current.id, sessionKind: "full_game", durationMs: Date.now() - round.current.at, score: event.score });
    }
  }, [modeId]);

  useEffect(() => {
    if (!open) return;
    const opener = button.current;
    window.history.pushState({ ...window.history.state, toy: true }, "");
    const back = () => setOpen(false);
    window.addEventListener("popstate", back);
    const root = document.documentElement, scroll = root.style.overflow;
    root.style.overflow = "hidden";
    stage.current?.focus();
    return () => {
      window.removeEventListener("popstate", back);
      root.style.overflow = scroll;
      const last = round.current;
      if (last) trackGameExit({ modeId, sessionId: last.id, sessionKind: "full_game", stage: last.over ? "results" : "playing", durationMs: Date.now() - last.at });
      round.current = null;
      opener?.focus();
    };
  }, [open, modeId]);

  const cross = <button type="button" className={s.close} aria-label={close} onClick={() => window.history.back()}><X aria-hidden /></button>;
  return (
    <>
      <button ref={button} type="button" className={s.poster} onClick={() => setOpen(true)}>
        {art}
        <span className={s.play}><Play aria-hidden />{play}</span>
      </button>
      <p className={s.note}>{note}</p>
      {/* On the body: the site's bottom menu must not lie over the game. */}
      {open && createPortal(
        <div ref={stage} tabIndex={-1} className={s.stage} role="dialog" aria-modal="true" aria-label={bar ?? play} data-bar={bar ? "" : undefined}>
          {bar && <div className={s.bar}><b>{bar}</b>{cross}</div>}
          <ToyEvents.Provider value={onEvent}>{children}</ToyEvents.Provider>
          {!bar && cross}
        </div>, document.body)}
    </>
  );
}

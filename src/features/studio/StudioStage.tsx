"use client";

import "./isolate";
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import { PlayerProvider } from "@/contexts/PlayerContext";
import { LOCALES, type Locale } from "@/lib/i18n/locale";
import { CONCEPT_GAME } from "@/lib/concept";
import { useAuthStore } from "@/stores/auth.store";
import { studioGames } from "./catalogue";
import { feedOf, tellStudio } from "./protocol";

class Boundary extends Component<{ turn?: number; children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }
  componentDidCatch(error: Error) {
    tellStudio({ type: "error", message: error.message, turn: this.props.turn });
  }
  render() {
    return this.state.error ? <p className="m-4 rounded-xl bg-brand-red-soft/20 p-4 font-poppins text-sm text-white">This screen could not be shown: {this.state.error}</p> : this.props.children;
  }
}

/** What a game screen expects around it, without signing in, a socket or analytics. */
function StudioProviders({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  // Nobody signs in here: say so, or screens that wait for the session would wait for ever.
  useEffect(() => { useAuthStore.setState({ status: "anonymous", user: null }); }, []);
  return (
    <QueryClientProvider client={client}>
      <FixedLocaleProvider locale={locale}>
        <PlayerProvider>{children}</PlayerProvider>
      </FixedLocaleProvider>
    </QueryClientProvider>
  );
}

/** One flow of one game, full page: `?game=<key>&flow=<id>&locale=en`. */
export function StudioStage() {
  return <Suspense fallback={<div className="min-h-dvh bg-surface-page-alt" />}><Stage /></Suspense>;
}

function Stage() {
  const q = useSearchParams();
  const gameKey = q.get("game") ?? "";
  const flowId = q.get("flow") ?? "";
  const wanted = q.get("locale") ?? "en";
  const locale = ((LOCALES as readonly string[]).includes(wanted) ? wanted : "en") as Locale;
  const flow = studioGames().find((g) => g.key === gameKey)?.flows.find((f) => f.id === flowId);

  // This page becomes whatever screen HQ asks for next, without loading anything again. `spare`: it waits for the first
  // one, or for the next.
  const spare = q.has("spare");
  // The same screen opened again starts over.
  const turn = Number(q.get("turn")) || undefined;
  const quietFrom = useRef(0);
  useEffect(() => {
    const open = (e: MessageEvent) => {
      const m = e.data as { source?: string; open?: unknown; turn?: unknown } | null;
      if (e.source !== window.parent || m?.source !== "qb-hq" || typeof m.turn !== "number" || typeof m.open !== "string" || !m.open.startsWith("/dev/studio/play?")) return;
      // It may still have to be made ready, which takes a while the first time: HQ then knows that this page is at it.
      tellStudio({ type: "opening", turn: m.turn });
      quietFrom.current = new URLSearchParams(m.open.split("?")[1]).has("spare") ? 0 : Infinity;
      window.history.replaceState(null, "", `${m.open}&turn=${m.turn}`);
    };
    window.addEventListener("message", open);
    return () => window.removeEventListener("message", open);
  }, []);
  useEffect(() => {
    if (!spare) return;
    quietFrom.current = 0;
    tellStudio({ type: "spare" });
    void import("./ahead").then((m) => m.loadAhead(() => quietFrom.current), () => undefined);
  }, [spare]);

  const box = useRef<HTMLDivElement>(null);
  const known = flow !== undefined;
  useEffect(() => {
    if (spare) return;
    if (!known) return tellStudio({ type: "error", message: "There is no such screen any more.", turn });
    // Its code loads by itself, after this page: it is there once it has drawn something, and the questions of a practice round after that.
    const look = window.setInterval(() => {
      if (box.current && (!box.current.firstElementChild || box.current.querySelector("[data-practice-loading]"))) return;
      window.clearInterval(look);
      if (!box.current) return; // It broke, and the page says so in its place.
      quietFrom.current = performance.now() + 2_500;
      tellStudio({ type: "ready", game: gameKey, flow: flowId, locale, turn });
    }, 50);
    return () => window.clearInterval(look);
  }, [spare, known, gameKey, flowId, locale, turn]);
  useEffect(() => {
    const onError = (e: ErrorEvent) => tellStudio({ type: "error", message: e.message, turn });
    window.addEventListener("error", onError);
    return () => window.removeEventListener("error", onError);
  }, [turn]);
  const log = (action: string) => {
    tellStudio({ type: "action", action });
    // A shared game stands on its own: leaving it goes back to the page its link opens.
    if (/^(on)?(exit|leave|back)$/i.test(action) && CONCEPT_GAME) window.location.assign("/concept");
  };

  if (spare) return null;
  if (!flow) return <p className="p-6 font-poppins text-sm text-white">There is no such screen any more.</p>;
  return (
    <Boundary key={`${gameKey}/${flowId}/${locale}/${turn}`} turn={turn}>
      <StudioProviders locale={locale}>
        {/* The development server's own badge: whoever plays here has the chat to say what is wrong. */}
        <style>{"nextjs-portal{display:none}"}</style>
        <div ref={box} className="min-h-dvh w-full bg-surface-page-alt">{flow.render({ locale, log, cover: q.has("cover") })}</div>
      </StudioProviders>
    </Boundary>
  );
}

/** Tells Game Studio which games and screens exist. Loaded in a hidden frame; an edit reloads it, so a new screen shows up by itself. */
export function StudioFeed() {
  const games = studioGames();
  useEffect(() => {
    const send = () => tellStudio({ type: "catalogue", games: feedOf(games) });
    send();
    window.addEventListener("message", send);
    return () => window.removeEventListener("message", send);
  }, [games]);
  return <pre className="p-4 text-xs text-white">{games.map((g) => `${g.name}: ${g.flows.length}`).join("\n")}</pre>;
}

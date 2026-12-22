"use client";

import { Component, Suspense, useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import { PlayerProvider } from "@/contexts/PlayerContext";
import { LOCALES, type Locale } from "@/lib/i18n/locale";
import { useAuthStore } from "@/stores/auth.store";
import { studioGames } from "./catalogue";
import { feedOf, tellStudio } from "./protocol";

class Boundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }
  componentDidCatch(error: Error) {
    tellStudio({ type: "error", message: error.message });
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

  useEffect(() => {
    tellStudio({ type: "ready", game: gameKey, flow: flowId });
    const onError = (e: ErrorEvent) => tellStudio({ type: "error", message: e.message });
    window.addEventListener("error", onError);
    return () => window.removeEventListener("error", onError);
  }, [gameKey, flowId]);

  if (!flow) return <p className="p-6 font-poppins text-sm text-white">There is no such screen any more.</p>;
  return (
    <Boundary key={`${gameKey}/${flowId}/${locale}`}>
      <StudioProviders locale={locale}>
        <div className="min-h-dvh w-full bg-surface-page-alt">{flow.render({ locale, log: (action) => tellStudio({ type: "action", action }) })}</div>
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

"use client";

import "@/features/studio/isolate";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import { PlayerProvider } from "@/contexts/PlayerContext";
import { setPagePreview, whenPreviewShown } from "@/features/ads/sponsors/pagePreview";
import { initialTier } from "@/features/stage/stageTier";
import { ownStorage } from "@/features/studio/answerCalls";
import { useSupports3D } from "@/lib/graphics/support3d";
import { setMuted } from "@/lib/sounds/gameSounds";
import { useAuthStore } from "@/stores/auth.store";
import { DEFAULT_BRAND } from "../context";
import { boardsOf, readFromPage, toPage, type LiveGameId } from "./liveProtocol";

const Game = dynamic(() => import("./games").then(({ GAMES }) => function PickedGame({ id }: { id: LiveGameId }) {
  const Picked = GAMES[id];
  return <Picked />;
}), { ssr: false });

/** A stage fades in once its first frame is drawn: the page is told when that is done, so it never shows a dark box. */
const FADE_MS = 900;

/**
 * One game on a page of its own, playing itself: no login, no server, no sound, and nothing of it reaches the page
 * around it (a game puts the cursor in its answer box and scrolls things into view, which would pull the visitor there).
 */
export function LiveGame({ id }: { id: LiveGameId }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    ownStorage();
    setMuted(true);
    HTMLElement.prototype.focus = () => undefined;
    Element.prototype.scrollIntoView = () => undefined;
    useAuthStore.setState({ status: "anonymous", user: null });
    setPagePreview(boardsOf(DEFAULT_BRAND));
    const hear = (event: MessageEvent) => { const creative = readFromPage(event); if (creative) setPagePreview(creative); };
    window.addEventListener("message", hear);
    let fade = 0;
    const stop = whenPreviewShown(() => { fade = window.setTimeout(() => toPage("shown"), FADE_MS); });
    toPage("open");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the game may only load once this page is its own
    setReady(true);
    return () => { window.removeEventListener("message", hear); window.clearTimeout(fade); stop(); };
  }, []);
  // A weak device (or one saving data) gets painted stands without boards in some games: there is no brand to show on them.
  const weak = ready && initialTier() === "low";
  const flat = useSupports3D() === false || weak;
  useEffect(() => { if (flat) toPage("flat"); }, [flat]);
  return (
    <QueryClientProvider client={client}>
      <FixedLocaleProvider locale="en">
        <PlayerProvider>
          {/* Nobody plays here: the buttons for sound, leaving and saying something would only be in the way. */}
          <style>{"nextjs-portal, button:has(> .lucide-x), button:has(> .lucide-volume-x), [data-emote-button] { display: none !important } body { overflow: hidden }"}</style>
          <div className="min-h-dvh w-full bg-surface-page-alt" data-live-game={id}>{ready && !weak ? <Game id={id} /> : null}</div>
        </PlayerProvider>
      </FixedLocaleProvider>
    </QueryClientProvider>
  );
}

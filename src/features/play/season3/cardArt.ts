"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * What a Play card's picture is: a still frame of the game's own preview (default, owner 2026-11-30) or the generated
 * icon art. `?art=icon` / `?art=snapshot` on /play switches it and the browser remembers.
 */
export type CardArt = "icon" | "snapshot";

const KEY = "quizball:play-card-art-v2";
const listeners = new Set<() => void>();
let current: CardArt | null = null;

const parse = (value: string | null): CardArt | null => (value === "snapshot" ? value : value === "icon" || value === "art" ? "icon" : null);

function read(): CardArt {
  if (current) return current;
  let fromUrl: CardArt | null = null;
  try {
    fromUrl = parse(new URLSearchParams(window.location.search).get("art"));
  } catch {}
  let stored: CardArt | null = null;
  try {
    if (fromUrl) window.localStorage.setItem(KEY, fromUrl);
    else stored = parse(window.localStorage.getItem(KEY));
  } catch {}
  current = fromUrl ?? stored ?? "snapshot";
  return current;
}

export function setCardArt(art: CardArt) {
  current = art;
  try {
    window.localStorage.setItem(KEY, art);
  } catch {}
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The Play page's choice; a `?art=` on the URL when the page mounts wins and is remembered. */
export function useCardArt(): CardArt {
  useEffect(() => {
    let fromUrl: CardArt | null = null;
    try {
      fromUrl = parse(new URLSearchParams(window.location.search).get("art"));
    } catch {}
    if (fromUrl && fromUrl !== read()) setCardArt(fromUrl);
  }, []);
  return useSyncExternalStore(subscribe, read, () => "snapshot");
}

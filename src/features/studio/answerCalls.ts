"use client";

import { useEffect, useState } from "react";

/** What this page replies to one of the game's own calls. */
export type Answer = (path: string, params: URLSearchParams, body: Record<string, unknown>) => unknown;

/** The browser's storage, for this page only: a sample run must not end up among someone's real ones, or be opened as one. */
export function ownStorage(): () => void {
  const real = Object.getOwnPropertyDescriptor(window, "localStorage");
  const kept = new Map<string, string>();
  const storage: Storage = {
    get length() { return kept.size; },
    key: (i) => [...kept.keys()][i] ?? null,
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => void kept.set(k, String(v)),
    removeItem: (k) => void kept.delete(k),
    clear: () => kept.clear(),
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
  return () => { if (real) Object.defineProperty(window, "localStorage", real); };
}

/**
 * Lets a game's real screen run with no server: its own calls (under `base`) and the guest login are answered on this
 * page, everything else goes out as usual. True once the game may ask.
 */
export function useAnsweredCalls(base: string, makeAnswer: () => Answer): boolean {
  const [make] = useState(() => makeAnswer);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const real = window.fetch;
    const answer = make();
    const giveBack = ownStorage();
    const reply = (data: unknown) => new Response(JSON.stringify(data ?? null), { status: 200, headers: { "Content-Type": "application/json" } });
    window.fetch = async (input, init) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, window.location.href);
      if (url.pathname === "/api/v1/guest/session") return reply({ token: "studio" });
      if (!url.pathname.startsWith(`${base}/`)) return real(input, init);
      return reply(answer(url.pathname.slice(base.length), url.searchParams, JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>));
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the game may only ask once the calls are answered here
    setReady(true);
    return () => { window.fetch = real; giveBack(); };
  }, [base, make]);
  return ready;
}

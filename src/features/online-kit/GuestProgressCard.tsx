"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTierLabel } from "@/hooks/useTierLabel";
import { GUEST_TOKEN_HEADER, peekGuestToken, retireGuestToken } from "@/lib/guest/guestSession";
import { API_BASE_URL, SEASON_3_ENABLED } from "@/lib/config";
import { onlineCopy } from "./copy";

interface GuestProgress {
  games: Array<{ game: string; placed: boolean; placement: { played: number; needed: number }; rp?: number; tier?: string }>;
  coins: number;
}
type State =
  | { kind: "none" }
  | { kind: "loading"; token: string }
  | { kind: "failed"; token: string }
  | { kind: "ready"; token: string; progress: GuestProgress };

const PREVIEW_TIMEOUT_MS = 8_000;

/**
 * On the sign-up screen: what this browser's guest session would add to the new account (its best provisional rank and
 * the coins held for it), with a way out for someone who is not that guest ("Not mine — skip": the record is closed on
 * the server, then dropped from this browser; the account starts fresh).
 *
 * The visitor always chooses before signing up, so `onBlocked(true)` holds the sign-up buttons while the progress is
 * still being read, and when it could not be read until the visitor either tries again or continues explicitly without
 * it. Nothing is ever claimed or dropped silently. Without the Season 3 flag or a guest session it draws nothing and
 * blocks nothing.
 */
export function GuestProgressCard({ locale, className, onBlocked, requireConfirmation = false }: {
  locale: string;
  className?: string;
  onBlocked?: (blocked: boolean) => void;
  requireConfirmation?: boolean;
}) {
  const c = onlineCopy(locale).guestProgress;
  const tierLabel = useTierLabel();
  const [state, setState] = useState<State>(() => {
    const token = SEASON_3_ENABLED && typeof window !== "undefined" ? peekGuestToken() : null;
    return token ? { kind: "loading", token } : { kind: "none" };
  });
  const [slow, setSlow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const loadingToken = state.kind === "loading" ? state.token : null;

  useEffect(() => {
    if (!loadingToken) return;
    let alive = true;
    const abort = new AbortController();
    const hint = window.setTimeout(() => setSlow(true), 600);
    const timer = window.setTimeout(() => abort.abort(), PREVIEW_TIMEOUT_MS);
    void fetch(`${API_BASE_URL}/api/v1/guest/rank-progress`, { headers: { [GUEST_TOKEN_HEADER]: loadingToken }, signal: abort.signal })
      .then(async (res) => {
        if (!alive) return;
        // A guest session the server no longer knows has nothing to add.
        if (res.status === 401) return setState({ kind: "none" });
        if (!res.ok) return setState({ kind: "failed", token: loadingToken });
        const progress = (await res.json()) as GuestProgress | null;
        setState(progress ? { kind: "ready", token: loadingToken, progress } : { kind: "none" });
      })
      .catch(() => { if (alive) setState({ kind: "failed", token: loadingToken }); })
      .finally(() => window.clearTimeout(timer));
    return () => { alive = false; window.clearTimeout(hint); abort.abort(); window.clearTimeout(timer); };
  }, [loadingToken, attempt]);

  // (Also while a skip is on its way: a sign-in started now could overtake it and claim what was just refused.)
  const [confirmedToken, setConfirmedToken] = useState<string | null>(null);
  const needsConfirmation = requireConfirmation && state.kind === "ready" && confirmedToken !== state.token;
  const blocked = state.kind === "loading" || state.kind === "failed" || busy || needsConfirmation;
  useLayoutEffect(() => {
    onBlocked?.(blocked);
    return () => onBlocked?.(false);
  }, [blocked, onBlocked]);

  /** Closes the record on the server (another tab may still hold the token), then drops it here. */
  const decline = useCallback((token: string, mustConfirm: boolean) => {
    setBusy(true);
    void fetch(`${API_BASE_URL}/api/v1/guest/rank-progress/skip`, { method: "POST", headers: { [GUEST_TOKEN_HEADER]: token } })
      .then((res) => res.ok, () => false)
      .then((closed) => {
        // "Not mine" waits for the server's word (the card stays to try again). Continuing without it is the visitor's
        // explicit choice even when the server cannot be reached: the token is dropped from this browser either way.
        if (closed || !mustConfirm) { retireGuestToken(token); setState({ kind: "none" }); }
      })
      .finally(() => setBusy(false));
  }, []);

  if (state.kind === "none") return null;
  const shell = "rounded-2xl border border-brand-yellow/60 bg-brand-yellow/10 px-4 py-3 text-center";
  const link = "min-h-8 font-poppins text-[12px] font-bold text-white/70 underline-offset-4 hover:text-white hover:underline disabled:opacity-50";
  if (state.kind === "loading") {
    if (!slow) return null;
    return (
      <div className={className} data-guest-progress="loading">
        <p className={`${shell} flex items-center justify-center gap-2 font-poppins text-[13px] font-semibold text-white/85`} aria-live="polite">
          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />{c.checking}
        </p>
      </div>
    );
  }
  if (state.kind === "failed") {
    return (
      <div className={className} data-guest-progress="failed">
        <div className={shell} role="alert">
          <p className="font-poppins text-[13px] font-semibold text-white">{c.failed}</p>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-5">
            <button type="button" disabled={busy} className={link} data-guest-progress-retry
              onClick={() => { setState({ kind: "loading", token: state.token }); setAttempt((n) => n + 1); }}>{c.retry}</button>
            <button type="button" disabled={busy} className={link} data-guest-progress-without onClick={() => decline(state.token, false)}>{c.without}</button>
          </div>
        </div>
      </div>
    );
  }
  const best = state.progress.games[0];
  // (Nothing to name yet: a first match still being played or settled. The line still offers the way out.)
  const parts = [
    ...(best ? [best.placed && best.tier && best.rp !== undefined ? `${tierLabel(best.tier)} · ${best.rp} ${onlineCopy(locale).result.rp}` : c.placement(best.placement.played, best.placement.needed)] : []),
    ...(state.progress.coins > 0 ? [c.coins(state.progress.coins)] : []),
  ];
  return (
    <div className={className} data-guest-progress="ready">
      <div className={shell}>
        {needsConfirmation ? (
          <>
            {parts.length > 0 && <p className="font-poppins text-[13px] font-black text-brand-yellow">{parts.join(" · ")}</p>}
            <button type="button" disabled={busy} className="mx-auto mt-2 block min-h-10 rounded-full bg-brand-yellow px-4 text-sm font-bold text-black disabled:opacity-50"
              onClick={() => setConfirmedToken(state.token)}>{c.title}</button>
          </>
        ) : (
          <p className="font-poppins text-[13px] font-semibold text-white">{c.title}{parts.length > 0 && <>: <span className="font-black text-brand-yellow">{parts.join(" · ")}</span></>}</p>
        )}
        <button type="button" data-guest-progress-skip disabled={busy} className={`mt-1.5 ${link}`} onClick={() => decline(state.token, true)}>{c.skip}</button>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Award, CalendarCheck, Shield } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { onlineCopy } from "@/features/online-kit/copy";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { useTierLabel } from "@/hooks/useTierLabel";
import { API_BASE_URL, SEASON_3_ENABLED } from "@/lib/config";
import { GUEST_TOKEN_HEADER, peekGuestToken } from "@/lib/guest/guestSession";

/** What this browser's guest session would bring to an account: the server holds it until a sign-up claims it. */
export interface GuestKeep {
  matchday: boolean;
  debut: boolean;
  coins: number;
  /** The best ranked standing the guest has (a tier once placed, else how far through placement). */
  rank: { game: string; placed: boolean; played: number; needed: number; rp?: number; tier?: string } | null;
}

interface Tray { enabled?: false; matchday?: boolean; debut?: boolean; coins?: number; cap?: number; claimed?: boolean }
interface Progress { games: Array<{ game: string; placed: boolean; placement: { played: number; needed: number }; rp?: number; tier?: string }>; coins: number }

const TTL_MS = 20_000;
const TIMEOUT_MS = 8_000;
let cached: { token: string; at: number; value: GuestKeep | null } | null = null;
let inFlight: { token: string; promise: Promise<GuestKeep | null> } | null = null;

const empty = (keep: GuestKeep): boolean => !keep.matchday && !keep.debut && keep.coins <= 0 && !keep.rank;

async function read<T>(path: string, token: string, signal: AbortSignal): Promise<T | null> {
  const res = await fetch(`${API_BASE_URL}${path}`, { headers: { [GUEST_TOKEN_HEADER]: token }, signal }).catch(() => null);
  if (!res?.ok) return null;
  return (await res.json().catch(() => null)) as T | null;
}

/** Both reads, once per 20 s per guest session; null when there is nothing held (or it cannot be read). */
function load(token: string): Promise<GuestKeep | null> {
  if (cached && cached.token === token && Date.now() - cached.at < TTL_MS) return Promise.resolve(cached.value);
  if (inFlight?.token === token) return inFlight.promise;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  const promise = Promise.all([
    read<Tray>("/api/v1/rewards/guest-tray", token, abort.signal),
    read<Progress>("/api/v1/guest/rank-progress", token, abort.signal),
  ]).then(([tray, progress]) => {
    // A tray an account already took has nothing left to offer.
    const held = tray && tray.enabled !== false && !tray.claimed ? tray : null;
    const best = progress?.games[0];
    const coins = (held?.coins ?? 0) + (progress?.coins ?? 0);
    const keep: GuestKeep = {
      matchday: held?.matchday === true,
      debut: held?.debut === true,
      // The two share one cap on the server; never promise more than it pays.
      coins: held?.cap ? Math.min(coins, held.cap) : coins,
      rank: best ? { game: best.game, placed: best.placed, played: best.placement.played, needed: best.placement.needed, rp: best.rp, tier: best.tier } : null,
    };
    const value = empty(keep) ? null : keep;
    cached = { token, at: Date.now(), value };
    return value;
  }).finally(() => { clearTimeout(timer); if (inFlight?.token === token) inFlight = null; });
  inFlight = { token, promise };
  return promise;
}

/**
 * What a visitor would keep by signing up now, read from the server for the guest session this browser already has
 * (it never starts one). Null until read, with nothing held, or without Season 3.
 */
export function useGuestKeep(enabled = true): GuestKeep | null {
  const [keep, setKeep] = useState<GuestKeep | null>(null);
  useEffect(() => {
    if (!enabled || !SEASON_3_ENABLED) return;
    const token = peekGuestToken();
    if (!token) return;
    let alive = true;
    void load(token).then((value) => { if (alive) setKeep(value); });
    return () => { alive = false; };
  }, [enabled]);
  return enabled ? keep : null;
}

/** Test hook: forget what was read. */
export function resetGuestKeepForTests(): void {
  cached = null;
  inFlight = null;
}

/** The held things as a short row of chips: Matchday 1, the Debut badge, the rank, the coins. */
export function GuestKeepChips({ keep, className = "" }: { keep: GuestKeep; className?: string }) {
  const { t, locale } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const tierLabel = useTierLabel();
  const c = onlineCopy(locale);
  const chip = "inline-flex min-h-7 items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 text-xs font-bold text-white";
  const rank = keep.rank;
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} data-guest-keep>
      {rank && (
        <li className={chip} data-guest-keep-item="rank">
          <Shield className="size-3.5 shrink-0 text-brand-yellow" aria-hidden />
          {rank.placed && rank.tier && rank.rp !== undefined ? `${tierLabel(rank.tier)} · ${rank.rp} ${c.result.rp}` : c.guestProgress.placement(rank.played, rank.needed)}
        </li>
      )}
      {keep.coins > 0 && <li className={`${chip} text-brand-yellow`} data-guest-keep-item="coins"><CoinIcon size={14} />{tr("rewards.guestTrayCoins", { count: keep.coins })}</li>}
      {keep.matchday && <li className={chip} data-guest-keep-item="matchday"><CalendarCheck className="size-3.5 shrink-0 text-brand-green-light" aria-hidden />{tr("rewards.guestTrayMatchday")}</li>}
      {keep.debut && <li className={chip} data-guest-keep-item="debut"><Award className="size-3.5 shrink-0 text-brand-yellow" aria-hidden />{tr("rewards.guestTrayDebut")}</li>}
    </ul>
  );
}

import { createRealtimeCommandId } from "@/lib/realtime/command-id";
import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { API_BASE_URL, SEASON_3_ENABLED } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { timeoutSignal } from "@/lib/timeoutSignal";
import { queryKeys } from "@/lib/queries/queryKeys";
import { toStoreWallet } from "@/lib/queries/storeWallet";
import { useAuthStore } from "@/stores/auth.store";
import type { components } from "@/types/api.generated";

// Hand-written until the API types are regenerated; mirrors backend src/modules/stickers/stickers.service.ts.

export type StickerFinish = "base" | "shiny" | "extra";
export type GrantSource = "buy" | "tier" | "road" | "welcome" | "drop" | "swap";
export type PackOfferId = "one" | "three";

export interface StickerView {
  id: string;
  code: string;
  page: string;
  pageName: Record<string, string>;
  slot: number;
  finish: StickerFinish;
  name: Record<string, string>;
  art: string | null;
  accent: string | null;
}

export interface OpenedSticker {
  id: string;
  isNew: boolean;
}

export interface StickerGrant {
  id: string;
  kind: "pack" | "single" | "swap";
  source: GrantSource;
  detail: { level?: number; game?: string; tier?: string; firstWin?: number };
  createdAt: string;
  opened: boolean;
  contents: OpenedSticker[] | null;
}

export interface StickerAlbum {
  album: number;
  stickers: StickerView[];
  owned: Record<string, number>;
  total: number;
  have: number;
  spares: number;
  unopened: StickerGrant[];
  offers: Array<{ id: PackOfferId; packs: number; coins: number }>;
  swapCost: { base: number; shiny: number };
  odds: { packSize: number; shinyWeight: number; extraOneIn: number };
}

export interface OpenPackResponse {
  grant: StickerGrant;
  stickers: StickerView[];
}

type StoreWallet = components["schemas"]["StoreWalletResponse"];

export class StickerError extends Error {
  constructor(readonly code: string, message: string, readonly status: number, readonly reason: string | null = null) {
    super(message);
  }
}

async function call<T>(path: string, owner: string, init: RequestInit = {}): Promise<T> {
  const signal = timeoutSignal(15_000);
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) throw new StickerError("SIGNED_OUT", "Sign in to collect stickers", 401);
  const res = await fetch(`${API_BASE_URL}/api/v1/stickers${path}`, {
    ...init,
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...expectedUserHeaders(owner) },
    signal,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { code?: string; message?: string; details?: { reason?: string } } | null;
    throw new StickerError(body?.code ?? "ERROR", body?.message ?? `Stickers failed (${res.status})`, res.status, body?.details?.reason ?? null);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const STICKERS_KEY = ["stickers"] as const;
const albumKey = (owner: string | null) => [...STICKERS_KEY, "album", owner] as const;
const newKey = (owner: string | null) => [...STICKERS_KEY, "new", owner] as const;

/** The signed-in member's id, or null (guests have no album). */
export function useStickerOwner(): string | null {
  return useAuthStore((s) => (s.status === "authenticated" ? s.user?.id ?? null : null));
}

/** The album, or null while stickers are off (404), signed out or loading. */
export function useStickerAlbum(enabled = true) {
  const owner = useStickerOwner();
  return useQuery({
    queryKey: albumKey(owner),
    enabled: SEASON_3_ENABLED && enabled && !!owner,
    staleTime: 30_000,
    retry: false,
    queryFn: async () => {
      try {
        return await call<StickerAlbum>("/me", owner!);
      } catch (error) {
        if (error instanceof StickerError && error.status === 404) return null;
        throw error;
      }
    },
  });
}

/** Opening, buying and swapping; each refreshes the album (and the wallet after a purchase). */
export function useStickerActions() {
  const owner = useStickerOwner();
  const queryClient = useQueryClient();
  const refresh = useCallback(() => void queryClient.invalidateQueries({ queryKey: STICKERS_KEY }), [queryClient]);
  const open = useCallback(async (grantId: string) => {
    const out = await call<OpenPackResponse>(`/packs/${encodeURIComponent(grantId)}/open`, owner!, { method: "POST" });
    refresh();
    return out;
  }, [owner, refresh]);
  const buy = useCallback(async (offer: PackOfferId) => {
    const out = await call<{ wallet: StoreWallet; packs: StickerGrant[]; replayed: boolean }>("/buy", owner!, {
      method: "POST",
      body: JSON.stringify({ offer, requestId: createRealtimeCommandId() }),
    });
    // A reply that lands after another account signed in touches nothing of theirs.
    if (useAuthStore.getState().user?.id === owner) {
      // A balance read sent before the purchase must not land on top of it.
      await queryClient.cancelQueries({ queryKey: queryKeys.store.wallet() });
      if (useAuthStore.getState().user?.id === owner) {
        queryClient.setQueryData(queryKeys.store.wallet(), toStoreWallet(out.wallet));
      }
    }
    refresh();
    return out;
  }, [owner, queryClient, refresh]);
  const swap = useCallback(async (stickerId: string) => {
    const out = await call<{ sticker: StickerView; spent: Record<string, number> }>("/swap", owner!, {
      method: "POST",
      body: JSON.stringify({ stickerId, requestId: createRealtimeCommandId() }),
    });
    refresh();
    return out;
  }, [owner, refresh]);
  return { owner, open, buy, swap };
}

/** Packs and loose stickers from the last minutes not shown yet (the result screen), and markSeen once shown. */
export function useNewStickers(enabled: boolean) {
  const owner = useStickerOwner();
  const query = useQuery({
    queryKey: newKey(owner),
    enabled: SEASON_3_ENABLED && enabled && !!owner,
    staleTime: 0,
    retry: false,
    queryFn: () => call<{ grants: StickerGrant[]; stickers: StickerView[] }>("/me/new", owner!).catch(() => ({ grants: [], stickers: [] })),
  });
  const markSeen = useCallback(async (ids: string[]) => {
    if (!owner || ids.length === 0) return;
    await call<void>("/me/seen", owner, { method: "POST", body: JSON.stringify({ ids }) }).catch(() => undefined);
  }, [owner]);
  return { grants: query.data?.grants ?? [], stickers: query.data?.stickers ?? [], markSeen, ready: query.isFetched && !query.isFetching };
}

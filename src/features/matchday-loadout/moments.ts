"use client";

/** The celebrations you own for the moments of the ranked games, and the one equipped for each (backend: modules/moments). */

import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { MOMENTS, type Moment } from "@/features/zone-match/dark-arts/moments";

export interface MomentSlot { moment: Moment; owned: string[]; pick: string | null }

const momentsKey = (viewer: string) => ["moment-celebrations", viewer] as const;

/** Only what this build can play: a newer server may know more. */
export const playableSlots = (slots: readonly { moment: string; owned: string[]; pick: string | null }[]): MomentSlot[] => slots.flatMap((slot) => {
  const known = (MOMENTS as Record<string, readonly string[]>)[slot.moment];
  const owned = known ? slot.owned.filter((id) => known.includes(id)) : [];
  return owned.length ? [{ moment: slot.moment as Moment, owned, pick: slot.pick && owned.includes(slot.pick) ? slot.pick : null }] : [];
});

export function useMomentSlots() {
  const viewer = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined)) ?? "";
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: momentsKey(viewer),
    enabled: SEASON_3_ENABLED && !!viewer,
    staleTime: 30_000,
    refetchOnMount: "always",
    queryFn: async ({ queryKey }) => playableSlots((await apiFetch("get", "/api/v1/moments", { headers: expectedUserHeaders(queryKey[1]) })).moments),
  });
  const { mutate, isError } = useMutation({
    // One at a time, in the order tapped: the last tap is the one that sticks.
    scope: { id: "moment-celebrations" },
    mutationFn: async ({ moment, pick, owner }: { moment: Moment; pick: string | null; owner: string }) =>
      apiFetch("put", "/api/v1/moments", { body: { moment, pick }, headers: expectedUserHeaders(owner) }),
    onMutate: async ({ moment, pick, owner }) => {
      await queryClient.cancelQueries({ queryKey: momentsKey(owner) });
      queryClient.setQueryData(momentsKey(owner), (old: MomentSlot[] | undefined) => old?.map((slot) => (slot.moment === moment ? { ...slot, pick } : slot)));
    },
    onSettled: (_data, _error, { owner }) => {
      if (queryClient.isMutating({ mutationKey: ["moment-celebrations"] }) <= 1) void queryClient.invalidateQueries({ queryKey: momentsKey(owner) });
    },
    mutationKey: ["moment-celebrations"],
  });
  const equip = useCallback((moment: Moment, pick: string | null) => { if (viewer) mutate({ moment, pick, owner: viewer }); }, [mutate, viewer]);
  return { slots: query.data ?? [], equip, saveFailed: isError };
}

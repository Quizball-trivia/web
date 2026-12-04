"use client";

import { useCallback } from "react";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/api";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useAuthStore } from "@/stores/auth.store";
import { cardAnimationLockerKey, toLocker, type CardAnimationLocker } from "@/features/card-animations/api";
import { loadoutKey } from "@/features/flair/api";
import { lockerKey, toZoneLocker, useZoneItemsSync, type ZoneLocker } from "@/features/zone-match/api/zoneItems";
import { BALL_STYLES, setBallStyle, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import type { paths } from "@/types/api.generated";
import type { RoadEquip } from "./model";
import { accountChanged } from "./useRoad";

type PutBody<P extends keyof paths> = paths[P] extends { put: { requestBody?: { content: { "application/json": infer B } } } } ? B : never;

/**
 * The ownership-checked write the server named for a reward (one of three existing endpoints), for `owner` only: the
 * server refuses it (409 account_mismatch) if another account's session signs it.
 */
export async function sendRoadEquip(equip: RoadEquip, owner: string): Promise<unknown> {
  const headers = expectedUserHeaders(owner);
  switch (equip.path) {
    case "/api/v1/zone-match/loadout":
      return apiFetch("put", equip.path, { body: equip.body as PutBody<typeof equip.path>, headers });
    case "/api/v1/profile-items/card-animations":
      return apiFetch("put", equip.path, { body: equip.body as PutBody<typeof equip.path>, headers });
    case "/api/v1/profile-items/loadout":
      return apiFetch("put", equip.path, { body: equip.body as PutBody<typeof equip.path>, headers });
  }
}

/** `account_changed`: another account signed in meanwhile; nothing was written for it and nothing should be said. */
export type RoadEquipFailure = "not_owned" | "disabled" | "failed" | "account_changed";

function failureOf(error: unknown): RoadEquipFailure {
  if (accountChanged(error)) return "account_changed";
  if (!(error instanceof ApiError)) return "failed";
  const data = error.data as { code?: string; error?: { code?: string } } | null;
  const code = data?.code ?? data?.error?.code ?? "";
  if (error.status === 403) return "disabled";
  if (/not_owned/i.test(code)) return "not_owned";
  return "failed";
}

const signedInAs = () => {
  const s = useAuthStore.getState();
  return s.status === "authenticated" ? s.user?.id : undefined;
};

/**
 * Equips a Road reward with the write the server sent, bound to the account signed in when it started. Its answer
 * refreshes what the write changes (the Quiz Match locker and the ball this browser draws, the card-animation locker,
 * or the identity loadout, plus the public profile) only while that account is still the signed-in one.
 */
export function useRoadEquip() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const syncZone = useZoneItemsSync();
  const mutationKey = ["season-road", "equip", userId ?? "anon"];
  const busy = useIsMutating({ mutationKey }) > 0;
  const mutation = useMutation({
    mutationKey,
    mutationFn: ({ write, owner }: { write: RoadEquip; owner: string }) => sendRoadEquip(write, owner),
    // The write's answer is the whole locker as worn now: the cache shows it at once (the Road's Equipped reads it). A
    // read still in flight was sent before the write and would put the old selection back (and offer Equip again).
    onSuccess: async (data, { write, owner }) => {
      if (signedInAs() !== owner) return;
      if (write.path === "/api/v1/zone-match/loadout") {
        const key = lockerKey(owner);
        await queryClient.cancelQueries({ queryKey: key, exact: true });
        if (signedInAs() !== owner) return;
        const answer = data as Partial<Parameters<typeof toZoneLocker>[0]> | undefined;
        const equipped = answer?.equipped;
        if (answer && answer.owned && equipped) queryClient.setQueryData<ZoneLocker>(key, toZoneLocker(answer as Parameters<typeof toZoneLocker>[0]));
        else if (equipped) queryClient.setQueryData<ZoneLocker>(key, (old) => (old ? { ...old, equipped: { ...old.equipped, ...equipped } } : old));
        const ball = equipped?.ball;
        if (ball && BALL_STYLES.some((b) => b.id === ball)) setBallStyle(ball as BallStyle, owner);
      } else if (write.path === "/api/v1/profile-items/card-animations") {
        const key = cardAnimationLockerKey(owner);
        await queryClient.cancelQueries({ queryKey: key, exact: true });
        if (signedInAs() !== owner) return;
        const locker = data as Parameters<typeof toLocker>[0] | undefined;
        if (locker && Array.isArray(locker.owned)) queryClient.setQueryData<CardAnimationLocker>(key, toLocker(locker));
      } else {
        const key = loadoutKey(owner);
        await queryClient.cancelQueries({ queryKey: key, exact: true });
        if (signedInAs() !== owner) return;
        queryClient.setQueryData(key, data);
      }
    },
    onSettled: (_data, error, { write, owner }) => {
      if (accountChanged(error) || signedInAs() !== owner) return;
      if (write.path === "/api/v1/zone-match/loadout") syncZone();
      else if (write.path === "/api/v1/profile-items/card-animations") void queryClient.invalidateQueries({ queryKey: cardAnimationLockerKey(owner) });
      else void queryClient.invalidateQueries({ queryKey: loadoutKey(owner) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.publicProfile(owner) });
    },
  });
  const equip = useCallback(
    async (write: RoadEquip): Promise<{ ok: true } | { ok: false; reason: RoadEquipFailure }> => {
      const owner = signedInAs();
      if (!owner) return { ok: false, reason: "account_changed" };
      try {
        await mutation.mutateAsync({ write, owner });
        // Written for an account that is no longer signed in here: not this account's success to show.
        return signedInAs() === owner ? { ok: true } : { ok: false, reason: "account_changed" };
      } catch (error) {
        return { ok: false, reason: failureOf(error) };
      }
    },
    [mutation],
  );
  return { equip, busy };
}

"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { useBuyer } from "@/features/store/coins/LinePreview";
import { LOCKER_KEY } from "@/features/zone-match/api/zoneItems";
import { setBallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { updateMe } from "@/lib/api/endpoints";
import { apiFetch } from "@/lib/api/client";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { useAuthStore } from "@/stores/auth.store";
import { starItemId, type StarPack } from "./catalog";
import { wearStarLook } from "./look";

const signedInId = () => {
  const { status, user } = useAuthStore.getState();
  return status === "authenticated" ? user?.id ?? null : null;
};

/** One pack goes on at a time, whichever window asked: the last one asked for wins, an earlier one stops where it is. */
let asked = 0;
let running: Promise<unknown> = Promise.resolve();

/** Puts a bought pack on in one tap: the look, its ball and celebration, and its stadium. */
export function useWearStarPack() {
  const { t } = useLocale();
  const mine = useBuyer();
  const { updateStats } = usePlayer();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  /**
   * True when all of it went on; otherwise the buyer is told where to do it. Every write is for the account that tapped
   * (the server refuses it for another), and none is sent once someone else is signed in.
   */
  const wear = async (pack: StarPack, shirt: number): Promise<boolean> => {
    const owner = signedInId();
    if (busy || !owner) return false;
    setBusy(true);
    const item = starItemId(pack);
    const look = wearStarLook(pack, shirt, mine);
    const headers = expectedUserHeaders(owner);
    const steps: Array<() => Promise<void>> = [
      async () => {
        const saved = await updateMe({ avatar_customization: look }, undefined, owner);
        const auth = useAuthStore.getState();
        if (auth.user?.id !== owner) return;
        updateStats({ avatarCustomization: look });
        auth.setAuthenticated({ ...auth.user, avatar_customization: saved.avatar_customization ?? look });
      },
      async () => {
        await apiFetch("put", "/api/v1/zone-match/loadout", { body: { celebration: item, ball: item }, headers });
        setBallStyle(item, owner);
      },
      async () => {
        await apiFetch("put", "/api/v1/profile-items/loadout", { body: { stadium: item }, headers });
      },
    ];
    let all = true;
    const turn = ++asked;
    const mineStill = () => turn === asked && signedInId() === owner;
    const before = running;
    let done = () => {};
    running = new Promise<void>((resolve) => { done = resolve; });
    try {
      await before;
      for (const step of steps) {
        if (!mineStill()) return false;
        await step().catch(() => { all = false; });
      }
    } finally {
      done();
      setBusy(false);
      void queryClient.invalidateQueries({ queryKey: LOCKER_KEY });
      void queryClient.invalidateQueries({ queryKey: ["profile-items"] });
    }
    if (!mineStill()) return false;
    if (!all) toast.error(t("starPacks.notPutOn"));
    return all;
  };
  return { wear, busy };
}

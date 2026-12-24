"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useLocale } from "@/contexts/LocaleContext";
import { getSocket } from "@/lib/realtime/socket-client";
import type { KarmaBlockedPayload } from "@/lib/realtime/socket.types";
import { KarmaBadge, waitText } from "./KarmaParts";

/** Ranked refused a search because the player left a match: says for how long, then leads back to Play. */
export function KarmaWaitDialog() {
  const { t } = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [blocked, setBlocked] = useState<KarmaBlockedPayload | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const socket = getSocket();
    const onBlocked = (payload: KarmaBlockedPayload) => {
      setBlocked(payload);
      setOpen(true);
      void queryClient.invalidateQueries({ queryKey: ["karma"] });
    };
    socket.on("karma:blocked", onBlocked);
    return () => { socket.off("karma:blocked", onBlocked); };
  }, [queryClient]);
  const close = () => { setOpen(false); router.replace("/play"); };
  if (!blocked) return null;
  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <AlertDialogContent className="w-[min(92vw,440px)] rounded-[20px] border border-white/10 bg-surface-page-alt p-7 text-center font-poppins">
        <div className="flex justify-center"><KarmaBadge band={blocked.band} size={44} /></div>
        <AlertDialogTitle className="text-center text-2xl font-bold text-white">{t("karma.blockedTitle")}</AlertDialogTitle>
        <p className="text-sm font-bold text-white/80">{t("karma.title")} <span className="tabular-nums">{blocked.score}</span></p>
        <AlertDialogDescription className="text-center text-base text-white/80">{t("karma.blockedBody", { time: waitText(blocked.waitMs, t) })}</AlertDialogDescription>
        <button type="button" onClick={close} className="mt-2 h-12 w-full rounded-2xl bg-brand-yellow text-base font-bold text-black hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{t("karma.blockedOk")}</button>
      </AlertDialogContent>
    </AlertDialog>
  );
}

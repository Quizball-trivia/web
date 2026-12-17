"use client";

import { nativeStore, useDeviceStore, DevicePremium } from "@/features/store/nativeBilling";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { useLocale } from "@/contexts/LocaleContext";
import { MAX_TICKETS, nextTicketMs } from "@/lib/tickets";
import { PremiumPreview, monthlyEquivalent } from "../PremiumPreview";
import { PremiumUnlock } from "../PremiumUnlock";
import type { Plan } from "../premiumBilling";
import motion from "../PremiumMotion.module.css";
import { PremiumTicket } from "./PremiumTicket";
import styles from "./RankedTicketOffer.module.css";

function NextTicket() {
  const { locale, t } = useLocale();
  const [remaining, setRemaining] = useState(() => nextTicketMs(Date.now()));
  useEffect(() => {
    const timer = window.setInterval(() => setRemaining(nextTicketMs(Date.now())), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const minutes = Math.ceil(remaining / 60000);
  const hours = Math.floor(minutes / 60);
  const unit = (value: number, unit: string) =>
    new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short" }).format(value);
  return (
    <span className={styles.timer}>
      <Clock3 size={18} strokeWidth={2.5} aria-hidden />
      <span>{t("modeConfirm.nextFree")} <strong>
        {hours > 0 && unit(hours, "hour")} {minutes % 60 > 0 && unit(minutes % 60, "minute")}
      </strong></span>
    </span>
  );
}

interface Props {
  onClose: () => void;
  onPlayFriends?: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
  tickets?: number;
  demo?: boolean;
}

export function RankedTicketOffer({ onClose, onPlayFriends, returnFocusRef, tickets = 0, demo = false }: Props) {
  const { t } = useLocale();
  const [demoPlan, setDemoPlan] = useState<Plan | null>(null);
  const [plans, setPlans] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const {data} = useStoreWallet({enabled: !demo});
  const device = useDeviceStore();
  const preview = nativeStore ? device.canRestore : (!!data?.premium && data.premium.checkoutEnabled !== false) || process.env.NODE_ENV === "development" || demo;
  function openPlans(open: boolean) {
    setPlans(open);
    if (dialog.current) {
      dialog.current.scrollTop = 0;
      dialog.current.focus();
    }
  }

  if (demo && demoPlan) return <PremiumUnlock plan={demoPlan} onClose={onClose} />;

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent ref={dialog} onCloseAutoFocus={(event) => {
        const trigger = returnFocusRef?.current;
        if (trigger?.isConnected) {
          event.preventDefault();
          trigger.focus({ preventScroll: true });
        }
      }} className={`font-poppins ${styles.dialog} ${plans ? styles.plans : ""}`}>
        {plans ? <>
          <button className={styles.back} onClick={() => openPlans(false)}><ArrowLeft size={19} />{t("common.back")}</button>
          <DialogTitle className="sr-only">Quizball Premium</DialogTitle>
          <DialogDescription className="sr-only">{t("modeConfirm.unlimited")}</DialogDescription>
          {nativeStore ? <DevicePremium membership={data?.premium} /> : <PremiumPreview embedded onDemo={demo ? setDemoPlan : undefined} membership={demo ? undefined : data?.premium} />}
        </> : <>
          <DialogTitle className={styles.title}>
            {tickets ? `${t("store.ticketsTitle")} · ${tickets}/${MAX_TICKETS}` : t("modeConfirm.outOfTickets")}
          </DialogTitle>
          <DialogDescription asChild>
            <div className={styles.description}>
              {tickets < MAX_TICKETS ? <NextTicket /> : t("modeConfirm.refillRule")}
            </div>
          </DialogDescription>
          {preview && (
            <PremiumTicket>
              <div className={styles.offer}>
                <p><b>{t("modeConfirm.unlimited")}</b> {!nativeStore && t("modeConfirm.fromMonthly", { price: monthlyEquivalent })}</p>
                <button type="button" className={motion.action} onClick={() => openPlans(true)}>{t("modeConfirm.getPremium")}</button>
              </div>
            </PremiumTicket>
          )}
          <div className={styles.options}>
            <div><b>{t("modeConfirm.oneTicket")}</b><span>{t("modeConfirm.perRanked")}</span></div>
            <Link href="/play/friend" onNavigate={event => {
              if (onPlayFriends) {
                event.preventDefault();
                onPlayFriends();
              } else onClose();
            }}>
              <b>{t("modeConfirm.playFriends")} <ArrowRight size={16} aria-hidden /></b>
              <span>{t("modeConfirm.noTicketsNeeded")}</span>
            </Link>
          </div>
          {tickets < MAX_TICKETS && <p className={styles.note}>{t("modeConfirm.refillRule")}</p>}
        </>}
      </DialogContent>
    </Dialog>
  );
}

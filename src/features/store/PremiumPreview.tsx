"use client";

import { PremiumCheckout, PremiumAccount, hasSubscription, usePremiumUnlock, type Plan, type Membership } from "./premiumBilling";
import { PremiumUnlock } from "./PremiumUnlock";
import motion from "./PremiumMotion.module.css";
import { useState } from "react";
import { usePremiumPreview } from "./premiumPreviewState";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { isFestiveSeason, PremiumTicket } from "./tickets/PremiumTicket";
import { Ban, Check, Infinity as Unlimited, Zap, ChevronRight } from "lucide-react";

export const monthlyEquivalent = "$3.33";
const premiumPlans = [
  { label: "Yearly", period: "year", price: "$39.99", detail: "Billed yearly" },
  { label: "Monthly", period: "month", price: "$4.99", detail: "Billed monthly" },
] as const;
const perks = [
  [Ban, "No ads", "Go straight to your next match"],
  [Zap, "Priority matchmaking", "Get priority in the ranked queue"],
] as const;

/** The server wallet sets the checkout mode and eligibility. */
export function PremiumPreview({ onChange, membership, onDemo }: { onDemo?: (plan: Plan) => void; membership?: Membership; onChange?: (active: boolean) => void; embedded?: boolean }) {
  const preview = usePremiumPreview();
  const { period, setActive } = preview;
  const active = !onDemo && !membership && preview.active;
  const [checkingOut, setCheckingOut] = useState(false);
  const [selected, select] = useState<(typeof premiumPlans)[number] | null>(null);
  const plan = premiumPlans.find(option => option.period === (membership || onDemo ? null : period)) ?? selected ?? premiumPlans[0];
  if (membership && hasSubscription(membership)) return <PremiumAccount membership={membership} />;
  if (membership?.checkoutEnabled === false) return <p role="status">Premium checkout is temporarily unavailable.</p>;
  return (
    <section className={`${motion.plans} mx-auto w-full max-w-md font-poppins text-white`} aria-label="Quizball Premium">
      {isFestiveSeason() && <div className={motion.snow} aria-hidden />}
      <PremiumTicket compact>
        <div className={motion.stub}>
          <div>
            <strong>Unlimited tickets</strong>
            <p>Play as many ranked matches as you like.</p>
          </div>
          <span aria-hidden key={plan.period} className={motion.barcode} />
        </div>
      </PremiumTicket>
      <ul className="space-y-2.5 px-1 py-4">
        {perks.map(([Icon, title, detail]) => (
          <li key={title} className="flex items-center gap-3">
            <Icon className="size-6 shrink-0 text-brand-yellow" aria-hidden />
            <div><strong className="font-extrabold">{title}</strong><p className="text-sm font-medium text-white/95">{detail}</p></div>
          </li>
        ))}
      </ul>
      <div role="group" aria-label="Billing period" className="relative grid gap-2">
        {premiumPlans.map(option => (
          <button key={option.period} type="button" aria-pressed={plan === option} disabled={active || checkingOut}
            onClick={() => { if (plan !== option) select(option); }}
            className={`${motion.plan} flex w-full items-center gap-2 rounded-2xl border-2 border-white/25 bg-black/15 p-3 text-left aria-pressed:border-brand-yellow aria-pressed:bg-black/30`}>
            <span aria-hidden className={motion.tick}><Check size={14} strokeWidth={4} /></span>
            <span className="flex-1 font-bold">
              <span className="flex flex-wrap items-center gap-x-2">
                {option.label}
                {option.period === "year" && <span className={motion.savings}>Save 33%</span>}
              </span>
              <small className="block text-xs font-medium text-white/95">
                {option.period === "year" && `${monthlyEquivalent}/mo · `}{option.detail}
              </small>
            </span>
            <b className="font-black tabular-nums">{option.price}</b>
          </button>
        ))}
        {selected && isFestiveSeason() && (
          <span key={plan.period} aria-hidden className={motion.flurry}>
            <i /><i /><i /><i /><i /><i /><i /><i />
          </span>
        )}
      </div>
      {membership ? <PremiumCheckout mode={membership.mode} plan={plan.period} price={plan.price} onPending={setCheckingOut} /> : <>
      <button type="button" onClick={() => {
        if (onDemo) return onDemo(plan.period);
        setActive(!active, plan.period);
        onChange?.(!active);
      }} className={`${motion.action} mt-3 min-h-12 w-full rounded-xl bg-brand-yellow px-2 font-extrabold text-black`}>
        {active ? "End Premium preview" : `Get Premium for ${plan.price}`}
      </button>
      <p role="status" className="mt-2 text-center text-sm font-medium text-white/95">
        {active ? `${plan.label} plan preview active. No payment or account changes.` : `Renews every ${plan.period}. Cancel anytime.`}
      </p>
      <p className="mt-2 text-center text-xs font-bold text-brand-yellow">Preview only · No charge</p>
      </>}
    </section>
  );
}


export function PremiumBanner({ membership, defaultOpen = false }: { membership?: Membership; defaultOpen?: boolean } = {}) {
  const { active, setActive } = usePremiumPreview();
  const [open, setOpen] = useState(defaultOpen);
  const unlock = usePremiumUnlock(membership);

  if (membership && hasSubscription(membership)) return <>
    <PremiumAccount membership={membership} />
    {unlock.plan && <PremiumUnlock test={membership.mode !== "live"} plan={unlock.plan} onClose={unlock.dismiss} />}
  </>;
  if (membership?.checkoutEnabled === false) return <PremiumAccount membership={membership} />;
  if (!membership && active) return (
    <div className="flex items-center justify-between gap-3 px-5 py-3 font-poppins text-sm text-white">
      <strong>Premium preview active</strong>
      <button type="button" onClick={() => setActive(false)} className="shrink-0 font-bold underline">End preview</button>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {membership && <PremiumAccount membership={membership} />}
      <DialogTrigger asChild>
        <button type="button" className={`${motion.banner} flex w-full flex-wrap items-center gap-x-5 gap-y-4 p-5 text-left font-poppins text-white sm:min-h-36 sm:p-7`}>
          {isFestiveSeason() && <span className={motion.snow} aria-hidden />}
          <span aria-hidden className={motion.miniTicket}><Unlimited strokeWidth={3.1} /></span>
          <span className="min-w-0 flex-1 basis-60">
            <span className="block text-[11px] font-extrabold uppercase tracking-[.15em] text-brand-yellow">Save 33% yearly</span>
            <span className="my-1 block text-[clamp(26px,3vw,38px)] font-black uppercase leading-none tracking-[-.045em]">Quizball Premium</span>
            <span className="block text-sm font-semibold text-white/90">Unlimited tickets · No ads · Priority matchmaking</span>
          </span>
          <span className="flex w-full items-center justify-between gap-3 sm:w-auto sm:border-l sm:border-white/25 sm:pl-5">
            <span className="text-sm font-semibold">
              <span className="block"><b className="text-xl font-black">{premiumPlans[0].price}</b> / year</span>
              <span className="text-xs text-white/85">or {premiumPlans[1].price} / month</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-yellow px-4 py-3 text-sm font-extrabold text-black">View plans<ChevronRight aria-hidden className="size-4" /></span>
          </span>
        </button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className={`${motion.dialog} bg-brand-blue font-poppins text-white`}>
        <DialogTitle className="sr-only">Quizball Premium</DialogTitle>
        <p className="mb-3 flex min-h-9 items-center pr-12 text-xl font-extrabold tracking-tight">Choose your plan</p>
        <PremiumPreview membership={membership} onChange={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

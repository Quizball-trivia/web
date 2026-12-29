"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText, isAdsError } from "../api/adsApi";
import type { Topup, TopupMethod } from "../api/adsTypes";
import { parseDollars } from "../lib/inputs";
import { useAdsSession } from "../session";
import { usd } from "../lib/format";
import { Modal } from "./ui";

type OpenOptions = { needCents?: number };
const TopUpContext = createContext<(options?: OpenOptions) => void>(() => {});
/** Opens the "Add funds" dialog; `needCents` pre-fills what a campaign is short of. */
export const useTopUp = () => useContext(TopUpContext);

const PRESETS = [5_000, 10_000, 25_000, 50_000, 100_000];
// The API accepts top-ups in this range.
const MIN_CENTS = 5_000;
const MAX_CENTS = 500_000;

export function TopUpProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<OpenOptions | null>(null);
  const open = useCallback((next?: OpenOptions) => setOptions(next ?? {}), []);
  return (
    <TopUpContext.Provider value={open}>
      {children}
      {options ? <TopUpDialog needCents={options.needCents ?? 0} onClose={() => setOptions(null)} /> : null}
    </TopUpContext.Provider>
  );
}

function TopUpDialog({ needCents, onClose }: { needCents: number; onClose: () => void }) {
  const { account, user, refresh } = useAdsSession();
  const queryClient = useQueryClient();
  // The first top-up is matched with credit, so less cash than the gap may be enough.
  const matchOpenCents = account && account.wallet.matchUsedCents === 0 ? account.wallet.matchCapCents : 0;
  const cashNeededCents = needCents <= matchOpenCents * 2 ? Math.ceil(needCents / 2) : needCents - matchOpenCents;
  const suggested = needCents ? Math.min(MAX_CENTS, Math.max(MIN_CENTS, Math.ceil(cashNeededCents / 5_000) * 5_000)) : 25_000;
  const [amount, setAmount] = useState(suggested);
  const [custom, setCustom] = useState(PRESETS.includes(suggested) ? "" : String(suggested / 100));
  const [method, setMethod] = useState<TopupMethod>("card");
  const [cardOff, setCardOff] = useState(false);
  const [bank, setBank] = useState<Topup | null>(null);

  const wallet = account?.wallet;
  const aid = account?.advertiser.id;
  // QuizBall matches the first top-up only, up to the cap the API reports.
  const match = wallet && wallet.matchUsedCents === 0 ? Math.min(wallet.matchCapCents, amount) : 0;
  // A typed amount that could be read two ways ("1,000", "50.5.0") is refused instead of guessed.
  const unreadable = custom.trim() !== "" && parseDollars(custom) === null;
  const valid = !unreadable && Number.isFinite(amount) && amount >= MIN_CENTS && amount <= MAX_CENTS;

  const pay = useMutation({
    mutationFn: () => adsApi.topup(aid as string, amount, method),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["ads", "billing"] });
      void refresh();
      if (result.topup.method === "bank" || !result.checkoutUrl) { setBank(result.topup); return; }
      // Card: the payment page is hosted by the payment provider.
      window.location.assign(result.checkoutUrl);
    },
    onError: (error) => {
      if (isAdsError(error, "CARD_UNAVAILABLE")) { setCardOff(true); setMethod("bank"); }
    },
  });

  const error = useMemo(() => {
    if (!pay.error || isAdsError(pay.error, "CARD_UNAVAILABLE")) return null;
    return errorText(pay.error, "The top-up could not be started. Nothing was charged. Try again.");
  }, [pay.error]);

  if (bank) {
    return (
      <Modal title="Bank transfer" onClose={onClose}>
        <p>Your request to add <b>{usd(bank.amountCents)}</b> by bank transfer is recorded. Nothing has been charged.</p>
        <div className="note">
          <span className="eyebrow">Reference to put on the transfer</span>
          <div className="refcode num">{bank.reference || "–"}</div>
        </div>
        <ul className="list">
          <li>Our team emails the invoice with our bank details to {user?.email || "your email"} within one working day.</li>
          <li>You send {usd(bank.amountCents)} with the reference above.</li>
          <li>The balance is added when the transfer arrives. Until then the request shows as waiting under Billing.</li>
        </ul>
        <div className="row"><button type="button" className="btn primary" onClick={onClose}>Done</button></div>
      </Modal>
    );
  }

  return (
    <Modal title="Add funds" onClose={onClose} as="form" onSubmit={() => { if (valid && aid && !pay.isPending) pay.mutate(); }}>
      {needCents ? <p className="muted">This campaign needs {usd(needCents)} more than your balance holds.</p> : null}
      <div className="chips" role="group" aria-label="Amount">
        {PRESETS.map((preset) => (
          <button type="button" className="chip" style={{ minWidth: 84 }} key={preset} aria-pressed={amount === preset && !custom} onClick={() => { setAmount(preset); setCustom(""); }}>
            <b>{usd(preset)}</b>
          </button>
        ))}
      </div>
      <label className="f">Another amount, in US dollars
        <input
          className="in" inputMode="decimal" placeholder={`${MIN_CENTS / 100} to ${(MAX_CENTS / 100).toLocaleString("en-US")}`} value={custom}
          aria-invalid={unreadable || undefined}
          onChange={(event) => { setCustom(event.target.value); setAmount(parseDollars(event.target.value) ?? 0); }}
        />
      </label>
      {unreadable ? <p className="small" role="alert" style={{ color: "var(--bad)" }}>Type the amount as dollars, like 50 or 50.00, without a thousands separator.</p>
        : !valid ? <p className="small" role="alert" style={{ color: "var(--bad)" }}>Choose an amount between {usd(MIN_CENTS)} and {usd(MAX_CENTS)}.</p>
        : custom.trim() ? <p className="small muted">You are adding {usd(amount)}.</p> : null}
      <div className="stack" style={{ gap: 8 }} role="group" aria-label="How to pay">
        <button type="button" className="opt radio" aria-pressed={method === "card"} disabled={cardOff} onClick={() => setMethod("card")}>
          <span className="tick" /><span><b>Card</b><span>{cardOff ? "Not available right now." : "You pay on a secure payment page and the money is in your balance at once."}</span></span>
        </button>
        <button type="button" className="opt radio" aria-pressed={method === "bank"} onClick={() => setMethod("bank")}>
          <span className="tick" /><span><b>Bank transfer on invoice</b><span>You get a reference now and our team emails the invoice with bank details within one working day. The balance is added when the transfer arrives.</span></span>
        </button>
      </div>
      {cardOff ? <div className="note warn" role="status">Card payments are not available right now. You can pay by bank transfer instead.</div> : null}
      {match > 0 && valid ? <div className="note good">First top-up: we add <b>{usd(match)}</b> in ad credit on top.</div> : null}
      {error ? <div className="note bad" role="alert">{error}</div> : null}
      <div className="row">
        <button className="btn primary" disabled={!valid || !aid || pay.isPending}>
          {pay.isPending ? "One moment…" : method === "card" ? valid ? `Pay ${usd(amount)} by card` : "Pay by card" : valid ? `Get the reference for ${usd(amount)}` : "Get the reference"}
        </button>
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  );
}

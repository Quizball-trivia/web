"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText } from "../api/adsApi";
import type { Billing, Topup } from "../api/adsTypes";
import { useHref, useToast } from "../context";
import { useBilling, useCatalogue } from "../hooks";
import { can, ledgerText } from "../lib/copy";
import { dayLabel, dayYearLabel, signedUsd, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { useTopUp } from "../components/TopUp";
import { ErrorNote, Loading, Pill } from "../components/ui";

function InvoiceDetails() {
  const session = useAdsSession();
  const toast = useToast();
  const advertiser = session.account?.advertiser;
  const role = session.account?.role ?? "viewer";
  const [name, setName] = useState<string | null>(null);
  const [taxId, setTaxId] = useState<string | null>(null);
  const nameValue = name ?? advertiser?.name ?? "";
  const taxValue = taxId ?? advertiser?.taxId ?? "";
  const dirty = name !== null || taxId !== null;
  // The API lets only the account owner change the legal name and tax number.
  const editable = role === "owner";

  const save = useMutation({
    mutationFn: () => adsApi.updateAdvertiser(advertiser?.id as string, { name: nameValue.trim(), taxId: taxValue.trim() }),
    onSuccess: async () => { await session.refresh(); setName(null); setTaxId(null); toast("Invoice details saved."); },
  });

  return (
    <form className="card stack" onSubmit={(event) => { event.preventDefault(); if (dirty && !save.isPending && advertiser) save.mutate(); }}>
      <h3>Invoice details</h3>
      <label className="f">Legal name<input className="in" required maxLength={120} disabled={!editable} value={nameValue} onChange={(event) => setName(event.target.value)} /></label>
      <label className="f">VAT or tax number<input className="in" maxLength={40} disabled={!editable} placeholder="Checked before any invoice without VAT" value={taxValue} onChange={(event) => setTaxId(event.target.value)} /></label>
      {save.error ? <div className="note bad" role="alert">{errorText(save.error, "The details could not be saved. Try again.")}</div> : null}
      {editable ? <div><button className="btn" disabled={!dirty || save.isPending}>{save.isPending ? "Saving…" : "Save details"}</button></div>
        : <p className="small muted">Only the account owner can change these details.</p>}
      <p className="small muted">These details go on the invoice we email you for a bank transfer. You can pay by card or by bank transfer.</p>
    </form>
  );
}

type CardReturn = { state: "waiting" | "done" | "slow" | "cancelled"; addedCents?: number };
const POLL_MS = 3_000;
const GIVE_UP_MS = 60_000;

/** The newest card top-up, by the time it was started. */
function latestCardTopup(billing: Billing | undefined): Topup | null {
  const cards = (billing?.topups ?? []).filter((topup) => topup.method === "card");
  return cards.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))[0] ?? null;
}

/**
 * Coming back from the card payment page (`?topup=success`): the payment provider tells the API a moment later, so
 * the balance is re-read until the payment shows, for up to a minute. `?topup=cancelled` only says so.
 */
function useCardReturn(billing: ReturnType<typeof useBilling>, refresh: () => Promise<void>): CardReturn | null {
  const router = useRouter();
  const href = useHref();
  const [result, setResult] = useState<CardReturn | null>(null);
  const baseline = useRef<number | null>(null);
  const latest = useRef({ billing, refresh });
  useEffect(() => { latest.current = { billing, refresh }; });

  useEffect(() => {
    const outcome = new URLSearchParams(window.location.search).get("topup");
    if (outcome !== "success" && outcome !== "cancelled" && outcome !== "cancel") return;
    // The address is cleaned at once, so a reload or a shared link does not replay the message.
    router.replace(href("/app/billing"));
    if (outcome !== "success") { setResult({ state: "cancelled" }); return; }
    setResult({ state: "waiting" });
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      const now = latest.current;
      // The session's wallet (side bar, builder) and this page's own copy are both re-read.
      const [, fetched] = await Promise.all([now.refresh().catch(() => undefined), now.billing.refetch().catch(() => null)]);
      const fresh = fetched?.data;
      if (baseline.current === null && fresh) baseline.current = fresh.wallet.cashCents;
      const card = latestCardTopup(fresh);
      const grew = baseline.current !== null && !!fresh && fresh.wallet.cashCents > baseline.current;
      if (card?.status === "paid" || grew) { setResult({ state: "done", addedCents: card?.status === "paid" ? card.amountCents : undefined }); return; }
      if (Date.now() - started >= GIVE_UP_MS) { setResult({ state: "slow" }); return; }
      timer = setTimeout(() => void check(), POLL_MS);
    };
    void check();
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);

  return result;
}

export function BillingScreen() {
  const session = useAdsSession();
  const account = session.account;
  const billing = useBilling(account?.advertiser.id);
  const catalogue = useCatalogue();
  const openTopUp = useTopUp();
  const queryClient = useQueryClient();
  const toast = useToast();
  const cardReturn = useCardReturn(billing, session.refresh);
  const cancelTopup = useMutation({
    mutationFn: (topup: Topup) => adsApi.cancelTopup(account?.advertiser.id as string, topup.id),
    onSuccess: async () => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["ads", "billing"] }), session.refresh()]);
      toast("Transfer request cancelled.");
    },
  });
  if (!account) return null;

  const role = account.role;
  const wallet = billing.data?.wallet ?? account.wallet;
  const verified = account.advertiser.status === "active";
  const arriving = account.advertiser.status === "pending" ? account.pendingPilotCreditCents : 0;
  const credits = catalogue.data?.credits;
  const validDays = credits?.validDays;
  const matchCap = wallet.matchCapCents || credits?.matchCapCents || 0;
  const pending = (billing.data?.topups ?? []).filter((topup) => topup.status === "pending" && topup.method === "bank");

  return (
    <>
      <header>
        <div><h2>Billing and credits</h2><p>You pay from a balance. A campaign&apos;s budget is held when you submit. It is spent only on viewable impressions that were counted, and what is not spent returns here when the campaign ends. A campaign we do not approve gets its whole budget back.</p></div>
        {can.billing(role) ? <button type="button" className="btn primary" onClick={() => openTopUp()}>Add funds</button> : null}
      </header>

      {cardReturn?.state === "waiting" ? <div className="note" role="status">Payment received. We are adding it to your balance; this takes a few seconds.</div> : null}
      {cardReturn?.state === "done" ? <div className="note good" role="status">Payment received{cardReturn.addedCents ? <>: <b>{usd(cardReturn.addedCents)}</b> is in your balance</> : ". Your balance is up to date"}.</div> : null}
      {cardReturn?.state === "slow" ? <div className="note warn" role="status">Your payment went through, but it has not reached your balance yet. This can take a few minutes: reload this page shortly. If it is still missing after ten minutes, write to <a href="mailto:nika@quizball.io">nika@quizball.io</a>.</div> : null}
      {cardReturn?.state === "cancelled" ? <div className="note" role="status">The card payment was not completed. Nothing was charged.</div> : null}

      <div className="grid g3">
        <div className="card kpi"><span>Cash balance</span><b>{usd(wallet.cashCents)}</b><small>Refundable on request</small></div>
        <div className="card kpi">
          <span>Ad credit</span><b>{usd(wallet.creditCents)}</b>
          <small>
            {wallet.creditCents ? `${wallet.creditExpiresOn ? `Use it by ${dayYearLabel(wallet.creditExpiresOn)}. ` : ""}Spent before cash.`
              : arriving ? <><b>{usd(arriving)} pilot credit</b> arriving after the business check, usually the same working day</>
              : verified ? "None right now" : "We are checking your business, usually the same working day"}
          </small>
        </div>
        <div className="card stack" style={{ gap: 8 }}>
          <span className="eyebrow">First top-up offer</span>
          {wallet.matchUsedCents > 0 ? (
            <><p>Used: we matched <b>{usd(wallet.matchUsedCents)}</b> on your first top-up.</p><div className="meter good" role="img" aria-label="First top-up offer used"><i style={{ width: "100%" }} /></div></>
          ) : matchCap > 0 ? (
            <>
              <p>We match your first top-up, dollar for dollar, up to <b>{usd(matchCap)}</b>.</p>
              <div className="meter" role="img" aria-label="First top-up offer not used yet"><i style={{ width: "0%" }} /></div>
              <span className="small muted">{usd(0)} matched · {usd(matchCap)} still open · one per company</span>
            </>
          ) : <p className="muted">No offer is open right now.</p>}
        </div>
      </div>

      {pending.length ? (
        <div className="card">
          <h3>Bank transfers we are waiting for</h3>
          <ul className="list">
            {pending.map((topup) => (
              <li key={topup.id} style={{ alignItems: "center" }}>
                <span className="grow"><b>{usd(topup.amountCents)}</b> · reference <b className="num">{topup.reference}</b>{topup.createdAt ? ` · asked on ${dayLabel(topup.createdAt)}` : ""}</span>
                <Pill tone="warn">Waiting for the money</Pill>
                {can.billing(role) ? (
                  <button type="button" className="btn sm ghost danger" disabled={cancelTopup.isPending} onClick={() => cancelTopup.mutate(topup)} aria-label={`Cancel the transfer request of ${usd(topup.amountCents)}, reference ${topup.reference}`}>
                    {cancelTopup.isPending && cancelTopup.variables?.id === topup.id ? "Cancelling…" : "Cancel"}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          {cancelTopup.error ? <div className="note bad" role="alert" style={{ marginTop: 10 }}>{errorText(cancelTopup.error, "The request could not be cancelled. Try again.")}</div> : null}
          <p className="small muted" style={{ marginTop: 10 }}>Cancel a request you will not pay; a transfer already sent still reaches your balance. We email the invoice with our bank details within one working day of your request. Put the reference on the transfer; the balance is added when the money arrives.</p>
        </div>
      ) : null}

      <div className="card flush">
        <div style={{ padding: "18px 18px 6px" }}><h3>Activity</h3></div>
        {billing.isPending ? <div style={{ padding: 18 }}><Loading label="Loading your activity…" lines={3} /></div>
          : billing.isError ? <div style={{ padding: 18 }}><ErrorNote onRetry={() => void billing.refetch()}>Your activity could not be loaded.</ErrorNote></div>
          : billing.data.ledger.length ? (
            <div className="tblwrap"><table className="stackrows">
              <thead><tr><th>Date</th><th>What</th><th className="r">Cash</th><th className="r">Credit</th></tr></thead>
              <tbody>
                {billing.data.ledger.map((row) => {
                  const text = ledgerText(row);
                  return (
                  <tr key={row.id}>
                    <td className="num">{dayLabel(row.createdAt)}</td>
                    <td className="wide">{text.label}{text.note ? <span className="muted"> · {text.note}</span> : null}</td>
                    <td className={row.cashCents ? "r" : "r empty"} data-label="Cash"><span>{signedUsd(row.cashCents)}</span></td>
                    <td className={row.creditCents ? "r" : "r empty"} data-label="Credit"><span>{signedUsd(row.creditCents)}</span></td>
                  </tr>
                  );
                })}
              </tbody>
            </table></div>
          ) : <p className="muted" style={{ padding: 18 }}>Nothing yet.</p>}
        <p className="small muted" style={{ padding: "0 18px 16px" }}>A minus is money held for a campaign&apos;s budget. A plus is a top-up, a credit, or budget coming back: all of it when a campaign is not approved or is cancelled before its first day, the unspent part when it ends or is stopped.</p>
      </div>

      <div className="grid g2">
        <InvoiceDetails />
        <div className="card">
          <h3>How credit works</h3>
          <ul className="list">
            <li>Pilot credit: once per company, after the business check{validDays ? `. Valid ${validDays} days` : ""}.</li>
            <li>Matched credit: your first top-up, matched{matchCap ? ` up to ${usd(matchCap)}` : ""}{validDays ? `. Valid ${validDays} days` : ""}.</li>
            <li>Credit is used before cash, both when a budget is held and when it is spent, and cannot be withdrawn or passed on.</li>
            <li>Unspent budget returns the way it was held: credit as credit, cash as cash.</li>
          </ul>
        </div>
      </div>
    </>
  );
}

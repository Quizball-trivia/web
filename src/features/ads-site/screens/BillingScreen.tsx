"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText } from "../api/adsApi";
import type { Billing, Topup } from "../api/adsTypes";
import { useHref, useToast } from "../context";
import { useBilling, useCatalogue } from "../hooks";
import { can, ledgerText } from "../lib/copy";
import { dayYearLabel, money, signedUsd, usd } from "../lib/format";
import { arrivingCents, owedCents } from "../lib/wallet";
import { useAdsSession } from "../session";
import { useTopUp } from "../components/TopUp";
import { ErrorNote, Kpi, Loading, Pill } from "../components/ui";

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
      <label className="f">VAT or tax number<input className="in" maxLength={40} disabled={!editable} placeholder="Verified before an invoice is issued without VAT" value={taxValue} onChange={(event) => setTaxId(event.target.value)} /></label>
      {save.error ? <div className="note bad" role="alert">{errorText(save.error, "The details could not be saved. Try again.")}</div> : null}
      {editable ? <div><button className="btn" disabled={!dirty || save.isPending}>{save.isPending ? "Saving…" : "Save details"}</button></div>
        : <p className="small muted">Only the account owner can change these details.</p>}
      <p className="small muted">These details appear on the invoices we email you for bank transfers.</p>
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
  const arriving = arrivingCents(account);
  const credits = catalogue.data?.credits;
  const validDays = credits?.validDays;
  const matchCap = wallet.matchCapCents || credits?.matchCapCents || 0;
  const pending = (billing.data?.topups ?? []).filter((topup) => topup.status === "pending" && topup.method === "bank");

  return (
    <>
      <header>
        <div><h2>Billing</h2><p>A campaign&apos;s budget is held from your balance when you submit it. Any part not spent on counted impressions is returned here.</p></div>
        {can.billing(role) ? <button type="button" className="btn primary" onClick={() => openTopUp()}>Add funds</button> : null}
      </header>

      {cardReturn?.state === "waiting" ? <div className="note" role="status">Payment received. We are adding it to your balance; this takes a few seconds.</div> : null}
      {cardReturn?.state === "done" ? <div className="note good" role="status">Payment received{cardReturn.addedCents ? <>: <b>{usd(cardReturn.addedCents)}</b> is in your balance</> : ". Your balance is up to date"}.</div> : null}
      {cardReturn?.state === "slow" ? <div className="note warn" role="status">Your payment went through, but it has not reached your balance yet. This can take a few minutes: reload this page shortly. If it is still missing after ten minutes, write to <a href="mailto:nika@quizball.io">nika@quizball.io</a>.</div> : null}
      {cardReturn?.state === "cancelled" ? <div className="note" role="status">The card payment was not completed. Nothing was charged.</div> : null}

      <div className="card">
        <div className="kpis">
          <Kpi label="Cash balance" value={money(wallet.cashCents)} hint={owedCents(wallet) ? "Owed for a returned card payment. Your next top-up covers it first." : "Refundable on request"} />
          <Kpi
            label="Ad credit" value={money(wallet.creditCents)}
            hint={wallet.creditCents ? `${wallet.creditExpiresOn ? `Expires ${dayYearLabel(wallet.creditExpiresOn)}. ` : ""}Used before cash.`
              : arriving ? <><b>{usd(arriving)} pilot credit</b> added once the business is verified, usually the same working day</>
              : verified ? "No credit available" : "Your business is being verified, usually the same working day"}
          />
          <div className="kpi">
            <span>First top-up offer</span>
            {wallet.matchUsedCents > 0 ? <><b>Used</b><small>{usd(wallet.matchUsedCents)} matched on your first top-up.</small></>
              : matchCap > 0 ? <><b>+{usd(matchCap)}</b><small>Your first top-up is matched dollar for dollar, up to {usd(matchCap)}. One per company.</small></>
              : <><b>–</b><small>No offer available.</small></>}
          </div>
        </div>
      </div>

      {pending.length ? (
        <div className="card">
          <h3>Pending bank transfers</h3>
          <ul className="list checks transfers">
            {pending.map((topup) => (
              <li key={topup.id} style={{ alignItems: "center" }}>
                <span className="grow"><b>{money(topup.amountCents)}</b> · reference <b className="num">{topup.reference}</b>{topup.createdAt ? ` · requested ${dayYearLabel(topup.createdAt)}` : ""}</span>
                <Pill tone="warn">Awaiting payment</Pill>
                {can.billing(role) ? (
                  <button type="button" className="btn sm ghost danger" disabled={cancelTopup.isPending} onClick={() => cancelTopup.mutate(topup)} aria-label={`Cancel the transfer request of ${usd(topup.amountCents)}, reference ${topup.reference}`}>
                    {cancelTopup.isPending && cancelTopup.variables?.id === topup.id ? "Cancelling…" : "Cancel"}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          {cancelTopup.error ? <div className="note bad" role="alert" style={{ marginTop: 10 }}>{errorText(cancelTopup.error, "The request could not be cancelled. Try again.")}</div> : null}
          <p className="small muted" style={{ marginTop: 10 }}>We email the invoice with our bank details within one working day of your request. Quote the reference on the transfer; the funds are added when it arrives. Cancel a request you do not intend to pay. A transfer already sent is still credited.</p>
        </div>
      ) : null}

      <div className="card flush">
        <div className="cardhead"><h3>Activity</h3></div>
        {billing.isPending ? <div className="cardfoot"><Loading label="Loading your activity…" lines={3} /></div>
          : billing.isError ? <div className="cardfoot"><ErrorNote onRetry={() => void billing.refetch()}>Your activity could not be loaded.</ErrorNote></div>
          : billing.data.ledger.length ? (
            <div className="tblwrap"><table className="stackrows">
              <thead><tr><th>Date</th><th>Description</th><th className="r">Cash</th><th className="r">Credit</th></tr></thead>
              <tbody>
                {[...billing.data.ledger].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")).map((row) => {
                  const text = ledgerText(row);
                  return (
                  <tr key={row.id}>
                    <td className="num nw">{dayYearLabel(row.createdAt)}</td>
                    <td className="wide">{text.label}{text.note ? <span className="muted"> · {text.note}</span> : null}</td>
                    <td className={row.cashCents ? "r" : "r empty"} data-label="Cash"><span>{signedUsd(row.cashCents)}</span></td>
                    <td className={row.creditCents ? "r" : "r empty"} data-label="Credit"><span>{signedUsd(row.creditCents)}</span></td>
                  </tr>
                  );
                })}
              </tbody>
            </table></div>
          ) : <p className="muted cardfoot">No activity yet.</p>}
        <p className="small muted cardfoot">Negative amounts are budgets held for campaigns. Positive amounts are top-ups, credits and returned budget: the full budget if a campaign is not approved or is cancelled before its first day, the unspent part when it ends or is stopped.</p>
      </div>

      <div className="grid g2 top">
        <InvoiceDetails />
        <div className="card">
          <h3>Ad credit terms</h3>
          <ul className="list">
            <li>Pilot credit: once per company, after the business is verified{validDays ? `. Valid ${validDays} days` : ""}.</li>
            <li>Matched credit: your first top-up, matched{matchCap ? ` up to ${usd(matchCap)}` : ""}{validDays ? `. Valid ${validDays} days` : ""}.</li>
            <li>Credit is used before cash, both when a budget is held and when it is spent, and cannot be withdrawn or transferred.</li>
            <li>Unspent budget returns the way it was held: credit as credit, cash as cash.</li>
          </ul>
        </div>
      </div>
    </>
  );
}

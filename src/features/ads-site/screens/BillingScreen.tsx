"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { adsApi, errorText } from "../api/adsApi";
import { useToast } from "../context";
import { useBilling, useCatalogue } from "../hooks";
import { LEDGER_LABEL, can } from "../lib/copy";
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
  const editable = can.billing(role);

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
      {editable ? <div><button className="btn" disabled={!dirty || save.isPending}>{save.isPending ? "Saving…" : "Save details"}</button></div> : null}
      <p className="small muted">These details go on the invoice we email you for a bank transfer. You can pay by card or by bank transfer.</p>
    </form>
  );
}

export function BillingScreen() {
  const session = useAdsSession();
  const account = session.account;
  const billing = useBilling(account?.advertiser.id);
  const catalogue = useCatalogue();
  const openTopUp = useTopUp();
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
        <div><h2>Billing and credits</h2><p>You pay from a balance. A campaign&apos;s cost is held when you submit and returned in full if it is not approved; a campaign that ends under its promise gets the difference back as credit.</p></div>
        {can.billing(role) ? <button type="button" className="btn primary" onClick={() => openTopUp()}>Add funds</button> : null}
      </header>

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
              </li>
            ))}
          </ul>
          <p className="small muted" style={{ marginTop: 10 }}>We email the invoice with our bank details within one working day of your request. Put the reference on the transfer; the balance is added when the money arrives.</p>
        </div>
      ) : null}

      <div className="card flush">
        <div style={{ padding: "18px 18px 6px" }}><h3>Activity</h3></div>
        {billing.isPending ? <div style={{ padding: 18 }}><Loading label="Loading your activity…" lines={3} /></div>
          : billing.isError ? <div style={{ padding: 18 }}><ErrorNote onRetry={() => void billing.refetch()}>Your activity could not be loaded.</ErrorNote></div>
          : billing.data.ledger.length ? (
            <div className="tblwrap"><table>
              <thead><tr><th>Date</th><th>What</th><th className="r">Cash</th><th className="r">Credit</th></tr></thead>
              <tbody>
                {billing.data.ledger.map((row) => (
                  <tr key={row.id}>
                    <td className="num">{dayLabel(row.createdAt)}</td>
                    <td>{LEDGER_LABEL[row.kind] ?? "Adjustment"}{row.note ? <span className="muted"> · {row.note}</span> : null}</td>
                    <td className="r">{signedUsd(row.cashCents)}</td>
                    <td className="r">{signedUsd(row.creditCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          ) : <p className="muted" style={{ padding: 18 }}>Nothing yet.</p>}
      </div>

      <div className="grid g2">
        <InvoiceDetails />
        <div className="card">
          <h3>How credit works</h3>
          <ul className="list">
            <li>Pilot credit: once per company, after the business check{validDays ? `. Valid ${validDays} days` : ""}.</li>
            <li>Matched credit: your first top-up, matched{matchCap ? ` up to ${usd(matchCap)}` : ""}{validDays ? `. Valid ${validDays} days` : ""}.</li>
            <li>Credit is spent before cash and cannot be withdrawn or passed on.</li>
            <li>Shortfall credit: if a campaign ends under its promise, the difference is credited automatically.</li>
          </ul>
        </div>
      </div>
    </>
  );
}

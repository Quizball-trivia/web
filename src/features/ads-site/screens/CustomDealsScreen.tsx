"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText, isAdsError, shortCentsOf } from "../api/adsApi";
import type { Catalogue, Lead, Proposal } from "../api/adsTypes";
import { useAdsMemory, useToast } from "../context";
import { useCatalogue, useLeads, useProposals } from "../hooks";
import { LEAD_BUDGETS, LEAD_WANTS, can } from "../lib/copy";
import { dayLabel, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { OfferGrid, customOffers } from "../components/Placements";
import { SiteFrame } from "../components/Shell";
import { useTopUp } from "../components/TopUp";
import { ErrorNote, Loading, Modal, Pill } from "../components/ui";

function ProposalCard({ proposal }: { proposal: Proposal }) {
  const session = useAdsSession();
  const queryClient = useQueryClient();
  const toast = useToast();
  const openTopUp = useTopUp();
  const role = session.account?.role ?? "viewer";
  const [confirming, setConfirming] = useState(false);
  const wallet = session.account?.wallet;
  const balance = wallet ? wallet.cashCents + wallet.creditCents : 0;
  const creditUsed = wallet ? Math.min(wallet.creditCents, proposal.priceCents) : 0;
  const shortBy = Math.max(0, proposal.priceCents - balance);
  const accept = useMutation({
    mutationFn: () => adsApi.acceptProposal(proposal.id),
    onSuccess: async () => {
      // The request the proposal answered is now agreed too.
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["ads", "proposals"] }), queryClient.invalidateQueries({ queryKey: ["ads", "leads"] }), queryClient.invalidateQueries({ queryKey: ["ads", "billing"] }), session.refresh()]);
      setConfirming(false);
      toast("Accepted. Your partner manager will be in touch to plan it.");
    },
    onError: (error) => {
      setConfirming(false);
      void session.refresh();
      if (isAdsError(error, "INSUFFICIENT_FUNDS")) openTopUp({ needCents: shortCentsOf(error) });
    },
  });
  const tone = proposal.state === "sent" ? "warn" : proposal.state === "accepted" ? "good" : "mute";
  return (
    <div className="card stack" style={{ borderColor: "var(--blue)" }}>
      <div className="row between"><h3>Proposal: {proposal.title}</h3><Pill tone={tone}>{proposal.state === "sent" ? "Waiting for you" : proposal.state === "accepted" ? "Accepted" : "Declined"}</Pill></div>
      <ul className="list">{proposal.items.map((item, index) => <li key={index}>{item}</li>)}</ul>
      <div className="row between">
        <b style={{ font: "700 28px var(--display)" }}>{usd(proposal.priceCents)}</b>
        {proposal.state === "sent" && can.campaigns(role) ? (
          <button type="button" className="btn primary" disabled={accept.isPending} onClick={() => { accept.reset(); setConfirming(true); }}>Accept and pay from balance</button>
        ) : null}
      </div>
      {proposal.state === "sent" && !can.campaigns(role) ? <p className="small muted">The account owner or a campaign manager can accept this.</p> : null}
      {isAdsError(accept.error, "INSUFFICIENT_FUNDS") ? <div className="note warn" role="alert">Your balance is {usd(shortCentsOf(accept.error))} short of this proposal. Add funds, then accept it. Nothing was charged.</div>
        : accept.error ? <div className="note bad" role="alert">{errorText(accept.error, "The proposal could not be accepted. Nothing was charged. Try again.")}</div> : null}
      {confirming ? (
        <Modal title="Accept this proposal?" onClose={() => { if (!accept.isPending) setConfirming(false); }}>
          <p><b>{proposal.title}</b> costs <b>{usd(proposal.priceCents)}</b>, paid from your balance now.</p>
          {shortBy ? (
            <div className="note warn" role="alert">Your balance is {usd(balance)}: {usd(shortBy)} short. Add funds first; nothing is charged until you accept.</div>
          ) : (
            <div className="tblwrap"><table><tbody>
              <tr><td>Balance now</td><td className="r">{usd(balance)}</td></tr>
              {creditUsed ? <tr><td>Paid from ad credit</td><td className="r">−{usd(creditUsed)}</td></tr> : null}
              {proposal.priceCents - creditUsed ? <tr><td>Paid from cash</td><td className="r">−{usd(proposal.priceCents - creditUsed)}</td></tr> : null}
              <tr><td><b>Balance after</b></td><td className="r"><b>{usd(balance - proposal.priceCents)}</b></td></tr>
            </tbody></table></div>
          )}
          <div className="row">
            {shortBy
              ? (can.billing(role) ? <button type="button" className="btn primary" onClick={() => { setConfirming(false); openTopUp({ needCents: shortBy }); }}>Add funds</button>
                : <span className="small muted">Ask the account owner or the billing contact to add funds.</span>)
              : <button type="button" className="btn primary" disabled={accept.isPending} onClick={() => accept.mutate()}>{accept.isPending ? "Accepting…" : `Accept and pay ${usd(proposal.priceCents)}`}</button>}
            <button type="button" className="btn ghost" disabled={accept.isPending} onClick={() => setConfirming(false)}>Not now</button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function Proposals() {
  const session = useAdsSession();
  const proposals = useProposals(session.account?.advertiser.id);
  if (session.status !== "ready") return null;
  if (proposals.isPending) return <Loading label="Loading your proposals…" lines={2} />;
  if (proposals.isError) return <ErrorNote onRetry={() => void proposals.refetch()}>Your proposals could not be loaded.</ErrorNote>;
  return <>{proposals.data.map((proposal) => <ProposalCard key={proposal.id} proposal={proposal} />)}</>;
}

const LEAD_STAGE: Record<Lead["stage"], { label: string; tone: "warn" | "info" | "good" | "mute" }> = {
  new: { label: "We are reading it", tone: "warn" },
  proposal: { label: "Proposal sent", tone: "info" },
  won: { label: "Agreed", tone: "good" },
  lost: { label: "Closed", tone: "mute" },
};

/** What this company has asked for so far, so a sent request is not a dead end. */
function Requests() {
  const session = useAdsSession();
  const leads = useLeads(session.status === "ready" ? session.account?.advertiser.id : null);
  if (session.status !== "ready" || leads.isPending) return null;
  if (leads.isError) return <ErrorNote onRetry={() => void leads.refetch()}>Your requests could not be loaded.</ErrorNote>;
  if (!leads.data.length) return null;
  return (
    <div className="card">
      <h3>Your requests</h3>
      <ul className="list">
        {leads.data.map((lead) => {
          const wants = lead.wants.map((id) => LEAD_WANTS.find((want) => want.id === id)?.label ?? id).join(", ");
          return (
            <li key={lead.id} style={{ alignItems: "center" }}>
              <span className="grow">
                <b>{wants || "A custom deal"}</b>{lead.budget ? ` · ${lead.budget}` : ""}{lead.createdAt ? ` · sent ${dayLabel(lead.createdAt)}` : ""}
                {lead.notes ? <span className="small muted" style={{ display: "block" }}>{lead.notes}</span> : null}
              </span>
              <Pill tone={LEAD_STAGE[lead.stage].tone}>{LEAD_STAGE[lead.stage].label}</Pill>
            </li>
          );
        })}
      </ul>
      <p className="small muted" style={{ marginTop: 10 }}>We answer by email, usually within two working days. A proposal appears at the top of this page for you to accept.</p>
    </div>
  );
}

export function CustomDealsScreen({ catalogue: initial }: { catalogue: Catalogue | null }) {
  const { data } = useCatalogue(initial);
  const session = useAdsSession();
  const { brand, invite } = useAdsMemory();
  const [company, setCompany] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [wants, setWants] = useState<string[]>(["cup"]);
  const [budget, setBudget] = useState(LEAD_BUDGETS[1]);
  const [notes, setNotes] = useState("");
  const [sent, setSent] = useState(false);

  const companyValue = company ?? session.account?.advertiser.name ?? invite?.company ?? "";
  const emailValue = email ?? session.user?.email ?? "";

  const queryClient = useQueryClient();
  // Signed in with an ad account: the request is kept with the account, so it shows under "Your requests".
  const aid = session.status === "ready" ? session.account?.advertiser.id ?? null : null;
  const send = useMutation({
    mutationFn: () => {
      const lead = { company: companyValue.trim(), email: emailValue.trim(), wants, budget, notes: notes.trim() };
      return aid ? adsApi.sendOwnLead(aid, lead) : adsApi.sendLead(lead);
    },
    onSuccess: () => { setSent(true); setNotes(""); void queryClient.invalidateQueries({ queryKey: ["ads", "leads"] }); },
  });

  return (
    <SiteFrame>
      <header><div>
        <h2>Custom deals</h2>
        <p>Some things are built, not booked: a cup in your name, a question pack about your world, a kit people wear. They are not sold per 1,000 impressions: tell us what you have in mind and you get a proposal here with one fixed price, usually within two working days.</p>
      </div></header>
      <Proposals />
      <Requests />
      <OfferGrid catalogue={data ?? null} offers={customOffers(data ?? null)} columns="g4" />
      <div className="grid g2">
        <form className="card stack" onSubmit={(event) => { event.preventDefault(); if (!send.isPending) send.mutate(); }}>
          <h3>Tell us what you want</h3>
          <div className="row">
            <label className="f grow">Company<input className="in" required maxLength={120} value={companyValue} onChange={(event) => setCompany(event.target.value)} /></label>
            <label className="f grow">Work email<input className="in" type="email" required maxLength={200} value={emailValue} onChange={(event) => setEmail(event.target.value)} /></label>
          </div>
          <fieldset className="stack plainset" style={{ gap: 6 }}>
            <legend className="eyebrow">Interested in</legend>
            {LEAD_WANTS.map((want) => (
              <label className="check" key={want.id}>
                <input type="checkbox" checked={wants.includes(want.id)} onChange={(event) => setWants(event.target.checked ? [...wants, want.id] : wants.filter((id) => id !== want.id))} />
                <span>{want.label}</span>
              </label>
            ))}
          </fieldset>
          <label className="f">Budget for the deal
            <select className="in" value={budget} onChange={(event) => setBudget(event.target.value)}>{LEAD_BUDGETS.map((item) => <option key={item}>{item}</option>)}</select>
          </label>
          <label className="f">Anything else
            <textarea className="in" rows={3} maxLength={2000} placeholder="Countries, dates, the prize you would put up…" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
          {sent ? <div className="note good" role="status">Request sent. We answer at {emailValue || "your email"}, usually within two working days.</div> : null}
          {send.error ? <div className="note bad" role="alert">{errorText(send.error, "The request could not be sent. Try again, or write to nika@quizball.io.")}</div> : null}
          <div><button className="btn primary" disabled={send.isPending}>{send.isPending ? "Sending…" : sent ? "Send another request" : "Send request"}</button></div>
          <p className="small muted">Or write to <a href="mailto:nika@quizball.io">nika@quizball.io</a>.</p>
        </form>
        <div className="card stack">
          <h3>What a cup looks like</h3>
          <p className="muted">“The {(brand.text || session.account?.advertiser.name || "Brand").toUpperCase()} Cup”: a weekend knockout on the events page, your boards and tifo in every tie, your prize for the winner, and a results page with every agreed item ticked off.</p>
          <h3 style={{ marginTop: 10 }}>How a custom deal goes</h3>
          <ul className="list">
            <li>You send the request on this page.</li>
            <li>We agree the scope with you and send a proposal with one fixed price.</li>
            <li>You accept it here, signed in, and pay that price from your balance. Nothing else is charged.</li>
          </ul>
        </div>
      </div>
    </SiteFrame>
  );
}

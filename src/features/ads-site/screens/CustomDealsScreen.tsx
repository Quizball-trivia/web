"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText, isAdsError, shortCentsOf } from "../api/adsApi";
import type { Catalogue, Proposal } from "../api/adsTypes";
import { useAdsMemory, useToast } from "../context";
import { useCatalogue, useProposals } from "../hooks";
import { LEAD_BUDGETS, LEAD_WANTS, can } from "../lib/copy";
import { usd } from "../lib/format";
import { useAdsSession } from "../session";
import { OfferGrid, customOffers } from "../components/Placements";
import { SiteFrame } from "../components/Shell";
import { useTopUp } from "../components/TopUp";
import { ErrorNote, Loading, Pill } from "../components/ui";

function ProposalCard({ proposal }: { proposal: Proposal }) {
  const session = useAdsSession();
  const queryClient = useQueryClient();
  const toast = useToast();
  const openTopUp = useTopUp();
  const role = session.account?.role ?? "viewer";
  const accept = useMutation({
    mutationFn: () => adsApi.acceptProposal(proposal.id),
    onSuccess: async () => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["ads", "proposals"] }), queryClient.invalidateQueries({ queryKey: ["ads", "billing"] }), session.refresh()]);
      toast("Accepted. Your partner manager will be in touch to plan it.");
    },
    onError: (error) => {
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
        {proposal.state === "sent" && can.billing(role) ? (
          <button type="button" className="btn primary" disabled={accept.isPending} onClick={() => accept.mutate()}>{accept.isPending ? "Accepting…" : "Accept and pay from balance"}</button>
        ) : null}
      </div>
      {accept.error ? <div className="note bad" role="alert">{errorText(accept.error, "The proposal could not be accepted. Nothing was charged. Try again.")}</div> : null}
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

  const send = useMutation({
    mutationFn: () => adsApi.sendLead({ company: companyValue.trim(), email: emailValue.trim(), wants, budget, notes: notes.trim() }),
    onSuccess: () => { setSent(true); setNotes(""); },
  });

  return (
    <SiteFrame>
      <header><div>
        <h2>Custom deals</h2>
        <p>Some things are built, not booked: a cup in your name, a question pack about your world, a kit people wear. Tell us what you have in mind and you get a proposal here, usually within two working days.</p>
      </div></header>
      <Proposals />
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
          <label className="f">Budget
            <select className="in" value={budget} onChange={(event) => setBudget(event.target.value)}>{LEAD_BUDGETS.map((item) => <option key={item}>{item}</option>)}</select>
          </label>
          <label className="f">Anything else
            <textarea className="in" rows={3} maxLength={2000} placeholder="Countries, dates, the prize you would put up…" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
          {sent ? <div className="note good" role="status">Request sent. We answer at {emailValue || "your email"}, usually within two working days.</div> : null}
          {send.error ? <div className="note bad" role="alert">{errorText(send.error, "The request could not be sent. Try again, or write to partners@quizball.io.")}</div> : null}
          <div><button className="btn primary" disabled={send.isPending}>{send.isPending ? "Sending…" : sent ? "Send another request" : "Send request"}</button></div>
          <p className="small muted">Or write to <a href="mailto:partners@quizball.io">partners@quizball.io</a>.</p>
        </form>
        <div className="card stack">
          <h3>What a cup looks like</h3>
          <p className="muted">“The {(brand.text || session.account?.advertiser.name || "Brand").toUpperCase()} Cup”: a weekend knockout on the events page, your boards and tifo in every tie, your prize for the winner, and a results page with every promised item ticked off.</p>
          <h3 style={{ marginTop: 10 }}>How a custom deal goes</h3>
          <ul className="list">
            <li>You send the request on this page.</li>
            <li>We agree the scope with you and send a proposal with one price.</li>
            <li>You accept it here, signed in, and pay from your balance.</li>
          </ul>
        </div>
      </div>
    </SiteFrame>
  );
}

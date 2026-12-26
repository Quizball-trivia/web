"use client";

import { useRouter } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import { adsApi } from "../api/adsApi";
import type { Campaign } from "../api/adsTypes";
import { A, useAdsMemory, useHref } from "../context";
import { useCampaigns, useCatalogue } from "../hooks";
import { can } from "../lib/copy";
import { marketForCountry } from "../lib/countries";
import { budgetEstimate, spendShare } from "../lib/budget";
import { STEP, defaultBudgetCents, newDraft } from "../lib/draft";
import { dayRange, num, percent, sig, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { CampaignTable, marketNames } from "../components/CampaignTable";
import { StageBox } from "../components/Stage";
import { AreaChart, ErrorNote, Kpi, Loading, Meter, Pill, StatusPill } from "../components/ui";

const DELIVERING = ["running", "paused", "done"];
const MAX_REPORTS = 20;

export function OverviewScreen() {
  const session = useAdsSession();
  const account = session.account;
  const aid = account?.advertiser.id;
  const campaigns = useCampaigns(aid);
  const catalogue = useCatalogue();
  const { brand, setDraft } = useAdsMemory();
  const router = useRouter();
  const href = useHref();

  const list = campaigns.data ?? [];
  // A campaign stopped while it ran was shown and charged too: it has a report like the ones that ran to the end.
  const delivering = list
    .filter((campaign) => DELIVERING.includes(campaign.status) || (campaign.status === "cancelled" && (campaign.impressions > 0 || campaign.spentCents > 0)))
    .slice(0, MAX_REPORTS);
  const reports = useQueries({
    queries: delivering.map((campaign) => ({ queryKey: ["ads", "report", campaign.id], queryFn: () => adsApi.report(campaign.id) })),
  });

  if (!account) return null;
  const role = account.role;
  const verified = account.advertiser.status === "active";
  const submitted = list.filter((campaign) => campaign.status !== "draft");
  const first = submitted.length === 0;
  const live = list.filter((campaign) => campaign.status === "running");
  const attention = list.filter((campaign) => campaign.status === "rejected");
  const drafts = list.filter((campaign) => campaign.status === "draft");
  const reportOf = (campaign: Campaign) => reports[delivering.findIndex((item) => item.id === campaign.id)]?.data;

  const totals = reports.reduce((sum, report) => report.data ? {
    people: sum.people + report.data.totals.people,
    clicks: sum.clicks + report.data.totals.clicks,
  } : sum, { people: 0, clicks: 0 });
  // Money and impressions come from the campaigns themselves, so they cover the same campaigns (the price per 1,000
  // divides one by the other) and are right even before the reports have loaded.
  const money = { spent: list.reduce((sum, campaign) => sum + campaign.spentCents, 0) };
  const counted = list.reduce((sum, campaign) => sum + campaign.impressions, 0);
  const held = list.filter((campaign) => ["review", "scheduled", "running", "paused"].includes(campaign.status)).reduce((sum, campaign) => sum + Math.max(0, campaign.budgetCents - campaign.spentCents), 0);
  const reportsPending = reports.some((report) => report.isPending);
  const reportsFailed = reports.some((report) => report.isError);

  const data = catalogue.data ?? null;
  const boards = data?.placements.find((placement) => placement.kind === "board") ?? null;
  const homeCode = marketForCountry(account.advertiser.country, data?.markets.map((market) => market.code) ?? []);
  const homeMarket = data?.markets.find((market) => market.code === homeCode) ?? null;
  // Before the business check the credit has not arrived; the API says how much is coming.
  const waiting = account.advertiser.status === "pending";
  const arriving = waiting ? account.pendingPilotCreditCents : 0;
  const pilotCredit = verified ? account.wallet.creditCents : arriving;
  // A first campaign sized to the credit, or to the starting budget when there is none.
  const pilotBudget = Math.max(pilotCredit, defaultBudgetCents(data));
  const pilot = boards && homeCode && data ? budgetEstimate(boards, homeCode, pilotBudget, data.estimate.inViewRate) : null;

  const start = (pilot: boolean) => {
    setDraft({ ...newDraft({
      account, catalogue: data, brand,
      lines: pilot && boards ? [{ placementId: boards.id }] : [],
      step: pilot && boards ? STEP.where : STEP.goal,
    }), ...(pilot && boards ? { budgetCents: pilotBudget } : {}) });
    router.push(href("/app/campaigns/new"));
  };

  const steps: [string, boolean, React.ReactNode][] = [
    ["Account created", true, null],
    ["Business checked", verified, verified ? null : <span className="small muted">We do this, usually the same working day</span>],
    ["First campaign submitted", !first, first && can.campaigns(role) ? <button type="button" className="btn sm primary" onClick={() => start(false)}>Build it</button> : null],
    ["First results in", list.some((campaign) => DELIVERING.includes(campaign.status)), null],
  ];

  return (
    <>
      <header>
        <div>
          <h2>{account.advertiser.name}</h2>
          <p>{first ? (waiting
            ? "We are checking your business, usually the same working day. Meanwhile, build your first campaign: the estimate and the in-game preview update as you choose."
            : "Your account is ready. Build a first campaign: the estimate and the in-game preview update as you choose.")
            : "Everything running in the stadium right now, what it has delivered and what it has spent."}</p>
        </div>
        {can.campaigns(role) ? <A className="btn primary" to="/app/campaigns/new">New campaign</A> : null}
      </header>

      {campaigns.isError ? <ErrorNote onRetry={() => void campaigns.refetch()}>Your campaigns could not be loaded.</ErrorNote> : null}
      {attention.map((campaign) => (
        <div className="note bad" key={campaign.id}>
          <b>{campaign.name}</b> needs a change before it can run{campaign.reviewNote ? `: ${campaign.reviewNote}` : "."} <A to={`/app/campaigns/${campaign.id}`}>Open it</A>
        </div>
      ))}

      {drafts.length ? (
        <div className="note">
          {drafts.length === 1 ? <>Your draft <b>{drafts[0].name}</b> is saved.</> : <>You have {drafts.length} saved drafts.</>}{" "}
          {waiting ? "You can submit as soon as the business check is done. " : "Nothing is held until you submit. "}
          <A to={drafts.length === 1 ? `/app/campaigns/${drafts[0].id}` : "/app/campaigns"}>{drafts.length === 1 ? "Open it" : "See them"}</A>
        </div>
      ) : null}

      {campaigns.isPending ? <Loading label="Loading your campaigns…" /> : null}

      {!campaigns.isPending && (first || !verified) ? (
        <div className="card">
          <h3>Getting started</h3>
          <ul className="list checks">
            {steps.map(([label, done, extra]) => (
              <li key={label} style={{ alignItems: "center" }}><Pill tone={done ? "good" : "mute"} plain>{done ? "Done" : "To do"}</Pill><span className="grow">{label}</span>{extra}</li>
            ))}
          </ul>
          {verified ? null : (
            <p className="small muted" style={{ marginTop: 10 }}>
              {waiting
                ? <>You can build a campaign, see its estimate and save it as a draft now. Submitting opens when the business check is done{arriving ? <>, and your <b>{usd(arriving)} pilot credit</b> arrives at the same moment</> : null}.</>
                : "This account cannot book right now. Write to nika@quizball.io."}
            </p>
          )}
        </div>
      ) : null}

      {!campaigns.isPending && first ? (
        <div className="grid g2">
          <div className="card"><h3>Try it on the pitch first</h3><StageBox scenes={["k-goal", "sky", "k-q", "m-goal"]} creative={{ ...brand, text: brand.text || account.advertiser.name.slice(0, 18) }} /></div>
          <div className="card stack">
            <h3>A good first campaign</h3>
            <p className="muted">
              The stadium boards{homeMarket ? ` in ${homeMarket.name}` : ""} for two weeks, with a budget of {usd(pilotBudget)}.
              {pilotCredit >= pilotBudget ? (verified ? " Your ad credit covers it." : ` Your ${usd(pilotCredit)} pilot credit will cover it.`) : ""}
            </p>
            {pilot ? (
              <dl className="facts2">
                <div><dt>Price per 1,000 viewable impressions</dt><dd>{usd(pilot.cpmCents)}</dd></div>
                <div><dt>What {usd(pilotBudget)} buys</dt><dd>about {num(sig(pilot.impressions))} viewable impressions (an estimate)</dd></div>
              </dl>
            ) : null}
            <p className="small muted">You pay only for impressions that were counted. Whatever the budget does not use goes back to your balance, and you get a report by day, country, game and device.</p>
            {can.campaigns(role) ? <div><button type="button" className="btn primary" onClick={() => start(true)}>Build this campaign</button></div> : null}
          </div>
        </div>
      ) : null}

      {!campaigns.isPending && !first ? (
        <>
          <div className="card">
            <div className="grid g4">
              <Kpi label="Spent" value={usd(money.spent)} hint={held ? `${usd(held)} more is held for campaigns still to run` : "on counted impressions"} />
              <Kpi label="Viewable impressions" value={num(counted)} hint="the only thing you are charged for" />
              <Kpi label="People reached" value={reportsPending ? "…" : num(totals.people)} hint={list.length > MAX_REPORTS ? `latest ${MAX_REPORTS} campaigns, added up` : "added up across campaigns"} />
              <Kpi label="Price per 1,000" value={counted >= 1000 && money.spent ? usd(Math.round((money.spent * 1000) / counted)) : "–"} hint={totals.clicks ? `${num(totals.clicks)} taps on cards` : "what you spent, per 1,000 counted"} />
            </div>
            {reportsFailed ? <p className="small" style={{ color: "var(--bad)", marginTop: 10 }}>Some results could not be loaded, so the people reached here is incomplete.</p> : null}
          </div>
          <div className="grid g2">
            {live.length ? live.map((campaign) => {
              const report = reportOf(campaign);
              return (
                <div className="card stack" key={campaign.id}>
                  <div className="row between"><h3>{campaign.name}</h3><StatusPill status={campaign.status} /></div>
                  <p className="muted small">{dayRange(campaign.startsOn, campaign.endsOn)} · {marketNames(campaign.markets, data)}</p>
                  {report ? (
                    report.daily.length
                      ? <AreaChart rows={report.daily.map((day) => ({ date: day.day, value: day.impressions }))} label={`Viewable impressions by day, ${campaign.name}`} unit="impressions" />
                      : <p className="muted small">The first day of results appears here tomorrow.</p>
                  ) : <p className="muted small">Loading results…</p>}
                  <div>
                    <div className="row between small"><span><b className="num">{usd(report?.spentCents ?? campaign.spentCents)}</b> spent of {usd(campaign.budgetCents)}</span><span className="muted">{report ? `Day ${report.daysElapsed} of ${report.daysTotal}` : ""}</span></div>
                    <div style={{ marginTop: 6 }}><Meter share={spendShare(report?.spentCents ?? campaign.spentCents, campaign.budgetCents)} label={`${percent(spendShare(report?.spentCents ?? campaign.spentCents, campaign.budgetCents))} of the budget spent`} /></div>
                  </div>
                  <div className="row between">
                    <span className="small muted">{report ? `${num(report.totals.impressions)} viewable impressions so far` : ""}</span>
                    <A className="btn sm" to={`/app/campaigns/${campaign.id}`}>Open report</A>
                  </div>
                </div>
              );
            }) : <div className="card"><h3>Nothing is running</h3><p className="muted">Start a campaign to see live delivery here.</p></div>}
          </div>
          <div className="card flush"><div style={{ padding: "18px 18px 6px" }}><h3>Recent campaigns</h3></div><CampaignTable campaigns={list.slice(0, 5)} catalogue={data} /></div>
        </>
      ) : null}
    </>
  );
}

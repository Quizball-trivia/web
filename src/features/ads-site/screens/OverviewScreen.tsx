"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { adsApi } from "../api/adsApi";
import type { Report } from "../api/adsTypes";
import { A, useAdsMemory, useHref } from "../context";
import { useCampaigns, useCatalogue } from "../hooks";
import { can } from "../lib/copy";
import { marketForCountry } from "../lib/countries";
import { budgetEstimate } from "../lib/budget";
import { STEP, defaultBudgetCents, newDraft } from "../lib/draft";
import { addDays, dayRangeYear, num, sig, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { CampaignTable } from "../components/CampaignTable";
import { StageBox } from "../components/Stage";
import { AreaChart, ErrorNote, Kpi, Loading, Pill, Segmented } from "../components/ui";

const DELIVERING = ["running", "paused", "done"];
const MAX_REPORTS = 20;
/** The chart covers the latest weeks of delivery, not a company's whole history. */
const MAX_DAYS = 60;

type Metric = "impressions" | "spend";

/** Every campaign's days added together, with the days nothing ran on as zero so the line does not jump over them. */
function addUpDays(reports: (Report | undefined)[]): { date: string; impressions: number; spend: number }[] {
  const days = new Map<string, { impressions: number; spend: number }>();
  for (const report of reports) {
    for (const day of report?.daily ?? []) {
      const sum = days.get(day.day) ?? { impressions: 0, spend: 0 };
      days.set(day.day, { impressions: sum.impressions + day.impressions, spend: sum.spend + day.spendCents });
    }
  }
  const last = [...days.keys()].sort().pop();
  const first = [...days.keys()].sort()[0];
  if (!first || !last) return [];
  const out: { date: string; impressions: number; spend: number }[] = [];
  for (let day = last; day >= first && out.length < MAX_DAYS; day = addDays(day, -1)) out.push({ date: day, ...(days.get(day) ?? { impressions: 0, spend: 0 }) });
  return out.reverse();
}

export function OverviewScreen() {
  const session = useAdsSession();
  const account = session.account;
  const aid = account?.advertiser.id;
  const campaigns = useCampaigns(aid);
  const catalogue = useCatalogue();
  const { brand, setDraft } = useAdsMemory();
  const router = useRouter();
  const href = useHref();
  const [metric, setMetric] = useState<Metric>("impressions");

  const list = campaigns.data ?? [];
  // A campaign stopped while it ran was shown and charged too: it has a report like the ones that ran to the end.
  const reporting = list
    .filter((campaign) => DELIVERING.includes(campaign.status) || (campaign.status === "cancelled" && (campaign.impressions > 0 || campaign.spentCents > 0)));
  const delivering = reporting.slice(0, MAX_REPORTS);
  // People and the daily chart are added up from the reports, so past the limit they cover the latest campaigns only.
  const capped = reporting.length > MAX_REPORTS;
  const covers = capped ? `latest ${MAX_REPORTS} campaigns` : "all campaigns";
  const reports = useQueries({
    queries: delivering.map((campaign) => ({ queryKey: ["ads", "report", campaign.id], queryFn: () => adsApi.report(campaign.id) })),
  });

  if (!account) return null;
  const role = account.role;
  const verified = account.advertiser.status === "active";
  const submitted = list.filter((campaign) => campaign.status !== "draft");
  const first = submitted.length === 0;
  const live = list.filter((campaign) => campaign.status === "running").length;
  const attention = list.filter((campaign) => campaign.status === "rejected");
  const drafts = list.filter((campaign) => campaign.status === "draft");
  const days = addUpDays(reports.map((report) => report.data));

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
            ? "We are checking your business, usually the same working day. You can plan your first campaign meanwhile."
            : "Your account is ready. Plan a first campaign and see its forecast before you submit.")
            : live ? `${live} ${live === 1 ? "campaign is" : "campaigns are"} running now.` : "Nothing is running now."}</p>
        </div>
        {can.campaigns(role) ? <A className="btn primary" to="/app/campaigns/new">New campaign</A> : null}
      </header>

      {campaigns.isError ? <ErrorNote onRetry={() => void campaigns.refetch()}>Your campaigns could not be loaded.</ErrorNote> : null}
      {attention.length || drafts.length ? (
        <div className="card flush">
          {attention.map((campaign) => (
            <div className="todo" key={campaign.id}>
              <span><Pill tone="bad">Changes needed</Pill>&ensp;<b>{campaign.name}</b>{campaign.reviewNote ? <span className="muted">: {campaign.reviewNote}</span> : null}</span>
              <A className="btn sm" to={`/app/campaigns/${campaign.id}`}>Fix it</A>
            </div>
          ))}
          {drafts.length ? (
            <div className="todo">
              <span><Pill>Draft</Pill>&ensp;<b>{drafts.length === 1 ? drafts[0].name || "Untitled campaign" : `${drafts.length} saved drafts`}</b><span className="muted">: {waiting ? "you can submit as soon as the business check is done." : "nothing is held until you submit."}</span></span>
              <A className="btn sm" to={drafts.length === 1 ? `/app/campaigns/${drafts[0].id}` : "/app/campaigns"}>{drafts.length === 1 ? "Open draft" : "See drafts"}</A>
            </div>
          ) : null}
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
            <p className="small muted" style={{ marginTop: 14 }}>
              {waiting
                ? <>You can build a campaign, see its forecast and save it as a draft now. Submitting opens when the business check is done{arriving ? <>, and your <b>{usd(arriving)} pilot credit</b> arrives at the same moment</> : null}.</>
                : "This account cannot book right now. Write to nika@quizball.io."}
            </p>
          )}
        </div>
      ) : null}

      {!campaigns.isPending && first ? (
        <div className="grid g2">
          <div className="card"><h3>Your brand in the stadium</h3><StageBox scenes={["k-goal", "sky", "k-q", "m-goal"]} creative={{ ...brand, text: brand.text || account.advertiser.name.slice(0, 18) }} /></div>
          <div className="card stack">
            <h3>A sensible first campaign</h3>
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
          <div className="card stack" style={{ gap: 26 }}>
            <div className="kpis">
              <Kpi label="Viewable impressions" value={num(counted)} hint="the only thing you are charged for" />
              <Kpi label="Spent" value={usd(money.spent)} hint={held ? `${usd(held)} more is held for campaigns still to run` : "on counted impressions"} />
              <Kpi label="People reached" value={reportsPending ? "…" : num(totals.people)} hint={capped ? `${covers}, added up` : "added up across campaigns"} />
              <Kpi label="Price per 1,000" value={counted >= 1000 && money.spent ? usd(Math.round((money.spent * 1000) / counted)) : "–"} hint={totals.clicks ? `${num(totals.clicks)} taps on cards` : "what you spent, per 1,000 counted"} />
            </div>
            {!reportsPending && days.length ? (
              <div className="stack">
                <div className="row between">
                  <h3>{capped ? `Latest ${MAX_REPORTS} campaigns` : "All campaigns"} by day <span className="muted small" style={{ fontWeight: 450 }}>&ensp;{dayRangeYear(days[0].date, days[days.length - 1].date)}</span></h3>
                  <Segmented<Metric> label="What the chart shows" value={metric} options={[{ id: "impressions", label: "Impressions" }, { id: "spend", label: "Cost" }]} onPick={setMetric} />
                </div>
                <AreaChart
                  rows={days.map((day) => ({ date: day.date, value: metric === "spend" ? day.spend : day.impressions }))}
                  label={metric === "spend" ? `Cost of counted impressions by day, ${covers}` : `Viewable impressions by day, ${covers}`}
                  unit={metric === "spend" ? "" : "viewable impressions"} format={metric === "spend" ? usd : undefined}
                />
              </div>
            ) : reportsPending ? <p className="muted small">Loading results…</p> : <p className="muted small">The first day of results appears here the day after a campaign starts.</p>}
            {reportsFailed ? <p className="small" style={{ color: "var(--bad)" }}>Some results could not be loaded, so the people reached and the chart are incomplete.</p> : null}
          </div>
          <div className="card flush">
            <div className="cardhead split"><h3>Campaigns</h3>{list.length > 5 ? <A className="more small" to="/app/campaigns">See all {list.length}</A> : null}</div>
            <CampaignTable campaigns={list.slice(0, 5)} catalogue={data} />
          </div>
        </>
      ) : null}
    </>
  );
}

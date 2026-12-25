"use client";

import { useRouter } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import { adsApi } from "../api/adsApi";
import type { Campaign } from "../api/adsTypes";
import { A, useAdsMemory, useHref } from "../context";
import { useCampaigns, useCatalogue } from "../hooks";
import { can } from "../lib/copy";
import { marketForCountry } from "../lib/countries";
import { newDraft } from "../lib/draft";
import { dayRange, hours, num, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { CampaignTable, marketNames } from "../components/CampaignTable";
import { StageBox } from "../components/Stage";
import { AreaChart, ErrorNote, Kpi, LedLoop, Loading, Pill, StatusPill } from "../components/ui";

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
  const delivering = list.filter((campaign) => DELIVERING.includes(campaign.status)).slice(0, MAX_REPORTS);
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
    impressions: sum.impressions + report.data.totals.impressions,
    seconds: sum.seconds + report.data.totals.secondsInView,
    clicks: sum.clicks + report.data.totals.clicks,
  } : sum, { people: 0, impressions: 0, seconds: 0, clicks: 0 });
  const reportsPending = reports.some((report) => report.isPending);
  const reportsFailed = reports.some((report) => report.isError);

  const data = catalogue.data ?? null;
  const boards = data?.placements.find((placement) => placement.kind === "board") ?? null;
  const homeCode = marketForCountry(account.advertiser.country, data?.markets.map((market) => market.code) ?? []);
  const homeMarket = data?.markets.find((market) => market.code === homeCode) ?? null;
  const pilotPrice = boards && homeCode ? boards.unitPrices[homeCode] : undefined;
  // Before the business check the credit has not arrived; the API says how much is coming.
  const waiting = account.advertiser.status === "pending";
  const arriving = waiting ? account.pendingPilotCreditCents : 0;
  const pilotCredit = verified ? account.wallet.creditCents : arriving;
  const loop = data?.loop;

  const start = (pilot: boolean) => {
    setDraft(newDraft({
      account, catalogue: data, brand,
      lines: pilot && boards ? [{ placementId: boards.id, slots: 1 }] : [],
      step: pilot && boards ? 2 : 0,
    }));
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
            : "Everything running in the stadium right now, and what it has delivered."}</p>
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
          {waiting ? "You can submit as soon as the business check is done. " : "Nothing is booked or held until you submit. "}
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
                : "This account cannot book right now. Write to partners@quizball.io."}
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
              One board slot{homeMarket ? ` in ${homeMarket.name}` : ""} for one week{pilotPrice !== undefined ? `: ${usd(pilotPrice)}` : ""}.
              {pilotPrice !== undefined && pilotCredit >= pilotPrice ? (verified ? " Your ad credit covers it." : ` Your ${usd(pilotCredit)} pilot credit will cover it.`) : ""} You get a results page at the end.
            </p>
            {loop ? <>
              <LedLoop slots={loop.slots} mine={1} big label={brand.text || "You"} />
              <p className="small muted">The loop: {loop.slots} slots of {loop.seconds} seconds. Yours comes round every {loop.slots * loop.seconds} seconds in every match.</p>
            </> : null}
            {can.campaigns(role) ? <div><button type="button" className="btn primary" onClick={() => start(true)}>Build the pilot</button></div> : null}
          </div>
        </div>
      ) : null}

      {!campaigns.isPending && !first ? (
        <>
          <div className="card">
            <div className="grid g4">
              <Kpi label="People reached" value={reportsPending ? "…" : num(totals.people)} hint={list.length > MAX_REPORTS ? `latest ${MAX_REPORTS} campaigns, added up` : "added up across campaigns"} />
              <Kpi label="Viewable impressions" value={reportsPending ? "…" : num(totals.impressions)} hint="half a panel in view for a second" />
              <Kpi label="Time on screen" value={reportsPending ? "…" : hours(totals.seconds / 3600)} hint="your boards, in view" />
              <Kpi label="Taps" value={reportsPending ? "…" : num(totals.clicks)} hint="cards people can tap" />
            </div>
            {reportsFailed ? <p className="small" style={{ color: "var(--bad)", marginTop: 10 }}>Some results could not be loaded, so these totals are incomplete.</p> : null}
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
                  <div className="row between">
                    <span className="small muted">{report ? `Day ${report.daysElapsed} of ${report.daysTotal} · ${num(report.totals.impressions)} impressions so far` : ""}</span>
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

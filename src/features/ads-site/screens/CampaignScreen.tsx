"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText, isAdsError } from "../api/adsApi";
import type { CampaignDetail, CreativeDraft, Report } from "../api/adsTypes";
import { A, useAdsMemory, useHref, useToast } from "../context";
import { useCampaign, useCatalogue, useReport } from "../hooks";
import { DEVICE_LABEL, GAME_LABEL, can, labelFor, placementCopy, shareLabel, type SceneId } from "../lib/copy";
import { draftFromCampaign } from "../lib/draft";
import { addDays, dayLabel, dayRange, hours, num, rangeText, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { marketNames } from "../components/CampaignTable";
import { GameMock, MOCK_PLACEMENTS } from "../components/GameMock";
import { StageBox } from "../components/Stage";
import { AreaChart, Bars, ErrorNote, Kpi, Loading, Modal, Pill, StatusPill } from "../components/ui";

const REPORTED = ["running", "paused", "done"];

function downloadCsv(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "campaign"}-report.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

function Preview({ detail }: { detail: CampaignDetail }) {
  const brand = useAdsSession().account?.advertiser.name;
  const { campaign, creative } = detail;
  const shown: CreativeDraft = creative ? { ...creative.spec, imageUrl: creative.imageUrl } : { text: "", line: "", bg: "#0B1430", fg: "#FFFFFF", imageUrl: null };
  const has = (id: string) => campaign.lines.some((line) => line.placementId === id);
  const scenes: SceneId[] | null = has("boards") ? ["k-q", "k-goal", "sky", "m-q"] : has("queue") ? ["k-search"] : has("tifo") ? ["k-attack"] : null;
  return (
    <div className="card">
      <h3>The creative</h3>
      {scenes ? <StageBox scenes={scenes} creative={shown} queueLineOn={has("queue") && !has("boards") ? ["k-search"] : undefined} /> : null}
      {campaign.lines.filter((line) => MOCK_PLACEMENTS.includes(line.placementId)).map((line) => (
        <div style={{ marginTop: 12 }} key={line.placementId}><GameMock placementId={line.placementId} creative={shown} card={campaign.card} brand={brand} /></div>
      ))}
      {creative?.status === "rejected" && creative.reviewNote ? <p className="small" style={{ color: "var(--bad)", marginTop: 10 }}>{creative.reviewNote}</p> : null}
    </div>
  );
}

function ReportView({ detail, report }: { detail: CampaignDetail; report: Report }) {
  const catalogue = useCatalogue();
  const { campaign } = detail;
  const { totals } = report;
  const has = (id: string) => campaign.lines.some((line) => line.placementId === id);
  const clicky = has("result") || has("home") || totals.clicks > 0;
  const boards = totals.secondsInView > 0 || totals.shows > 0;
  // Time the advertiser paused the campaign takes its share of the promise with it; the credit is measured against what is left.
  const pausedDays = report.pausedSeconds / 86_400;
  const wasPaused = report.pausedSeconds >= 3_600 && report.promiseDueImpressions < report.promiseImpressions;
  const promise = wasPaused ? report.promiseDueImpressions : report.promiseImpressions;
  const pct = promise ? Math.min(100, (totals.impressions / promise) * 100) : 0;
  const paceTarget = promise && report.daysTotal ? (promise * report.daysElapsed) / report.daysTotal : 0;
  const spentShare = report.daysTotal ? Math.min(1, report.daysElapsed / report.daysTotal) : 1;
  // Under 1,000 impressions the figure is noise (a handful of impressions against days of spend).
  const cpm = totals.impressions >= 1000 ? ((campaign.priceCents * spentShare) / totals.impressions) * 1000 : null;
  const status = campaign.status === "done" ? (pct >= 100 ? "met" : "short: the difference is credited to you")
    : totals.impressions >= paceTarget ? "on pace" : "behind: any shortfall comes back as credit";
  const placementName = (id: string) => catalogue.data?.placements.find((placement) => placement.id === id)?.name ?? placementCopy(id).name;
  const marketName = (code: string) => catalogue.data?.markets.find((market) => market.code === code)?.name ?? code.toUpperCase();
  const split = (rows: Report["byGame"], name: (key: string) => string) => rows.map((row) => ({ key: name(row.key), value: row.impressions }));

  return (
    <>
      <div className="card">
        <div className="grid g4">
          <Kpi label="People reached" value={num(totals.people)} hint="unique people who saw it" />
          <Kpi label="Viewable impressions" value={num(totals.impressions)} hint="half a panel in view for a second" />
          {boards ? <Kpi label="Time on screen" value={hours(totals.secondsInView / 3600)} hint={`${num(totals.shows)} times your slot came round in view`} /> : null}
          {clicky ? <Kpi label="Taps" value={num(totals.clicks)} hint={campaign.card.code ? `${num(totals.codeCopies)} code copies` : "on the card"} /> : null}
          <Kpi label="Cost per 1,000 impressions" value={cpm === null ? "–" : usd(cpm)} hint={cpm === null ? `shown after 1,000 impressions · ${usd(campaign.priceCents)} for the campaign` : `${usd(campaign.priceCents)} for the whole campaign`} />
        </div>
      </div>
      <div className="grid g2 top">
        <div className="card stack">
          <div className="row between"><h3>Viewable impressions by day</h3><span className="small muted">Day {report.daysElapsed} of {report.daysTotal}</span></div>
          {report.daily.length ? (
            <AreaChart
              rows={report.daily.map((day) => ({ date: day.day, value: day.impressions }))}
              label="Viewable impressions by day" unit="impressions"
              guide={promise && report.daysTotal ? { value: promise / report.daysTotal, label: "daily pace for the promise" } : undefined}
            />
          ) : <p className="muted">The first day of results appears here tomorrow.</p>}
          {promise ? (
            <div>
              <div className="row between small"><span><b>Delivery promise:</b> {num(promise)} impressions{wasPaused ? ` (${num(report.promiseImpressions)} before ${pausedDays >= 1 ? `${num(Math.round(pausedDays * 10) / 10)} ${pausedDays === 1 ? "day" : "days"}` : "the time"} you kept it paused)` : ""}</span><span className="num">{num(totals.impressions)} so far · {status}</span></div>
              <div className={`meter${pct >= 100 ? " good" : ""}`} style={{ marginTop: 6 }} role="img" aria-label={`${Math.round(pct)}% of the promised impressions delivered`}><i style={{ width: `${pct}%` }} /></div>
            </div>
          ) : null}
        </div>
        <Preview detail={detail} />
      </div>
      <div className="grid g3">
        <div className="card"><h3>By game</h3><Bars rows={split(report.byGame, (key) => labelFor(key, GAME_LABEL))} /></div>
        <div className="card"><h3>By device</h3><Bars rows={split(report.byDevice, (key) => labelFor(key, DEVICE_LABEL))} /></div>
        <div className="card"><h3>By placement</h3><Bars rows={split(report.byPlacement, placementName)} /></div>
        {report.byMarket.length > 1 ? <div className="card"><h3>By country</h3><Bars rows={split(report.byMarket, marketName)} /></div> : null}
      </div>
      <div className="card flush">
        <div style={{ padding: "18px 18px 6px" }}><h3>Day by day</h3></div>
        {report.daily.length ? (
          <div className="tblwrap"><table>
            <thead><tr><th>Day</th><th className="r">Viewable impressions</th>{boards ? <><th className="r">Times shown</th><th className="r">Time on screen</th></> : null}{clicky ? <th className="r">Taps</th> : null}</tr></thead>
            <tbody>
              {report.daily.map((day) => (
                <tr key={day.day}>
                  <td>{dayLabel(day.day)}</td><td className="r">{num(day.impressions)}</td>
                  {boards ? <><td className="r">{num(day.shows)}</td><td className="r">{hours(day.secondsInView / 3600)}</td></> : null}
                  {clicky ? <td className="r">{num(day.clicks)}</td> : null}
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <p className="muted" style={{ padding: 18 }}>No days yet.</p>}
      </div>
    </>
  );
}

export function CampaignScreen({ campaignId }: { campaignId: string }) {
  const session = useAdsSession();
  const detailQuery = useCampaign(campaignId);
  const detail = detailQuery.data;
  const reported = !!detail && REPORTED.includes(detail.campaign.status);
  const reportQuery = useReport(campaignId, reported);
  const catalogue = useCatalogue();
  const { setDraft } = useAdsMemory();
  const queryClient = useQueryClient();
  const router = useRouter();
  const href = useHref();
  const toast = useToast();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const role = session.account?.role ?? "viewer";

  const act = useMutation({
    mutationFn: (action: "pause" | "resume" | "cancel") => adsApi.campaignAction(campaignId, action),
    onSuccess: async (_data, action) => {
      setConfirmCancel(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["ads", "campaign", campaignId] }),
        queryClient.invalidateQueries({ queryKey: ["ads", "campaigns"] }),
        queryClient.invalidateQueries({ queryKey: ["ads", "billing"] }),
        session.refresh(),
      ]);
      toast(action === "pause" ? "Paused." : action === "resume" ? "Running again." : "Cancelled. The amount held for it is back in your balance.");
    },
  });
  const csv = useMutation({
    mutationFn: () => adsApi.reportCsv(campaignId),
    onSuccess: (text) => {
      if (!text.trim()) { toast("There are no days to download yet."); return; }
      downloadCsv(detail?.campaign.name ?? "campaign", text);
    },
    onError: () => toast("The CSV could not be downloaded. The same numbers are in the table below."),
  });

  const crumbs = <div className="crumbs"><A to="/app/campaigns">Campaigns</A> / Campaign</div>;
  if (detailQuery.isPending) return <><header><div>{crumbs}<h2>Campaign</h2></div></header><Loading label="Loading the campaign…" lines={4} /></>;
  if (detailQuery.isError || !detail) {
    const missing = isAdsError(detailQuery.error) && (detailQuery.error.status === 404 || detailQuery.error.status === 403);
    return (
      <>
        <header><div>{crumbs}<h2>Campaign</h2></div></header>
        {missing ? <div className="note warn">This campaign is not in this ad account. <A to="/app/campaigns">Back to campaigns</A></div>
          : <ErrorNote onRetry={() => void detailQuery.refetch()}>{errorText(detailQuery.error, "The campaign could not be loaded.")}</ErrorNote>}
      </>
    );
  }

  const { campaign, creative, estimate } = detail;
  const loopSlots = catalogue.data?.loop.slots ?? 8;
  const lineText = campaign.lines.map((line) => {
    const placement = catalogue.data?.placements.find((item) => item.id === line.placementId);
    const name = placement?.name ?? placementCopy(line.placementId).name;
    return placement?.kind === "board" || line.placementId === "boards" ? `${name} (${shareLabel(line.slots, loopSlots).toLowerCase()})` : name;
  }).join(" + ");
  // keepId: carry on with this very campaign (a draft, or one sent back for a change: editing it makes it a draft again).
  const again = (keepId: boolean) => {
    setDraft(draftFromCampaign(campaign, creative, { id: keepId, weeks: keepId }));
    router.push(href("/app/campaigns/new"));
  };
  const report = reportQuery.data;
  const manage = can.campaigns(role);
  const beforeStart = campaign.status === "review" || campaign.status === "scheduled";

  // A cancelled campaign stopped where it was: it is not shown as approved, and it has no start or results day.
  const cancelled = campaign.status === "cancelled";
  const stages: [string, boolean, string][] = [
    ["Submitted", campaign.status !== "draft" && (!cancelled || !!campaign.submittedAt), campaign.status === "draft" || (cancelled && !campaign.submittedAt) ? "Not yet" : dayLabel(campaign.submittedAt ?? campaign.createdAt)],
    ["Creative review", !cancelled && !["draft", "review", "rejected"].includes(campaign.status), cancelled ? "Cancelled" : campaign.status === "review" ? "Within one working day" : campaign.status === "rejected" ? "Changes needed" : campaign.status === "draft" ? "After you submit" : "Approved"],
    ["Starts", false, cancelled ? "–" : dayLabel(campaign.startsOn)],
    ["Results page", false, cancelled || !campaign.endsOn ? "–" : dayLabel(addDays(campaign.endsOn, 1))],
  ];


  return (
    <>
      <header>
        <div>
          {crumbs}
          <h2>{campaign.name || "Untitled campaign"}</h2>
          <p><StatusPill status={campaign.status} /> &nbsp;{dayRange(campaign.startsOn, campaign.endsOn)} · {marketNames(campaign.markets, catalogue.data)}{lineText ? ` · ${lineText}` : ""}</p>
        </div>
        <div className="row">
          {manage && campaign.status === "draft" ? <button type="button" className="btn primary" onClick={() => again(true)}>Continue the draft</button> : null}
          {manage && campaign.status === "running" ? <button type="button" className="btn" disabled={act.isPending} onClick={() => act.mutate("pause")}>Pause</button> : null}
          {manage && campaign.status === "paused" ? <button type="button" className="btn" disabled={act.isPending} onClick={() => act.mutate("resume")}>Resume</button> : null}
          {manage && beforeStart ? <button type="button" className="btn danger" disabled={act.isPending} onClick={() => setConfirmCancel(true)}>Cancel campaign</button> : null}
          {manage && campaign.status === "rejected" ? <button type="button" className="btn primary" onClick={() => again(true)}>Fix and resubmit</button> : null}
          {manage && campaign.status !== "draft" && campaign.status !== "rejected" ? <button type="button" className="btn" onClick={() => again(false)}>Book it again</button> : null}
          {report?.daily.length ? <button type="button" className="btn" disabled={csv.isPending} onClick={() => csv.mutate()}>{csv.isPending ? "Preparing…" : "Download CSV"}</button> : null}
        </div>
      </header>

      {act.error ? <div className="note bad" role="alert">{errorText(act.error, "That did not work. Nothing was changed. Try again.")}</div> : null}
      {campaign.status === "rejected" ? (
        <div className="note bad">
          <b>Changes needed.</b> {campaign.reviewNote} The {usd(campaign.priceCents)} held for it is back in your balance.{" "}
          {manage ? <button type="button" className="linkbtn dark" onClick={() => again(true)}>Fix and resubmit</button> : null}
        </div>
      ) : null}
      {campaign.status === "cancelled" ? (
        /not reviewed/i.test(campaign.reviewNote ?? "")
          ? <div className="note warn"><b>We did not review this campaign before its first day,</b> so it was cancelled and the full amount went back to your balance. We are sorry. You can book it again for a later week.</div>
          : <div className="note">This campaign was cancelled before it started. The amount held for it went back to your balance.</div>
      ) : null}
      {campaign.status === "draft" ? <div className="note">This is a draft. Nothing is booked or held until you submit it.</div> : null}
      {campaign.status === "paused" ? <div className="note warn">Paused: the creative is not showing. Resume it to carry on.</div> : null}

      {reported ? (
        reportQuery.isPending ? <Loading label="Loading the report…" lines={4} />
          : reportQuery.isError || !report ? <><ErrorNote onRetry={() => void reportQuery.refetch()}>The report could not be loaded.</ErrorNote><Preview detail={detail} /></>
          : <ReportView detail={detail} report={report} />
      ) : (
        <div className="grid g2">
          <div className="card stack">
            <h3>Where it stands</h3>
            <ul className="list checks">
              {stages.map(([label, done, sub]) => (
                <li key={label} style={{ alignItems: "center" }}><Pill tone={done ? "good" : "mute"} plain>{done ? "Done" : "Next"}</Pill><span className="grow">{label}</span><span className="small muted">{sub}</span></li>
              ))}
            </ul>
            {estimate.people || estimate.impressions ? (
              <>
                <h3 style={{ marginTop: 8 }}>What to expect</h3>
                <div className="grid g3">
                  {estimate.people ? <Kpi small label="People reached" value={rangeText(estimate.people)} /> : null}
                  {estimate.impressions ? <Kpi small label="Viewable impressions" value={rangeText(estimate.impressions)} /> : null}
                  {estimate.hours && estimate.hours.high > 0 ? <Kpi small label="Boards on screen" value={`${hours(estimate.hours.low)}+`} /> : null}
                </div>
              </>
            ) : null}
            {campaign.promiseImpressions ? <p className="small muted">Delivery promise: {num(campaign.promiseImpressions)} viewable impressions, or the difference comes back as ad credit.</p> : null}
            <p className="small muted">Cost: {usd(campaign.priceCents)}{campaign.creditCents ? `, ${usd(campaign.creditCents)} of it from ad credit` : ""}.</p>
          </div>
          <Preview detail={detail} />
        </div>
      )}

      {campaign.status === "done" && report && report.totals.impressions ? (
        <div className="card stack">
          <h3>What the campaign showed</h3>
          <p>
            {num(report.totals.people)} people in {marketNames(campaign.markets, catalogue.data)} saw your creative
            {report.totals.secondsInView ? <> for a total of {hours(report.totals.secondsInView / 3600)}</> : null}{report.totals.impressions >= 1000 ? <>, at {usd((campaign.priceCents / report.totals.impressions) * 1000)} per 1,000 viewable impressions</> : null}.
            {(() => {
              if (!report.promiseImpressions) return "";
              const paused = report.pausedSeconds >= 3_600 && report.promiseDueImpressions < report.promiseImpressions;
              const due = paused ? report.promiseDueImpressions : report.promiseImpressions;
              const basis = paused ? ` The promise was ${num(report.promiseImpressions)} impressions; for the time it was not paused that is ${num(due)}.` : "";
              if (report.totals.impressions >= due) return `${basis} The promise${paused ? "" : ` of ${num(due)} impressions`} was met.`;
              return paused
                ? `${basis} It ended below that, and the difference for the time it ran is credited to your balance.`
                : ` It ended below the promise of ${num(due)} impressions; the difference is credited to your balance.`;
            })()}
          </p>
          {manage ? <div><button type="button" className="btn primary" onClick={() => again(false)}>Book it again</button></div> : null}
        </div>
      ) : null}

      {confirmCancel ? (
        <Modal title="Cancel this campaign?" onClose={() => setConfirmCancel(false)}>
          <p>The booking is released and the {usd(campaign.priceCents)} held for it goes back to your balance. This cannot be undone; you can book it again later if the weeks are still open.</p>
          <div className="row">
            <button type="button" className="btn primary" disabled={act.isPending} onClick={() => act.mutate("cancel")}>{act.isPending ? "Cancelling…" : "Cancel the campaign"}</button>
            <button type="button" className="btn ghost" onClick={() => setConfirmCancel(false)}>Keep it</button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}

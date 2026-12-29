"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText, isAdsError } from "../api/adsApi";
import type { Campaign, CampaignCell, CampaignDetail, CreativeDraft, Report, ReportSpendSplit } from "../api/adsTypes";
import { A, useAdsMemory, useHref, useToast } from "../context";
import { useCampaign, useCatalogue, useReport } from "../hooks";
import { spendShare } from "../lib/budget";
import { DEVICE_LABEL, GAME_LABEL, PACE, can, labelFor, placementCopy, type SceneId } from "../lib/copy";
import { draftFromCampaign } from "../lib/draft";
import { addDays, dayLabel, dayRangeYear, hours, num, percent, rangeText, sig, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { marketNames } from "../components/CampaignTable";
import { GameMock, MOCK_PLACEMENTS } from "../components/GameMock";
import { StageBox } from "../components/Stage";
import { AreaChart, Bars, ErrorNote, Kpi, Loading, Meter, Modal, Pill, StatusPill } from "../components/ui";

const REPORTED = ["running", "paused", "done"];
/** A campaign that was shown at all has a report, a cancelled one included. */
const hasReport = (campaign: Campaign) => REPORTED.includes(campaign.status) || (campaign.status === "cancelled" && (campaign.impressions > 0 || campaign.spentCents > 0));
/** Under 1,000 impressions a price per 1,000 is noise. */
const MIN_FOR_CPM = 1000;
/** A row of a breakdown shows what was paid per 1,000 once it has this many impressions. */
const MIN_FOR_ROW_CPM = 100;
/**
 * What a row of a breakdown paid per 1,000: its spend over its counted impressions. The API's `cpmCents` for a row is
 * the price fixed at submit (averaged by budget when the row covers several prices), which is not what was paid when
 * part of the row delivered nothing or went past its budget.
 */
const paidPer1000 = (row: ReportSpendSplit): number => (row.impressions >= MIN_FOR_ROW_CPM && row.spentCents > 0 ? Math.round((row.spentCents * 1000) / row.impressions) : 0);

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

type Names = { placement: (id: string) => string; market: (code: string) => string };

function useNames(): Names {
  const catalogue = useCatalogue();
  return {
    placement: (id) => catalogue.data?.placements.find((placement) => placement.id === id)?.name ?? placementCopy(id).name,
    market: (code) => catalogue.data?.markets.find((market) => market.code === code)?.name ?? code.toUpperCase(),
  };
}

/** The campaign's budget by placement and country: the price fixed at submit, and what each part has delivered and cost. */
function CellsTable({ cells, delivered, names }: { cells: CampaignCell[]; delivered: boolean; names: Names }) {
  if (!cells.length) return null;
  return (
    <div className="tblwrap"><table className="stackrows">
      <thead>
        <tr>
          <th scope="col">Placement</th><th scope="col">Country</th><th scope="col" className="r">Price per 1,000</th><th scope="col" className="r">Budget share</th>
          {delivered ? <><th scope="col" className="r">Spent</th><th scope="col" className="r">Viewable impressions</th></> : <th scope="col" className="r">Est. viewable impressions</th>}
        </tr>
      </thead>
      <tbody>
        {cells.map((cell) => (
          <tr key={`${cell.placementId}:${cell.market}`}>
            <td className="nw"><b>{names.placement(cell.placementId)}</b></td>
            <td>{names.market(cell.market)}</td>
            <td className="r" data-label="Price per 1,000"><span>{usd(cell.cpmCents)}</span></td>
            <td className="r" data-label="Budget share"><span>{usd(cell.budgetCents)}</span></td>
            {delivered ? (
              <>
                <td className="r" data-label="Spent"><span>{usd(cell.spentCents)}</span></td>
                <td className="r" data-label="Viewable impressions"><span>{num(cell.impressions)}{cell.plannedImpressions ? <span className="muted"> of about {num(sig(cell.plannedImpressions))}</span> : null}</span></td>
              </>
            ) : <td className="r" data-label="Est. viewable impressions"><span>{cell.plannedImpressions ? `up to ${num(cell.plannedImpressions)}` : "0"}</span></td>}
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}

function SpendTable({ title, first, rows, name }: { title: string; first: string; rows: ReportSpendSplit[]; name: (key: string) => string }) {
  return (
    <div className="card flush">
      <div className="cardhead"><h3>{title}</h3></div>
      {rows.length ? (
        <div className="tblwrap"><table className="fit">
          <thead><tr><th scope="col">{first}</th><th scope="col" className="r">Viewable impressions</th><th scope="col" className="r">Spent</th><th scope="col" className="r">Paid per 1,000</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}><td><b>{name(row.key)}</b></td><td className="r">{num(row.impressions)}</td><td className="r">{usd(row.spentCents)}</td><td className="r">{paidPer1000(row) ? usd(paidPer1000(row)) : "–"}</td></tr>
            ))}
          </tbody>
        </table></div>
      ) : <p className="muted" style={{ padding: "0 18px 18px" }}>Nothing counted yet.</p>}
    </div>
  );
}

function ReportView({ detail, report }: { detail: CampaignDetail; report: Report }) {
  const names = useNames();
  const { campaign } = detail;
  const { totals } = report;
  const has = (id: string) => campaign.lines.some((line) => line.placementId === id);
  const clicky = has("result") || has("home") || totals.clicks > 0;
  const boards = totals.secondsInView > 0 || totals.shows > 0;
  const ended = campaign.status === "done" || campaign.status === "cancelled";
  const budget = report.budgetCents || campaign.budgetCents;
  const share = spendShare(report.spentCents, budget);
  const pace = PACE[ended ? "finished" : report.pace.state];
  const planned = report.plannedImpressions;
  const split = (rows: Report["byGame"], name: (key: string) => string) => rows.map((row) => ({ key: name(row.key), value: row.impressions }));

  return (
    <>
      <div className="card stack spend">
        <div className="row between">
          <h3>Budget</h3>
          <Pill tone={pace.tone}>{pace.label}</Pill>
        </div>
        <div className="row between spendline">
          <div><b className="num">{usd(report.spentCents)}</b> <span className="muted">spent of {usd(budget)}</span></div>
          <div className="num"><b>{usd(report.remainingCents)}</b> <span className="muted">{ended ? "went back to your balance" : "remaining"}</span></div>
        </div>
        <Meter share={share} tone={ended ? "good" : undefined} label={`${percent(share)} of the budget spent: ${usd(report.spentCents)} of ${usd(budget)}`} />
        <p className="small muted">
          {campaign.status === "paused" ? "Paused: nothing is showing and nothing is spent. " : ""}{pace.line}
          {!ended && report.pace.expectedByNow > 0 ? ` Counted so far: ${num(report.pace.delivered)}; an even spread would be at about ${num(sig(report.pace.expectedByNow))} by now.` : ""}
        </p>
        <hr className="rule" />
        <div className="grid g4">
          <Kpi label="Viewable impressions" value={num(totals.impressions)} hint={planned ? `of about ${num(sig(planned))} estimated` : "the only thing you are charged for"} />
          <Kpi label="Effective price per 1,000" value={totals.impressions >= MIN_FOR_CPM && report.effectiveCpmCents ? usd(report.effectiveCpmCents) : "–"} hint={totals.impressions >= MIN_FOR_CPM ? "spend divided by counted impressions" : `shown after ${num(MIN_FOR_CPM)} impressions`} />
          <Kpi label="People reached" value={num(totals.people)} hint="unique people who saw it" />
          {boards ? <Kpi label="Time on screen" value={hours(totals.secondsInView / 3600)} hint={`shown ${num(totals.shows)} times in view`} />
            : clicky ? <Kpi label="Taps" value={num(totals.clicks)} hint={campaign.card.code ? `${num(totals.codeCopies)} code copies` : "on the card"} /> : null}
        </div>
        {planned ? (
          <div>
            <div className="row between small"><span><b>Impressions against the estimate</b></span><span className="num">{num(totals.impressions)} of about {num(sig(planned))}</span></div>
            <div style={{ marginTop: 6 }}><Meter share={totals.impressions / planned} tone={totals.impressions >= planned ? "good" : undefined} label={`${percent(Math.min(1, totals.impressions / planned))} of the estimated impressions counted`} /></div>
          </div>
        ) : null}
        {boards && clicky ? <p className="small muted">Taps on the card: {num(totals.clicks)}{campaign.card.code ? `, code copies: ${num(totals.codeCopies)}` : ""}.</p> : null}
      </div>
      <div className="grid g2 top">
        <div className="stack" style={{ gap: 16 }}>
        <div className="card stack">
          <div className="row between"><h3>Viewable impressions by day</h3><span className="small muted">Day {report.daysElapsed} of {report.daysTotal}</span></div>
          {report.daily.length ? (
            <AreaChart
              rows={report.daily.map((day) => ({ date: day.day, value: day.impressions }))}
              label="Viewable impressions by day" unit="impressions"
              guide={planned && report.daysTotal ? { value: planned / report.daysTotal, label: "even daily pace for the estimate" } : undefined}
            />
          ) : <p className="muted">The first day of results appears here tomorrow.</p>}
        </div>
        <SpendTable title="By country" first="Country" rows={report.byMarket} name={names.market} />
        <SpendTable title="By placement" first="Placement" rows={report.byPlacement} name={names.placement} />
        </div>
        <Preview detail={detail} />
      </div>
      {detail.cells.length > 1 ? (
        <div className="card flush">
          <div className="cardhead"><h3>Placement by country</h3><p className="muted">The prices were fixed when the campaign was submitted. Each row is charged for its own counted impressions, up to its part of the budget.</p></div>
          <CellsTable cells={detail.cells} delivered names={names} />
        </div>
      ) : null}
      <div className="grid g2">
        <div className="card"><h3>By game</h3><Bars rows={split(report.byGame, (key) => labelFor(key, GAME_LABEL))} /></div>
        <div className="card"><h3>By device</h3><Bars rows={split(report.byDevice, (key) => labelFor(key, DEVICE_LABEL))} /></div>
      </div>
      <div className="card flush">
        <div className="cardhead"><h3>Day by day</h3></div>
        {report.daily.length ? (
          <div className="tblwrap"><table className="fit">
            <thead><tr><th scope="col">Day</th><th scope="col" className="r">Viewable impressions</th><th scope="col" className="r">Cost</th>{boards ? <><th scope="col" className="r">Times shown</th><th scope="col" className="r">Time on screen</th></> : null}{clicky ? <th scope="col" className="r">Taps</th> : null}</tr></thead>
            <tbody>
              {report.daily.map((day) => (
                <tr key={day.day}>
                  <td className="nw">{dayLabel(day.day)}</td><td className="r">{num(day.impressions)}</td><td className="r">{usd(day.spendCents)}</td>
                  {boards ? <><td className="r">{num(day.shows)}</td><td className="r">{hours(day.secondsInView / 3600)}</td></> : null}
                  {clicky ? <td className="r">{num(day.clicks)}</td> : null}
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <p className="muted" style={{ padding: "0 18px 18px" }}>No days yet.</p>}
        {report.daily.length ? <p className="small muted" style={{ padding: "10px 18px 16px" }}>Cost is each day&apos;s counted impressions at their prices per 1,000. The total charged never goes above the budget.</p> : null}
      </div>
    </>
  );
}

export function CampaignScreen({ campaignId }: { campaignId: string }) {
  const session = useAdsSession();
  const detailQuery = useCampaign(campaignId);
  const detail = detailQuery.data;
  const reported = !!detail && hasReport(detail.campaign);
  const reportQuery = useReport(campaignId, reported);
  const catalogue = useCatalogue();
  const names = useNames();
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
        queryClient.invalidateQueries({ queryKey: ["ads", "report", campaignId] }),
        queryClient.invalidateQueries({ queryKey: ["ads", "campaigns"] }),
        queryClient.invalidateQueries({ queryKey: ["ads", "billing"] }),
        session.refresh(),
      ]);
      toast(action === "pause" ? "Paused." : action === "resume" ? "Running again." : "Cancelled. The unspent budget is back in your balance.");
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
  const lineText = campaign.lines.map((line) => names.placement(line.placementId)).join(" + ");
  // keepId: carry on with this very campaign (a draft, or one sent back for a change: editing it makes it a draft again).
  const again = (keepId: boolean) => {
    setDraft(draftFromCampaign(campaign, creative, { id: keepId, dates: keepId }));
    router.push(href("/app/campaigns/new"));
  };
  const report = reportQuery.data;
  const manage = can.campaigns(role);
  const beforeStart = campaign.status === "review" || campaign.status === "scheduled";
  const live = campaign.status === "running" || campaign.status === "paused";
  const spentNow = report?.spentCents ?? campaign.spentCents;
  const unspentNow = Math.max(0, campaign.budgetCents - spentNow);

  // A cancelled campaign stopped where it was: it is not shown as approved, and it has no start or results day.
  const cancelled = campaign.status === "cancelled";
  const stages: [string, boolean, string][] = [
    ["Submitted", campaign.status !== "draft" && (!cancelled || !!campaign.submittedAt), campaign.status === "draft" || (cancelled && !campaign.submittedAt) ? "Not yet" : dayLabel(campaign.submittedAt ?? campaign.createdAt)],
    ["Creative review", !cancelled && !["draft", "review", "rejected"].includes(campaign.status), cancelled ? "Cancelled" : campaign.status === "review" ? "Within one working day" : campaign.status === "rejected" ? "Changes needed" : campaign.status === "draft" ? "After you submit" : "Approved"],
    ["First day", false, cancelled ? "–" : dayLabel(campaign.startsOn)],
    ["Last day", false, cancelled ? "–" : dayLabel(campaign.endsOn)],
    ["Unspent budget returned", false, cancelled || !campaign.endsOn ? "–" : dayLabel(addDays(campaign.endsOn, 1))],
  ];

  return (
    <>
      <header>
        <div>
          {crumbs}
          <h2>{campaign.name || "Untitled campaign"}</h2>
          <p><StatusPill status={campaign.status} /> &nbsp;{dayRangeYear(campaign.startsOn, campaign.endsOn)} · {marketNames(campaign.markets, catalogue.data)}{lineText ? ` · ${lineText}` : ""}</p>
        </div>
        <div className="row">
          {manage && campaign.status === "draft" ? <button type="button" className="btn primary" onClick={() => again(true)}>Continue the draft</button> : null}
          {manage && campaign.status === "running" ? <button type="button" className="btn" disabled={act.isPending} onClick={() => act.mutate("pause")}>Pause</button> : null}
          {manage && campaign.status === "paused" ? <button type="button" className="btn" disabled={act.isPending} onClick={() => act.mutate("resume")}>Resume</button> : null}
          {manage && (beforeStart || live) ? <button type="button" className="btn danger" disabled={act.isPending} onClick={() => setConfirmCancel(true)}>{live ? "Stop and cancel" : "Cancel campaign"}</button> : null}
          {manage && campaign.status === "rejected" ? <button type="button" className="btn primary" onClick={() => again(true)}>Fix and resubmit</button> : null}
          {manage && campaign.status !== "draft" && campaign.status !== "rejected" ? <button type="button" className="btn" onClick={() => again(false)}>Run it again</button> : null}
          {report?.daily.length ? <button type="button" className="btn" disabled={csv.isPending} onClick={() => csv.mutate()}>{csv.isPending ? "Preparing…" : "Download CSV"}</button> : null}
        </div>
      </header>

      {act.error ? <div className="note bad" role="alert">{errorText(act.error, "That did not work. Nothing was changed. Try again.")}</div> : null}
      {campaign.status === "rejected" ? (
        <div className="note bad">
          <b>Changes needed.</b> {campaign.reviewNote} The {usd(campaign.budgetCents)} held for it is back in your balance.{" "}
          {manage ? <button type="button" className="linkbtn dark" onClick={() => again(true)}>Fix and resubmit</button> : null}
        </div>
      ) : null}
      {cancelled ? (
        /not reviewed/i.test(campaign.reviewNote ?? "")
          ? <div className="note warn"><b>We did not review this campaign before its first day,</b> so it was cancelled and the whole budget went back to your balance. We are sorry. You can run it again with later dates.</div>
          : reported
            ? <div className="note">This campaign was stopped while it ran. It was charged for the impressions counted until then{campaign.spentCents ? <>, {usd(campaign.spentCents)}</> : null}; the rest of the budget went back to your balance.</div>
            : <div className="note">This campaign was cancelled before it started. The whole budget went back to your balance.</div>
      ) : null}
      {campaign.status === "draft" ? <div className="note">This is a draft. Nothing is held until you submit it.</div> : null}
      {campaign.status === "paused" ? <div className="note warn">Paused: the creative is not showing and nothing is spent. The last day does not move, so budget that cannot be used before it goes back to your balance. Resume to carry on.</div> : null}

      {reported ? (
        reportQuery.isPending ? <Loading label="Loading the report…" lines={4} />
          : reportQuery.isError || !report ? <><ErrorNote onRetry={() => void reportQuery.refetch()}>The report could not be loaded.</ErrorNote><Preview detail={detail} /></>
          : <ReportView detail={detail} report={report} />
      ) : (
        <>
          <div className="grid g2">
            <div className="card stack">
              <h3>Where it stands</h3>
              <ul className="list checks">
                {stages.map(([label, done, sub]) => (
                  <li key={label} style={{ alignItems: "center" }}><Pill tone={done ? "good" : "mute"} plain>{done ? "Done" : "Next"}</Pill><span className="grow">{label}</span><span className="small muted">{sub}</span></li>
                ))}
              </ul>
              <h3 style={{ marginTop: 8 }}>Budget and estimate</h3>
              <div className="grid g3">
                <Kpi small label="Budget" value={usd(campaign.budgetCents)} hint={campaign.status === "draft" ? "held when you submit" : cancelled || campaign.status === "rejected" ? "returned to your balance" : campaign.creditCents ? `${usd(campaign.creditCents)} of it from ad credit` : "held from your balance"} />
                {estimate.impressions ? <Kpi small label="Viewable impressions" value={rangeText(estimate.impressions)} hint="an estimate" /> : null}
                {estimate.people ? <Kpi small label="People reached" value={rangeText(estimate.people)} hint="an estimate" /> : null}
              </div>
              <p className="small muted">
                {campaign.blendedCpmCents ? <>Blended price: {usd(campaign.blendedCpmCents)} per 1,000 viewable impressions. </> : null}
                {estimate.limited && estimate.expectedSpendCents !== null && !cancelled && campaign.status !== "rejected" ? <>The audience in these countries and dates is expected to use about {usd(estimate.expectedSpendCents)} of the budget (an estimate). </> : null}
                You are charged only for impressions that were counted. Unspent budget goes back to your balance when the campaign ends.
              </p>
            </div>
            <Preview detail={detail} />
          </div>
          {detail.cells.length ? (
            <div className="card flush">
              <div className="cardhead"><h3>Where the budget goes</h3><p className="muted">Prices per 1,000 viewable impressions, fixed for this campaign when it was submitted.</p></div>
              <CellsTable cells={detail.cells} delivered={false} names={names} />
            </div>
          ) : null}
        </>
      )}

      {campaign.status === "done" && report && report.totals.impressions ? (
        <div className="card stack">
          <h3>What the campaign showed</h3>
          <p>
            {num(report.totals.people)} people in {marketNames(campaign.markets, catalogue.data)} saw your creative
            {report.totals.secondsInView ? <> for a total of {hours(report.totals.secondsInView / 3600)}</> : null}.
            It spent {usd(report.spentCents)} of its {usd(report.budgetCents || campaign.budgetCents)} budget on {num(report.totals.impressions)} viewable impressions
            {report.totals.impressions >= MIN_FOR_CPM && report.effectiveCpmCents ? <>, {usd(report.effectiveCpmCents)} per 1,000</> : null}.
            {report.remainingCents > 0 ? <> The unspent {usd(report.remainingCents)} went back to your balance.</> : null}
          </p>
          {manage ? <div><button type="button" className="btn primary" onClick={() => again(false)}>Run it again</button></div> : null}
        </div>
      ) : null}

      {confirmCancel ? (
        <Modal title={live ? "Stop and cancel this campaign?" : "Cancel this campaign?"} onClose={() => setConfirmCancel(false)}>
          {live ? (
            <>
              <p>The campaign stops now and cannot be started again.</p>
              <ul className="list">
                <li><span>You are charged for the impressions counted so far: <b>{usd(spentNow)}</b> of the {usd(campaign.budgetCents)} budget at this moment.</span></li>
                <li><span>The unspent budget, about <b>{usd(unspentNow)}</b>, goes back to your balance at once.</span></li>
                <li><span>The report stays here. To only stop it for a while, use Pause instead.</span></li>
              </ul>
            </>
          ) : (
            <p>Nothing has been shown yet, so nothing is charged: the whole {usd(campaign.budgetCents)} held for it goes back to your balance. This cannot be undone; you can run it again later.</p>
          )}
          <div className="row">
            <button type="button" className="btn primary" disabled={act.isPending} onClick={() => act.mutate("cancel")}>{act.isPending ? "Cancelling…" : live ? "Stop and cancel" : "Cancel the campaign"}</button>
            <button type="button" className="btn ghost" onClick={() => setConfirmCancel(false)}>Keep it</button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}

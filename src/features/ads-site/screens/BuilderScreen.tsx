"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText, isAdsError, isCampaignRuleError, shortCentsOf } from "../api/adsApi";
import type { Catalogue, CreativeDraft, Quote, QuoteDates, QuoteInput, QuoteProblem, Wallet } from "../api/adsTypes";
import { A, useAdsMemory, useHref, useToast, type Draft } from "../context";
import { useCatalogue, useCreatives } from "../hooks";
import {
  budgetPresets, budgetProblem, costOf, dateLimits, defaultFlight, earliestEnd, endFor, flightProblems, fromCpm, latestEnd, problemField,
  suggestedEnd, type ProblemField,
} from "../lib/budget";
import { GOALS, can, placementCopy } from "../lib/copy";
import { LAST_STEP, STEP, draftFromPlan, needsCard, newDraft } from "../lib/draft";
import { normaliseLink, parseDollars } from "../lib/inputs";
import { addDays, dayLabel, dayRangeYear, dayYearLabel, daysInclusive, isDay, money, num, percent, plural, rangeText, aboutUsd, usd } from "../lib/format";
import { BOARD_NAME_MAX, arrivingCents, owedCents, payFrom } from "../lib/wallet";
import { useAdsSession } from "../session";
import { ImagePicker, Swatches, withColor } from "../components/BrandFields";
import { PlacementArt } from "../components/PlacementArt";
import { StageBox } from "../components/Stage";
import { useTopUp } from "../components/TopUp";
import { ErrorNote, FieldNote, Loading, Pill } from "../components/ui";

const STEPS = ["Goal", "Placements", "Audience", "Budget", "Creative", "Review"];
const LENGTHS: [number, string][] = [[7, "1 week"], [14, "2 weeks"], [28, "4 weeks"], [56, "8 weeks"]];
/** How long typing may pause before the estimate is asked for again. */
const QUOTE_DELAY_MS = 350;

/** A value that follows `value` once it has stopped changing for `ms`. */
function useSettled(value: string, ms: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

function defaultName(draft: Draft, catalogue: Catalogue | null | undefined): string {
  const first = draft.lines[0];
  const placement = first ? catalogue?.placements.find((item) => item.id === first.placementId)?.name ?? placementCopy(first.placementId).name : "Campaign";
  const markets = draft.markets.slice(0, 2).map((code) => catalogue?.markets.find((market) => market.code === code)?.name ?? code.toUpperCase());
  return `${placement} · ${markets.join(" + ")}`;
}

/** "500" or "12.50": a budget as it is typed. */
const dollarsText = (cents: number) => (cents > 0 ? (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2)) : "");

type Names = { placement: (id: string) => string; market: (code: string) => string };

/** A quote problem in the site's own words. The API's sentence is used only for a code this site does not know. */
function problemText(problem: QuoteProblem, limits: QuoteDates, catalogue: Catalogue | null, names: Names): string {
  const pricing = catalogue?.pricing;
  switch (problem.code) {
    case "BUDGET_TOO_LOW": return pricing?.minBudgetCents ? `The minimum campaign budget is ${usd(pricing.minBudgetCents)}.` : "This budget is below the minimum.";
    case "BUDGET_TOO_HIGH": return pricing?.maxBudgetCents ? `The maximum budget online is ${usd(pricing.maxBudgetCents)}. For a larger budget, contact us.` : "This budget is above the online maximum.";
    case "START_TOO_SOON": return `The earliest first day is ${dayYearLabel(limits.minStart)}: our team reviews every creative before it runs.`;
    case "END_TOO_FAR": return `The latest possible last day is ${dayYearLabel(limits.maxEnd)}.`;
    case "TOO_SHORT": return `A campaign runs for at least ${limits.minDays} days.`;
    case "TOO_LONG": return `A campaign runs for at most ${limits.maxDays} days.`;
    case "NO_INVENTORY":
      if (problem.placementId && problem.market) return `${names.placement(problem.placementId)} has no audience in ${names.market(problem.market)} right now, so no budget can be spent there.`;
      if (problem.market) return `There is no audience for these placements in ${names.market(problem.market)} right now.`;
      if (problem.placementId) return `${names.placement(problem.placementId)} has no audience in the countries you chose right now.`;
      return "There is no audience for this choice of placements and countries right now.";
    default: return problem.message || "Something about this campaign needs changing before it can be submitted.";
  }
}

/** Per placement and country: the price, the part of the budget it gets, and the impressions that part is expected to buy. */
function BudgetBreakdown({ quote, catalogue, names }: { quote: Quote; catalogue: Catalogue | null; names: Names }) {
  const low = catalogue?.estimate.low ?? 0;
  const estimate = (planned: number) => (planned > 0 ? (low > 0 && low < 1 ? rangeText({ low: Math.floor(planned * low), high: planned }) : `up to ${num(planned)}`) : "0");
  return (
    <div className="tblwrap"><table className="stackrows">
      <thead><tr><th scope="col">Placement</th><th scope="col">Country</th><th scope="col" className="r">Price per 1,000</th><th scope="col" className="r">Budget share</th><th scope="col" className="r">Est. viewable impressions</th></tr></thead>
      <tbody>
        {quote.rows.map((row) => {
          const usable = costOf(row.plannedImpressions, row.cpmCents);
          const capped = row.plannedImpressions < row.boughtImpressions;
          return (
            <tr key={`${row.placementId}:${row.market}`}>
              <td className="nw"><b>{names.placement(row.placementId)}</b></td>
              <td>{names.market(row.market)}</td>
              <td className="r" data-label="Price per 1,000"><span>{usd(row.cpmCents)}</span></td>
              <td className="r" data-label="Budget share"><span>{money(row.budgetCents)}{quote.budgetCents ? <span className="muted pct"> · {percent(row.budgetCents / quote.budgetCents)}</span> : null}</span></td>
              <td className="r" data-label="Est. viewable impressions">
                <span>
                  {estimate(row.plannedImpressions)}
                  {capped ? <span className="small warnink cellnote">{row.plannedImpressions > 0 ? `audience limit: ${aboutUsd(usable)} of it can be used` : "no audience free in these dates"}</span> : null}
                </span>
              </td>
            </tr>
          );
        })}
        <tr className="total">
          <td colSpan={2}><b>Whole campaign</b></td>
          <td className="r" data-label="Price per 1,000"><span>{quote.blendedCpmCents ? <>{usd(quote.blendedCpmCents)} <span className="muted">blended</span></> : "–"}</span></td>
          <td className="r" data-label="Budget"><b>{money(quote.budgetCents)}</b></td>
          <td className="r" data-label="Est. viewable impressions"><b>{rangeText(quote.impressions)}</b></td>
        </tr>
      </tbody>
    </table></div>
  );
}

/** What there is to spend, in a sentence: the balance, a debt, and the pilot credit that is still on its way. */
function balanceText(wallet: Wallet, arriving: number): string {
  const balance = wallet.cashCents + wallet.creditCents;
  const pilot = `${usd(arriving)} pilot credit is added once your business is verified.`;
  const owed = owedCents(wallet);
  if (owed) {
    return `You owe ${usd(owed)} for a returned card payment${wallet.creditCents ? `, and have ${usd(wallet.creditCents)} of ad credit` : ""}.${arriving ? ` Your ${pilot}` : ""}`;
  }
  if (arriving && !balance) return `Your ${pilot}`;
  return `Your balance is ${usd(balance)}${wallet.creditCents ? `, ${usd(wallet.creditCents)} of it ad credit, which is used first` : ""}${arriving ? `, and your ${pilot}` : "."}`;
}

function EstimatePanel({ draft, quote, current, loading, blocked, wallet }: { draft: Draft; quote: Quote | undefined; current: boolean; loading: boolean; blocked: boolean; wallet: Wallet }) {
  if (!draft.lines.length) {
    return <div className="est"><h3>Forecast</h3><p>Select a placement to see the viewable impressions, reach and price per 1,000 your budget is expected to deliver.</p></div>;
  }
  const days = daysInclusive(draft.startsOn, draft.endsOn);
  const countries = draft.markets.length;
  // A campaign that cannot be submitted as it is has no estimate worth reading.
  const ready = !!quote && countries > 0 && days > 0 && draft.budgetCents > 0 && !blocked;
  const { credit, cash } = payFrom(wallet, draft.budgetCents);
  return (
    <div className="est" aria-live="polite" aria-busy={loading}>
      <div><h3>Forecast</h3><span className="eyebrow">
        Estimate{days ? ` · ${days} ${plural(days, "day", "days")}` : ""}{countries ? ` · ${countries} ${plural(countries, "country", "countries")}` : ""}
      </span></div>
      <div className={current ? undefined : "stale"}>
        <div className="big">{ready ? rangeText(quote.impressions) : "–"}</div>
        <div className="small muted">viewable impressions</div>
      </div>
      <dl className={current ? undefined : "stale"}>
        <dt>People reached</dt><dd>{ready ? rangeText(quote.people) : "–"}</dd>
        <dt>Blended price per 1,000</dt><dd>{ready && quote.blendedCpmCents ? usd(quote.blendedCpmCents) : "–"}</dd>
      </dl>
      <hr />
      <dl>
        <dt>Budget</dt><dd>{draft.budgetCents > 0 ? usd(draft.budgetCents) : "–"}</dd>
        {ready && current && quote.limited ? <><dt>Expected to be used</dt><dd>{aboutUsd(quote.expectedSpendCents)}</dd></> : null}
        {credit && draft.budgetCents > 0 ? <><dt>From ad credit</dt><dd>{usd(credit)}</dd><dt>From cash</dt><dd>{usd(cash)}</dd></> : null}
      </dl>
      <p className="fine">
        {blocked ? "Something on this step needs to be changed before the campaign can be submitted. "
          : !ready ? "Choose countries, dates and a budget to see the forecast. "
          : "An estimate from the last complete week of traffic, not a guarantee. "}
        You are charged only for impressions that were counted. Unspent budget is returned to your balance.
      </p>
    </div>
  );
}

export function BuilderScreen() {
  const session = useAdsSession();
  const account = session.account;
  const aid = account?.advertiser.id ?? null;
  const catalogueQuery = useCatalogue();
  const catalogue = catalogueQuery.data ?? null;
  const { brand, setBrand, draft, setDraft, plan } = useAdsMemory();
  const creatives = useCreatives(aid);
  const queryClient = useQueryClient();
  const router = useRouter();
  const href = useHref();
  const toast = useToast();
  const openTopUp = useTopUp();
  const fieldId = useId();
  const [notice, setNotice] = useState<string | null>(null);
  /** What is in the budget field while it is being typed; null when the field shows the draft's own amount. */
  const [budgetText, setBudgetText] = useState<string | null>(null);
  const [today] = useState(() => new Date());

  // A campaign started from this page: what was estimated on the public pages if anything, otherwise the advertiser's country; the brand typed on the home page.
  useEffect(() => {
    if (!draft && account && (catalogue || catalogueQuery.isError)) setDraft(plan ? draftFromPlan(plan, { account, catalogue, brand, today }) : newDraft({ account, catalogue, brand }));
  }, [draft, plan, account, catalogue, catalogueQuery.isError, brand, today, setDraft]);

  // Dates are filled in once the rules for them are known: the earliest start, two weeks long.
  useEffect(() => {
    if (!draft || (draft.startsOn && draft.endsOn) || !(catalogue || catalogueQuery.isError)) return;
    setDraft({ ...draft, ...defaultFlight(dateLimits(catalogue?.pricing, today)) });
  }, [draft, catalogue, catalogueQuery.isError, today, setDraft]);

  const liveKey = draft && draft.lines.length && draft.markets.length && isDay(draft.startsOn) && isDay(draft.endsOn) && draft.budgetCents > 0
    ? JSON.stringify({ lines: draft.lines.map((line) => ({ placementId: line.placementId })), markets: draft.markets, startsOn: draft.startsOn, endsOn: draft.endsOn, budgetCents: draft.budgetCents } satisfies QuoteInput)
    : "";
  const settledKey = useSettled(liveKey, QUOTE_DELAY_MS);
  const quoteInput = useMemo(() => (settledKey ? (JSON.parse(settledKey) as QuoteInput) : null), [settledKey]);
  const quote = useQuery({
    queryKey: ["ads", "quote", aid, settledKey],
    enabled: !!aid && !!quoteInput,
    queryFn: ({ signal }) => adsApi.quote(aid as string, quoteInput!, signal),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
  });
  /** The answer on screen is for exactly what the draft says now. */
  const quoteIsCurrent = !!quote.data && !quote.isPlaceholderData && !!liveKey && settledKey === liveKey;

  // A placement that is no longer on sale (a draft kept from an earlier visit) leaves the campaign.
  useEffect(() => {
    if (!draft || !catalogue) return;
    const onSale = draft.lines.filter((line) => catalogue.placements.some((placement) => placement.id === line.placementId));
    if (onSale.length !== draft.lines.length) setDraft({ ...draft, lines: onSale, step: Math.min(draft.step, STEP.placements) });
  }, [draft, catalogue, setDraft]);

  const submit = useMutation({
    mutationFn: async ({ mode }: { mode: "submit" | "save" }) => {
      if (!draft || !aid) throw new Error("No draft");
      const name = draft.name.trim() || defaultName(draft, catalogue);
      let working = draft;
      if (!working.creativeId) {
        const image = working.creative.imageUrl;
        const creative = await adsApi.createCreative(aid, {
          name,
          spec: { text: working.creative.text.trim(), line: working.creative.line.trim(), bg: working.creative.bg, fg: working.creative.fg },
          ...(image && image.startsWith("data:") ? { imageDataUrl: image } : {}),
        });
        working = { ...working, creativeId: creative.id, creative: { ...working.creative, imageUrl: creative.imageUrl ?? working.creative.imageUrl } };
        setDraft(working);
      }
      // The link goes out with its scheme, as the API requires.
      const card = { ...working.card, url: normaliseLink(working.card.url).url };
      const input = {
        name, goal: working.goal, lines: working.lines.map((line) => ({ placementId: line.placementId })), markets: working.markets,
        startsOn: working.startsOn, endsOn: working.endsOn, budgetCents: working.budgetCents, creativeId: working.creativeId, card,
      };
      const saved = working.campaignId ? await adsApi.updateCampaign(working.campaignId, input) : await adsApi.createCampaign(aid, input);
      working = { ...working, campaignId: saved.id || working.campaignId };
      setDraft(working);
      if (mode === "save") return { mode, id: working.campaignId };
      const sent = await adsApi.submitCampaign(working.campaignId as string, working.budgetCents);
      return { mode, id: sent.id || working.campaignId };
    },
    onSuccess: async (result) => {
      void queryClient.invalidateQueries({ queryKey: ["ads", "campaigns"] });
      void queryClient.invalidateQueries({ queryKey: ["ads", "creatives"] });
      if (result.mode === "save") return;
      if (draft) setBrand({ ...draft.creative, imageUrl: draft.creative.imageUrl?.startsWith("data:") ? draft.creative.imageUrl : null });
      setDraft(null);
      void queryClient.invalidateQueries({ queryKey: ["ads", "billing"] });
      void queryClient.invalidateQueries({ queryKey: ["ads", "campaign", result.id] });
      await session.refresh();
      toast("Campaign submitted. Our team reviews it within one working day.");
      router.push(href(`/app/campaigns/${result.id}`));
    },
    onError: (error) => {
      if (isAdsError(error, "ADVERTISER_NOT_VERIFIED")) {
        void session.refresh();
      } else if (isAdsError(error, "INSUFFICIENT_FUNDS")) {
        void session.refresh();
        openTopUp({ needCents: shortCentsOf(error) });
      } else if (isCampaignRuleError(error) || isAdsError(error, "PRICE_CHANGED")) {
        // The rules or the prices moved while the campaign was being built. Nothing was held: ask again and show where.
        void queryClient.invalidateQueries({ queryKey: ["ads", "quote"] });
        void queryClient.invalidateQueries({ queryKey: ["ads", "catalogue"] });
        const field = error.code ? problemField(error.code) : "other";
        if (draft && isAdsError(error, "PRICE_CHANGED")) setDraft({ ...draft, step: STEP.budget });
        else if (draft && field !== "other") setDraft({ ...draft, step: field === "budget" ? STEP.budget : STEP.where });
        setNotice(errorText(error, "The campaign could not be submitted as it is. Nothing was held."));
      }
    },
  });

  if (!account) return null;
  if (!can.campaigns(account.role)) {
    return (
      <>
        <header><div><div className="crumbs"><A to="/app/campaigns"><ArrowLeft size={14} aria-hidden="true" />All campaigns</A></div><h2>New campaign</h2></div></header>
        <div className="note warn">Your role does not allow building or submitting campaigns. Ask the account owner for the campaign manager role.</div>
      </>
    );
  }
  if (!draft) return <Loading label="Preparing the campaign builder…" />;

  const step = Math.min(Math.max(draft.step, 0), LAST_STEP);
  const patch = (changes: Partial<Draft>) => { setNotice(null); setDraft({ ...draft, ...changes }); };
  // Changing a library creative makes a new one; a picture that is not on this device cannot be sent again with it.
  const patchCreative = (creative: CreativeDraft) => patch({
    creative: draft.creativeId && creative.imageUrl && !creative.imageUrl.startsWith("data:") ? { ...creative, imageUrl: null } : creative,
    creativeId: null,
  });
  const has = (id: string) => draft.lines.find((line) => line.placementId === id);
  const placements = catalogue?.placements ?? [];
  const pricing = catalogue?.pricing ?? null;
  const names: Names = {
    placement: (id) => placements.find((placement) => placement.id === id)?.name ?? placementCopy(id).name,
    market: (code) => catalogue?.markets.find((market) => market.code === code)?.name ?? code.toUpperCase(),
  };

  // The API's own date limits once it has answered; the catalogue's rules until then.
  const limits = quote.data?.dates ?? dateLimits(pricing, today);
  const days = daysInclusive(draft.startsOn, draft.endsOn);
  const budgetUnreadable = budgetText !== null && budgetText.trim() !== "" && parseDollars(budgetText) === null;

  // What stands in the way: the API's problems for this exact draft, and the same checks made here while it answers.
  const local: QuoteProblem[] = [
    ...flightProblems(draft.startsOn, draft.endsOn, limits),
    ...(draft.budgetCents > 0 ? [budgetProblem(draft.budgetCents, pricing)] : []),
  ].filter((code): code is NonNullable<typeof code> => !!code).map((code) => ({ code, message: "", placementId: null, market: null }));
  const server = quoteIsCurrent ? quote.data?.problems ?? [] : [];
  const issues = [...server, ...local.filter((problem) => !server.some((item) => item.code === problem.code))];
  const at = (field: ProblemField) => issues.filter((problem) => problemField(problem.code) === field);
  const say = (problem: QuoteProblem) => problemText(problem, limits, catalogue, names);

  const okAt = (index: number): boolean => {
    if (index === STEP.placements) return draft.lines.length > 0;
    if (index === STEP.where) {
      if (!draft.markets.length || !isDay(draft.startsOn) || !isDay(draft.endsOn)) return false;
      if (at("start").length || at("end").length || at("inventory").length) return false;
      return draft.budgetCents <= 0 || quoteIsCurrent;
    }
    if (index === STEP.budget) return !budgetUnreadable && draft.budgetCents > 0 && quoteIsCurrent && issues.length === 0;
    if (index === STEP.creative) {
      if (!(draft.creative.text.trim() || draft.creative.imageUrl)) return false;
      return !needsCard(draft.lines) || (!!draft.card.headline.trim() && !normaliseLink(draft.card.url).error);
    }
    return true;
  };
  const goTo = (target: number) => {
    for (let index = 0; index < target; index++) if (!okAt(index)) { patch({ step: index }); return; }
    patch({ step: target });
    window.scrollTo(0, 0);
  };
  const cardNeeded = needsCard(draft.lines);
  const canNext = okAt(step);
  const quoteFailed = quote.isError && !quoteIsCurrent && !quote.isFetching;
  const waitingForQuote = !!liveKey && !quoteIsCurrent && !quoteFailed;
  const hint = step === STEP.placements ? "Choose at least one placement."
    : step === STEP.where ? (!draft.markets.length ? "Choose at least one country." : at("start").length || at("end").length ? "Change the dates marked above." : at("inventory").length ? "Change the countries marked above." : quoteFailed ? "The dates could not be checked." : "Checking the dates…")
    : step === STEP.budget ? (budgetUnreadable || draft.budgetCents <= 0 ? "Enter a budget." : issues.length ? "Change what is marked above." : quoteFailed ? "The estimate could not be worked out." : "Working out the estimate…")
    : step === STEP.creative ? (cardNeeded && normaliseLink(draft.card.url).error ? "Correct the card link." : `Add a brand name or an image${cardNeeded ? ", and a card headline." : "."}`)
    : "";

  const setStart = (value: string) => {
    if (!isDay(value)) return;
    // The campaign keeps its length when its first day moves.
    patch({ startsOn: value, endsOn: endFor(value, days || 14, limits) });
  };
  const setEnd = (value: string) => { if (isDay(value)) patch({ endsOn: value }); };
  const setBudget = (cents: number) => { setBudgetText(null); patch({ budgetCents: cents }); };

  /** One-tap ways out of a problem, next to the sentence that names it. */
  const fixes = (problem: QuoteProblem): React.ReactNode => {
    const start = isDay(draft.startsOn) ? draft.startsOn : limits.minStart;
    switch (problem.code) {
      case "BUDGET_TOO_LOW": return pricing?.minBudgetCents ? <button type="button" className="btn sm" onClick={() => setBudget(pricing.minBudgetCents)}>Set {usd(pricing.minBudgetCents)}</button> : null;
      case "BUDGET_TOO_HIGH": return pricing?.maxBudgetCents ? <button type="button" className="btn sm" onClick={() => setBudget(pricing.maxBudgetCents)}>Set {usd(pricing.maxBudgetCents)}</button> : null;
      case "START_TOO_SOON": return <button type="button" className="btn sm" onClick={() => setStart(limits.minStart)}>Start on {dayLabel(limits.minStart)}</button>;
      case "END_TOO_FAR": case "TOO_LONG": return <button type="button" className="btn sm" onClick={() => setEnd(latestEnd(start, limits))}>End on {dayLabel(latestEnd(start, limits))}</button>;
      case "TOO_SHORT": return <button type="button" className="btn sm" onClick={() => setEnd(earliestEnd(start, limits))}>End on {dayLabel(earliestEnd(start, limits))}</button>;
      case "NO_INVENTORY": return (
        <>
          {problem.market && draft.markets.length > 1 ? <button type="button" className="btn sm" onClick={() => patch({ markets: draft.markets.filter((code) => code !== problem.market) })}>Remove {names.market(problem.market)}</button> : null}
          {problem.placementId && draft.lines.length > 1 ? <button type="button" className="btn sm" onClick={() => patch({ lines: draft.lines.filter((line) => line.placementId !== problem.placementId) })}>Remove {names.placement(problem.placementId)}</button> : null}
        </>
      );
      default: return null;
    }
  };
  const problemList = (list: QuoteProblem[], id?: string) => list.length ? (
    <div className="problems" id={id} role="alert">
      {list.map((problem, index) => <div className="problem" key={`${problem.code}:${problem.placementId ?? ""}:${problem.market ?? ""}:${index}`}><span>{say(problem)}</span>{fixes(problem)}</div>)}
    </div>
  ) : null;

  // The business check comes first: until then everything can be built and saved, nothing can be sent.
  const waitingForCheck = account.advertiser.status === "pending";
  // The pilot credit arrives with the check, before anything can be submitted: the sums count it.
  const arriving = arrivingCents(account);
  const funds: Wallet = { ...account.wallet, creditCents: account.wallet.creditCents + arriving };
  let body: React.ReactNode = null;
  let extra: React.ReactNode = null;

  if (step === STEP.goal) {
    body = (
      <>
        <h3>Campaign goal</h3>
        <p className="muted">Used to suggest placements. You can change it at any time before you submit.</p>
        <div className="opts">
          {GOALS.map((goal) => (
            <button type="button" className="opt radio" key={goal.id} aria-pressed={draft.goal === goal.id} onClick={() => patch({ goal: goal.id })}>
              <span className="tick" /><span className="grow"><b>{goal.name}</b><span>{goal.line}</span></span>
              <span className="optside">{goal.metric}</span>
            </button>
          ))}
        </div>
      </>
    );
  }

  if (step === STEP.placements) {
    const order = [...placements].sort((a, b) => Number(placementCopy(b.id).goals.includes(draft.goal)) - Number(placementCopy(a.id).goals.includes(draft.goal)));
    body = (
      <>
        <h3>Choose placements</h3>
        <p className="muted">Select one or several. They share one budget, divided by audience size, each at its own price.</p>
        {catalogueQuery.isPending ? <Loading label="Loading placements…" /> : null}
        {catalogueQuery.isError && !catalogue ? <ErrorNote onRetry={() => void catalogueQuery.refetch()}>The placements could not be loaded.</ErrorNote> : null}
        <div className="opts">
          {order.map((placement) => {
            const copy = placementCopy(placement.id, placement.name);
            const line = has(placement.id);
            const price = fromCpm(placement);
            return (
              <div key={placement.id}>
                <button
                  type="button" className="opt" aria-pressed={!!line}
                  onClick={() => patch({ lines: line ? draft.lines.filter((item) => item.placementId !== placement.id) : [...draft.lines, { placementId: placement.id }] })}
                >
                  <span className="tick" />
                  <span className="thumb"><PlacementArt id={placement.id} /></span>
                  <span className="grow"><b>{placement.name} {copy.goals.includes(draft.goal) ? <Pill tone="info" plain>Fits your goal</Pill> : null}</b><span>{copy.line}</span></span>
                  <span className="optside">{price !== null ? <><b>From {usd(price)}</b>per 1,000</> : null}</span>
                </button>
                {line && placement.mode === "assist" ? <div className="note subcard">Our team produces this one. Submit as usual and we send a preview within one working day; nothing runs without your approval.</div> : null}
              </div>
            );
          })}
        </div>
        <p className="small muted">For a question pack, a sponsored cup or a kit, see <A to="/custom">partnerships</A>.</p>
      </>
    );
  }

  if (step === STEP.where) {
    const chosen = placements.filter((placement) => has(placement.id));
    const priceIn = (code: string): string => {
      const prices = chosen.map((placement) => placement.cpmCents[code]).filter((price) => price > 0);
      if (!prices.length) return "";
      const low = Math.min(...prices), high = Math.max(...prices);
      return low === high ? `${usd(low)} per 1,000` : `${usd(low)} to ${usd(high)} per 1,000`;
    };
    const startMax = addDays(limits.maxEnd, 1 - Math.max(1, limits.minDays));
    const lengths = LENGTHS.filter(([length]) => length >= limits.minDays && (!limits.maxDays || length <= limits.maxDays));
    const startId = `${fieldId}-start`, endId = `${fieldId}-end`;
    body = (
      <>
        <h3>Countries</h3>
        <div className="opts markets" role="group" aria-label="Countries">
          {[...(catalogue?.markets ?? [])].sort((x, y) => Number(x.code === "row") - Number(y.code === "row") || y.weekVisitors - x.weekVisitors).map((market) => (
            <button
              type="button" className="opt" key={market.code} aria-pressed={draft.markets.includes(market.code)}
              onClick={() => patch({ markets: draft.markets.includes(market.code) ? draft.markets.filter((code) => code !== market.code) : [...draft.markets, market.code] })}
            >
              <span className="tick" /><span className="grow"><b>{market.name}</b></span>
              <span className="vis">{num(market.weekVisitors)} weekly visitors</span><span className="cpm">{priceIn(market.code) || "–"}</span>
            </button>
          ))}
        </div>
        {problemList(at("inventory"))}
        <p className="small muted">Targeting is by country. We do not offer interest, age or retargeting segments.</p>
        <hr className="rule" />
        <h3>Dates</h3>
        <div className="row dates">
          <label className="f grow">First day
            <input
              className="in" type="date" required value={draft.startsOn} min={limits.minStart} max={startMax}
              aria-invalid={at("start").length > 0 || undefined} aria-describedby={`${startId}-note`} onChange={(event) => setStart(event.target.value)}
            />
          </label>
          <label className="f grow">Last day
            <input
              className="in" type="date" required value={draft.endsOn} min={isDay(draft.startsOn) ? earliestEnd(draft.startsOn, limits) : limits.minStart} max={isDay(draft.startsOn) ? latestEnd(draft.startsOn, limits) : limits.maxEnd}
              aria-invalid={at("end").length > 0 || undefined} aria-describedby={`${endId}-note`} onChange={(event) => setEnd(event.target.value)}
            />
          </label>
        </div>
        <div className="chips" role="group" aria-label="Length of the campaign">
          {lengths.map(([length, label]) => (
            <button type="button" className="chip" key={length} aria-pressed={days === length} disabled={!isDay(draft.startsOn)} onClick={() => patch({ endsOn: endFor(draft.startsOn, length, limits) })}><b>{label}</b></button>
          ))}
        </div>
        {problemList(at("start"), `${startId}-note`)}
        {problemList(at("end"), `${endId}-note`)}
        {days && !at("start").length && !at("end").length ? <p className="flight"><b>{days} {plural(days, "day", "days")}</b> · {dayRangeYear(draft.startsOn, draft.endsOn)}</p> : null}
        {quoteFailed && draft.markets.length ? <ErrorNote onRetry={() => void quote.refetch()}>{errorText(quote.error, "The dates could not be checked. Try again.")}</ErrorNote> : null}
        <p className="small muted">
          The earliest first day is {dayLabel(limits.minStart)}: our team reviews every creative first, within one working day. A campaign runs for {limits.minDays} to {limits.maxDays} days, and its budget is spread evenly over them.
        </p>
      </>
    );
  }

  if (step === STEP.budget) {
    const wallet = account.wallet;
    const data = quoteIsCurrent ? quote.data : undefined;
    const presets = budgetPresets(pricing);
    const shown = budgetText ?? dollarsText(draft.budgetCents);
    const budgetIssues = at("budget");
    const noteId = `${fieldId}-budget-note`;
    const { short } = payFrom(funds, draft.budgetCents);
    const owed = owedCents(wallet);
    const longer = data?.limited ? suggestedEnd(data, draft.startsOn, draft.endsOn, limits) : null;
    const useful = data?.limited && data.maxUsefulBudgetCents > 0 && data.maxUsefulBudgetCents < draft.budgetCents && (!pricing?.minBudgetCents || data.maxUsefulBudgetCents >= pricing.minBudgetCents)
      ? data.maxUsefulBudgetCents : 0;
    const more = (catalogue?.markets ?? []).filter((market) => !draft.markets.includes(market.code)).sort((a, b) => b.weekVisitors - a.weekVisitors).slice(0, 3);
    body = (
      <>
        <h3>Budget</h3>
        <p className="muted">The most the campaign can cost. It is held when you submit and spent only as viewable impressions are counted. Any remainder is returned to your balance.</p>
        <div className="fgroup budgetfield">
          <label htmlFor={`${fieldId}-budget`}>Campaign budget, in US dollars</label>
          <span className="money lg">
            <span aria-hidden="true">$</span>
            <input
              id={`${fieldId}-budget`} className="in" inputMode="decimal" autoComplete="off" placeholder="0" value={shown}
              aria-invalid={budgetUnreadable || budgetIssues.length > 0 || undefined} aria-describedby={noteId}
              onChange={(event) => {
                const value = event.target.value;
                setBudgetText(value);
                const cents = value.trim() === "" ? 0 : parseDollars(value);
                if (cents !== null && cents !== draft.budgetCents) patch({ budgetCents: cents });
              }}
              onBlur={() => { if (!budgetUnreadable && budgetText !== null && budgetText.trim() !== "") setBudgetText(null); }}
            />
          </span>
        </div>
        <div className="chips" role="group" aria-label="Budget presets">
          {presets.map((preset) => (
            <button type="button" className="chip" key={preset} aria-pressed={draft.budgetCents === preset && !budgetUnreadable} onClick={() => setBudget(preset)}><b>{usd(preset)}</b></button>
          ))}
        </div>
        <div id={noteId}>
          {budgetUnreadable ? <FieldNote>Type the budget as dollars, like 500 or 500.00, without a thousands separator.</FieldNote>
            : budgetIssues.length ? problemList(budgetIssues)
            : pricing?.minBudgetCents && pricing.maxBudgetCents ? <FieldNote tone="mute">From {usd(pricing.minBudgetCents)} to {usd(pricing.maxBudgetCents)}. {days ? `Spread evenly over ${days} ${plural(days, "day", "days")}: about ${usd(Math.round(draft.budgetCents / days))} a day.` : ""}</FieldNote>
            : null}
        </div>
        {problemList(issues.filter((problem) => problemField(problem.code) !== "budget"))}
        {quoteFailed ? <ErrorNote onRetry={() => void quote.refetch()}>{errorText(quote.error, "The estimate could not be worked out. Try again.")}</ErrorNote> : null}
        {data?.limited && !issues.length ? (
          <div className="note limited" role="status">
            <p>
              <b>This budget exceeds the available audience.</b>{" "}
              {data.expectedSpendCents > 0
                ? <>In these countries and dates the audience can use <b>{aboutUsd(data.expectedSpendCents)}</b> of your {usd(data.budgetCents)} (an estimate). You are not charged for the rest: {aboutUsd(data.budgetCents - data.expectedSpendCents)} is returned to your balance when the campaign ends.</>
                : <>In these countries and dates almost no audience is available (an estimate). You are not charged for what is not shown: the budget is returned to your balance when the campaign ends.</>}
            </p>
            {useful || longer || more.length ? (
              <div className="row fixes">
                <span className="small muted">Suggested changes:</span>
                {useful ? <button type="button" className="btn sm" onClick={() => setBudget(useful)}>Set the budget to {usd(useful)}</button> : null}
                {longer ? <button type="button" className="btn sm" onClick={() => patch({ endsOn: longer })}>Run until {dayLabel(longer)}</button> : null}
                {more.map((market) => <button type="button" className="btn sm" key={market.code} onClick={() => patch({ markets: [...draft.markets, market.code] })}>Add {market.name}</button>)}
              </div>
            ) : null}
          </div>
        ) : null}
        {draft.budgetCents > 0 && !budgetIssues.length ? (
          <p className="small muted">
            {balanceText(wallet, arriving)}
            {short ? ` This budget needs ${usd(short)} more${owed ? `, including the ${usd(owed)} owed` : ""}; you can add funds ${waitingForCheck ? "under Billing" : "at the last step"}.`
              : arriving && wallet.cashCents + wallet.creditCents > 0 ? " Together they cover this budget." : " It covers this budget."}
          </p>
        ) : null}
      </>
    );
    extra = data && data.rows.length ? (
      <div className="card flush bextra">
        <div className="cardhead"><h3>Budget allocation</h3><p className="muted">Divided by audience size. Impressions are estimates; prices are what you are charged.</p></div>
        <BudgetBreakdown quote={data} catalogue={catalogue} names={names} />
      </div>
    ) : waitingForQuote && draft.budgetCents > 0 && !budgetUnreadable ? <div className="bextra"><Loading label="Working out the estimate…" lines={3} /></div> : null;
  }

  if (step === STEP.creative) {
    const creative = draft.creative;
    const library = (creatives.data ?? []).filter((item) => item.status !== "rejected");
    const cardLink = normaliseLink(draft.card.url);
    const booked = draft.lines.map((line) => line.placementId);
    const isCard = (id: string) => needsCard([{ placementId: id }]);
    body = (
      <>
        <h3>{cardNeeded && booked.every(isCard) ? "Logo and colours" : "Stadium creative"}</h3>
        <div className="grid g2 top">
          <div className="stack">
            {library.length ? (
              <label className="f">Use a creative from your library (optional)
                <select
                  className="in" value={draft.creativeId ?? ""}
                  onChange={(event) => {
                    const picked = library.find((item) => item.id === event.target.value);
                    if (picked) patch({ creative: { ...picked.spec, imageUrl: picked.imageUrl }, creativeId: picked.id });
                    else patch({ creativeId: null });
                  }}
                >
                  <option value="">A new creative</option>
                  {library.map((item) => <option key={item.id} value={item.id}>{item.name}{item.status === "approved" ? " (approved)" : ""}</option>)}
                </select>
              </label>
            ) : null}
            <label className="f">Brand name on the board
              <input className="in" maxLength={BOARD_NAME_MAX} value={creative.text} onChange={(event) => patchCreative({ ...creative, text: event.target.value })} />
            </label>
            <label className="f">Second panel, alternating (optional)
              <input className="in" maxLength={26} value={creative.line} onChange={(event) => patchCreative({ ...creative, line: event.target.value })} />
            </label>
            <div><span className="flabel">Board colour</span><div style={{ marginTop: 6 }}><Swatches light value={creative.bg} onPick={(bg) => patchCreative(withColor(creative, bg))} /></div></div>
            <ImagePicker creative={creative} onChange={patchCreative} addLabel="Upload a finished board or logo" changeLabel="Change the image" />
            <p className="small muted">Recommended size 1392 × 240 px, PNG, JPG or WebP, up to 2 MB. Use large lettering: on a phone the board is about 40 pixels tall. No club crests, player photos or league marks unless you hold the licence.</p>
          </div>
          <div className="stack">
            <StageBox compact placements={cardNeeded ? booked.filter((id) => !isCard(id)) : booked} creative={creative} card={draft.card} brand={account.advertiser.name} />
          </div>
        </div>
        {cardNeeded ? (
          <>
            <hr className="rule" />
            <h3>Sponsored card</h3>
            <div className="grid g2 top">
              <div className="stack">
              <label className="f">Card headline (up to 40 letters)
                <input className="in" maxLength={40} value={draft.card.headline} onChange={(event) => patch({ card: { ...draft.card, headline: event.target.value } })} />
              </label>
              <label className="f">Supporting line (up to 70 letters)
                <input className="in" maxLength={70} value={draft.card.line} onChange={(event) => patch({ card: { ...draft.card, line: event.target.value } })} />
              </label>
              <div className="row">
                <label className="f grow">Offer code (optional)
                  <input className="in" maxLength={14} value={draft.card.code} onChange={(event) => patch({ card: { ...draft.card, code: event.target.value } })} />
                </label>
                <label className="f grow">Link
                  <input
                    className="in" maxLength={300} inputMode="url" placeholder="yourbrand.com/offer" value={draft.card.url} aria-invalid={!!cardLink.error || undefined}
                    onChange={(event) => patch({ card: { ...draft.card, url: event.target.value } })}
                    onBlur={() => { if (!cardLink.error && cardLink.url && cardLink.url !== draft.card.url) patch({ card: { ...draft.card, url: cardLink.url } }); }}
                  />
                  {cardLink.error ? <span className="small" role="alert" style={{ color: "var(--bad)", fontWeight: 500 }}>{cardLink.error}</span>
                    : cardLink.url && cardLink.url !== draft.card.url.trim() ? <span className="small" style={{ fontWeight: 500 }}>Opens {cardLink.url}</span> : null}
                </label>
              </div>
              </div>
              <div className="stack">
                <StageBox compact placements={booked.filter(isCard)} creative={creative} card={draft.card} brand={account.advertiser.name} />
              </div>
            </div>
          </>
        ) : null}
      </>
    );
  }

  if (step === STEP.review) {
    const data = quoteIsCurrent ? quote.data : undefined;
    const budget = draft.budgetCents;
    const { credit, cash, short } = payFrom(funds, budget);
    const handled = isAdsError(submit.error, "INSUFFICIENT_FUNDS") || isCampaignRuleError(submit.error) || isAdsError(submit.error, "PRICE_CHANGED");
    const submitError = submit.error && !handled ? errorText(submit.error, "The campaign could not be submitted. Nothing was held. Try again.") : null;
    const busy = submit.isPending;
    const sound = !!data && issues.length === 0;
    const ready = draft.agree && sound && !busy;
    const saveDraft = () => sound && submit.mutate({ mode: "save" }, {
      onSuccess: () => toast(waitingForCheck ? "Draft saved. You can submit it from Campaigns once your business is verified." : "Draft saved under Campaigns."),
    });
    body = (
      <>
        <h3>Review and submit</h3>
        <label className="f">Campaign name
          <input className="in" maxLength={80} placeholder={defaultName(draft, catalogue)} value={draft.name} onChange={(event) => patch({ name: event.target.value })} />
        </label>
        <dl className="facts2">
          <div><dt>Placements</dt><dd>{draft.lines.map((line) => <span key={line.placementId}>{names.placement(line.placementId)}</span>)}</dd></div>
          <div><dt>Countries</dt><dd>{draft.markets.map((code) => <span key={code}>{names.market(code)}</span>)}</dd></div>
          <div><dt>Dates</dt><dd><span>{dayRangeYear(draft.startsOn, draft.endsOn)}</span><span>{days} {plural(days, "day", "days")}</span></dd></div>
          <div><dt>Budget</dt><dd>{usd(budget)}</dd></div>
        </dl>
        {quoteFailed ? <ErrorNote onRetry={() => void quote.refetch()}>{errorText(quote.error, "The estimate could not be worked out. Try again.")}</ErrorNote> : null}
        {!data && !quoteFailed ? <Loading label="Working out the estimate…" lines={3} /> : null}
        {problemList(issues)}
        {data ? (
          <>
            <div className="plaintbl"><BudgetBreakdown quote={data} catalogue={catalogue} names={names} /></div>
            <p className="small muted">Estimates for the whole campaign: {rangeText(data.impressions)} viewable impressions, {rangeText(data.people)} people reached.</p>
            {data.limited && !issues.length ? (
              <div className="note limited">
                <b>The audience can use {aboutUsd(data.expectedSpendCents)} of this budget</b> (an estimate). The rest is not charged and is returned to your balance when the campaign ends.{" "}
                <button type="button" className="linkbtn dark" onClick={() => goTo(STEP.budget)}>Change the budget</button>
              </div>
            ) : null}
          </>
        ) : null}
        <div className="note">
          <b>How you are charged</b>
          <ul className="list" style={{ marginTop: 8 }}>
            <li><span><b>{usd(budget)} is held when you submit</b>{credit ? <>: {usd(credit)} from ad credit{cash ? <> and {usd(cash)} from cash</> : null}</> : null}. It is returned in full if the campaign is not approved, or if you cancel before the first day.</span></li>
            <li><span><b>You are charged only for counted impressions</b>, each at the price per 1,000 listed for its placement and country above. Those prices are fixed for this campaign when you submit.</span></li>
            <li><span><b>Unspent budget is returned</b> to your balance when the campaign ends{isDay(draft.endsOn) ? <>, the day after {dayLabel(draft.endsOn)}</> : null}, or immediately if you stop it early.</span></li>
          </ul>
        </div>
        <label className="check">
          <input type="checkbox" checked={draft.agree} onChange={(event) => patch({ agree: event.target.checked })} />
          <span>The creative follows the <A to="/how-we-count">advertising rules</A>: no betting, alcohol, tobacco, crypto or political messages, and we hold the rights to everything shown.</span>
        </label>
        {waitingForCheck ? (
          <div className="note warn">
            <b>Your business is being verified.</b> We verify every new company, usually the same working day, and email you when it is done.
            Save this campaign as a draft now and submit it from Campaigns once verification is complete.
          </div>
        ) : null}
        {notice ? <div className="note warn" role="alert">{notice}</div> : null}
        {submitError ? <div className="note bad" role="alert">{submitError}</div> : null}
        {isAdsError(submit.error, "INSUFFICIENT_FUNDS") ? <div className="note warn" role="alert">Your balance does not cover this budget yet. The draft is saved: add funds, then submit.</div> : null}
        <div className="row">
          {waitingForCheck ? (
            <>
              <button type="button" className="btn primary lg" disabled={!sound || busy} onClick={saveDraft}>{busy ? "Saving the draft…" : "Save the draft"}</button>
              <button type="button" className="btn lg" disabled aria-describedby="submit-blocked">Submit for review</button>
              <span className="small muted grow" id="submit-blocked">Available once your business is verified, usually the same working day.</span>
            </>
          ) : short && can.billing(account.role) ? (
            <>
              <button
                type="button" className="btn primary lg" disabled={!ready}
                onClick={() => submit.mutate({ mode: "save" }, { onSuccess: () => openTopUp({ needCents: short }) })}
              >
                {busy ? "Saving the draft…" : `Save the draft and add ${usd(short)}`}
              </button>
              <span className="small muted grow">The draft is saved first. Once the funds are in your balance, come back and submit.</span>
            </>
          ) : (
            <>
              <button type="button" className="btn primary lg" disabled={!ready} onClick={() => submit.mutate({ mode: "submit" })}>
                {busy ? "Submitting…" : `Hold ${usd(budget)} and submit for review`}
              </button>
              <button type="button" className="btn lg" disabled={!sound || busy} onClick={saveDraft}>Save as a draft</button>
            </>
          )}
        </div>
        {short && !can.billing(account.role) ? <p className="small muted">Your balance is {usd(short)} short of this budget. Ask the account owner or the billing contact to add funds.</p> : null}
      </>
    );
  }

  return (
    <>
      <header>
        <div><div className="crumbs"><A to="/app/campaigns"><ArrowLeft size={14} aria-hidden="true" />All campaigns</A></div><h2>New campaign</h2></div>
        <button type="button" className="btn ghost" onClick={() => { setDraft(null); router.push(href("/app/campaigns")); }}>Discard draft</button>
      </header>
      <ol className="steps">
        {STEPS.map((label, index) => (
          <li key={label}>
            <button type="button" aria-current={index === step ? "step" : undefined} className={index < step && okAt(index) ? "done" : ""} onClick={() => goTo(index)}>{label}</button>
          </li>
        ))}
      </ol>
      {notice && step !== STEP.review ? <div className="note warn" role="alert">{notice}</div> : null}
      <div className="build">
        <div className="card stack bbody">{body}</div>
        <aside className="rail" aria-label="Forecast">
          <EstimatePanel draft={draft} quote={quote.data} current={quoteIsCurrent} loading={quote.isFetching || waitingForQuote} blocked={issues.length > 0} wallet={funds} />
        </aside>
        {extra}
        <div className="row between bnav">
          {step ? <button type="button" className="btn" onClick={() => goTo(step - 1)}>Back</button> : <span />}
          {step < LAST_STEP ? (
            <div className="row">
              {canNext ? null : <span className="small muted" role="status">{hint}</span>}
              <button type="button" className="btn primary" disabled={!canNext} onClick={() => goTo(step + 1)}>Continue</button>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}

"use client";

import { useId, useState } from "react";
import type { Catalogue } from "../api/adsTypes";
import { A, useAdsMemory } from "../context";
import { budgetEstimate, budgetPresets, budgetProblem } from "../lib/budget";
import { num, plural, sig, usd } from "../lib/format";
import { parseDollars } from "../lib/inputs";
import { PLAN_SIGNUP } from "../lib/copy";
import { FieldNote } from "./ui";

/**
 * "What does a budget buy?" for one country on the stadium boards, worked out in the page from the public catalogue:
 * the budget divided by that country's price per 1,000. An estimate, and it says so; a real campaign is quoted by the API.
 */
export function BudgetCalculator({ catalogue, market: preferred, signedIn }: { catalogue: Catalogue; market?: string | null; signedIn?: boolean }) {
  const boards = catalogue.placements.find((placement) => placement.kind === "board") ?? catalogue.placements[0] ?? null;
  // Named countries by audience, biggest first; "every other country" closes the list.
  const markets = catalogue.markets.filter((market) => (boards?.cpmCents[market.code] ?? 0) > 0)
    .sort((a, b) => Number(a.code === "row") - Number(b.code === "row") || b.weekVisitors - a.weekVisitors);
  const presets = budgetPresets(catalogue.pricing);
  const start = presets.includes(50_000) ? 50_000 : presets[Math.min(2, presets.length - 1)] ?? 50_000;
  const [typed, setTyped] = useState(String(start / 100));
  const [code, setCode] = useState<string>(() => (preferred && markets.some((market) => market.code === preferred) ? preferred : markets[0]?.code ?? ""));
  const noteId = useId();
  const { rememberPlan } = useAdsMemory();
  if (!boards || !markets.length) return null;

  const market = markets.find((item) => item.code === code) ?? markets[0];
  const budgetCents = parseDollars(typed);
  const rule = budgetCents === null ? null : budgetProblem(budgetCents, catalogue.pricing);
  const estimate = budgetCents !== null && !rule ? budgetEstimate(boards, market.code, budgetCents, catalogue.estimate.inViewRate) : null;
  const { maxDays } = catalogue.pricing;
  const tooMuch = !!estimate && estimate.days !== null && maxDays > 0 && estimate.days > maxDays;
  const name = boards.name.toLowerCase();

  return (
    <div className="calc">
      <div className="ask">
        <div className="fgroup">
          <label htmlFor={`${noteId}-budget`}>Budget, in US dollars</label>
          <span className="money lg">
            <span aria-hidden="true">$</span>
            <input
              id={`${noteId}-budget`} className="in" inputMode="decimal" autoComplete="off" value={typed} aria-invalid={budgetCents === null || !!rule || undefined} aria-describedby={noteId}
              onChange={(event) => setTyped(event.target.value)}
            />
          </span>
        </div>
        <div className="chips" role="group" aria-label="Budget presets">
          {presets.map((preset) => (
            <button type="button" className="chip" key={preset} aria-pressed={budgetCents === preset} onClick={() => setTyped(String(preset / 100))}><b>{usd(preset)}</b></button>
          ))}
        </div>
        <label className="f">Country
          <select className="in" value={market.code} onChange={(event) => setCode(event.target.value)}>
            {markets.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
        </label>
        <div id={noteId}>
          {budgetCents === null ? <FieldNote>Type the budget as dollars, like 500 or 500.00, without a thousands separator.</FieldNote>
            : rule === "BUDGET_TOO_LOW" ? <FieldNote>Campaign budgets start at {usd(catalogue.pricing.minBudgetCents)}.</FieldNote>
            : rule === "BUDGET_TOO_HIGH" ? <FieldNote>Online budgets go up to {usd(catalogue.pricing.maxBudgetCents)}. For a larger budget, contact us.</FieldNote>
            : <FieldNote tone="mute">Budgets from {usd(catalogue.pricing.minBudgetCents)} to {usd(catalogue.pricing.maxBudgetCents)}. Based on the public price list.</FieldNote>}
        </div>
        {budgetCents === null || rule ? <button type="button" className="btn primary lg" disabled aria-describedby={noteId}>Plan this campaign</button> : (
          <A
            className="btn primary lg" to={signedIn ? "/app/campaigns/new" : PLAN_SIGNUP}
            onClick={() => rememberPlan({ placementId: boards.id, market: market.code, budgetCents, days: estimate?.days ?? null })}
          >Plan this campaign</A>
        )}
      </div>
      <div className="answer" aria-live="polite">
        <span className="eyebrow">Estimate · {boards.name} · {market.name}</span>
        <div>
          <div className="big">{estimate ? <><small>about </small>{num(sig(estimate.impressions))}</> : "–"}</div>
          <div className="unit">viewable impressions</div>
        </div>
        <dl>
          <dt>Price per 1,000 in {market.name}</dt><dd>{usd(boards.cpmCents[market.code])}</dd>
          <dt>Available on the {name}, last week</dt><dd>{estimate?.weekly ? `about ${num(sig(estimate.weekly))}` : "–"}</dd>
          <dt>Time needed to deliver it</dt><dd>{estimate?.days ? `about ${num(estimate.days)} ${plural(estimate.days, "day", "days")}` : "–"}</dd>
        </dl>
        <p className="fine">
          {tooMuch
            ? <>This is more than {market.name} alone can deliver in {maxDays} days, the longest a campaign runs. Add countries or placements, or set a smaller budget. </>
            : null}
          Estimated from last week&apos;s traffic, assuming no other campaign shares the {name}. The campaign builder forecasts your exact countries and dates.
        </p>
      </div>
    </div>
  );
}

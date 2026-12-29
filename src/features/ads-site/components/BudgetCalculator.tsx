"use client";

import { useId, useState } from "react";
import type { Catalogue } from "../api/adsTypes";
import { budgetEstimate, budgetPresets, budgetProblem } from "../lib/budget";
import { num, plural, sig, usd } from "../lib/format";
import { parseDollars } from "../lib/inputs";
import { FieldNote } from "./ui";

/**
 * "What does a budget buy?" for one country on the stadium boards, worked out in the page from the public catalogue:
 * the budget divided by that country's price per 1,000. An estimate, and it says so; a real campaign is quoted by the API.
 */
export function BudgetCalculator({ catalogue, market: preferred }: { catalogue: Catalogue; market?: string | null }) {
  const boards = catalogue.placements.find((placement) => placement.kind === "board") ?? catalogue.placements[0] ?? null;
  // Named countries by audience, biggest first; "every other country" closes the list.
  const markets = catalogue.markets.filter((market) => (boards?.cpmCents[market.code] ?? 0) > 0)
    .sort((a, b) => Number(a.code === "row") - Number(b.code === "row") || b.weekVisitors - a.weekVisitors);
  const presets = budgetPresets(catalogue.pricing);
  const start = presets.includes(50_000) ? 50_000 : presets[Math.min(2, presets.length - 1)] ?? 50_000;
  const [typed, setTyped] = useState(String(start / 100));
  const [code, setCode] = useState<string>(() => (preferred && markets.some((market) => market.code === preferred) ? preferred : markets[0]?.code ?? ""));
  const noteId = useId();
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
      <div className="card stack">
        <h3>What a budget buys</h3>
        <div className="fgroup">
          <label htmlFor={`${noteId}-budget`}>Budget, in US dollars</label>
          <span className="money">
            <span aria-hidden="true">$</span>
            <input
              id={`${noteId}-budget`} className="in" inputMode="decimal" autoComplete="off" value={typed} aria-invalid={budgetCents === null || !!rule || undefined} aria-describedby={noteId}
              onChange={(event) => setTyped(event.target.value)}
            />
          </span>
        </div>
        <div className="chips tight" role="group" aria-label="Budget presets">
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
            : rule === "BUDGET_TOO_HIGH" ? <FieldNote>Online budgets go up to {usd(catalogue.pricing.maxBudgetCents)}. For more, talk to us about a custom deal.</FieldNote>
            : <FieldNote tone="mute">Worked out from the public price list. Nothing is sent anywhere.</FieldNote>}
        </div>
      </div>
      <div className="est" aria-live="polite">
        <span className="eyebrow">Estimate · {boards.name} · {market.name}</span>
        <div>
          <div className="big">{estimate ? `about ${num(sig(estimate.impressions))}` : "–"}</div>
          <div className="small" style={{ color: "#c9d2ee" }}>viewable impressions</div>
        </div>
        <dl>
          <dt>Price per 1,000 in {market.name}</dt><dd>{usd(boards.cpmCents[market.code])}</dd>
          <dt>The {name} there, last week</dt><dd>{estimate?.weekly ? `about ${num(sig(estimate.weekly))}` : "–"}</dd>
          <dt>Time this budget needs</dt><dd>{estimate?.days ? `about ${num(estimate.days)} ${plural(estimate.days, "day", "days")}` : "–"}</dd>
        </dl>
        <hr />
        <p className="fine">
          {tooMuch
            ? <>That is more than {market.name} alone can show in {maxDays} days, the longest a campaign runs. Add countries or placements, or set a smaller budget: whatever is not spent goes back to your balance. </>
            : null}
          An estimate from last week&apos;s traffic, as if the campaign had the {name} to itself. The campaign builder gives the estimate for your exact countries and dates. You pay only for impressions that were counted.
        </p>
      </div>
    </div>
  );
}

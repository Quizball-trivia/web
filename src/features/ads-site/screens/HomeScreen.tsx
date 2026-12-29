"use client";

import { ArrowRight } from "lucide-react";
import { useEffect } from "react";
import type { Catalogue, Traffic } from "../api/adsTypes";
import { A, useAdsMemory, type InviteMemo } from "../context";
import { useCatalogue } from "../hooks";
import { impressionsFor, lowestCpm } from "../lib/budget";
import { compactMillions, dayYearLabel, num, sig, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { ImagePicker, Swatches, withColor } from "../components/BrandFields";
import { BudgetCalculator } from "../components/BudgetCalculator";
import { OfferGrid, allOffers } from "../components/Placements";
import { PublicShell } from "../components/Shell";
import { StageBox } from "../components/Stage";
import { AreaChart, Kpi, Meter, NumbersUnavailable, Pill, Share } from "../components/ui";

type Props = {
  catalogue: Catalogue | null;
  /** Set on /for/<slug>: the page is addressed to one company. */
  invite?: InviteMemo | null;
  /** The invite link could not be read: "unknown" (wrong or old link) or "unavailable" (API down). */
  inviteProblem?: "unknown" | "unavailable" | null;
};

const SAFETY = [
  ["A person checks every creative", "Within one working day, with a reason if the answer is no. A refusal returns the whole budget."],
  ["Categories we refuse", "No betting, alcohol, tobacco, vaping, crypto or political advertising beside your brand."],
  ["Nothing interrupts the game", "No pop-ups and no video breaks. Your brand is part of the stadium people came to play in."],
  ["No personal profiles", "Targeting is by country and dates. No interests, no retargeting, no profiles of the people who play."],
];

/** An example campaign, so a visitor can see the report before running one. Every figure adds up; the page says it is an example. */
const EXAMPLE = {
  daily: [1310, 1390, 1280, 1420, 1510, 1580, 1490, 1350, 1410, 1380, 1460, 1540, 1530, 1450],
  countries: [
    { name: "Türkiye", impressions: 9_400, spentCents: 22_560 },
    { name: "Brazil", impressions: 6_500, spentCents: 9_100 },
    { name: "Germany", impressions: 4_200, spentCents: 13_440 },
  ],
  budgetCents: 50_000,
  people: 6_380,
};
const EXAMPLE_IMPRESSIONS = EXAMPLE.countries.reduce((sum, row) => sum + row.impressions, 0);
const EXAMPLE_SPENT = EXAMPLE.countries.reduce((sum, row) => sum + row.spentCents, 0);

function ReportSample() {
  return (
    <div className="sample">
      <header>
        <div className="row" style={{ gap: 16 }}><h3>Spring launch</h3><Pill tone="good">Running</Pill></div>
        <span className="tag">Example data</span>
      </header>
      <div className="sbody">
        <div className="kpis">
          <Kpi label="Budget spent" value={usd(EXAMPLE_SPENT)} hint={`of ${usd(EXAMPLE.budgetCents)}`} />
          <Kpi label="Viewable impressions" value={num(EXAMPLE_IMPRESSIONS)} hint="the only thing charged" />
          <Kpi label="People reached" value={num(EXAMPLE.people)} hint={`seen ${(EXAMPLE_IMPRESSIONS / EXAMPLE.people).toFixed(1)} times each`} />
          <Kpi label="Price per 1,000" value={usd((EXAMPLE_SPENT * 1000) / EXAMPLE_IMPRESSIONS)} hint="average, all countries" />
        </div>
        <Meter share={EXAMPLE_SPENT / EXAMPLE.budgetCents} label="Example: share of the budget spent" />
        <AreaChart rows={EXAMPLE.daily.map((value, index) => ({ date: `2026-03-${String(index + 2).padStart(2, "0")}`, value }))} label="Example: viewable impressions a day" unit="viewable impressions" height={200} />
      </div>
      <div className="tblwrap"><table className="fit">
        <thead><tr><th scope="col">Country</th><th scope="col" className="r">Viewable impressions</th><th scope="col" className="r">Spent</th><th scope="col">Share</th></tr></thead>
        <tbody>
          {EXAMPLE.countries.map((row) => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th><td className="r">{num(row.impressions)}</td><td className="r">{usd(row.spentCents)}</td>
              <td className="sharecell"><Share share={row.impressions / EXAMPLE_IMPRESSIONS} max={EXAMPLE.countries[0].impressions / EXAMPLE_IMPRESSIONS} /></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}

function Audience({ traffic }: { traffic: Traffic }) {
  const countries = traffic.countries.filter((country) => country.market !== "row").sort((a, b) => b.visitors30 - a.visitors30).slice(0, 8);
  const others = traffic.countries.find((country) => country.market === "row");
  const whole = traffic.visitors30;
  const top = countries[0]?.visitors30 ?? 0;
  return (
    <div className="audience">
      <div className="card chartcard">
        <div className="kpis">
          <Kpi label="Unique visitors a day" value={num(traffic.perDay)} hint="last week, on average" />
          <Kpi label="Unique visitors" value={num(traffic.visitors7)} hint="last week" />
          <Kpi label="Pages per visitor" value={traffic.visitors7 ? (traffic.views7 / traffic.visitors7).toFixed(1) : "–"} hint="last week" />
        </div>
        {traffic.daily.length ? <AreaChart rows={traffic.daily.map((day) => ({ date: day.date, value: day.visitors }))} label="Unique visitors a day" unit="visitors" height={270} /> : null}
      </div>
      {countries.length ? (
        <div className="card flush">
          <div className="tblwrap"><table className="fit">
            <caption className="sr-only">Unique visitors by country, last 30 days</caption>
            <thead><tr><th scope="col">Country</th><th scope="col" className="r">Visitors, 30 days</th><th scope="col">Share of all</th></tr></thead>
            <tbody>
              {countries.map((country) => (
                <tr key={country.name}>
                  <th scope="row">{country.name}</th><td className="r">{num(country.visitors30)}</td>
                  <td className="sharecell"><Share share={whole ? country.visitors30 / whole : 0} max={whole ? top / whole : 0} /></td>
                </tr>
              ))}
              {others ? <tr><th scope="row" className="muted">Other countries</th><td className="r">{num(others.visitors30)}</td><td className="muted r">{whole ? `${Math.round((others.visitors30 / whole) * 100)}%` : ""}</td></tr> : null}
            </tbody>
          </table></div>
        </div>
      ) : null}
    </div>
  );
}

export function HomeScreen({ catalogue: initial, invite = null, inviteProblem = null }: Props) {
  const { data } = useCatalogue(initial);
  const catalogue = data ?? null;
  const session = useAdsSession();
  const { brand, setBrand, rememberInvite } = useAdsMemory();
  const signedIn = session.status === "ready" || session.status === "needs-account";

  // Remember the invite across the sign-in redirect, and start the try-out with the brand it was prepared with.
  useEffect(() => {
    if (!invite) return;
    rememberInvite(invite);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per invite link
  }, [invite?.slug]);
  const shownBrand = !brand.text && !brand.imageUrl && invite?.brand ? { ...brand, ...invite.brand } : brand;

  const traffic = catalogue?.traffic ?? null;
  const boards = catalogue?.placements.find((placement) => placement.kind === "board") ?? null;
  const anyFrom = lowestCpm(catalogue);
  const stadiumMatches = boards ? Object.values(boards.weeklyImpressions).reduce((sum, value) => sum + value, 0) : 0;
  const market = catalogue?.markets.find((item) => item.code === invite?.market) ?? null;
  const credit = invite?.creditCents ?? catalogue?.credits.pilotDefaultCents ?? 0;
  const marketCpm = market && boards ? boards.cpmCents[market.code] : undefined;
  const creditBuys = marketCpm && credit ? impressionsFor(credit, marketCpm) : 0;
  const pricing = catalogue?.pricing;
  const cta = signedIn ? "/app" : "/signin?mode=signup";
  const ctaLabel = signedIn ? "Open Ads Manager" : "Open an account";
  const process = [
    ["Day one", "Plan and submit", "Choose placements, countries and dates, set one budget and see the forecast. Your creative is a name or a logo."],
    ["Within one working day", "We check it", "A person reviews the creative. If something has to change, you hear what and why."],
    [pricing?.leadDays ? `From ${pricing.leadDays} days after you submit` : "On your first day", "It runs", "The budget is spread evenly over your dates. Pause or stop whenever you need to."],
    ["The day after it ends", "It settles", "You keep the full report, and whatever was not spent is back in your balance."],
  ];

  return (
    <PublicShell>
      <section className="hero onnavy">
        <div className="wrap">
          <div className="herohead">
            <div>
              {invite ? <span className="tag">Prepared for {invite.company}</span> : null}
              <h1>Put {shownBrand.text.trim() || "your brand"} pitchside.</h1>
            </div>
            <div>
              <p className="lead">
                QuizBall is a football trivia game played in a live 3D stadium. Book the boards by country and date, and pay only for viewable impressions
                {anyFrom !== null ? <>, from {usd(anyFrom)} per 1,000</> : null}.
              </p>
              <div className="row">
                <A className="btn yellow lg" to={cta}>{ctaLabel}</A>
                <A className="btn onink lg" to="/custom">Talk to us</A>
              </div>
              {market && marketCpm ? (
                <p className="fine">
                  {market.name}: the stadium boards are {usd(marketCpm)} per 1,000 viewable impressions.
                  {creditBuys ? ` Your ${usd(credit)} credit buys about ${num(sig(creditBuys))} of them (an estimate).` : ""}
                </p>
              ) : !signedIn && credit ? <p className="fine">New accounts get {usd(credit)} of ad credit after a business check.</p> : null}
              {inviteProblem === "unknown" ? <p className="fine alert" role="status">This invite link is not in use any more. You can still open an account.</p> : null}
              {inviteProblem === "unavailable" ? <p className="fine alert" role="status">We could not read your invite just now. Reload this page before you open your account, so the credit that comes with the invite is attached to it.</p> : null}
            </div>
          </div>
          <StageBox hero scenes={["k-goal", "sky", "k-q", "ttt", "m-goal", "m-q"]} creative={shownBrand} />
          <div className="dock">
            <label className="f">Brand name
              <input className="in" maxLength={18} placeholder="Type it and look up" value={shownBrand.text} onChange={(event) => setBrand({ ...shownBrand, text: event.target.value })} />
            </label>
            <label className="f">Second panel (optional)
              <input className="in" maxLength={26} placeholder="A slogan or an address" value={shownBrand.line} onChange={(event) => setBrand({ ...shownBrand, line: event.target.value })} />
            </label>
            <div className="colour"><span className="f">Board colour</span><Swatches value={shownBrand.bg} onPick={(bg) => setBrand(withColor(shownBrand, bg))} /></div>
            <ImagePicker creative={shownBrand} onChange={setBrand} addLabel="Upload a logo" changeLabel="Change logo" dark />
          </div>
          {traffic ? (
            <dl className="figures">
              <div><dt>unique visitors in the last 30 days</dt><dd>{num(traffic.visitors30)}</dd></div>
              <div><dt>page views in the last 30 days</dt><dd>{compactMillions(traffic.views30)}</dd></div>
              {stadiumMatches ? <div><dt>matches in the stadium last week</dt><dd>{num(stadiumMatches)}</dd></div> : null}
              <div><dt>languages</dt><dd>12</dd></div>
            </dl>
          ) : <div style={{ height: 56 }} />}
        </div>
      </section>

      <section className="sect">
        <div className="wrap">
          <div className="secthead">
            <h2 className="display">Who sees your brand</h2>
            <p>
              Traffic on quizball.io from our own web analytics, with bots removed.
              {traffic?.asOf ? <> 30 days to {dayYearLabel(traffic.asOf)}.</> : null}
            </p>
          </div>
          {traffic ? <Audience traffic={traffic} /> : <NumbersUnavailable />}
        </div>
      </section>

      <section className="sect alt">
        <div className="wrap">
          <div className="secthead">
            <h2 className="display">Where your brand appears</h2>
            <p>Book one placement or several under one budget. Prices are per 1,000 viewable impressions and depend on the country. <A className="more" to="/placements">Full price list</A></p>
          </div>
          <OfferGrid lead catalogue={catalogue} offers={allOffers(catalogue)} />
        </div>
      </section>

      <section className="sect">
        <div className="wrap proof">
          <div>
            <h2 className="display">Numbers that hold up in a meeting</h2>
            <div className="points">
              <div className="point"><b>A strict definition of “seen”</b><p>At least half of your creative on screen for one continuous second, in line with the IAB and MRC in-game guidelines.</p></div>
              <div className="point"><b>Broken down the way you plan</b><p>By day, country, placement, game and device, with the spend next to every line and a CSV to download.</p></div>
              <div className="point"><b>What we cannot measure yet, we say</b><p>The full rule is public, known gaps included. <A to="/how-we-count">Read how we measure</A></p></div>
            </div>
          </div>
          <ReportSample />
        </div>
      </section>

      <section className="sect alt">
        <div className="wrap">
          <div className="secthead">
            <h2 className="display">What a budget buys</h2>
            <p>One public price per 1,000 viewable impressions for each placement and country. No weekly fees and no minimum per country.</p>
          </div>
          {catalogue ? (
            <>
              <BudgetCalculator catalogue={catalogue} market={market?.code} />
              <div className="terms3">
                <div className="point"><b>You set the most it can cost</b><p>{pricing?.minBudgetCents ? <>Budgets start at {usd(pricing.minBudgetCents)}. </> : null}The budget is held when you submit and never exceeded.</p></div>
                <div className="point"><b>Unspent budget comes back</b><p>If the audience is smaller than your budget could use, the rest returns to your balance when the campaign ends.</p></div>
                <div className="point"><b>The price is fixed when you submit</b><p>A later change to the price list never touches a campaign you have already submitted.</p></div>
              </div>
            </>
          ) : <NumbersUnavailable />}
        </div>
      </section>

      <section className="sect">
        <div className="wrap">
          <div className="secthead">
            <h2 className="display">Brand safety, in writing</h2>
            <p>The same rules for every advertiser, written down before you pay. <A className="more" to="/how-we-count">All the rules</A></p>
          </div>
          <div className="safety">{SAFETY.map(([title, text]) => <div key={title}><h3>{title}</h3><p>{text}</p></div>)}</div>
        </div>
      </section>

      <section className="sect tight">
        <div className="wrap">
          <div className="secthead"><h2 className="display">From plan to report</h2></div>
          <ol className="process">{process.map(([when, title, text]) => <li key={title}><span>{when}</span><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </div>
      </section>

      <section className="closing onnavy">
        <div className="wrap">
          <h2 className="display">Plan a campaign and see its forecast before you pay.</h2>
          <div>
            <p>Opening an account takes about two minutes and needs no card. For a cup, a season or anything bigger, talk to us directly.</p>
            <div className="row">
              <A className="btn yellow lg" to={cta}>{ctaLabel} <ArrowRight size={17} aria-hidden="true" /></A>
              <A className="btn onink lg" to="/custom">Talk to us</A>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

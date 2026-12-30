"use client";

import { useEffect } from "react";
import type { Catalogue, Traffic } from "../api/adsTypes";
import { A, useAdsMemory, type InviteMemo } from "../context";
import { useCatalogue } from "../hooks";
import { fromCpm, impressionsFor } from "../lib/budget";
import { compactMillions, dayRangeYear, dayYearLabel, money, num, percent, sig, usd } from "../lib/format";
import { BOARD_NAME_MAX } from "../lib/wallet";
import { useAdsSession } from "../session";
import { ImagePicker } from "../components/BrandFields";
import { ColourField } from "../components/ColourField";
import { BudgetCalculator } from "../components/BudgetCalculator";
import { OfferGrid, allOffers } from "../components/Placements";
import { PublicShell } from "../components/Shell";
import { GameShow } from "../components/GameShow";
import { AreaChart, Faq, Kpi, Meter, NumbersUnavailable, Pill, Share } from "../components/ui";

type Props = {
  catalogue: Catalogue | null;
  /** Set on /for/<slug>: the page is addressed to one company. */
  invite?: InviteMemo | null;
  /** The invite link could not be read: "unknown" (wrong or old link) or "unavailable" (API down). */
  inviteProblem?: "unknown" | "unavailable" | null;
};

const SAFETY = [
  ["Every creative is reviewed", "Our team reviews each creative within one working day and gives a reason for any refusal. A refused campaign is returned in full."],
  ["Restricted categories", "No betting, alcohol, tobacco, vaping, crypto or political advertising runs beside your brand."],
  ["No interruptions", "No pop-ups and no video breaks. Advertising is part of the stadium, as it is at a real match."],
  ["No personal profiling", "Targeting is by country and date only. No interests, no retargeting and no profiles of players."],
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
          <Kpi label="Budget spent" value={money(EXAMPLE_SPENT)} hint={`of ${usd(EXAMPLE.budgetCents)}`} />
          <Kpi label="Viewable impressions" value={num(EXAMPLE_IMPRESSIONS)} hint="the only thing billed" />
          <Kpi label="People reached" value={num(EXAMPLE.people)} hint={`${(EXAMPLE_IMPRESSIONS / EXAMPLE.people).toFixed(1)} impressions each`} />
          <Kpi label="Price per 1,000" value={money((EXAMPLE_SPENT * 1000) / EXAMPLE_IMPRESSIONS)} hint="average, all countries" />
        </div>
        <Meter share={EXAMPLE_SPENT / EXAMPLE.budgetCents} label="Example: share of the budget spent" />
        <AreaChart rows={EXAMPLE.daily.map((value, index) => ({ date: `2026-03-${String(index + 2).padStart(2, "0")}`, value }))} label="Example: viewable impressions a day" unit="viewable impressions" height={200} />
      </div>
      <div className="tblwrap"><table className="fit">
        <thead><tr><th scope="col">Country</th><th scope="col" className="r">Viewable impressions</th><th scope="col" className="r">Spent</th><th scope="col">Share</th></tr></thead>
        <tbody>
          {EXAMPLE.countries.map((row) => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th><td className="r">{num(row.impressions)}</td><td className="r">{money(row.spentCents)}</td>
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
  const whole = traffic.visitors30;
  // Everybody not named above it, so the column adds up to the whole.
  const others = Math.max(0, whole - countries.reduce((sum, country) => sum + country.visitors30, 0));
  const top = countries[0]?.visitors30 ?? 0;
  const { daily } = traffic;
  return (
    <div className="audience">
      <div className="card chartcard">
        <div className="kpis">
          <Kpi label="Unique visitors a day" value={num(traffic.perDay)} hint="average, last 7 days" />
          <Kpi label="Unique visitors" value={num(traffic.visitors7)} hint="last 7 days" />
          <Kpi label="Pages per visitor" value={traffic.visitors7 ? (traffic.views7 / traffic.visitors7).toFixed(1) : "–"} hint="last 7 days" />
        </div>
        {daily.length ? (
          <div className="charted">
            <h3>Unique visitors by day <span>{dayRangeYear(daily[0].date, daily[daily.length - 1].date)}</span></h3>
            <AreaChart rows={daily.map((day) => ({ date: day.date, value: day.visitors }))} label="Unique visitors by day" unit="visitors" height={260} />
          </div>
        ) : null}
      </div>
      {countries.length ? (
        <div className="card flush">
          <div className="tblwrap"><table className="fit">
            <caption className="sr-only">Unique visitors by country, last 30 days</caption>
            <thead><tr><th scope="col">Country</th><th scope="col" className="r">Unique visitors, 30 days</th><th scope="col">Share</th></tr></thead>
            <tbody>
              {countries.map((country) => (
                <tr key={country.name}>
                  <th scope="row">{country.name}</th><td className="r">{num(country.visitors30)}</td>
                  <td className="sharecell"><Share share={whole ? country.visitors30 / whole : 0} max={whole ? top / whole : 0} /></td>
                </tr>
              ))}
              {others ? <tr><th scope="row">All other countries</th><td className="r">{num(others)}</td><td className="muted r">{percent(others / whole)}</td></tr> : null}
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
  // The sentence sells the stadium boards, so the price is theirs, not the cheapest placement's.
  const boardsFrom = boards ? fromCpm(boards) : null;
  const stadiumMatches = boards ? Object.values(boards.weeklyImpressions).reduce((sum, value) => sum + value, 0) : 0;
  const market = catalogue?.markets.find((item) => item.code === invite?.market) ?? null;
  const credit = invite?.creditCents ?? catalogue?.credits.pilotDefaultCents ?? 0;
  const marketCpm = market && boards ? boards.cpmCents[market.code] : undefined;
  const creditBuys = marketCpm && credit ? impressionsFor(credit, marketCpm) : 0;
  const pricing = catalogue?.pricing;
  const cta = signedIn ? "/app" : "/signin?mode=signup";
  const ctaLabel = signedIn ? "Open Ads Manager" : "Open an account";
  const steps = [
    ["Day one", "Plan and submit", "Choose placements, countries and dates, set one budget and see the forecast. The creative can be as simple as a name or a logo."],
    ["Within one working day", "Review", "Our team reviews the creative. If something has to change, we tell you what and why."],
    [pricing?.leadDays ? `From ${pricing.leadDays} days after you submit` : "On your first day", "Delivery", "The budget is spread evenly over your dates. You can pause or stop the campaign at any time."],
    ["The day after it ends", "Settlement", "The full report stays in your account and unspent budget returns to your balance."],
  ];

  const questions: [string, React.ReactNode][] = [
    ["What does a campaign cost?", <>You set the budget{pricing?.minBudgetCents ? <>, from {usd(pricing.minBudgetCents)}</> : null}. It is charged only for viewable impressions, each at the public price per 1,000 for its placement and country. There are no setup or subscription fees. <A to="/placements">See the price list</A></>],
    ["How do we pay, and do we receive an invoice?", <>Add funds to your account by bank transfer against an invoice, or by card where card payment is available. Invoices carry your legal name and VAT or tax number.</>],
    ["Is unused money refundable?", <>Budget a campaign does not spend returns to your balance automatically. Cash in your balance is refundable on request; promotional ad credit is not.</>],
    ["Who measures the results?", <>We do, in the game itself, using a rule in line with the IAB and MRC in-game measurement guidelines. The measurement is not independently accredited, so the full method is published. <A to="/how-we-count">Read the methodology</A></>],
    ["What data is used for targeting?", <>Country and date only. We do not build interest profiles, sell player data or retarget. Reports contain totals, never individuals.</>],
    ["How soon can a campaign start?", <>{pricing?.leadDays ? `From ${pricing.leadDays} days after you submit it` : "Within days of submitting it"}. Our team reviews every creative first, within one working day.</>],
    ["Can our agency manage the account?", <>Yes. Invite colleagues or an agency with their own sign-in and a role: campaign manager, creative, billing or view only.</>],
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
                QuizBall is football trivia played in live 3D stadiums. Book the boards round the pitch by country and date, and pay only for viewable impressions
                {boardsFrom !== null ? <>, from {usd(boardsFrom)} per 1,000</> : null}.
              </p>
              <div className="row">
                <A className="btn yellow lg" to={cta}>{ctaLabel}</A>
                <A className="btn onink lg" to="/custom">Contact us</A>
              </div>
              {market && marketCpm ? (
                <p className="fine">
                  {market.name}: the stadium boards are {usd(marketCpm)} per 1,000 viewable impressions.
                  {creditBuys ? ` Your ${usd(credit)} credit buys about ${num(sig(creditBuys))} of them (an estimate).` : ""}
                </p>
              ) : !signedIn && credit ? <p className="fine">New accounts receive {usd(credit)} of ad credit once the business is verified.</p> : null}
              {inviteProblem === "unknown" ? <p className="fine alert" role="status">This invitation link is no longer active. You can still open an account.</p> : null}
              {inviteProblem === "unavailable" ? <p className="fine alert" role="status">We could not load your invitation. Reload this page before you open an account, so its credit is attached to the account.</p> : null}
            </div>
          </div>
          <GameShow creative={shownBrand} />
          <div className="dock">
            <label className="f">Brand name
              <input className="in" maxLength={BOARD_NAME_MAX} placeholder="Your brand" value={shownBrand.text} onChange={(event) => setBrand({ ...shownBrand, text: event.target.value }, !signedIn)} />
            </label>
            <label className="f">Second panel (optional)
              <input className="in" maxLength={26} placeholder="Slogan or web address" value={shownBrand.line} onChange={(event) => setBrand({ ...shownBrand, line: event.target.value }, !signedIn)} />
            </label>
            <ColourField creative={shownBrand} onChange={(next) => setBrand(next, !signedIn)} dark />
            <ImagePicker creative={shownBrand} onChange={(next) => setBrand(next, !signedIn)} addLabel="Upload a logo" changeLabel="Change logo" dark />
            <p className="fine">These are the real games, with sample questions. In a match the boards take turns between sponsors and QuizBall.</p>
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
            <h2 className="display">The audience</h2>
            <p>
              Traffic on quizball.io, measured by our own web analytics with bots removed.
              {traffic?.asOf ? <> Figures to {dayYearLabel(traffic.asOf)}.</> : null}
            </p>
          </div>
          {traffic ? <Audience traffic={traffic} /> : <NumbersUnavailable />}
        </div>
      </section>

      <section className="sect alt">
        <div className="wrap">
          <div className="secthead">
            <h2 className="display">Where your brand appears</h2>
            <p>Book one placement or several under one budget. Prices are per 1,000 viewable impressions and vary by country. <A className="more" to="/placements">Full price list</A></p>
          </div>
          <OfferGrid lead catalogue={catalogue} offers={allOffers(catalogue)} />
        </div>
      </section>

      <section className="sect">
        <div className="wrap proof">
          <div>
            <h2 className="display">Reporting you can defend</h2>
            <div className="points">
              <div className="point"><b>A strict viewability standard</b><p>At least half of your creative on screen for one continuous second, in line with the IAB and MRC in-game guidelines.</p></div>
              <div className="point"><b>Detail at every level</b><p>Results by day, country, placement, game and device, with a CSV export.</p></div>
              <div className="point"><b>Published methodology</b><p>The full counting rules are public, including their known limitations. <A to="/how-we-count">Read the methodology</A></p></div>
            </div>
          </div>
          <ReportSample />
        </div>
      </section>

      <section className="sect alt">
        <div className="wrap">
          <div className="secthead">
            <h2 className="display">Estimate your campaign</h2>
            <p>One public price per 1,000 viewable impressions for each placement and country. No setup fees and no minimum per country.</p>
          </div>
          {catalogue ? (
            <>
              <BudgetCalculator catalogue={catalogue} market={market?.code} signedIn={signedIn} />
              <div className="terms3">
                <div className="point"><b>The budget is a ceiling</b><p>{pricing?.minBudgetCents ? <>Budgets start at {usd(pricing.minBudgetCents)}. </> : null}It is held when you submit and never exceeded.</p></div>
                <div className="point"><b>Unspent budget is returned</b><p>If the audience is smaller than the budget allows for, the remainder returns to your balance when the campaign ends.</p></div>
                <div className="point"><b>The price is fixed when you submit</b><p>Later changes to the price list do not affect a campaign you have already submitted.</p></div>
              </div>
            </>
          ) : <NumbersUnavailable />}
        </div>
      </section>

      <section className="sect">
        <div className="wrap">
          <div className="secthead">
            <h2 className="display">Brand safety</h2>
            <p>The same published rules apply to every advertiser. <A className="more" to="/how-we-count">Read the advertising rules</A></p>
          </div>
          <div className="safety">{SAFETY.map(([title, text]) => <div key={title}><h3>{title}</h3><p>{text}</p></div>)}</div>
        </div>
      </section>

      <section className="sect tight">
        <div className="wrap">
          <div className="secthead"><h2 className="display">How a campaign runs</h2></div>
          <ol className="process">{steps.map(([when, title, text]) => <li key={title}><span>{when}</span><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </div>
      </section>

      <section className="sect alt">
        <div className="wrap faqs">
          <div>
            <h2 className="display">Common questions</h2>
            <p className="muted">Anything else? Write to <a href="mailto:nika@quizball.io">nika@quizball.io</a>.</p>
          </div>
          <Faq items={questions} />
        </div>
      </section>

      <section className="closing onnavy">
        <div className="wrap">
          <h2 className="display">Plan a campaign and see the forecast before you commit.</h2>
          <div>
            <p>Opening an account takes about two minutes and no card is needed. For a tournament, a season or a larger partnership, contact us directly.</p>
            <div className="row">
              <A className="btn yellow lg" to={cta}>{ctaLabel}</A>
              <A className="btn onink lg" to="/custom">Contact us</A>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

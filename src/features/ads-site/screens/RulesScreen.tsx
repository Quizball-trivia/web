"use client";

import { SiteFrame } from "../components/Shell";

export function RulesScreen() {
  return (
    <SiteFrame>
      <header><div><h2>Measurement and rules</h2><p>What counts as an impression, how budgets are spent and what we do not accept. The same rules apply to every advertiser.</p></div></header>
      <section className="rules">
        <div><h3>Viewable impressions</h3><p className="muted">What is counted, and how.</p></div>
        <div className="stack">
          <ul className="list">
            <li>At least half of one of your board panels is on screen and faces the camera, within 55° of straight on.</li>
            <li>Your panels in view together cover at least 1.5% of the game picture.</li>
            <li>That holds for one continuous second. We check five times a second, on the viewer&apos;s device.</li>
            <li>Counted once per game screen. A match and its search screen are separate screens. Later appearances on the same screen are counted as “times shown” and add to time on screen, not to impressions.</li>
            <li>A card (the full-time card, the home billboard, the matchmaking line) counts when at least half of it is on screen for one continuous second, once each time the screen is opened. Taps and code copies are counted beside it and are only kept for a view that was counted.</li>
            <li>Hidden tabs, paused scenes and screens left within five seconds count nothing.</li>
          </ul>
          <p className="small muted">The threshold, half in view for one continuous second, is in line with the IAB and MRC in-game measurement guidelines (version 2.0).</p>
        </div>
      </section>
      <section className="rules">
        <div><h3>Known limitations</h3><p className="muted">What the current version does not measure.</p></div>
        <div className="stack">
          <ul className="list">
            <li>Covered boards: objects that pass in front of a board (the footballers, the question card) are not subtracted in this version, so a board can count while it is partly covered. We are working on this and will update this page when the rule changes.</li>
            <li>Test accounts: the game&apos;s own test accounts are not filtered out separately.</li>
            <li>Accreditation: the measurement is not accredited by an independent body, which is why the method is published here in full.</li>
          </ul>
        </div>
      </section>
      <section className="rules">
        <div><h3>Billing</h3><p className="muted">The budget is a ceiling, not a fee.</p></div>
        <div className="stack">
          <ul className="list">
            <li>Only viewable impressions are billed. Each one costs a thousandth of the public price per 1,000 for its placement and country.</li>
            <li>Later appearances on the same screen, time on screen, taps and code copies are reported and cost nothing.</li>
            <li>The prices are fixed for your campaign when you submit it. Later changes to the price list do not affect a submitted campaign.</li>
            <li>Your budget is the most a campaign can cost. Impressions counted after a part of the budget is used up are reported and not charged.</li>
            <li>Unspent budget returns to your balance the day after the last day, or immediately if you stop the campaign early.</li>
            <li>The impressions and people shown before you pay are estimates from the last complete week of traffic. They are not a guarantee, and you are never charged for an estimate, only for what was counted.</li>
          </ul>
        </div>
      </section>
      <section className="rules">
        <div><h3>Pacing</h3><p className="muted">Even delivery from the first day to the last.</p></div>
        <div className="stack">
          <ul className="list">
            <li>The budget is shared between your placements and countries by the size of each audience and its price. You see the split before you pay.</li>
            <li>Each part is spread evenly over your dates: every day aims to show what is left of it divided by the days that are left.</li>
            <li>If the audience is larger than needed, your creative is shown in fewer of the matches, so the budget lasts to the last day.</li>
            <li>If the audience is smaller than needed, your creative is shown as often as the placement allows. What still cannot be used is not charged and returns to your balance.</li>
            <li>While a campaign is paused, nothing is shown and nothing is spent. The last day does not change.</li>
            <li>Several brands can run on the same placement in the same country. The boards alternate between them.</li>
          </ul>
        </div>
      </section>
      <section className="rules">
        <div><h3>Restricted advertising</h3><p className="muted">Our audience includes under-18s. These rules apply in every country.</p></div>
        <div className="stack">
          <ul className="list">
            <li>No betting, gambling or prediction products.</li>
            <li>No alcohol, tobacco, vapes, weapons, dating or prescription medicine.</li>
            <li>No crypto, trading or high-risk finance. No political or issue advertising.</li>
            <li>No club crests, kits, player photos, league or trophy marks unless you can show the licence.</li>
            <li>No unverifiable claims and no pressure tactics aimed at children.</li>
          </ul>
        </div>
      </section>
      <section className="rules">
        <div><h3>Our commitments</h3><p className="muted">To every advertiser.</p></div>
        <div className="stack">
          <ul className="list">
            <li>A report by day, country, game and device, with budget spent and price per 1,000, and a CSV export.</li>
            <li>Our team reviews every creative within one working day and gives a reason for any refusal.</li>
            <li>A refused campaign, or one cancelled before its first day, is returned in full.</li>
          </ul>
        </div>
      </section>
      <section className="rules">
        <div><h3>What we do not offer</h3><p className="muted">To protect players and brands.</p></div>
        <div className="stack">
          <ul className="list">
            <li>No pop-ups, no video breaks, nothing that stops a match.</li>
            <li>No questions in ranked matches. Brand questions live in clearly labelled packs.</li>
            <li>No personal profiles, interests or retargeting. Targeting is by country and dates.</li>
            <li>No hidden advertising: every paid placement says “Sponsored” and names the brand.</li>
          </ul>
          <p className="small muted">QuizBall Club members play without sponsored cards. Stadium boards remain visible to them, as at a real ground.</p>
        </div>
      </section>
    </SiteFrame>
  );
}

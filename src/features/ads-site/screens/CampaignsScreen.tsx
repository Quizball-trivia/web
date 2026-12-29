"use client";

import { A } from "../context";
import { useCampaigns, useCatalogue } from "../hooks";
import { can } from "../lib/copy";
import { useAdsSession } from "../session";
import { CampaignTable } from "../components/CampaignTable";
import { ErrorNote, Loading } from "../components/ui";

export function CampaignsScreen() {
  const session = useAdsSession();
  const campaigns = useCampaigns(session.account?.advertiser.id);
  const catalogue = useCatalogue();
  const role = session.account?.role ?? "viewer";
  return (
    <>
      <header>
        <div><h2>Campaigns</h2><p>One campaign holds its placements, countries, dates, budget and creative. Open one for its report.</p></div>
        {can.campaigns(role) ? <A className="btn primary" to="/app/campaigns/new">New campaign</A> : null}
      </header>
      {campaigns.isPending ? <Loading label="Loading your campaigns…" />
        : campaigns.isError ? <ErrorNote onRetry={() => void campaigns.refetch()}>Your campaigns could not be loaded.</ErrorNote>
        : <div className="card flush"><CampaignTable campaigns={campaigns.data} catalogue={catalogue.data} /></div>}
    </>
  );
}

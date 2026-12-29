import type { Metadata } from "next";
import { CampaignScreen } from "@/features/ads-site/screens/CampaignScreen";

export const metadata: Metadata = { title: "Campaign" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CampaignScreen campaignId={id} />;
}

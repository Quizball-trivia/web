import type { Metadata } from "next";
import { CampaignsScreen } from "@/features/ads-site/screens/CampaignsScreen";

export const metadata: Metadata = { title: "Campaigns" };

export default function Page() {
  return <CampaignsScreen />;
}

import type { Metadata } from "next";
import { fetchCatalogue } from "@/features/ads-site/api/catalogueServer";
import { adsMetadata } from "@/features/ads-site/metadata";
import { PlacementsScreen } from "@/features/ads-site/screens/PlacementsScreen";

export const generateMetadata = (): Promise<Metadata> => adsMetadata({
  title: "Placements and prices",
  description: "Every sponsor placement in QuizBall with its price per 1,000 viewable impressions in each country: stadium boards, matchmaking screen, full-time card, daily game partner, home billboard and kick-off tifo.",
  path: "/placements",
});

export default async function AdsPlacementsPage() {
  return <PlacementsScreen catalogue={await fetchCatalogue()} />;
}

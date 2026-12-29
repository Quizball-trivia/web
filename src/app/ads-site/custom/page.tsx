import type { Metadata } from "next";
import { fetchCatalogue } from "@/features/ads-site/api/catalogueServer";
import { adsMetadata } from "@/features/ads-site/metadata";
import { CustomDealsScreen } from "@/features/ads-site/screens/CustomDealsScreen";

export const generateMetadata = (): Promise<Metadata> => adsMetadata({
  title: "Custom deals",
  description: "A cup in your name, a question pack about your world, a kit people wear: sponsorships QuizBall builds with you. Tell us what you have in mind and get a proposal.",
  path: "/custom",
});

export default async function AdsCustomPage() {
  return <CustomDealsScreen catalogue={await fetchCatalogue()} />;
}

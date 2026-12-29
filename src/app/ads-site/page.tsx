import type { Metadata } from "next";
import { fetchCatalogue } from "@/features/ads-site/api/catalogueServer";
import { adsMetadata } from "@/features/ads-site/metadata";
import { HomeScreen } from "@/features/ads-site/screens/HomeScreen";

export const generateMetadata = (): Promise<Metadata> => adsMetadata({ title: "Your brand on the boards of a football game", path: "/" });

export default async function AdsHomePage() {
  return <HomeScreen catalogue={await fetchCatalogue()} />;
}

import type { Metadata } from "next";
import { fetchCatalogue } from "@/features/ads-site/api/catalogueServer";
import { adsMetadata } from "@/features/ads-site/metadata";
import { CustomDealsScreen } from "@/features/ads-site/screens/CustomDealsScreen";

export const generateMetadata = (): Promise<Metadata> => adsMetadata({
  title: "Partnerships",
  description: "A tournament in your name, a question pack on your subject or a kit that players wear. Send an outline and receive a proposal with one fixed price.",
  path: "/custom",
});

export default async function AdsCustomPage() {
  return <CustomDealsScreen catalogue={await fetchCatalogue()} />;
}

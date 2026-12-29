import type { Metadata } from "next";
import { CreativesScreen } from "@/features/ads-site/screens/CreativesScreen";

export const metadata: Metadata = { title: "Creatives" };

export default function Page() {
  return <CreativesScreen />;
}

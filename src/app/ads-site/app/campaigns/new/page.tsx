import type { Metadata } from "next";
import { BuilderScreen } from "@/features/ads-site/screens/BuilderScreen";

export const metadata: Metadata = { title: "New campaign" };

export default function Page() {
  return <BuilderScreen />;
}

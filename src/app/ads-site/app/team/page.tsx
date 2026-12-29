import type { Metadata } from "next";
import { TeamScreen } from "@/features/ads-site/screens/TeamScreen";

export const metadata: Metadata = { title: "Team" };

export default function Page() {
  return <TeamScreen />;
}

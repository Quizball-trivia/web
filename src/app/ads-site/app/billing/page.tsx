import type { Metadata } from "next";
import { BillingScreen } from "@/features/ads-site/screens/BillingScreen";

export const metadata: Metadata = { title: "Billing and credits" };

export default function Page() {
  return <BillingScreen />;
}

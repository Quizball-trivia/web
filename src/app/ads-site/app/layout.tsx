import type { Metadata } from "next";
import { AppGate } from "@/features/ads-site/components/Shell";

// The signed-in tool is never indexed.
export const metadata: Metadata = { title: "Ads manager", robots: { index: false, follow: false }, alternates: { canonical: null } };

export default function AdsAppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AppGate>{children}</AppGate>;
}

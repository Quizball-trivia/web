import type { Metadata } from "next";
import { Suspense } from "react";
import { adsMetadata } from "@/features/ads-site/metadata";
import { JoinScreen } from "@/features/ads-site/screens/JoinScreen";

export const generateMetadata = (): Promise<Metadata> => adsMetadata({ title: "Join an ad account", path: "/join", index: false });

export default function AdsJoinPage() {
  return <Suspense fallback={null}><JoinScreen /></Suspense>;
}

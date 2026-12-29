import type { Metadata } from "next";
import { adsMetadata } from "@/features/ads-site/metadata";
import { RulesScreen } from "@/features/ads-site/screens/RulesScreen";

export const generateMetadata = (): Promise<Metadata> => adsMetadata({
  title: "How we count, and what we will not sell",
  description: "What a viewable impression is in QuizBall, why only those are billed, how a campaign budget is paced over its dates, which advertising we accept and what we never sell.",
  path: "/how-we-count",
});

export default function AdsRulesPage() {
  return <RulesScreen />;
}

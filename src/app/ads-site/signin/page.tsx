import type { Metadata } from "next";
import { Suspense } from "react";
import { adsMetadata } from "@/features/ads-site/metadata";
import { SignInScreen } from "@/features/ads-site/screens/SignInScreen";

export const generateMetadata = (): Promise<Metadata> => adsMetadata({ title: "Sign in", path: "/signin", index: false });

export default function AdsSignInPage() {
  return <Suspense fallback={null}><SignInScreen /></Suspense>;
}

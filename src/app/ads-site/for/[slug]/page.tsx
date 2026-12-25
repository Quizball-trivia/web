import type { Metadata } from "next";
import { fetchCatalogue, fetchInvite } from "@/features/ads-site/api/catalogueServer";
import { adsMetadata } from "@/features/ads-site/metadata";
import { HomeScreen } from "@/features/ads-site/screens/HomeScreen";

// A page prepared for one company: never indexed, and the invite itself is read at render time.
export const generateMetadata = (): Promise<Metadata> => adsMetadata({ title: "Your brand on the boards of a football game", path: "/", index: false });

export default async function AdsInvitePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [catalogue, lookup] = await Promise.all([fetchCatalogue(), fetchInvite(slug)]);
  return (
    <HomeScreen
      catalogue={catalogue}
      invite={lookup.state === "found" ? { ...lookup.invite, slug } : null}
      inviteProblem={lookup.state === "found" ? null : lookup.state}
    />
  );
}

import type { Metadata } from "next";
import { A } from "@/features/ads-site/context";
import { PublicShell } from "@/features/ads-site/components/Shell";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: false } };

export default function AdsNotFound() {
  return (
    <PublicShell>
      <section className="band page">
        <h1 className="h2">Page not found</h1>
        <p className="muted">The address may be out of date or mistyped.</p>
        <div className="row"><A className="btn primary" to="/">Go to QuizBall Ads</A><A className="btn" to="/placements">Placements and prices</A></div>
      </section>
    </PublicShell>
  );
}

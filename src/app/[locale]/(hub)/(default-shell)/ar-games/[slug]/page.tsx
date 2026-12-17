import { internalArabicSlug, publicArabicSlug } from "@/lib/seo/arabic-route-segment";
import "@/styles/application-utilities.css";
import type { Metadata } from "next";
import { PublicGamePage, publicGameMetadata, publicGameDynamicParams } from "@/features/marketing/publicGamePage";

type Params = Promise<{ locale: string; slug: string }>;
const FOLDER = "ألعاب-كرة-القدم";

// Every public page is enumerated by generateStaticParams. The root layout
// reads headers(), so these routes render dynamically today and the 404s come
// from the middleware folder guard + notFound() in generateMetadata; this
// only takes effect if the segment ever becomes static.
export const dynamicParams = false;

export function generateStaticParams() {
  return publicGameDynamicParams(FOLDER).map(({ locale, slug }) => ({ locale, slug: internalArabicSlug(slug) }));
}

const publicParams = (params: Params) => params.then(({ locale, slug }) => ({ locale, slug: publicArabicSlug(slug) }));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return publicGameMetadata(FOLDER, publicParams(params));
}

export default function Page({ params }: { params: Params }) {
  return <PublicGamePage folder={FOLDER} params={publicParams(params)} />;
}

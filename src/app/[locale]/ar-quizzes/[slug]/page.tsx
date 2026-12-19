import { internalArabicSlug, publicArabicSlug } from "@/lib/seo/arabic-route-segment";
import "@/styles/application-utilities.css";
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { CAMPAIGN_QUIZ_SLUGS } from '@/features/campaign-quiz/campaignQuiz.content';
import { campaignPublicSlug, campaignQuizPath, campaignSourceSlug, normalizeCampaignSlug, withPreview } from '@/features/campaign-quiz/campaignQuiz.routes';
import { buildCampaignQuizMetadata, renderCampaignQuizPage } from '@/features/campaign-quiz/CampaignQuizServerPage';
import { confirmedCampaignSource } from '@/features/campaign-quiz/campaignQuiz.confirmed';
import { CampaignQuizApiError, loadCampaignSlugRegistry, resolveCampaignQuizRoute } from '@/features/campaign-quiz/campaignQuiz.api';

export const dynamic = 'force-dynamic';

interface ArabicCampaignQuizPageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export function generateStaticParams() {
  return CAMPAIGN_QUIZ_SLUGS.map((sourceSlug) => ({ locale: 'ar', slug: internalArabicSlug(campaignPublicSlug(sourceSlug, 'ar')) }));
}

export async function generateMetadata({ params, searchParams }: ArabicCampaignQuizPageProps): Promise<Metadata> {
  const [{ locale, slug: segment }, { preview }] = await Promise.all([params, searchParams, loadCampaignSlugRegistry()]);
  const slug = publicArabicSlug(segment);
  if (locale !== 'ar') return {};
  if (normalizeCampaignSlug(slug).kind !== 'ok') return {};
  const confirmed = await confirmedCampaignSource();
  const sourceSlug = confirmed ?? campaignSourceSlug(slug, 'ar');
  return buildCampaignQuizMetadata(sourceSlug, 'ar', preview);
}

export default async function ArabicCampaignQuizPage({ params, searchParams }: ArabicCampaignQuizPageProps) {
  const [{ locale, slug: segment }, { preview }] = await Promise.all([params, searchParams, loadCampaignSlugRegistry()]);
  const slug = publicArabicSlug(segment);
  const slugCheck = normalizeCampaignSlug(slug);
  if (slugCheck.kind === 'invalid') notFound();
  if (slugCheck.kind === 'redirect') permanentRedirect(withPreview(`/${locale}/اختبار-كرة-القدم/${slugCheck.slug}`, preview));
  const confirmed = await confirmedCampaignSource();
  const sourceSlug = confirmed ?? campaignSourceSlug(slug, 'ar');
  // Permanent: these mappings (English slug on the Arabic folder, other locales) never depend on the visitor.
  if (locale !== 'ar') permanentRedirect(withPreview(campaignQuizPath(sourceSlug, 'en'), preview));
  if (!confirmed && slug !== campaignPublicSlug(sourceSlug, 'ar')) permanentRedirect(withPreview(campaignQuizPath(sourceSlug, 'ar'), preview));
  try {
    return await renderCampaignQuizPage(sourceSlug, 'ar', preview);
  } catch (error) {
    if (!(error instanceof CampaignQuizApiError) || error.status !== 404) throw error;
    const route = await resolveCampaignQuizRoute(sourceSlug).catch(() => null);
    if (route?.kind === 'redirect' && route.target_slug) {
      permanentRedirect(withPreview(campaignQuizPath(route.target_slug, 'ar'), preview));
    }
    notFound();
  }
}

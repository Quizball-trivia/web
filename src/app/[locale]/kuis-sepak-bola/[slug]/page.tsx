import "@/styles/application-utilities.css";
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { CAMPAIGN_QUIZ_SLUGS } from '@/features/campaign-quiz/campaignQuiz.content';
import { campaignPublicSlug, campaignQuizPath, campaignSourceSlug, normalizeCampaignSlug, withPreview } from '@/features/campaign-quiz/campaignQuiz.routes';
import { buildCampaignQuizMetadata, renderCampaignQuizPage } from '@/features/campaign-quiz/CampaignQuizServerPage';
import { confirmedCampaignSource } from '@/features/campaign-quiz/campaignQuiz.confirmed';
import { CampaignQuizApiError, loadCampaignSlugRegistry, resolveCampaignQuizRoute } from '@/features/campaign-quiz/campaignQuiz.api';

export const dynamic = 'force-dynamic';

interface IndonesianCampaignQuizPageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export function generateStaticParams() {
  return CAMPAIGN_QUIZ_SLUGS.map((sourceSlug) => ({ locale: 'id', slug: campaignPublicSlug(sourceSlug, 'id') }));
}

export async function generateMetadata({ params, searchParams }: IndonesianCampaignQuizPageProps): Promise<Metadata> {
  const [{ locale, slug }, { preview }] = await Promise.all([params, searchParams, loadCampaignSlugRegistry()]);
  if (locale !== 'id') return {};
  if (normalizeCampaignSlug(slug).kind !== 'ok') return {};
  const confirmed = await confirmedCampaignSource();
  const sourceSlug = confirmed ?? campaignSourceSlug(slug, 'id');
  return buildCampaignQuizMetadata(sourceSlug, 'id', preview);
}

export default async function IndonesianCampaignQuizPage({ params, searchParams }: IndonesianCampaignQuizPageProps) {
  const [{ locale, slug }, { preview }] = await Promise.all([params, searchParams, loadCampaignSlugRegistry()]);
  const slugCheck = normalizeCampaignSlug(slug);
  if (slugCheck.kind === 'invalid') notFound();
  if (slugCheck.kind === 'redirect') permanentRedirect(withPreview(`/${locale}/kuis-sepak-bola/${slugCheck.slug}`, preview));
  const confirmed = await confirmedCampaignSource();
  const sourceSlug = confirmed ?? campaignSourceSlug(slug, 'id');
  // Permanent: these mappings (English slug on the Indonesian folder, other locales) never depend on the visitor.
  if (locale !== 'id') permanentRedirect(withPreview(campaignQuizPath(sourceSlug, 'en'), preview));
  if (!confirmed && slug !== campaignPublicSlug(sourceSlug, 'id')) permanentRedirect(withPreview(campaignQuizPath(sourceSlug, 'id'), preview));
  try {
    return await renderCampaignQuizPage(sourceSlug, 'id', preview);
  } catch (error) {
    if (!(error instanceof CampaignQuizApiError) || error.status !== 404) throw error;
    const route = await resolveCampaignQuizRoute(sourceSlug).catch(() => null);
    if (route?.kind === 'redirect' && route.target_slug) {
      permanentRedirect(withPreview(campaignQuizPath(route.target_slug, 'id'), preview));
    }
    notFound();
  }
}

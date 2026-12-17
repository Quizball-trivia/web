import "@/styles/application-utilities.css";
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { CampaignQuizHub } from '@/features/campaign-quiz/CampaignQuizHub';
import { campaignHubAlternates, hasCampaignHub } from '@/features/campaign-quiz/campaignQuiz.editions';
import {
  SITE_NAME,
  SITE_OG_IMAGE_PATH,
  SITE_URL,
} from '@/lib/seo/site';

const TITLE = 'Kuis Sepak Bola Online Gratis – Tebak Pemain & Klub | Quizball';
const DESCRIPTION = 'Seberapa jauh kamu mengenal sepak bola? Tebak pemain dan logo klub, jawab kuis Liga Inggris, Liga Champions, dan Piala Dunia, lalu lihat skormu.';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== 'id') return {};
  if (!(await hasCampaignHub('id'))) return {};
  const canonical = `${SITE_URL}/id/kuis-sepak-bola`;
  const { languages, alternateLocale } = await campaignHubAlternates('id');
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: {
      canonical,
      languages,
    },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title: TITLE,
      description: DESCRIPTION,
      url: canonical,
      locale: 'id_ID',
      alternateLocale,
      images: [{
        url: SITE_OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: 'Quizball – Kuis sepak bola 1 lawan 1',
      }],
    },
    twitter: {
      card: 'summary_large_image',
      title: TITLE,
      description: DESCRIPTION,
      images: [SITE_OG_IMAGE_PATH],
    },
  };
}

export default async function IndonesianFootballQuizHubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== 'id') redirect('/en/football-quiz');
  // No quiz has a complete id edition (or the backend predates Indonesian): home and footer links land on the English hub.
  if (!(await hasCampaignHub('id'))) redirect('/en/football-quiz');
  return <CampaignQuizHub locale="id" />;
}

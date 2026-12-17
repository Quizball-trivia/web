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

const TITLE = 'اختبار كرة القدم مجانًا – خمن اللاعبين والأندية | Quizball';
const DESCRIPTION = 'اختبر معلوماتك في كرة القدم. خمن اللاعبين وشعارات الأندية وأجب عن أسئلة الدوري الإنجليزي ودوري أبطال أوروبا وكأس العالم، ثم اكتشف نتيجتك.';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== 'ar') return {};
  if (!(await hasCampaignHub('ar'))) return {};
  const canonical = `${SITE_URL}/ar/اختبار-كرة-القدم`;
  const { languages, alternateLocale } = await campaignHubAlternates('ar');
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
      locale: 'ar_SA',
      alternateLocale,
      images: [{
        url: SITE_OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: 'Quizball – اختبار كرة القدم واحد ضد واحد',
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

export default async function ArabicFootballQuizHubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== 'ar') redirect('/en/football-quiz');
  // No quiz has a complete ar edition (or the backend predates Arabic): home and footer links land on the English hub.
  if (!(await hasCampaignHub('ar'))) redirect('/en/football-quiz');
  return <CampaignQuizHub locale="ar" />;
}

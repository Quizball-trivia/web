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

const TITLE = 'Quiz calcio online – Serie A, squadre e calciatori | Quizball';
const DESCRIPTION = 'Quanto ne sai di calcio? Prova i quiz gratuiti su Serie A, Champions League e Nazionale. Riconosci gli stemmi, indovina i calciatori e scopri subito il tuo punteggio.';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== 'it') return {};
  if (!(await hasCampaignHub('it'))) return {};
  const canonical = `${SITE_URL}/it/quiz-calcio`;
  const { languages, alternateLocale } = await campaignHubAlternates('it');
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
      locale: 'it_IT',
      alternateLocale,
      images: [{
        url: SITE_OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: 'Quizball – Il quiz di calcio 1 contro 1',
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

export default async function ItalianFootballQuizHubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== 'it') redirect('/en/football-quiz');
  // No quiz has a complete it edition (or the backend predates Italian): home and footer links land on the English hub.
  if (!(await hasCampaignHub('it'))) redirect('/en/football-quiz');
  return <CampaignQuizHub locale="it" />;
}

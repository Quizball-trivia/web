'use client';

import { useEffect, useId, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { localeFromPathname, type Locale } from '@/lib/i18n/locale';
import {
  googleAnalyticsChoice,
  googleAnalyticsId,
  isGoogleAnalyticsPath,
  setGoogleAnalyticsChoice,
  subscribeToGoogleAnalyticsChoice,
  trackGooglePageView,
} from '@/lib/analytics/google-analytics';
import styles from './GoogleAnalyticsConsent.module.css';

const COPY: Record<Locale, [heading: string, body: string, decline: string, accept: string, privacy: string]> = {
  en: ['Analytics cookies', 'Google Analytics helps Quizball understand which pages people visit and how they sign up and play.', 'Decline', 'Allow analytics', 'Privacy policy'],
  ka: ['ანალიტიკის ქუქი-ფაილები', 'Google Analytics გვეხმარება გავიგოთ, რომელ გვერდებს სტუმრობენ მოთამაშეები, როგორ რეგისტრირდებიან და როგორ თამაშობენ.', 'უარყოფა', 'ანალიტიკის დაშვება', 'კონფიდენციალურობა'],
  es: ['Cookies de análisis', 'Google Analytics ayuda a Quizball a entender qué páginas visitan las personas y cómo se registran y juegan.', 'Rechazar', 'Permitir análisis', 'Privacidad'],
  tr: ['Analiz çerezleri', 'Google Analytics, Quizball’ın ziyaretçilerin hangi sayfalara girdiğini, nasıl kaydolduğunu ve nasıl oynadığını anlamasına yardımcı olur.', 'Reddet', 'Analize izin ver', 'Gizlilik'],
  ru: ['Аналитические cookie', 'Google Analytics помогает Quizball понять, какие страницы посещают игроки, как они регистрируются и играют.', 'Отклонить', 'Разрешить аналитику', 'Конфиденциальность'],
  pt: ['Cookies de análise', 'O Google Analytics ajuda o Quizball a entender quais páginas as pessoas visitam e como se cadastram e jogam.', 'Recusar', 'Permitir análise', 'Privacidade'],
  de: ['Analyse-Cookies', 'Google Analytics hilft Quizball zu verstehen, welche Seiten Menschen besuchen, wie sie sich registrieren und wie sie spielen.', 'Ablehnen', 'Analyse erlauben', 'Datenschutz'],
  id: ["Cookie analitik", "Google Analytics membantu Quizball memahami halaman yang dikunjungi orang serta cara mereka mendaftar dan bermain.", "Tolak", "Izinkan analitik", "Kebijakan privasi"],
  ar: ["ملفات تعريف الارتباط للتحليلات", "تساعد Google Analytics Quizball على فهم الصفحات التي يزورها المستخدمون، وكيفية تسجيلهم ولعبهم.", "رفض", "السماح بالتحليلات", "سياسة الخصوصية"],
  it: ["Cookie analitici", "Google Analytics aiuta Quizball a capire quali pagine visitano le persone e come si registrano e giocano.", "Rifiuta", "Consenti i cookie analitici", "Informativa sulla privacy"],
  fr: ['Cookies d’analyse', 'Google Analytics aide Quizball à comprendre quelles pages les visiteurs consultent et comment ils s’inscrivent et jouent.', 'Refuser', 'Autoriser l’analyse', 'Confidentialité'],
  el: ['Cookie ανάλυσης', 'Το Google Analytics βοηθά το Quizball να κατανοήσει ποιες σελίδες επισκέπτονται οι παίκτες και πώς εγγράφονται και παίζουν.', 'Απόρριψη', 'Αποδοχή ανάλυσης', 'Απόρρητο'],
};

function useChoice() {
  return useSyncExternalStore(subscribeToGoogleAnalyticsChoice, googleAnalyticsChoice, () => undefined);
}

/** Searching for a match and playing one: the notice would cover their buttons on a phone, so it waits for the next page. */
const PLAYING = new RegExp(`^/(${[
  'online/', 'ranked2', 'orshabatoba', 'sala/', 'friend/room/', 'daily/challenges/', 'game', 'duelo',
  'sky-shot', 'auction', 'tic-tac-toe', 'football-grid', 'football-chess',
  'buscaminas', 'codenames', 'conexiones-futboleras', 'daily-grid', 'dato-falso-futbolero', 'football-darts-501',
  'football-draft', 'football-tenable', 'guess-the-goal', 'horserace', 'minuto', 'missing-xi', 'ortak-futbolcu',
  'pistas', 'son-harfle', 'ultimo', 'free-kicks', 'road-to-goal', 'squad-spin', 'trivia-mines',
].map((path) => (path.endsWith('/') ? `${path}.+` : `${path}(/.*)?`)).join('|')})$`);

export function GoogleAnalyticsConsent() {
  const pathname = usePathname() ?? '/';
  const choice = useChoice();
  const headingId = useId();
  const locale = localeFromPathname(pathname);
  const [heading, body, decline, accept, privacy] = COPY[locale];

  useEffect(() => {
    trackGooglePageView();
  }, [pathname, choice]);

  if (choice !== null || PLAYING.test(pathname) || !isGoogleAnalyticsPath(pathname) || /^\/[a-z]{2}\/privacy\/?$/.test(pathname)) return null;

  return (
    <section className={styles.notice} aria-labelledby={headingId}>
      <h2 id={headingId}>{heading}</h2>
      <p>{body} <Link href={`/${locale}/privacy`} prefetch={false}>{privacy}</Link></p>
      <div className={styles.choices}>
        <button type="button" onClick={() => setGoogleAnalyticsChoice('denied')}>{decline}</button>
        <button type="button" onClick={() => setGoogleAnalyticsChoice('granted')}>{accept}</button>
      </div>
    </section>
  );
}

export function GoogleAnalyticsPrivacySettings({ locale }: { locale: Locale }) {
  const choice = useChoice();
  if (choice === undefined || !googleAnalyticsId(window.location.hostname)) return null;
  const [heading, body, decline, accept] = COPY[locale];

  return (
    <section className={styles.settings}>
      <h2>{heading}</h2>
      <p>{body}</p>
      <div className={styles.choices}>
        <button type="button" aria-pressed={choice === 'denied'} onClick={() => setGoogleAnalyticsChoice('denied')}>{decline}</button>
        <button type="button" aria-pressed={choice === 'granted'} onClick={() => setGoogleAnalyticsChoice('granted')}>{accept}</button>
      </div>
    </section>
  );
}

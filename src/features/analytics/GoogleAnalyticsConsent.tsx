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
  en: ['Analytics cookies', 'Allow Google Analytics to help Quizball understand which pages people visit and which games they start.', 'Decline', 'Allow analytics', 'Privacy policy'],
  ka: ['ანალიტიკის ქუქი-ფაილები', 'Google Analytics გვეხმარება გავიგოთ, რომელ გვერდებს სტუმრობენ და რომელ თამაშებს იწყებენ Quizball-ის მოთამაშეები.', 'უარყოფა', 'ანალიტიკის დაშვება', 'კონფიდენციალურობა'],
  es: ['Cookies de análisis', 'Permite que Google Analytics ayude a Quizball a saber qué páginas se visitan y qué juegos se empiezan.', 'Rechazar', 'Permitir análisis', 'Privacidad'],
  tr: ['Analiz çerezleri', 'Google Analytics, Quizball’ın hangi sayfaların ziyaret edildiğini ve hangi oyunların başlatıldığını anlamasına yardımcı olur.', 'Reddet', 'Analize izin ver', 'Gizlilik'],
  ru: ['Аналитические cookie', 'Google Analytics помогает Quizball понять, какие страницы посещают и какие игры запускают игроки.', 'Отклонить', 'Разрешить аналитику', 'Конфиденциальность'],
  pt: ['Cookies de análise', 'Permita que o Google Analytics ajude o Quizball a entender quais páginas as pessoas visitam e quais jogos começam.', 'Recusar', 'Permitir análise', 'Privacidade'],
  de: ['Analyse-Cookies', 'Google Analytics hilft Quizball zu verstehen, welche Seiten besucht und welche Spiele gestartet werden.', 'Ablehnen', 'Analyse erlauben', 'Datenschutz'],
  id: ["Cookie analitik", "Google Analytics membantu Quizball memahami halaman yang dikunjungi orang serta cara mereka mendaftar dan bermain.", "Tolak", "Izinkan analitik", "Kebijakan privasi"],
  ar: ["ملفات تعريف الارتباط للتحليلات", "تساعد Google Analytics Quizball على فهم الصفحات التي يزورها المستخدمون، وكيفية تسجيلهم ولعبهم.", "رفض", "السماح بالتحليلات", "سياسة الخصوصية"],
  fr: ['Cookies d’analyse', 'Google Analytics aide Quizball à comprendre quelles pages sont visitées et quels jeux sont lancés.', 'Refuser', 'Autoriser l’analyse', 'Confidentialité'],
  el: ['Cookie ανάλυσης', 'Το Google Analytics βοηθά το Quizball να κατανοήσει ποιες σελίδες επισκέπτονται οι παίκτες και ποια παιχνίδια ξεκινούν.', 'Απόρριψη', 'Αποδοχή ανάλυσης', 'Απόρρητο'],
  it: ["Cookie analitici", "Google Analytics aiuta Quizball a capire quali pagine visitano le persone e quali giochi avviano.", "Rifiuta", "Consenti i cookie analitici", "Informativa sulla privacy"],
};

function useChoice() {
  return useSyncExternalStore(subscribeToGoogleAnalyticsChoice, googleAnalyticsChoice, () => undefined);
}

export function GoogleAnalyticsConsent() {
  const pathname = usePathname() ?? '/';
  const choice = useChoice();
  const headingId = useId();
  const locale = localeFromPathname(pathname);
  const [heading, body, decline, accept, privacy] = COPY[locale];

  useEffect(() => {
    trackGooglePageView();
  }, [pathname, choice]);

  if (choice !== null || !isGoogleAnalyticsPath(pathname) || /^\/[a-z]{2}\/privacy\/?$/.test(pathname)) return null;

  return (
    <section className={styles.notice} aria-labelledby={headingId}>
      <h2 id={headingId}>{heading}</h2>
      <p>{body} <Link href={`/${locale}/privacy`}>{privacy}</Link></p>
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

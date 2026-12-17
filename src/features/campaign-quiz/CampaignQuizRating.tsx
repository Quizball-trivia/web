'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { rateCampaignQuiz } from './campaignQuiz.api';
import { trackCampaignQuizRating } from './campaignQuiz.analytics';
import type { CampaignQuizRating as Rating } from './campaignQuiz.types';
import type { Locale } from '@/lib/i18n/messages';
import { russianPlural } from './campaignQuiz.plural';
import { formatCampaignNumber } from './campaignQuiz.number';

interface CampaignQuizRatingProps {
  slug: string;
  initialRating: Rating;
  locale?: Locale;
}

export function CampaignQuizRating({ slug, initialRating, locale = 'en' }: CampaignQuizRatingProps) {
  const copy = locale === 'pt'
    ? {
        saved: 'Obrigado! Sua avaliação foi salva.',
        failed: 'Não foi possível salvar sua avaliação. Tente novamente.',
        heading: 'Que nota você dá para este quiz?',
        first: 'Seja o primeiro a avaliar.',
        rate: 'Avaliar',
        outOf: 'de 5',
        rating: 'avaliação',
        ratings: 'avaliações',
      }
    : locale === 'de'
    ? {
        saved: 'Danke — deine Bewertung wurde gespeichert.',
        failed: 'Deine Bewertung konnte nicht gespeichert werden. Bitte versuche es erneut.',
        heading: 'Wie bewertest du dieses Quiz?',
        first: 'Sei der erste Spieler, der es bewertet.',
        rate: 'Bewerten',
        outOf: 'von 5',
        rating: 'Bewertung',
        ratings: 'Bewertungen',
      }
    : locale === 'id'
    ? {
        saved: 'Terima kasih! Penilaianmu sudah disimpan.',
        failed: 'Penilaian gagal disimpan. Coba lagi.',
        heading: 'Berapa nilai yang kamu berikan untuk kuis ini?',
        first: 'Jadilah yang pertama memberi nilai.',
        rate: 'Beri nilai',
        outOf: 'dari 5',
        rating: 'penilaian',
        ratings: 'penilaian',
      }
    : locale === 'ar'
    ? {
        saved: 'شكرًا! حفظنا تقييمك.',
        failed: 'تعذر حفظ تقييمك. حاول مجددًا.',
        heading: 'كيف تقيّم هذا الاختبار؟',
        first: 'كن أول من يقيّم الاختبار.',
        rate: 'قيّم',
        outOf: 'من 5',
        rating: 'تقييم',
        ratings: 'تقييمات',
      }
    : locale === 'it'
    ? {
        saved: 'Grazie! Abbiamo salvato il tuo voto.',
        failed: 'Impossibile salvare il voto. Riprova.',
        heading: 'Che voto dai a questo quiz?',
        first: 'Dai il primo voto.',
        rate: 'Vota',
        outOf: 'su 5',
        rating: 'voto',
        ratings: 'voti',
      }
    : locale === 'fr'
    ? {
        saved: 'Merci — ta note a été enregistrée.',
        failed: 'Impossible d’enregistrer ta note. Réessaie.',
        heading: 'Quelle note donnerais-tu à ce quiz ?',
        first: 'Sois le premier joueur à le noter.',
        rate: 'Noter',
        outOf: 'sur 5',
        rating: 'note',
        ratings: 'notes',
      }
    : locale === 'el'
    ? {
        saved: 'Ευχαριστούμε — η αξιολόγησή σου αποθηκεύτηκε.',
        failed: 'Δεν μπορέσαμε να αποθηκεύσουμε την αξιολόγησή σου. Δοκίμασε ξανά.',
        heading: 'Πώς θα αξιολογούσες αυτό το κουίζ;',
        first: 'Γίνε ο πρώτος που θα το αξιολογήσει.',
        rate: 'Αξιολόγησε',
        outOf: 'στα 5',
        rating: 'αξιολόγηση',
        ratings: 'αξιολογήσεις',
      }
    : locale === 'tr'
    ? {
        saved: 'Teşekkürler, değerlendirmen kaydedildi.',
        failed: 'Değerlendirmen kaydedilemedi. Lütfen tekrar dene.',
        heading: 'Bu testi nasıl değerlendirirsin?',
        first: 'İlk değerlendirmeyi sen yap.',
        rate: 'Değerlendir',
        outOf: 'üzerinden 5',
        rating: 'değerlendirme',
        ratings: 'değerlendirme',
      }
    : locale === 'ka'
    ? {
        saved: 'მადლობა — შენი შეფასება შენახულია.',
        failed: 'შეფასების შენახვა ვერ მოხერხდა. სცადე ხელახლა.',
        heading: 'როგორ შეაფასებდი ამ ქვიზს?',
        first: 'პირველი იყავი, ვინც შეაფასებს.',
        rate: 'შეაფასე',
        outOf: '5-დან',
        rating: 'შეფასება',
        ratings: 'შეფასება',
      }
    : locale === 'ru'
    ? {
        saved: 'Спасибо — твоя оценка сохранена.',
        failed: 'Не удалось сохранить оценку. Попробуй ещё раз.',
        heading: 'Как ты оценишь эту викторину?',
        first: 'Стань первым, кто её оценит.',
        rate: 'Оценить',
        outOf: 'из 5',
        rating: 'оценка',
        ratings: 'оценок',
      }
    : locale === 'es'
    ? {
        saved: 'Gracias, hemos guardado tu valoración.',
        failed: 'No pudimos guardar tu valoración. Inténtalo de nuevo.',
        heading: '¿Cómo valorarías este quiz?',
        first: 'Sé la primera persona en valorarlo.',
        rate: 'Valorar',
        outOf: 'de 5',
        rating: 'valoración',
        ratings: 'valoraciones',
      }
    : {
        saved: 'Thanks — your rating has been saved.',
        failed: 'We could not save your rating. Please try again.',
        heading: 'How would you rate this quiz?',
        first: 'Be the first player to rate it.',
        rate: 'Rate',
        outOf: 'out of 5',
        rating: 'rating',
        ratings: 'ratings',
      };
  const [aggregate, setAggregate] = useState(initialRating);
  const [hovered, setHovered] = useState(0);
  const [selected, setSelected] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (rating: number) => {
    setSelected(rating);
    setMessage(null);
    setSubmitting(true);

    try {
      const result = await rateCampaignQuiz(slug, rating);
      setAggregate(result.rating);
      setMessage(copy.saved);
      trackCampaignQuizRating(slug, rating, result.authenticated);
    } catch {
      setSelected(0);
      setMessage(copy.failed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="quiz-rating"
      aria-labelledby="quiz-rating-heading"
      className="scroll-mt-24 rounded-[24px] border-0 bg-brand-blue px-5 py-7 text-center sm:px-8"
    >
      <h2 id="quiz-rating-heading" className="text-xl font-black text-white">
        {copy.heading}
      </h2>
      <p className="mt-1 text-sm font-semibold text-white/75">
        {aggregate.count > 0 && aggregate.average !== null
          ? `${formatCampaignNumber(aggregate.average, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${copy.outOf} · ${formatCampaignNumber(aggregate.count, locale)} ${
              locale === 'ru'
                ? russianPlural(aggregate.count, 'оценка', 'оценки', 'оценок')
                : aggregate.count === 1 ? copy.rating : copy.ratings
            }`
          : copy.first}
      </p>

      <div className="mt-4 flex justify-center gap-1" onMouseLeave={() => setHovered(0)}>
        {[1, 2, 3, 4, 5].map((rating) => {
          const filled = rating <= (hovered || selected || Math.round(aggregate.average ?? 0));
          return (
            <button
              key={rating}
              type="button"
              disabled={submitting}
              onMouseEnter={() => setHovered(rating)}
              onFocus={() => setHovered(rating)}
              onBlur={() => setHovered(0)}
              onClick={() => void submit(rating)}
              aria-label={`${copy.rate} ${rating} ${copy.outOf}`}
              className="rounded-xl p-1.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow disabled:opacity-60"
            >
              <Star
                className={`size-8 ${
                  filled
                    ? 'fill-brand-yellow text-brand-yellow'
                    : 'fill-transparent text-white/55'
                }`}
                aria-hidden
              />
            </button>
          );
        })}
      </div>

      {message ? (
        <p role="status" className="mt-3 text-sm font-semibold text-white/65">
          {message}
        </p>
      ) : null}
    </section>
  );
}

import type { Locale } from '@/lib/i18n/locale';
import { skyShotCopy, type SkyShotCopy } from '@/features/sky-shot/skyShot.copy';

const RIVAL_CHECKING: Record<Locale, string> = {
  en: 'Checking your rival’s answer…',
  ka: 'მეტოქის პასუხი მოწმდება…',
  es: 'Comprobando la respuesta de tu rival…',
  tr: 'Rakibinin cevabı kontrol ediliyor…',
  ru: 'Проверяем ответ соперника…',
  pt: 'Verificando a resposta do seu adversário…',
  de: 'Die Antwort deines Gegners wird geprüft …',
  fr: 'Vérification de la réponse de ton adversaire…',
  el: 'Ελέγχεται η απάντηση του αντιπάλου σου…',
  it: 'Stiamo verificando la risposta del tuo avversario…',
  id: 'Memeriksa jawaban lawanmu…',
  ar: 'جارٍ التحقق من إجابة خصمك…',
};

// Tic Tac Toe does not say the answer is missing from a list: it is simply being looked up.
const LOOKING_UP: Record<Locale, string> = {
  en: 'Looking it up…',
  ka: 'ინფორმაციას ვეძებთ…',
  es: 'Lo estamos buscando…',
  tr: 'Araştırılıyor…',
  ru: 'Ищем информацию…',
  pt: 'Pesquisando…',
  de: 'Wird nachgeschlagen …',
  fr: 'Recherche en cours…',
  el: 'Γίνεται αναζήτηση…',
  it: 'Lo stiamo cercando…',
  id: 'Sedang dicari…',
  ar: 'جارٍ البحث…',
};

/** The answer-check card's lines: one line throughout, "Looking it up…" for your own answer, a rival line for theirs. */
export function liveCheckCopy(locale: Locale, own: boolean): Pick<SkyShotCopy, 'sending' | 'lookingUp' | 'clockPaused'> {
  const shared = skyShotCopy(locale);
  return own
    ? { sending: LOOKING_UP[locale], lookingUp: LOOKING_UP[locale], clockPaused: shared.clockPaused }
    : { sending: RIVAL_CHECKING[locale], lookingUp: RIVAL_CHECKING[locale], clockPaused: shared.clockPaused };
}

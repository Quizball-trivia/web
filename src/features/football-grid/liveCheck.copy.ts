import type { Locale } from '@/lib/i18n/locale';
import type { ErrorPayload } from '@/lib/realtime/socket.types';
import type { SkyShotCopy } from '@/features/sky-shot/skyShot.copy';

// Sky Shot's own line, written again here: its file holds that whole game's words.
const CLOCK_PAUSED: Record<Locale, string> = {
  en: 'Your clock is paused',
  ka: 'დრო გაჩერებულია',
  es: 'Tu tiempo está en pausa',
  tr: 'Süren durduruldu',
  ru: 'Время остановлено',
  pt: 'Seu tempo está pausado',
  de: 'Deine Zeit ist angehalten',
  id: 'Waktumu dijeda',
  ar: 'وقتك متوقف',
  it: 'Il tuo tempo è in pausa',
  fr: 'Ton chrono est en pause',
  el: 'Ο χρόνος σου έχει σταματήσει',
};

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
  return own
    ? { sending: LOOKING_UP[locale], lookingUp: LOOKING_UP[locale], clockPaused: CLOCK_PAUSED[locale] }
    : { sending: RIVAL_CHECKING[locale], lookingUp: RIVAL_CHECKING[locale], clockPaused: CLOCK_PAUSED[locale] };
}

// Repeating the same name almost never helps, so the player is pointed to another one.
const NOT_CONFIRMED: Record<Locale, string> = {
  en: 'We couldn’t confirm this footballer. Try another one.',
  ka: 'ეს ფეხბურთელი ვერ დავადასტურეთ. სცადე სხვა.',
  es: 'No hemos podido confirmar a este futbolista. Prueba con otro.',
  tr: 'Bu futbolcuyu doğrulayamadık. Başka birini dene.',
  ru: 'Не удалось подтвердить этого футболиста. Попробуй другого.',
  pt: 'Não conseguimos confirmar este jogador. Tente outro.',
  de: 'Dieser Fußballer ließ sich nicht bestätigen. Versuche einen anderen.',
  fr: 'Impossible de confirmer ce footballeur. Essaies-en un autre.',
  el: 'Δεν μπορέσαμε να επιβεβαιώσουμε αυτόν τον ποδοσφαιριστή. Δοκίμασε άλλον.',
  it: 'Non siamo riusciti a confermare questo calciatore. Provane un altro.',
  id: 'Pesepak bola ini tidak bisa dipastikan. Coba yang lain.',
  ar: 'تعذّر علينا تأكيد هذا اللاعب. جرّب لاعبًا آخر.',
};

/** What to say inside the open answer box when a typed name came back undecided and the turn goes on; null for any other error. */
export function undecidedAnswerNotice(error: ErrorPayload | null, locale: Locale): string | null {
  const gridCode = error?.meta?.gridCode;
  if (gridCode === 'GRID_JUDGE_UNAVAILABLE') return NOT_CONFIRMED[locale];
  // The server already wrote this one in the player's language.
  return gridCode === 'GRID_CHECK_SPELLING' ? error!.message : null;
}

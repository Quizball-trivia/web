"use client";

import { useLocale } from "@/contexts/LocaleContext";
import type { Locale } from "@/lib/i18n/locale-config";

/** The Season Pass's paid side ("Premium": every cosmetic now; the free track stays level by level). */
export interface PassCopy {
  name: string;
  premium: string;
  headline: string;
  headlineShort: string;
  orFree: string;
  orFreeShort: string;
  get: string;
  /** The ticket stub's button and the sheet's pay button (replaces "Get Premium", owner 12-03). */
  unlock: string;
  active: string;
  activeLine: string;
  sheetTitle: string;
  keeps: string;
  owned: string;
  included: string;
  ownedSplit: string;
  freeAt: string;
  unlocked: string;
  rewardsUnlocked: string;
  skip: string;
  go: string;
  levelUnlocked: string;
  orLevel: string;
  level: string;
  unlockNow: string;
  allYours: string;
  refunded: string;
  processing: string;
  storeLine: string;
  open: string;
}

const en: PassCopy = {
  name: "Season Pass",
  premium: "Premium",
  headline: "Unlock all {n} cosmetics now",
  headlineShort: "All {n} cosmetics now",
  orFree: "Or earn them free, level by level.",
  orFreeShort: "Earn them free by level.",
  get: "Get Premium",
  unlock: "Unlock all",
  active: "Premium active",
  activeLine: "All {n} cosmetics unlocked",
  sheetTitle: "All {n} Season 3 cosmetics",
  keeps: "Titles, the badge, coins and helplines unlock by level.",
  owned: "Owned",
  included: "All {n} included with Premium",
  ownedSplit: "{owned} owned · {left} to unlock now",
  freeAt: "Free at L{n}",
  unlocked: "Premium unlocked",
  rewardsUnlocked: "{n} cosmetics are yours",
  skip: "Skip",
  go: "Let's go",
  levelUnlocked: "Level {n} unlocked",
  orLevel: "Pass or L{n}",
  level: "L{n}",
  unlockNow: "Unlock now with Premium",
  allYours: "Every Season Pass cosmetic is already yours",
  refunded: "Your Premium was refunded",
  processing: "Confirming your payment…",
  storeLine: "Unlock {n} cosmetics now",
  open: "Open",
};

const de: PassCopy = {
  name: "Saisonpass",
  premium: "Premium",
  headline: "Alle {n} Kosmetik-Items sofort freischalten",
  headlineShort: "Alle {n} Items sofort",
  orFree: "Oder gratis erspielen, Stufe für Stufe.",
  orFreeShort: "Oder gratis über die Stufe.",
  get: "Premium holen",
  unlock: "Alles freischalten",
  active: "Premium aktiv",
  activeLine: "Alle {n} Kosmetik-Items freigeschaltet",
  sheetTitle: "Alle {n} Kosmetik-Items der Saison 3",
  keeps: "Titel, Abzeichen, Münzen und Joker gibt es weiter über die Stufe.",
  owned: "Im Besitz",
  included: "Alle {n} in Premium enthalten",
  ownedSplit: "{owned} im Besitz · {left} sofort freischalten",
  freeAt: "Gratis ab St. {n}",
  unlocked: "Premium freigeschaltet",
  rewardsUnlocked: "{n} Kosmetik-Items gehören dir",
  skip: "Überspringen",
  go: "Los geht's",
  levelUnlocked: "Stufe {n} freigeschaltet",
  orLevel: "Pass oder St. {n}",
  level: "St. {n}",
  unlockNow: "Jetzt mit Premium freischalten",
  allYours: "Alle Saisonpass-Items gehören dir schon",
  refunded: "Dein Premium wurde erstattet",
  processing: "Zahlung wird bestätigt…",
  storeLine: "{n} Kosmetik-Items sofort freischalten",
  open: "Öffnen",
};

const el: PassCopy = {
  name: "Πάσο σεζόν",
  premium: "Premium",
  headline: "Ξεκλείδωσε και τα {n} διακοσμητικά τώρα",
  headlineShort: "Και τα {n} τώρα",
  orFree: "Ή κέρδισέ τα δωρεάν, επίπεδο με επίπεδο.",
  orFreeShort: "Ή δωρεάν με το επίπεδο.",
  get: "Πάρε το Premium",
  unlock: "Ξεκλείδωσε τα όλα",
  active: "Premium ενεργό",
  activeLine: "Και τα {n} διακοσμητικά ξεκλειδώθηκαν",
  sheetTitle: "Και τα {n} διακοσμητικά της Σεζόν 3",
  keeps: "Τίτλοι, σήμα, νομίσματα και βοήθειες ξεκλειδώνουν με το επίπεδο.",
  owned: "Το έχεις",
  included: "Και τα {n} περιλαμβάνονται στο Premium",
  ownedSplit: "{owned} τα έχεις · {left} ξεκλειδώνουν τώρα",
  freeAt: "Δωρεάν στο Ε{n}",
  unlocked: "Το Premium ξεκλειδώθηκε",
  rewardsUnlocked: "{n} διακοσμητικά είναι δικά σου",
  skip: "Παράλειψη",
  go: "Πάμε",
  levelUnlocked: "Το επίπεδο {n} ξεκλειδώθηκε",
  orLevel: "Πάσο ή Ε{n}",
  level: "Ε{n}",
  unlockNow: "Ξεκλείδωσέ το τώρα με Premium",
  allYours: "Όλα τα διακοσμητικά του Πάσου είναι ήδη δικά σου",
  refunded: "Το Premium σου επιστράφηκε",
  processing: "Επιβεβαιώνουμε την πληρωμή…",
  storeLine: "Ξεκλείδωσε {n} διακοσμητικά τώρα",
  open: "Άνοιγμα",
};

const es: PassCopy = {
  name: "Pase de temporada",
  premium: "Premium",
  headline: "Desbloquea los {n} cosméticos ya",
  headlineShort: "Los {n} cosméticos ya",
  orFree: "O gánalos gratis, nivel a nivel.",
  orFreeShort: "O gratis por nivel.",
  get: "Conseguir Premium",
  unlock: "Desbloquear todo",
  active: "Premium activo",
  activeLine: "Los {n} cosméticos desbloqueados",
  sheetTitle: "Los {n} cosméticos de la Temporada 3",
  keeps: "Títulos, insignia, monedas y comodines se desbloquean por nivel.",
  owned: "Lo tienes",
  included: "Los {n} incluidos en Premium",
  ownedSplit: "{owned} tuyos · {left} por desbloquear ya",
  freeAt: "Gratis en N{n}",
  unlocked: "Premium desbloqueado",
  rewardsUnlocked: "{n} cosméticos son tuyos",
  skip: "Saltar",
  go: "¡Vamos!",
  levelUnlocked: "Nivel {n} desbloqueado",
  orLevel: "Pase o N{n}",
  level: "N{n}",
  unlockNow: "Desbloquéalo ya con Premium",
  allYours: "Ya tienes todos los cosméticos del Pase",
  refunded: "Tu Premium fue reembolsado",
  processing: "Confirmando tu pago…",
  storeLine: "Desbloquea {n} cosméticos ya",
  open: "Abrir",
};

const it: PassCopy = {
  name: "Pass stagionale",
  premium: "Premium",
  headline: "Sblocca subito tutti gli {n} oggetti estetici",
  headlineShort: "Tutti i {n} elementi estetici, subito",
  orFree: "Oppure ottienili gratis, livello dopo livello.",
  orFreeShort: "Ottienili gratis salendo di livello.",
  get: "Ottieni Premium",
  unlock: "Sblocca tutto",
  active: "Premium attivo",
  activeLine: "Tutti i {n} elementi estetici sbloccati",
  sheetTitle: "Tutti i {n} elementi estetici della Stagione 3",
  keeps: "Titoli, distintivo, monete e aiuti si sbloccano salendo di livello.",
  owned: "Già ottenuti",
  included: "Tutti i {n} inclusi con Premium",
  ownedSplit: "{owned} già ottenuti · {left} da sbloccare ora",
  freeAt: "Gratis al livello {n}",
  unlocked: "Premium sbloccato",
  rewardsUnlocked: "Hai {n} elementi estetici",
  skip: "Salta",
  go: "Andiamo",
  levelUnlocked: "Livello {n} sbloccato",
  orLevel: "Pass o livello {n}",
  level: "L{n}",
  unlockNow: "Sblocca ora con Premium",
  allYours: "Hai già tutti gli elementi estetici del Pass stagionale",
  refunded: "Il tuo acquisto Premium è stato rimborsato",
  processing: "Conferma del pagamento in corso…",
  storeLine: "Sblocca subito {n} elementi estetici",
  open: "Apri",
};

const fr: PassCopy = {
  name: "Pass de saison",
  premium: "Premium",
  headline: "Débloque les {n} cosmétiques maintenant",
  headlineShort: "Les {n} cosmétiques maintenant",
  orFree: "Ou gagne-les gratuitement, niveau par niveau.",
  orFreeShort: "Ou gratuits par niveau.",
  get: "Prendre Premium",
  unlock: "Tout débloquer",
  active: "Premium actif",
  activeLine: "Les {n} cosmétiques débloqués",
  sheetTitle: "Les {n} cosmétiques de la Saison 3",
  keeps: "Titres, badge, pièces et jokers se débloquent par niveau.",
  owned: "Possédé",
  included: "Les {n} inclus avec Premium",
  ownedSplit: "{owned} possédés · {left} à débloquer",
  freeAt: "Gratuit au N{n}",
  unlocked: "Premium débloqué",
  rewardsUnlocked: "{n} cosmétiques sont à toi",
  skip: "Passer",
  go: "C’est parti",
  levelUnlocked: "Niveau {n} débloqué",
  orLevel: "Pass ou N{n}",
  level: "N{n}",
  unlockNow: "Débloque-le maintenant avec Premium",
  allYours: "Tous les cosmétiques du Pass sont déjà à toi",
  refunded: "Ton Premium a été remboursé",
  processing: "Confirmation du paiement…",
  storeLine: "Débloque {n} cosmétiques maintenant",
  open: "Ouvrir",
};

const ka: PassCopy = {
  name: "სეზონის საშვი",
  premium: "პრემიუმი",
  headline: "გახსენი {n}-ვე კოსმეტიკა ახლავე",
  headlineShort: "{n}-ვე კოსმეტიკა ახლავე",
  orFree: "ან მოიპოვე უფასოდ, დონე-დონე.",
  orFreeShort: "ან უფასოდ, დონით.",
  get: "აიღე პრემიუმი",
  unlock: "გახსენი ყველა",
  active: "პრემიუმი აქტიურია",
  activeLine: "{n}-ვე კოსმეტიკა გახსნილია",
  sheetTitle: "სეზონი 3-ის {n}-ვე კოსმეტიკა",
  keeps: "ტიტულები, ნიშანი, მონეტები და დახმარებები დონით იხსნება.",
  owned: "შენია",
  included: "{n}-ვე შედის პრემიუმში",
  ownedSplit: "{owned} შენია · {left} იხსნება ახლავე",
  freeAt: "უფასოდ დ{n}-ზე",
  unlocked: "პრემიუმი გაიხსნა",
  rewardsUnlocked: "{n} კოსმეტიკა შენია",
  skip: "გამოტოვება",
  go: "წავედით",
  levelUnlocked: "დონე {n} გაიხსნა",
  orLevel: "საშვი ან დ{n}",
  level: "დ{n}",
  unlockNow: "გახსენი ახლავე პრემიუმით",
  allYours: "საშვის ყველა კოსმეტიკა უკვე შენია",
  refunded: "პრემიუმის თანხა დაგიბრუნდა",
  processing: "გადახდას ვადასტურებთ…",
  storeLine: "გახსენი {n} კოსმეტიკა ახლავე",
  open: "გახსნა",
};

const pt: PassCopy = {
  name: "Passe de temporada",
  premium: "Premium",
  headline: "Desbloqueie os {n} cosméticos agora",
  headlineShort: "Os {n} cosméticos agora",
  orFree: "Ou ganhe de graça, nível por nível.",
  orFreeShort: "Ou de graça por nível.",
  get: "Pegar Premium",
  unlock: "Desbloquear tudo",
  active: "Premium ativo",
  activeLine: "Os {n} cosméticos desbloqueados",
  sheetTitle: "Os {n} cosméticos da Temporada 3",
  keeps: "Títulos, emblema, moedas e ajudas desbloqueiam por nível.",
  owned: "Seu",
  included: "Os {n} incluídos no Premium",
  ownedSplit: "{owned} seus · {left} para desbloquear agora",
  freeAt: "Grátis no N{n}",
  unlocked: "Premium desbloqueado",
  rewardsUnlocked: "{n} cosméticos são seus",
  skip: "Pular",
  go: "Bora",
  levelUnlocked: "Nível {n} desbloqueado",
  orLevel: "Passe ou N{n}",
  level: "N{n}",
  unlockNow: "Desbloqueie agora com Premium",
  allYours: "Todos os cosméticos do Passe já são seus",
  refunded: "Seu Premium foi reembolsado",
  processing: "Confirmando seu pagamento…",
  storeLine: "Desbloqueie {n} cosméticos agora",
  open: "Abrir",
};

const ru: PassCopy = {
  name: "Сезонный пропуск",
  premium: "Премиум",
  headline: "Открой все {n} украшений сразу",
  headlineShort: "Все {n} украшений сразу",
  orFree: "Или получай их бесплатно, уровень за уровнем.",
  orFreeShort: "Или бесплатно по уровню.",
  get: "Взять Премиум",
  unlock: "Открыть всё",
  active: "Премиум активен",
  activeLine: "Все {n} украшений открыты",
  sheetTitle: "Все {n} украшений Сезона 3",
  keeps: "Титулы, значок, монеты и подсказки открываются по уровню.",
  owned: "Есть",
  included: "Все {n} входят в Премиум",
  ownedSplit: "Есть: {owned} · откроется сейчас: {left}",
  freeAt: "Бесплатно на ур. {n}",
  unlocked: "Премиум открыт",
  rewardsUnlocked: "Украшений теперь твоих: {n}",
  skip: "Пропустить",
  go: "Вперёд",
  levelUnlocked: "Уровень {n} открыт",
  orLevel: "Пропуск или ур. {n}",
  level: "Ур. {n}",
  unlockNow: "Открой сейчас с Премиумом",
  allYours: "Все украшения пропуска уже твои",
  refunded: "Деньги за Премиум возвращены",
  processing: "Подтверждаем оплату…",
  storeLine: "Открой {n} украшений сразу",
  open: "Открыть",
};

const tr: PassCopy = {
  name: "Sezon Kartı",
  premium: "Premium",
  headline: "{n} kozmetiğin hepsini şimdi aç",
  headlineShort: "{n} kozmetiğin hepsi şimdi",
  orFree: "Ya da seviye seviye ücretsiz kazan.",
  orFreeShort: "Ya da seviyeyle ücretsiz.",
  get: "Premium al",
  unlock: "Hepsini aç",
  active: "Premium aktif",
  activeLine: "{n} kozmetiğin hepsi açıldı",
  sheetTitle: "Sezon 3’ün {n} kozmetiğinin hepsi",
  keeps: "Unvanlar, rozet, jetonlar ve jokerler seviyeyle açılır.",
  owned: "Sende",
  included: "{n} kozmetiğin hepsi Premium’da",
  ownedSplit: "{owned} sende · {left} hemen açılır",
  freeAt: "S{n}’de ücretsiz",
  unlocked: "Premium açıldı",
  rewardsUnlocked: "{n} kozmetik artık senin",
  skip: "Geç",
  go: "Hadi",
  levelUnlocked: "Seviye {n} açıldı",
  orLevel: "Kart ya da S{n}",
  level: "S{n}",
  unlockNow: "Premium ile hemen aç",
  allYours: "Kartın tüm kozmetikleri zaten senin",
  refunded: "Premium ücretin iade edildi",
  processing: "Ödemen onaylanıyor…",
  storeLine: "{n} kozmetiği hemen aç",
  open: "Aç",
};

export const PASS_COPY: Record<Locale, PassCopy> = { en, de, el, es, it, fr, ka, pt, ru, tr };

export function usePassCopy(): { copy: PassCopy; locale: Locale } {
  const { locale } = useLocale();
  return { copy: PASS_COPY[locale] ?? en, locale };
}

"use client";

import { useLocale } from "@/contexts/LocaleContext";
import type { Locale } from "@/lib/i18n/locale-config";

export interface PassCopy {
  name: string;
  tag: string;
  get: string;
  getPrice: string;
  unlockAll: string;
  worth: string;
  orLevel: string;
  level: string;
  active: string;
  activeLine: string;
  freeTrack: string;
  freeTrackLine: string;
  youGet: string;
  keeps: string;
  unlocked: string;
  rewardsUnlocked: string;
  skip: string;
  go: string;
  itemUnlocked: string;
  unlockNow: string;
  allYours: string;
  refunded: string;
  processing: string;
}

const en: PassCopy = {
  name: "Season Pass",
  tag: "All access · Season 3",
  get: "Get Season Pass",
  getPrice: "Get Season Pass · {price}",
  unlockAll: "Unlock all {n} rewards now",
  worth: "{coins} coins of store value",
  orLevel: "Pass or L{n}",
  level: "L{n}",
  active: "Season Pass active",
  activeLine: "All {n} rewards unlocked",
  freeTrack: "Free track",
  freeTrackLine: "Coins, helplines and titles keep coming with your Road level",
  youGet: "Unlocks now",
  keeps: "Coins, helplines and titles still come with your Road level.",
  unlocked: "Season Pass unlocked",
  rewardsUnlocked: "{n} rewards unlocked",
  skip: "Skip",
  go: "Let's go",
  itemUnlocked: "Unlocked",
  unlockNow: "Unlock now with the Season Pass",
  allYours: "Every Road reward is already yours",
  refunded: "Your Season Pass was refunded",
  processing: "Confirming your payment…",
};

const de: PassCopy = {
  name: "Saisonpass",
  tag: "Alle Bereiche · Saison 3",
  get: "Saisonpass holen",
  getPrice: "Saisonpass holen · {price}",
  unlockAll: "Alle {n} Belohnungen sofort freischalten",
  worth: "{coins} Münzen Shopwert",
  orLevel: "Pass oder St. {n}",
  level: "St. {n}",
  active: "Saisonpass aktiv",
  activeLine: "Alle {n} Belohnungen freigeschaltet",
  freeTrack: "Gratis-Weg",
  freeTrackLine: "Münzen, Joker und Titel gibt es weiter mit deiner Saisonweg-Stufe",
  youGet: "Sofort freigeschaltet",
  keeps: "Münzen, Joker und Titel gibt es weiter mit deiner Saisonweg-Stufe.",
  unlocked: "Saisonpass freigeschaltet",
  rewardsUnlocked: "{n} Belohnungen freigeschaltet",
  skip: "Überspringen",
  go: "Los geht's",
  itemUnlocked: "Freigeschaltet",
  unlockNow: "Jetzt mit dem Saisonpass freischalten",
  allYours: "Alle Saisonweg-Belohnungen gehören dir schon",
  refunded: "Dein Saisonpass wurde erstattet",
  processing: "Zahlung wird bestätigt…",
};

const el: PassCopy = {
  name: "Πάσο σεζόν",
  tag: "Πλήρης πρόσβαση · Σεζόν 3",
  get: "Πάρε το Πάσο σεζόν",
  getPrice: "Πάρε το Πάσο σεζόν · {price}",
  unlockAll: "Ξεκλείδωσε και τις {n} ανταμοιβές τώρα",
  worth: "Αξία καταστήματος {coins} νομίσματα",
  orLevel: "Πάσο ή Ε{n}",
  level: "Ε{n}",
  active: "Πάσο σεζόν ενεργό",
  activeLine: "Και οι {n} ανταμοιβές ξεκλειδώθηκαν",
  freeTrack: "Δωρεάν διαδρομή",
  freeTrackLine: "Νομίσματα, βοήθειες και τίτλοι συνεχίζουν με το επίπεδό σου",
  youGet: "Ξεκλειδώνει τώρα",
  keeps: "Νομίσματα, βοήθειες και τίτλοι έρχονται ακόμα με το επίπεδο Δρόμου.",
  unlocked: "Το Πάσο σεζόν ξεκλειδώθηκε",
  rewardsUnlocked: "{n} ανταμοιβές ξεκλειδώθηκαν",
  skip: "Παράλειψη",
  go: "Πάμε",
  itemUnlocked: "Ξεκλειδώθηκε",
  unlockNow: "Ξεκλείδωσέ το τώρα με το Πάσο σεζόν",
  allYours: "Όλες οι ανταμοιβές του Δρόμου είναι ήδη δικές σου",
  refunded: "Το Πάσο σεζόν σου επιστράφηκε",
  processing: "Επιβεβαιώνουμε την πληρωμή…",
};

const es: PassCopy = {
  name: "Pase de temporada",
  tag: "Acceso total · Temporada 3",
  get: "Conseguir el Pase",
  getPrice: "Conseguir el Pase · {price}",
  unlockAll: "Desbloquea las {n} recompensas ya",
  worth: "{coins} monedas en valor de tienda",
  orLevel: "Pase o N{n}",
  level: "N{n}",
  active: "Pase de temporada activo",
  activeLine: "Las {n} recompensas desbloqueadas",
  freeTrack: "Camino gratis",
  freeTrackLine: "Monedas, comodines y títulos siguen llegando con tu nivel",
  youGet: "Se desbloquea ya",
  keeps: "Monedas, comodines y títulos siguen llegando con tu nivel del Camino.",
  unlocked: "Pase de temporada desbloqueado",
  rewardsUnlocked: "{n} recompensas desbloqueadas",
  skip: "Saltar",
  go: "¡Vamos!",
  itemUnlocked: "Desbloqueado",
  unlockNow: "Desbloquéalo ya con el Pase de temporada",
  allYours: "Ya tienes todas las recompensas del Camino",
  refunded: "Tu Pase de temporada fue reembolsado",
  processing: "Confirmando tu pago…",
};

const fr: PassCopy = {
  name: "Pass de saison",
  tag: "Accès total · Saison 3",
  get: "Obtenir le Pass",
  getPrice: "Obtenir le Pass · {price}",
  unlockAll: "Débloque les {n} récompenses maintenant",
  worth: "{coins} pièces de valeur en boutique",
  orLevel: "Pass ou N{n}",
  level: "N{n}",
  active: "Pass de saison actif",
  activeLine: "Les {n} récompenses débloquées",
  freeTrack: "Parcours gratuit",
  freeTrackLine: "Pièces, jokers et titres arrivent toujours avec ton niveau",
  youGet: "Débloqué tout de suite",
  keeps: "Pièces, jokers et titres arrivent toujours avec ton niveau de Route.",
  unlocked: "Pass de saison débloqué",
  rewardsUnlocked: "{n} récompenses débloquées",
  skip: "Passer",
  go: "C'est parti",
  itemUnlocked: "Débloqué",
  unlockNow: "Débloque-le maintenant avec le Pass de saison",
  allYours: "Toutes les récompenses de la Route sont déjà à toi",
  refunded: "Ton Pass de saison a été remboursé",
  processing: "Confirmation du paiement…",
};

const ka: PassCopy = {
  name: "სეზონის საშვი",
  tag: "სრული წვდომა · სეზონი 3",
  get: "აიღე სეზონის საშვი",
  getPrice: "აიღე სეზონის საშვი · {price}",
  unlockAll: "გახსენი {n}-ვე ჯილდო ახლავე",
  worth: "მაღაზიის ღირებულება {coins} მონეტა",
  orLevel: "საშვი ან დ{n}",
  level: "დ{n}",
  active: "სეზონის საშვი აქტიურია",
  activeLine: "{n}-ვე ჯილდო გახსნილია",
  freeTrack: "უფასო გზა",
  freeTrackLine: "მონეტები, დახმარებები და ტიტულები კვლავ დონესთან ერთად მოდის",
  youGet: "ახლავე იხსნება",
  keeps: "მონეტები, დახმარებები და ტიტულები კვლავ გზის დონესთან ერთად მოდის.",
  unlocked: "სეზონის საშვი გახსნილია",
  rewardsUnlocked: "{n} ჯილდო გაიხსნა",
  skip: "გამოტოვება",
  go: "წავედით",
  itemUnlocked: "გაიხსნა",
  unlockNow: "გახსენი ახლავე სეზონის საშვით",
  allYours: "გზის ყველა ჯილდო უკვე შენია",
  refunded: "სეზონის საშვის თანხა დაგიბრუნდა",
  processing: "გადახდას ვადასტურებთ…",
};

const pt: PassCopy = {
  name: "Passe de temporada",
  tag: "Acesso total · Temporada 3",
  get: "Pegar o Passe",
  getPrice: "Pegar o Passe · {price}",
  unlockAll: "Desbloqueie as {n} recompensas agora",
  worth: "{coins} moedas em valor de loja",
  orLevel: "Passe ou N{n}",
  level: "N{n}",
  active: "Passe de temporada ativo",
  activeLine: "As {n} recompensas desbloqueadas",
  freeTrack: "Trilha grátis",
  freeTrackLine: "Moedas, ajudas e títulos continuam vindo com seu nível",
  youGet: "Desbloqueia agora",
  keeps: "Moedas, ajudas e títulos continuam vindo com seu nível da Estrada.",
  unlocked: "Passe de temporada desbloqueado",
  rewardsUnlocked: "{n} recompensas desbloqueadas",
  skip: "Pular",
  go: "Bora",
  itemUnlocked: "Desbloqueado",
  unlockNow: "Desbloqueie agora com o Passe de temporada",
  allYours: "Todas as recompensas da Estrada já são suas",
  refunded: "Seu Passe de temporada foi reembolsado",
  processing: "Confirmando seu pagamento…",
};

const ru: PassCopy = {
  name: "Сезонный пропуск",
  tag: "Полный доступ · Сезон 3",
  get: "Взять пропуск",
  getPrice: "Взять пропуск · {price}",
  unlockAll: "Открой все {n} наград сразу",
  worth: "{coins} монет по ценам магазина",
  orLevel: "Пропуск или ур. {n}",
  level: "Ур. {n}",
  active: "Сезонный пропуск активен",
  activeLine: "Все {n} наград открыты",
  freeTrack: "Бесплатный путь",
  freeTrackLine: "Монеты, подсказки и титулы по-прежнему дают за уровень",
  youGet: "Откроется сразу",
  keeps: "Монеты, подсказки и титулы по-прежнему дают за уровень Дороги.",
  unlocked: "Сезонный пропуск открыт",
  rewardsUnlocked: "Открыто наград: {n}",
  skip: "Пропустить",
  go: "Вперёд",
  itemUnlocked: "Открыто",
  unlockNow: "Открой сейчас с Сезонным пропуском",
  allYours: "Все награды Дороги уже твои",
  refunded: "Деньги за Сезонный пропуск возвращены",
  processing: "Подтверждаем оплату…",
};

const tr: PassCopy = {
  name: "Sezon Kartı",
  tag: "Tam erişim · Sezon 3",
  get: "Sezon Kartını al",
  getPrice: "Sezon Kartını al · {price}",
  unlockAll: "{n} ödülün hepsini şimdi aç",
  worth: "{coins} jeton mağaza değeri",
  orLevel: "Kart ya da S{n}",
  level: "S{n}",
  active: "Sezon Kartı aktif",
  activeLine: "{n} ödülün hepsi açıldı",
  freeTrack: "Ücretsiz yol",
  freeTrackLine: "Jetonlar, jokerler ve unvanlar seviyenle gelmeye devam eder",
  youGet: "Hemen açılır",
  keeps: "Jetonlar, jokerler ve unvanlar Yol seviyenle gelmeye devam eder.",
  unlocked: "Sezon Kartı açıldı",
  rewardsUnlocked: "{n} ödül açıldı",
  skip: "Geç",
  go: "Hadi",
  itemUnlocked: "Açıldı",
  unlockNow: "Sezon Kartı ile hemen aç",
  allYours: "Yolun tüm ödülleri zaten senin",
  refunded: "Sezon Kartı ücretin iade edildi",
  processing: "Ödemen onaylanıyor…",
};

export const PASS_COPY: Record<Locale, PassCopy> = { en, de, el, es, fr, ka, pt, ru, tr };

export function usePassCopy(): { copy: PassCopy; locale: Locale } {
  const { locale } = useLocale();
  return { copy: PASS_COPY[locale] ?? en, locale };
}

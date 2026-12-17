import type { Locale } from '@/lib/i18n/messages';

/** Said when a new auction cannot start, with a way out. */
export const AUCTION_STUCK_COPY: Record<Locale, { inRoom: string; openRoom: string; stillBusy: string }> = {
  en: { inRoom: 'You are still in a friend room. Leave it to play online.', openRoom: 'Open the room', stillBusy: 'We could not get you back into your match yet.' },
  ka: { inRoom: 'ჯერ კიდევ მეგობრების ოთახში ხარ. ონლაინ სათამაშოდ დატოვე ის.', openRoom: 'ოთახის გახსნა', stillBusy: 'შენს მატჩში დაბრუნება ჯერ ვერ მოხერხდა.' },
  es: { inRoom: 'Sigues en una sala de amigos. Sal de ella para jugar en línea.', openRoom: 'Abrir la sala', stillBusy: 'Todavía no hemos podido devolverte a tu partida.' },
  tr: { inRoom: 'Hâlâ bir arkadaş odasındasın. Çevrim içi oynamak için odadan çık.', openRoom: 'Odayı aç', stillBusy: 'Seni henüz maçına geri alamadık.' },
  ru: { inRoom: 'Ты ещё в комнате с друзьями. Выйди из неё, чтобы играть онлайн.', openRoom: 'Открыть комнату', stillBusy: 'Пока не удалось вернуть тебя в матч.' },
  pt: { inRoom: 'Você ainda está em uma sala de amigos. Saia dela para jogar on-line.', openRoom: 'Abrir a sala', stillBusy: 'Ainda não conseguimos levar você de volta à partida.' },
  de: { inRoom: 'Du bist noch in einem Freundesraum. Verlasse ihn, um online zu spielen.', openRoom: 'Raum öffnen', stillBusy: 'Wir konnten dich noch nicht in dein Match zurückbringen.' },
  fr: { inRoom: 'Tu es encore dans un salon entre amis. Quitte-le pour jouer en ligne.', openRoom: 'Ouvrir le salon', stillBusy: 'Impossible de te ramener dans ton match pour l’instant.' },
  el: { inRoom: 'Είσαι ακόμα σε δωμάτιο φίλων. Βγες από αυτό για να παίξεις online.', openRoom: 'Άνοιγμα δωματίου', stillBusy: 'Δεν καταφέραμε ακόμα να σε επιστρέψουμε στον αγώνα σου.' },
  ar: { inRoom: "ما زلت في غرفة أصدقاء. غادرها للعب عبر الإنترنت.", openRoom: "افتح الغرفة", stillBusy: "لم نتمكن من إعادتك إلى مباراتك بعد." },
  it: { inRoom: 'Sei ancora in una stanza con amici. Esci per giocare online.', openRoom: 'Apri la stanza', stillBusy: 'Non siamo ancora riusciti a riportarti nella tua partita.' },
  id: { inRoom: 'Kamu masih di ruang teman. Keluar dulu untuk bermain online.', openRoom: 'Buka ruangan', stillBusy: 'Kami belum bisa mengembalikanmu ke pertandinganmu.' },
};

import { useLocale } from "@/contexts/LocaleContext";
import type { ClueNames } from "./DetectivePaper";
import { toPartnerLocale, type PartnerLocale } from "../../partnerCopy";

interface CardDetectiveCopy {
  title: string;
  rules: string[];
  start: string;
  back: string;
  quit: string;
  quitBody: string;
  send: string;
  tryAgain: string;
  somethingWrong: string;
  noPlaysLeft: string;
  pointsTotal: (n: number) => string;
  cardPoints: (n: number) => string;
  wrongGuess: (name: string, cost: number) => string;
  namePlayer: string;
  giveUp: string;
  clues: ClueNames;
}

// Rules text mirrors contract v1.2 §7.3.
const COPY: Record<PartnerLocale, CardDetectiveCopy> = {
  en: {
    title: "FIFA Card Detective",
    rules: [
      "10 cards. Each card starts with 100 points.",
      "The position and two stats are free. Buy more clues with the card's points: rating 25, club 20, league 15, nation 10, each stat 5.",
      "A wrong name costs 15. Name the player to keep the points left on the card.",
      "A skipped card scores 0. Up to 1,000 points.",
    ],
    start: "Start",
    back: "Back to games",
    quit: "Leave the game",
    quitBody: "The game ends now with the points you have earned so far.",
    send: "Send",
    tryAgain: "Try again",
    somethingWrong: "Something went wrong — try again",
    noPlaysLeft: "No plays left today",
    pointsTotal: (n) => `${n} pts`,
    cardPoints: (n) => `Card: ${n} pts`,
    wrongGuess: (name, cost) => `Not ${name} · −${cost} pts`,
    namePlayer: "Name the player",
    giveUp: "Skip this card",
    clues: { rating: "OVR", position: "Position", nation: "Nation", league: "League", club: "Club", buy: (clue, cost) => `Open ${clue} for ${cost} points` },
  },
  ka: {
    title: "FIFA ბარათის დეტექტივი",
    rules: [
      "10 ბარათი. თითოეული ბარათი იწყება 100 ქულით.",
      "პოზიცია და ორი მაჩვენებელი უფასოა. სხვა მინიშნებები ბარათის ქულებით იყიდება: რეიტინგი 25, კლუბი 20, ლიგა 15, ქვეყანა 10, თითო მაჩვენებელი 5.",
      "არასწორი სახელი 15 ქულა ჯდება. გამოიცანი მოთამაშე და ბარათზე დარჩენილი ქულები შენია.",
      "გამოტოვებული ბარათი 0 ქულაა. მაქსიმუმ 1,000 ქულა.",
    ],
    start: "დაწყება",
    back: "თამაშებზე დაბრუნება",
    quit: "თამაშის დატოვება",
    quitBody: "თამაში ახლა დასრულდება იმ ქულებით, რაც უკვე დააგროვე.",
    send: "გაგზავნა",
    tryAgain: "თავიდან ცდა",
    somethingWrong: "რაღაც შეცდომა მოხდა — სცადე თავიდან",
    noPlaysLeft: "დღეს თამაშები აღარ დაგრჩა",
    pointsTotal: (n) => `${n} ქულა`,
    cardPoints: (n) => `ბარათი: ${n} ქულა`,
    wrongGuess: (name, cost) => `არა ${name} · −${cost} ქულა`,
    namePlayer: "დაასახელე მოთამაშე",
    giveUp: "ბარათის გამოტოვება",
    clues: { rating: "რეიტინგი", position: "პოზიცია", nation: "ქვეყანა", league: "ლიგა", club: "კლუბი", buy: (clue, cost) => `გახსენი ${clue}: ${cost} ქულა` },
  },
  ru: {
    title: "Детектив карточек FIFA",
    rules: [
      "10 карточек. Каждая начинается со 100 очков.",
      "Позиция и две характеристики открыты бесплатно. Остальные подсказки покупаются за очки карточки: рейтинг 25, клуб 20, лига 15, сборная 10, каждая характеристика 5.",
      "Неверное имя стоит 15. Назови игрока, чтобы сохранить оставшиеся на карточке очки.",
      "Пропущенная карточка даёт 0. Максимум 1 000 очков.",
    ],
    start: "Начать",
    back: "Назад к играм",
    quit: "Выйти из игры",
    quitBody: "Игра закончится сейчас с уже набранными очками.",
    send: "Отправить",
    tryAgain: "Попробовать ещё раз",
    somethingWrong: "Что-то пошло не так — попробуй ещё раз",
    noPlaysLeft: "На сегодня игры закончились",
    pointsTotal: (n) => `Очки: ${n}`,
    cardPoints: (n) => `Карточка: ${n}`,
    wrongGuess: (name, cost) => `Не ${name} · −${cost}`,
    namePlayer: "Назови игрока",
    giveUp: "Пропустить карточку",
    clues: { rating: "Рейтинг", position: "Позиция", nation: "Сборная", league: "Лига", club: "Клуб", buy: (clue, cost) => `Открыть: ${clue}, ${cost} очков` },
  },
};

export function useCardDetectiveCopy(): CardDetectiveCopy {
  const { locale } = useLocale();
  return COPY[toPartnerLocale(locale)];
}

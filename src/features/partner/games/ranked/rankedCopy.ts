import type { PartnerLocale } from "../../partnerCopy";

interface RankedCopy {
  back: string;
  resume: string;
  unavailable: string;
  settling: string;
  cancelledTitle: string;
  cancelledReturned: string;
  cancelledUsed: string;
  resultTitle: string;
  resultUnavailable: string;
  kickOffTitle: string;
  noPlaysLeft: string;
  leaveKickOff: string;
  victory: string;
  defeat: string;
  draw: string;
}

const COPY: Record<PartnerLocale, RankedCopy> = {
  en: {
    back: "Back to games",
    resume: "Resume match",
    unavailable: "Ranked is not available right now. Please try again in a moment.",
    settling: "Counting your points…",
    cancelledTitle: "Match cancelled",
    cancelledReturned: "No points this time. Your play was returned.",
    cancelledUsed: "No points this time. The play counts as used.",
    resultTitle: "Match over",
    resultUnavailable: "We could not load the result here. Your plays left are on the games list.",
    kickOffTitle: "Kick Off",
    noPlaysLeft: "You have no plays left today. Come back tomorrow.",
    leaveKickOff: "If you leave, you lose the match: 0 points, and the play counts as used.",
    victory: "Victory",
    defeat: "Defeat",
    draw: "Draw",
  },
  ka: {
    back: "თამაშებზე დაბრუნება",
    resume: "მატჩში დაბრუნება",
    unavailable: "რეიტინგული მატჩი ახლა მიუწვდომელია. სცადეთ ცოტა ხანში.",
    settling: "ქულებს ვითვლით…",
    cancelledTitle: "მატჩი გაუქმდა",
    cancelledReturned: "ამჯერად ქულები არ არის. თამაში დაგიბრუნდათ.",
    cancelledUsed: "ამჯერად ქულები არ არის. თამაში გამოყენებულად ითვლება.",
    resultTitle: "მატჩი დასრულდა",
    resultUnavailable: "შედეგის ჩატვირთვა ვერ მოხერხდა. დარჩენილი თამაშები თამაშების სიაშია.",
    kickOffTitle: "Kick Off",
    noPlaysLeft: "დღეს თამაშები აღარ დაგრჩათ. დაბრუნდით ხვალ.",
    leaveKickOff: "თუ გახვალთ, მატჩს წააგებთ: 0 ქულა, და თამაში გამოყენებულად ჩაითვლება.",
    victory: "გამარჯვება",
    defeat: "მარცხი",
    draw: "ფრე",
  },
  ru: {
    back: "Назад к играм",
    resume: "Вернуться в матч",
    unavailable: "Рейтинговые матчи сейчас недоступны. Попробуй чуть позже.",
    settling: "Считаем очки…",
    cancelledTitle: "Матч отменён",
    cancelledReturned: "В этот раз без очков. Игра возвращена.",
    cancelledUsed: "В этот раз без очков. Игра засчитана как использованная.",
    resultTitle: "Матч окончен",
    resultUnavailable: "Не удалось загрузить результат. Оставшиеся игры видны в списке игр.",
    kickOffTitle: "Kick Off",
    noPlaysLeft: "На сегодня игр не осталось. Возвращайся завтра.",
    leaveKickOff: "Если выйти, матч будет проигран: 0 очков, и игра засчитается как использованная.",
    victory: "Победа",
    defeat: "Поражение",
    draw: "Ничья",
  },
};

export function rankedCopy(locale: PartnerLocale): RankedCopy {
  return COPY[locale];
}

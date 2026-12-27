import type { PartnerLocale } from "../../partnerCopy";

interface PlayCopy {
  typeAnswer: string;
  send: string;
  right: string;
  wrong: string;
  timeUp: string;
  points: string;
  nextRound: string;
  finishRound: string;
  found: (count: number) => string;
  notCounted: string;
  whoHasMore: string;
  confirm: (count: number) => string;
  pickAll: string;
  whoIsIt: string;
}

const COPY: Record<PartnerLocale, PlayCopy> = {
  en: {
    typeAnswer: "Type an answer",
    send: "Send",
    right: "Right!",
    wrong: "Wrong",
    timeUp: "Time's up",
    points: "Points",
    nextRound: "Next round",
    finishRound: "Finish",
    found: (n) => `${n} found`,
    notCounted: "doesn't count",
    whoHasMore: "Who has more?",
    confirm: (n) => (n ? `Confirm · ${n}` : "Confirm"),
    pickAll: "Pick every right one",
    whoIsIt: "Who is it?",
  },
  ka: {
    typeAnswer: "ჩაწერე პასუხი",
    send: "გაგზავნა",
    right: "სწორია!",
    wrong: "არასწორია",
    timeUp: "დრო ამოიწურა",
    points: "ქულა",
    nextRound: "შემდეგი რაუნდი",
    finishRound: "დასრულება",
    found: (n) => `ნაპოვნია ${n}`,
    notCounted: "არ ითვლება",
    whoHasMore: "ვის აქვს მეტი?",
    confirm: (n) => (n ? `დადასტურება · ${n}` : "დადასტურება"),
    pickAll: "აირჩიე ყველა სწორი",
    whoIsIt: "ვინ არის?",
  },
  ru: {
    typeAnswer: "Напиши ответ",
    send: "Отправить",
    right: "Верно!",
    wrong: "Неверно",
    timeUp: "Время вышло",
    points: "Очки",
    nextRound: "Следующий раунд",
    finishRound: "Закончить",
    found: (n) => `Найдено: ${n}`,
    notCounted: "не засчитано",
    whoHasMore: "У кого больше?",
    confirm: (n) => (n ? `Подтвердить · ${n}` : "Подтвердить"),
    pickAll: "Выбери все верные",
    whoIsIt: "Кто это?",
  },
};

export const playCopy = (locale: PartnerLocale): PlayCopy => COPY[locale];

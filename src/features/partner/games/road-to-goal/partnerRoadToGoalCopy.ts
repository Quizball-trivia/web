import type { RoadToGoalPartnerMode } from "@/features/mini-games/components/RoadToGoal";
import type { PartnerLocale } from "../../partnerCopy";

type Copy = Pick<RoadToGoalPartnerMode, "copy" | "startLabel" | "finishLabel">;

/** Freecroco wording: points, no stake, no luck roll (contract §7.5). */
export const PARTNER_ROAD_TO_GOAL_COPY: Record<PartnerLocale, Copy> = {
  en: {
    startLabel: "Start: 100 points",
    finishLabel: "See my points",
    copy: {
      subtitle: "Beat 10 defenders and the keeper. One football question per zone.",
      introBody: "A right answer clears the zone. After each zone, bank your points or attack the next defender. A wrong answer or running out of time ends the run with 0.",
      kickOff: "Kick off",
      nextReturn: "Next value",
      currentReturn: "Current value",
      cashOut: "Bank {amount} points",
      savedBody: "The keeper saved your final shot. This run scores 0.",
      tackledBody: "The defender stopped you in zone {zone}. This run scores 0.",
      won: "You banked {amount} points",
    },
  },
  ka: {
    startLabel: "საწყისი: 100 ქულა",
    finishLabel: "ჩემი ქულები",
    copy: {
      subtitle: "აჯობე 10 მცველს და მეკარეს — თითო ზონაში ერთი საფეხბურთო კითხვა.",
      introBody: "სწორი პასუხი ზონას გაგატარებს. ყოველი ზონის შემდეგ აიღე ქულები ან შეუტიე შემდეგ მცველს. არასწორი პასუხი ან ამოწურული დრო გარბენს 0 ქულით ასრულებს.",
      kickOff: "დაწყება",
      nextReturn: "შემდეგი ღირებულება",
      currentReturn: "მიმდინარე ღირებულება",
      cashOut: "აიღე {amount} ქულა",
      savedBody: "მეკარემ ბოლო დარტყმა მოიგერია. ამ გარბენის შედეგია 0.",
      tackledBody: "მცველმა გაგაჩერა ზონაში {zone}. ამ გარბენის შედეგია 0.",
      won: "აიღე {amount} ქულა",
    },
  },
  ru: {
    startLabel: "Старт: 100 очков",
    finishLabel: "Мои очки",
    copy: {
      subtitle: "Обыграй 10 защитников и вратаря. Один футбольный вопрос на каждую зону.",
      introBody: "Правильный ответ проходит зону. После каждой зоны забирай очки или атакуй следующего защитника. Неверный ответ или конец времени завершают забег с 0.",
      kickOff: "Начать",
      nextReturn: "Следующая сумма",
      currentReturn: "Текущая сумма",
      cashOut: "Забрать очки: {amount}",
      savedBody: "Вратарь отбил последний удар. Этот забег даёт 0.",
      tackledBody: "Защитник остановил тебя в зоне {zone}. Этот забег даёт 0.",
      won: "Ты забрал очки: {amount}",
    },
  },
};

interface RoadPaperCopy {
  start: string;
  usesPlay: string;
  take: string;
  goFor: string;
  risk: string;
  tackled: string;
  saved: string;
  goal: string;
  banked: string;
  rightWas: (answer: string) => string;
}

/** Words of Freecroco's own Road to Goal screen. */
export const ROAD_PAPER_COPY: Record<PartnerLocale, RoadPaperCopy> = {
  en: {
    start: "Start",
    usesPlay: "Starting uses one of today's plays.",
    take: "Take",
    goFor: "Go for",
    risk: "One wrong answer and it's all gone.",
    tackled: "Tackled!",
    saved: "Saved!",
    goal: "GOAL!",
    banked: "Points taken!",
    rightWas: (answer) => `Right answer: ${answer}`,
  },
  ka: {
    start: "დაწყება",
    usesPlay: "დაწყებისას დღევანდელი ერთი თამაში გამოიყენება.",
    take: "აიღე",
    goFor: "გარისკე",
    risk: "ერთი არასწორი პასუხი და ყველაფერს კარგავ.",
    tackled: "ბურთი წაგართვეს!",
    saved: "მეკარემ აიღო!",
    goal: "გოლი!",
    banked: "ქულები შენია!",
    rightWas: (answer) => `სწორი პასუხი: ${answer}`,
  },
  ru: {
    start: "Начать",
    usesPlay: "Старт тратит одну из сегодняшних игр.",
    take: "Забрать",
    goFor: "Рискнуть за",
    risk: "Одна ошибка — и всё сгорит.",
    tackled: "Мяч отобрали!",
    saved: "Вратарь спас!",
    goal: "ГОЛ!",
    banked: "Очки твои!",
    rightWas: (answer) => `Правильный ответ: ${answer}`,
  },
};

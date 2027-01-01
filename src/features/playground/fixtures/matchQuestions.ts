import type { GameQuestion } from "@/lib/domain";

/**
 * Invented four-option questions for the match prototypes and for tests: no such player, club or cup exists (the repository
 * is public). Rooms import the prototypes' screens, so every player downloads this file: never put a real question here.
 */
type Text = { en: string; ka: string };
const PLAYERS: Text[] = [
  { en: "Tomás Varelo", ka: "ტომას ვარელო" }, { en: "Iker Montañés", ka: "იკერ მონტანიესი" }, { en: "Bruno Salcedal", ka: "ბრუნო სალსედალი" }, { en: "Nico Arrizábal", ka: "ნიკო არისაბალი" },
  { en: "Dante Ferrolo", ka: "დანტე ფეროლო" }, { en: "Mateo Quirogal", ka: "მატეო კიროგალი" }, { en: "Gael Ortuzar", ka: "გაელ ორტუსარი" }, { en: "Hugo Maldonar", ka: "უგო მალდონარი" },
  { en: "Fede Luquín", ka: "ფედე ლუკინი" }, { en: "Joaquín Zubeldo", ka: "ხოაკინ სუბელდო" }, { en: "Emi Castañar", ka: "ემი კასტანიარი" },
];
const CLUBS: Text[] = [
  { en: "Atlético Aurora", ka: "ატლეტიკო ავრორა" }, { en: "Real Brisa", ka: "რეალ ბრისა" }, { en: "Deportivo Nube", ka: "დეპორტივო ნუბე" }, { en: "Northport FC", ka: "ნორთპორტი" },
];
const number = (n: number): Text => ({ en: String(n), ka: String(n) });
const TEMPLATES: Array<{ category: Text; ask: (who: Text) => Text; options: (i: number) => Text[] }> = [
  { category: { en: "Transfers", ka: "ტრანსფერები" }, ask: (who) => ({ en: `Which club did ${who.en} join in 2031?`, ka: `რომელ კლუბში გადავიდა ${who.ka} 2031 წელს?` }), options: () => CLUBS },
  { category: { en: "Aurora Cup", ka: "ავრორას თასი" }, ask: (who) => ({ en: `How many goals did ${who.en} score in the 2032 Aurora Cup?`, ka: `რამდენი გოლი გაიტანა 2032 წლის ავრორას თასზე? (${who.ka})` }), options: (i) => [1, 2, 3, 4].map((n) => number(n + (i % 5))) },
  { category: { en: "Shirt numbers", ka: "ნომრები" }, ask: (who) => ({ en: `Which number did ${who.en} wear at Real Brisa?`, ka: `რომელი ნომრით თამაშობდა რეალ ბრისაში ${who.ka}?` }), options: (i) => [7, 9, 10, 11].map((n) => number(n + (i % 3))) },
];
const LEVELS = ["easy", "medium", "hard"] as const;

/** 33 different ones, then the same again. `from`: where a second set begins, so that two sets in one match share none. */
export function inventedQuestions(prefix: string, count: number, locale: string = "en", from = 0): Array<GameQuestion & { difficulty: (typeof LEVELS)[number] }> {
  const say = (text: Text) => (locale === "ka" ? text.ka : text.en);
  return Array.from({ length: count }, (_, at) => {
    const i = from + at;
    const template = TEMPLATES[i % TEMPLATES.length]!;
    return {
      id: `${prefix}-${at + 1}`,
      prompt: say(template.ask(PLAYERS[i % PLAYERS.length]!)),
      options: template.options(i).map(say),
      correctIndex: [1, 1, 3, 2, 0][at % 5]!,
      difficulty: LEVELS[Math.floor((at * LEVELS.length) / count)]!,
      categoryName: say(template.category),
    };
  });
}

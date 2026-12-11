import type { BoardPack, Challenge } from "@/features/football-board/board.rules";
import { PLAYERS } from "./universe";

/** The public fixture: invented leagues' footballers and invented questions (real content stays in public/dev-data). */
const LEAGUES: Array<[string, string, string, string]> = [
  ["ENG", "Liga Aurora", "Liga Aurora", "AUR"], ["ESP", "Liga Brisa", "Liga Brisa", "BRI"], ["ITA", "Liga Nube", "Liga Nube", "NUB"],
  ["GER", "Liga Trueno", "Liga Trueno", "TRU"], ["FRA", "Liga Marea", "Liga Marea", "MAR"], ["BRA", "Liga Selva", "Liga Selva", "SEL"],
  ["ARG", "Liga Pampa", "Liga Pampa", "PAM"], ["SAU", "Liga Duna", "Liga Duna", "DUN"], ["LEG", "Legends", "Leyendas", "LEY"],
];
const KA_LEAGUES: Record<string, string> = {
  ENG: "ლიგა ავრორა", ESP: "ლიგა ბრიზა", ITA: "ლიგა ნუბე", GER: "ლიგა ტრუენო", FRA: "ლიგა მარეა", BRA: "ლიგა სელვა", ARG: "ლიგა პამპა", SAU: "ლიგა დუნა", LEG: "ლეგენდები",
};
const POINTS = [10, 9, 8, 7, 6, 5];
const t = (en: string, es: string) => ({ en, es });
const choice = (id: string, n: number, league?: string): Challenge => ({
  id, kind: "choice", league,
  prompt: t(`Invented question ${n}: which club did ${PLAYERS[n % PLAYERS.length]} start at?`, `Pregunta inventada ${n}: ¿en qué club debutó ${PLAYERS[n % PLAYERS.length]}?`),
  options: ["Atlético Aurora", "Real Brisa", "Deportivo Nube", "Unión Trueno"].map((o) => t(o, o)), answer: n % 4,
});

export function inventedBoardPack(): BoardPack {
  return {
    leagues: LEAGUES.map(([id, en, es, short]) => ({ id, name: { ...t(en, es), ka: KA_LEAGUES[id] }, short })),
    players: LEAGUES.flatMap(([league], l) => POINTS.map((p, k) => ({
      id: `${league}-${k}`, name: `${PLAYERS[(l * 6 + k) % PLAYERS.length]}${l * 6 + k >= PLAYERS.length ? " II" : ""}`, club: "Atlético Aurora",
      league, points: league === "LEG" ? p * 2 + 5 : p,
    }))),
    challenges: [
      ...Array.from({ length: 8 }, (_, i) => choice(`c${i}`, i)),
      { id: "y0", kind: "year", prompt: t("Invented: in which year was Atlético Aurora founded?", "Inventada: ¿en qué año se fundó Atlético Aurora?"), answer: 1931 },
      { id: "l0", kind: "list", need: 3, prompt: t("Name 3 invented clubs", "Nombrá 3 clubes inventados"), accepted: [["Atlético Aurora", "Aurora"], ["Real Brisa", "Brisa"], ["Deportivo Nube", "Nube"], ["Unión Trueno", "Trueno"]] },
      { id: "f0", kind: "false", prompt: t(`${PLAYERS[0]} — which one is FALSE?`, `${PLAYERS[0]} — ¿cuál es el dato falso?`),
        options: [t("He played for Real Brisa", "Jugó en Real Brisa"), t("He won the Liga Selva", "Ganó la Liga Selva"), t("He started at Atlético Aurora", "Debutó en Atlético Aurora")], answer: 1 },
    ],
    scouting: LEAGUES.slice(0, 8).map(([league], i) => choice(`s${i}`, i + 3, league)),
  };
}

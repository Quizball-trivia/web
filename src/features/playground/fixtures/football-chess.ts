import type { ChessQuestion } from "@/features/football-chess/questions";
import { CLUB, PLAYERS } from "./universe";

/**
 * Football Chess's public question set: an invented football universe (no real player, club, match or answer). Real
 * questions stay in the local private pack (public/dev-data/football-chess.json, gitignored) or come from the API.
 */
const [aurora, brisa, nube] = [CLUB.aurora, CLUB.brisa, CLUB.nube];
const q = (id: string, prompt: string, correct: string, ...wrong: string[]): ChessQuestion => ({ id, prompt, correct, wrong });

export const INVENTED_CHESS_QUESTIONS: ChessQuestion[] = [
  q("inv-1", `Invented: which club plays at the Estadio Faro del Norte?`, aurora, brisa, nube, "Unión Trueno"),
  q("inv-2", `Invented: who is ${aurora}'s all-time top scorer?`, PLAYERS[0], PLAYERS[1], PLAYERS[2], PLAYERS[3]),
  q("inv-3", `Invented: in which year was ${brisa} founded?`, "1931", "1924", "1948", "1957"),
  q("inv-4", `Invented: what is ${nube}'s nickname?`, "The Clouds", "The Lighthouse", "The Breeze", "The Thunder"),
  q("inv-5", `Invented: how many Liga Aurora titles has ${brisa} won?`, "7", "4", "11", "2"),
  q("inv-6", `Invented: which position does ${PLAYERS[4]} play?`, "Goalkeeper", "Striker", "Winger", "Defender"),
  q("inv-7", `Invented: which club did ${PLAYERS[5]} join for a record fee?`, nube, aurora, brisa, "Unión Trueno"),
  q("inv-8", `Invented: what colour is ${aurora}'s home shirt?`, "Sky blue", "Red", "Green", "Black"),
  q("inv-9", `Invented: who won the first Copa Brisa final?`, aurora, nube, brisa, "Unión Trueno"),
  q("inv-10", `Invented: which shirt number does ${PLAYERS[6]} wear?`, "10", "9", "7", "4"),
  q("inv-11", `Invented: which country hosted the first Invented Cup?`, "Marelandia", "Vientoria", "Nublaria", "Solterra"),
  q("inv-12", `Invented: who coached ${nube} to the double?`, PLAYERS[7], PLAYERS[8], PLAYERS[9], PLAYERS[10]),
  q("inv-13", `Invented: what is the derby between ${aurora} and ${brisa} called?`, "El Clásico del Faro", "El Derbi de la Niebla", "La Final del Viento", "El Choque del Valle"),
  q("inv-14", `Invented: how many teams play in Liga Aurora?`, "18", "16", "20", "14"),
  q("inv-15", `Invented: which club is nicknamed "The Lighthouse"?`, aurora, brisa, nube, "Unión Trueno"),
  q("inv-16", `Invented: who scored the winner in the 1999 Invented Cup final?`, PLAYERS[11], PLAYERS[12], PLAYERS[13], PLAYERS[14]),
  q("inv-17", `Invented: which club has never been relegated?`, brisa, aurora, nube, "Unión Trueno"),
  q("inv-18", `Invented: what animal is on ${nube}'s crest?`, "A heron", "A lion", "An eagle", "A wolf"),
  q("inv-19", `Invented: in which city does ${brisa} play?`, "Puerto Brisa", "Villa Aurora", "Nubecita", "Trueno Alto"),
  q("inv-20", `Invented: which goalkeeper kept 30 clean sheets in one season?`, PLAYERS[15], PLAYERS[0], PLAYERS[4], PLAYERS[8]),
];

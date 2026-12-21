import { aproximadoCopy } from "@/features/aproximado/aproximado.copy";
import { datoFalsoCopy } from "@/features/dato-falso/datoFalso.copy";
import { conexionesCopy } from "@/features/conexiones/conexiones.copy";
import { d501Copy } from "@/features/darts501/d501.copy";
import { draftCopy } from "@/features/draft/draft.copy";
import { buscaminasCopy } from "@/features/buscaminas/buscaminas.copy";
import { boardCopy } from "@/features/football-board/board.copy";
import { raceCopy } from "@/features/football-race/race.copy";
import { pistasCopy } from "@/features/pistas/pistas.copy";
import { ultimoCopy } from "@/features/ultimo/ultimo.copy";
import { minutoCopy } from "@/features/minuto/minuto.copy";
import { brandOf, claimCopy } from "@/features/claim-duel/claimDuel.copy";
import { tenableCopy } from "@/features/tenable/tenable.copy";
import { nameChainCopy, sharedPlayerCopy } from "@/features/wordgames/copy";

/** Each online game's name as its own screens draw it (two words for the brand mark). */
export function onlineBrand(gameId: string, locale: string): readonly string[] {
  if (gameId === "tenable") return tenableCopy(locale).brand;
  if (gameId === "shared_player") return sharedPlayerCopy(locale).brand;
  if (gameId === "draft") return draftCopy(locale).brand;
  if (gameId === "darts501") return d501Copy(locale).brand;
  if (gameId === "aproximado") { const c = aproximadoCopy(locale); return [c.brandA, c.brandB]; }
  if (gameId === "minuto") { const c = minutoCopy(locale as never); return [c.brandA, c.brandB]; }
  if (gameId === "buscaminas") { const c = buscaminasCopy(locale); return [c.brandA, c.brandB]; }
  if (gameId === "dato_falso") return datoFalsoCopy(locale).brand;
  if (gameId === "name_chain") return nameChainCopy(locale).brand;
  if (gameId === "conexiones") return conexionesCopy(locale).brand;
  if (gameId === "football_race") { const c = raceCopy(locale); return [c.brandA, c.brandB]; }
  if (gameId === "pistas") { const c = pistasCopy(locale); return [c.brandA, c.brandB]; }
  if (gameId === "ultimo") { const c = ultimoCopy(locale); return [c.brandA, c.brandB]; }
  if (gameId === "countdown") return brandOf(claimCopy(locale).countdown.brand);
  if (gameId === "career_path") return brandOf(claimCopy(locale).career.brand);
  if (gameId === "football_treble") { const c = boardCopy(locale); return [c.brandA, c.brandB]; }
  return [gameId];
}

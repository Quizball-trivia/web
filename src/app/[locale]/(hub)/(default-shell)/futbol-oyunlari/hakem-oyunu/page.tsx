import "@/styles/application-utilities.css";
import { notFound } from "next/navigation";

import { ToyPage, toyMetadata, type ToyPageText } from "@/features/browser-toys/ToyPage";
import { RefereeNext, RefereePageGame } from "@/features/referee-toy/RefereePageGame";
import { GUEST_LOBBIES_ENABLED, RANKED_V2_ENABLED, ZONE_BOT_ENABLED } from "@/lib/config";
import { REFEREE_TOY } from "@/lib/seo/browser-toys";

const TEXT: ToyPageText = {
  title: "Hakem Oyunu Oyna: Ofsayt mı, Penaltı mı?",
  description: "Ücretsiz hakem oyunu: 10 pozisyonu izle, kararı sen ver. Ofsayt, penaltı, gol çizgisi, VAR. İndirme yok, hesap yok. Telefonda ve bilgisayarda hemen oyna.",
  h1: "Hakem Oyunu: Düdük Sende",
  intro: "Mahalle maçının hakemi sensin. Pozisyonu izle, kararını ver. Emin değilsen VAR'a git. Maç bitince gözlemci sana puan verir.",
  steps: [
    "Pozisyonu izle: ofsayt, penaltı, gol çizgisi ya da elle oynama.",
    "Süre dolmadan kararını ver. Geç kalırsan hata sayılır.",
    "Emin değilsen VAR'a git: pozisyon yavaş ve yakından gösterilir. Maçta 3 hakkın var. VAR'dan sonraki doğru karar 1 yerine 0,7 puan verir.",
    "10 pozisyondan sonra bonus soruyu bil, bir hatan silinsin.",
    "Gözlemci puanını arkadaşına at: bakalım kim daha iyi hakem?",
  ],
  about: {
    title: "Ücretsiz hakem oyunu, indirmeden",
    text: [
      "Hakem simülatörü gibi, ama indirmesi yok: oyun doğrudan tarayıcıda açılır. Telefonda, tablette, bilgisayarda ve büyük ekranda oynanır. Bir maç yaklaşık bir buçuk dakika sürer, pozisyonlar her maçta değişir.",
      "Kararlar temel futbol kurallarına dayanır. Ofsaytta pasın çıktığı ana bakılır, aynı hiza ofsayt değildir. Gol için topun tamamı çizgiyi geçmelidir. Golden sonra formasını çıkaran oyuncu sarı kart görür. Kedi ya da teyze topu alırsa oyun durur, hakem atışıyla başlar.",
    ],
  },
};
/** The same conditions as "Hemen oyna" on the Kick Off page. */
const LIVE = RANKED_V2_ENABLED && ZONE_BOT_ENABLED;
const MATCH = { guest: LIVE && GUEST_LOBBIES_ENABLED ? "/ranked2" : null, member: LIVE ? "/ranked2" : "/play?mode=ranked" };

type Params = Promise<{ locale: string }>;
export const generateMetadata = async ({ params }: { params: Params }) => {
  if ((await params).locale !== REFEREE_TOY.locale) notFound();
  return toyMetadata(REFEREE_TOY, TEXT, "/assets/referee-toy/og.jpg");
};
export default async function Page({ params }: { params: Params }) {
  if ((await params).locale !== REFEREE_TOY.locale) notFound();
  return <ToyPage toy={REFEREE_TOY} text={TEXT} game={<RefereePageGame match={MATCH} />} next={<RefereeNext match={MATCH} />} related={["footballLogic", "sharedPlayer", "grid", "auction"]} />;
}

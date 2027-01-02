import "@/styles/application-utilities.css";
import { notFound } from "next/navigation";

import { ToyPage, toyMetadata, type ToyPageText } from "@/features/browser-toys/ToyPage";
import { HeadNext, HeadPageGame } from "@/features/head-toy/HeadPageGame";
import { GUEST_LOBBIES_ENABLED, RANKED_V2_ENABLED, ZONE_BOT_ENABLED } from "@/lib/config";
import { HEAD_TOY } from "@/lib/seo/browser-toys";

/** The season is typed with the game's name every year: change it here and in `clubs.ts` in August. */
const TEXT: ToyPageText = {
  title: "2 Kişilik Kafa Futbolu Oyna: Süper Lig 2026-27",
  description: "2 kişilik futbol oyunu: aynı ekranda arkadaşınla kafa futbolu oyna. 18 Süper Lig takımı, akıllı tahtada ve telefonda dokunmatik, bilgisayarda klavyeyle. Ücretsiz.",
  h1: "2 Kişilik Kafa Futbolu: Süper Lig 2026-27",
  intro: "İki koca kafa, bir top. Arkadaşınla aynı ekranda oyna ya da takımını tek başına kupaya taşı. İndirme yok, hesap yok.",
  steps: [
    "Takımını seç: 2026-27 sezonunun 18 takımı burada.",
    "2 kişi: herkes ekranın kendi tarafındaki düğmelere basar. Bilgisayarda 1. oyuncu A, D, W ve S tuşlarını, 2. oyuncu yön tuşlarını kullanır.",
    "Kafayla vur, zıpla, şut çek. İki kişilik maç 60, kupa maçı 40 saniye sürer. Berabere biterse altın gol, kaleler de gittikçe büyür.",
    "Havadaki eşyaları kap: çay hızlandırır, simit kafanı büyütür, terlik rakibini sersemletir, karpuz topun yerine geçer.",
    "Tek başına oynuyorsan kupada 4 maç var. Elenirsen bir kez son şans sorusu gelebilir: doğru bil, maçı tekrar oyna.",
  ],
  about: {
    title: "Akıllı tahtada, telefonda ve bilgisayarda 2 kişilik futbol oyunu",
    text: [
      "Oyun doğrudan tarayıcıda açılır. Akıllı tahtada iki kişi yan yana durur, herkes kendi düğmelerine dokunur: klavye ve fare gerekmez. Telefonda ve tablette de iki kişi aynı ekranda oynar.",
      "Galatasaray, Fenerbahçe, Beşiktaş, Trabzonspor ve ligin diğer 14 takımı var. Rakibini seç, derbiyi kendin oyna. Tek başınaysan bilgisayara karşı son 16'dan finale çık, rakipler her turda güçlenir.",
      "Bu oyun Quizball'un kendi oyunudur. Süper Lig'in ya da kulüplerin resmî oyunu değildir.",
    ],
  },
};
/** The same conditions as "Hemen oyna" on the Kick Off page. */
const LIVE = RANKED_V2_ENABLED && ZONE_BOT_ENABLED;
const MATCH = { guest: LIVE && GUEST_LOBBIES_ENABLED ? "/ranked2" : null, member: LIVE ? "/ranked2" : "/play?mode=ranked" };

type Params = Promise<{ locale: string }>;
export const generateMetadata = async ({ params }: { params: Params }) => {
  if ((await params).locale !== HEAD_TOY.locale) notFound();
  return toyMetadata(HEAD_TOY, TEXT, "/assets/head-toy/og.jpg");
};
export default async function Page({ params }: { params: Params }) {
  if ((await params).locale !== HEAD_TOY.locale) notFound();
  return <ToyPage toy={HEAD_TOY} text={TEXT} game={<HeadPageGame match={MATCH} />} next={<HeadNext match={MATCH} />} related={["footballLogic", "sharedPlayer", "grid", "auction"]} />;
}

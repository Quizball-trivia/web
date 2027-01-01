import "@/styles/application-utilities.css";
import { notFound } from "next/navigation";

import { ToyPage, toyMetadata, type ToyPageText } from "@/features/browser-toys/ToyPage";
import { KeeperNext, KeeperPageGame } from "@/features/keeper-toy/KeeperPageGame";
import { GUEST_LOBBIES_ENABLED, RANKED_V2_ENABLED, ZONE_BOT_ENABLED } from "@/lib/config";
import { KEEPER_TOY } from "@/lib/seo/browser-toys";

const TEXT: ToyPageText = {
  title: "Kaleci Oyunu Oyna: Kurtardığın Kadar Çay",
  description: "Ücretsiz kaleci oyunu: 45 saniyede topu, terliği, karpuzu kurtar, çayları topla. İndirme yok, hesap yok. Telefonda ve bilgisayarda hemen oyna.",
  h1: "Kaleci Oyunu: Kurtardığın Kadar Çay",
  intro: "Mahalle maçında kalede sen varsın. Top da gelir, terlik de, karpuz da. Kurtardığın her şey sana çay kazandırır.",
  steps: [
    "Parmağınla ya da fareyle eldivenleri kaydır.",
    "Kaleye gelen her şeyi kurtar: top, terlik, simit, karpuz, çaydanlık. Altın top en çok çayı verir.",
    "Kediye dokunma! O sadece evine gitmek istiyor.",
    "Arka arkaya 5 kurtarışta çaylar ikiye, 10 kurtarışta üçe katlanır.",
    "Süre bitince bonus soruyu bil, bütün çaylarını ikiye katla.",
  ],
  about: {
    title: "Ücretsiz kaleci oyunu, indirmeden",
    text: [
      "Oyun doğrudan tarayıcıda açılır: telefonda, tablette ve bilgisayarda. Hesap açman ya da uygulama indirmen gerekmez. Bir tur 45 saniye sürer; şutlar giderek hızlanır.",
      "Çaylar oyunun kendi puanıdır, para ya da ödül değildir. Sonucunu resim olarak arkadaşına gönder, kim daha iyi kaleciymiş görün.",
    ],
  },
};
/** The same conditions as "Hemen oyna" on the Kick Off page. */
const LIVE = RANKED_V2_ENABLED && ZONE_BOT_ENABLED;
const MATCH = { guest: LIVE && GUEST_LOBBIES_ENABLED ? "/ranked2" : null, member: LIVE ? "/ranked2" : "/play?mode=ranked" };

type Params = Promise<{ locale: string }>;
export const generateMetadata = async ({ params }: { params: Params }) => {
  if ((await params).locale !== KEEPER_TOY.locale) notFound();
  return toyMetadata(KEEPER_TOY, TEXT, "/assets/keeper-toy/og.jpg");
};
export default async function Page({ params }: { params: Params }) {
  if ((await params).locale !== KEEPER_TOY.locale) notFound();
  return <ToyPage toy={KEEPER_TOY} text={TEXT} game={<KeeperPageGame match={MATCH} />} next={<KeeperNext match={MATCH} />} related={["sharedPlayer", "pistas", "grid", "auction"]} />;
}

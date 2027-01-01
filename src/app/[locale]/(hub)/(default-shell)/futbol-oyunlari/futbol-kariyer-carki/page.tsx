import "@/styles/application-utilities.css";
import { notFound } from "next/navigation";

import { ToyPage, toyMetadata, type ToyPageText } from "@/features/browser-toys/ToyPage";
import { campaignQuizPath } from "@/features/campaign-quiz/campaignQuiz.routes";
import { WheelNext, WheelPageGame } from "@/features/career-wheel/WheelPageGame";
import { CAREER_WHEEL } from "@/lib/seo/browser-toys";

const TEXT: ToyPageText = {
  title: "Futbol Kariyer Çarkı Oyunu Oyna: 8 Çevirişte Futbol Hayatın",
  description: "Futbol kariyer çarkını çevir: altyapın, mevkin, büyük transferin, kupaların. 8 çevirişte futbol hayatını yaşa, kartını arkadaşına at. Ücretsiz, indirmeden.",
  h1: "Futbol Kariyer Çarkı",
  intro: "Çarkı 8 kez çevir, futbol hayatın ortaya çıksın: altyapıdan büyük transfere, kupalardan emekliliğe. Efsane mi olacaksın, halı saha kralı mı?",
  steps: [
    "Çevir'e bas. İlk çark altyapını seçer.",
    "Sonra mevkin, ilk sezonun, büyük transferin, bonservisin, millî takımın ve kupaların gelir.",
    "Son çark futboldan sonra ne yapacağını söyler.",
    "Kariyerine 99 üzerinden bir puan verilir. Kartını resim olarak arkadaşına at: seninki kaç?",
  ],
  about: {
    title: "Futbol kariyer çarkı oyunu, indirmeden",
    text: [
      "Çark doğrudan tarayıcıda döner: telefonda, tablette ve bilgisayarda. Uygulama indirmen ya da hesap açman gerekmez. İstediğin kadar yeniden çevirebilirsin, her seferinde başka bir kariyer çıkar.",
      "Çarklarda Galatasaray, Fenerbahçe, Beşiktaş, Trabzonspor ve Bursaspor altyapısı da var, halı saha da. Sonuçlar tamamen şansa bağlıdır ve sadece eğlence içindir.",
    ],
  },
};
const QUIZ = campaignQuizPath("career-path", CAREER_WHEEL.locale);

type Params = Promise<{ locale: string }>;
export const generateMetadata = async ({ params }: { params: Params }) => {
  if ((await params).locale !== CAREER_WHEEL.locale) notFound();
  return toyMetadata(CAREER_WHEEL, TEXT, "/assets/career-wheel/og.jpg");
};
export default async function Page({ params }: { params: Params }) {
  if ((await params).locale !== CAREER_WHEEL.locale) notFound();
  return <ToyPage toy={CAREER_WHEEL} text={TEXT} game={<WheelPageGame quiz={QUIZ} />} next={<WheelNext quiz={QUIZ} />} related={["squadSpin", "pistas", "sharedPlayer", "draft"]} />;
}

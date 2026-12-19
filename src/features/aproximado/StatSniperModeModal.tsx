"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { CheckCircle2, ScrollText, User, Users } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { DemoModeArt } from "@/features/demos/DemoModeArt";
import { cn } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";
import type { Locale } from "@/lib/i18n/locale";

const CARD_BG = "#1238C9"; // same deeper brand blue as the Missing XI dialog, so the yellow CTA and white copy hold contrast
const poppins = { fontFamily: "var(--font-poppins)", fontWeight: 900 } as const;

const COPY: Record<Locale, {
  description: string; solo: string; done: (time: string) => string; friends: string; friendsHint: string; rules: string; rulesTitle: string; rulesList: string[];
}> = {
  es: {
    description: "Diez cifras reales del fútbol: fichajes, goles, aforos. Gana el que más se acerca, solo o en vivo contra tus amigos.",
    solo: "Jugar el reto de hoy",
    done: (time) => `Reto de hoy completado · vuelve en ${time}`,
    friends: "Jugar con amigos (2–6)",
    friendsHint: "Sala privada con enlace: todos responden la misma pregunta a la vez.",
    rules: "Cómo se juega",
    rulesTitle: "Cómo se juega",
    rulesList: [
      "Diez preguntas con una cifra real: el precio de un fichaje, los goles de una temporada, el público de una final.",
      "Reto diario (solo): deslizá tu respuesta; cuanto más cerca, más puntos. 100 es un pleno.",
      "Con amigos (2 a 6): todos ven la misma pregunta y escriben su cifra en 20 segundos.",
      "2 jugadores: el más cercano se lleva la ronda. 3 o más: el más cercano suma más (hasta 3), luego el siguiente; +1 si la clavás.",
      "Gana quien más puntos suma en las diez preguntas.",
    ],
  },
  en: {
    description: "Ten real football numbers: fees, goals, crowds. Closest wins — solo, or live against your friends.",
    solo: "Play today's challenge",
    done: (time) => `Today's challenge done · back in ${time}`,
    friends: "Play with friends (2–6)",
    friendsHint: "A private room with a link: everyone answers the same question at once.",
    rules: "How to play",
    rulesTitle: "How to play",
    rulesList: [
      "Ten questions with a real number: a transfer fee, a season's goals, a final's attendance.",
      "Daily challenge (solo): slide to your guess; the closer, the more points. 100 is a bullseye.",
      "With friends (2 to 6): everyone sees the same question and types a number within 20 seconds.",
      "2 players: the closest takes the round. 3 or more: the closest scores most (up to 3), then the next; +1 for an exact hit.",
      "Most points after ten questions wins.",
    ],
  },
  ka: {
    description: "ფეხბურთის ათი ნამდვილი რიცხვი: ტრანსფერები, გოლები, მაყურებლები. იგებს ვინც ყველაზე ახლოსაა — მარტო ან მეგობრებთან ერთად.",
    solo: "დღევანდელი გამოწვევა",
    done: (time) => `დღევანდელი დასრულდა · დაბრუნდი ${time}-ში`,
    friends: "მეგობრებთან თამაში (2–6)",
    friendsHint: "პირადი ოთახი ბმულით: ყველა ერთსა და იმავე კითხვას ერთად პასუხობს.",
    rules: "როგორ ვითამაშოთ",
    rulesTitle: "როგორ ვითამაშოთ",
    rulesList: [
      "ათი კითხვა ნამდვილი რიცხვით: ტრანსფერის ფასი, სეზონის გოლები, ფინალის მაყურებელი.",
      "დღიური გამოწვევა (მარტო): გადაწიე პასუხი; რაც უფრო ახლოს, მით მეტი ქულა. 100 — ზუსტი დარტყმა.",
      "მეგობრებთან (2-დან 6-მდე): ყველა ხედავს ერთსა და იმავე კითხვას და 20 წამში წერს რიცხვს.",
      "2 მოთამაშე: ყველაზე ახლოს მყოფი იგებს რაუნდს. 3 ან მეტი: ყველაზე ახლოს მყოფი იღებს მეტს (3-მდე), შემდეგ მომდევნო; ზუსტი პასუხი +1.",
      "იგებს ვინც ათი კითხვის შემდეგ მეტ ქულას დააგროვებს.",
    ],
  },
  tr: {
    description: "On gerçek futbol sayısı: bonservisler, goller, seyirciler. En yakın tahmin kazanır — tek başına ya da arkadaşlarına karşı canlı.",
    solo: "Bugünün görevini oyna",
    done: (time) => `Bugünkü görev bitti · ${time} sonra tekrar`,
    friends: "Arkadaşlarla oyna (2–6)",
    friendsHint: "Bağlantılı özel oda: herkes aynı soruyu aynı anda yanıtlar.",
    rules: "Nasıl oynanır",
    rulesTitle: "Nasıl oynanır",
    rulesList: [
      "Gerçek bir sayı soran on soru: bir bonservis bedeli, bir sezonun golleri, bir finalin seyircisi.",
      "Günlük görev (tek kişilik): tahminini kaydır; ne kadar yakınsan o kadar puan. 100 tam isabet.",
      "Arkadaşlarla (2–6 kişi): herkes aynı soruyu görür ve 20 saniyede sayısını yazar.",
      "2 oyuncu: en yakın olan turu alır. 3 ve üzeri: en yakın en çok puanı alır (en fazla 3), sonra sıradaki; tam isabete +1.",
      "On sorunun sonunda en çok puanı toplayan kazanır.",
    ],
  },
  ru: {
    description: "Десять реальных футбольных цифр: трансферные суммы, голы, посещаемость. Побеждает тот, кто ближе всех — играй один или соревнуйся с друзьями онлайн.",
    solo: "Играй в сегодняшнее испытание",
    done: (time) => `Сегодняшнее испытание пройдено · возвращайся через ${time}`,
    friends: "Играй с друзьями (2–6)",
    friendsHint: "Приватная комната по ссылке: все одновременно отвечают на один и тот же вопрос.",
    rules: "Как играть",
    rulesTitle: "Как играть",
    rulesList: [
      "Десять вопросов с реальными цифрами: сумма трансфера, голы за сезон, зрители на финале.",
      "Ежедневное испытание (соло): прокрути шкалу до своего ответа. Чем ближе, тем больше очков. 100 — точное попадание.",
      "С друзьями (от 2 до 6): все видят один и тот же вопрос и вводят число за 20 секунд.",
      "2 игрока: раунд забирает тот, кто ближе всех. 3 и больше: больше всего очков получает самый точный ответ (до 3), затем следующий; за точный ответ — +1.",
      "Побеждает тот, кто наберёт больше очков за десять вопросов.",
    ],
  },
  pt: {
    description: "Dez números reais do futebol: valores de transferências, gols e público. Quem chegar mais perto vence — solo ou ao vivo com os amigos.",
    solo: "Jogar o desafio diário",
    done: (time) => `Desafio diário concluído · volte em ${time}`,
    friends: "Jogue com amigos (2–6)",
    friendsHint: "Sala privada com link: todos respondem à mesma pergunta ao mesmo tempo.",
    rules: "Como jogar",
    rulesTitle: "Como jogar",
    rulesList: [
      "Dez perguntas com um número real: valor de transferência, gols em uma temporada, público de uma final.",
      "Desafio diário (solo): deslize até seu palpite; quanto mais perto, mais pontos. 100 é um acerto perfeito.",
      "Com amigos (2 a 6): todos veem a mesma pergunta e digitam um número em 20 segundos.",
      "2 jogadores: quem chegar mais perto ganha a rodada. 3 ou mais: quem chegar mais perto recebe mais pontos (até 3), depois o próximo; +1 por acerto exato.",
      "Quem fizer mais pontos após dez perguntas vence.",
    ],
  },
  de: {
    description: "Zehn echte Fußballzahlen: Ablösen, Tore, Zuschauerzahlen. Wer am nächsten dran ist, gewinnt – allein oder live gegen Freunde.",
    solo: "Tages-Challenge spielen",
    done: (time) => `Tages-Challenge erledigt · in ${time} zurück`,
    friends: "Mit Freunden spielen (2–6)",
    friendsHint: "Privater Raum mit Link: Alle beantworten gleichzeitig dieselbe Frage.",
    rules: "So wird gespielt",
    rulesTitle: "So wird gespielt",
    rulesList: [
      "Zehn Fragen mit echten Zahlen: Ablöse, Tore einer Saison, Zuschauer bei einem Finale.",
      "Tages-Challenge (solo): Schiebe deine Antwort; je näher, desto mehr Punkte. 100 ist ein Volltreffer.",
      "Mit Freunden (2 bis 6): Alle sehen dieselbe Frage und geben innerhalb von 20 Sekunden eine Zahl ein.",
      "2 Spieler: Wer am nächsten dran ist, gewinnt die Runde. Ab 3: Wer am nächsten liegt, erhält die meisten Punkte (bis zu 3), dann der Nächste; bei exakter Antwort +1.",
      "Wer nach zehn Fragen die meisten Punkte hat, gewinnt.",
    ],
  },
  id: {
    description: "Sepuluh angka nyata sepak bola: biaya transfer, gol, jumlah penonton. Tebakan terdekat menang — sendiri atau langsung melawan teman.",
    solo: "Mainkan tantangan hari ini",
    done: (time) => `Tantangan hari ini selesai · kembali dalam ${time}`,
    friends: "Main bareng teman (2–6)",
    friendsHint: "Ruang privat dengan tautan: semua orang menjawab pertanyaan yang sama secara bersamaan.",
    rules: "Cara bermain",
    rulesTitle: "Cara bermain",
    rulesList: [
      "Sepuluh pertanyaan dengan angka nyata: biaya transfer, gol dalam satu musim, jumlah penonton di final.",
      "Tantangan harian (sendiri): geser untuk memilih tebakanmu; makin dekat, makin banyak poin. 100 berarti tepat sasaran.",
      "Main bareng teman (2 sampai 6): semua orang mendapat pertanyaan yang sama dan mengetik angka dalam 20 detik.",
      "2 pemain: tebakan terdekat menang ronde. 3 pemain atau lebih: yang paling dekat mendapat poin terbanyak (hingga 3), lalu pemain berikutnya; +1 untuk jawaban tepat.",
      "Pemain dengan poin terbanyak setelah sepuluh pertanyaan menang.",
    ],
  },
  ar: {
    description: "10 أرقام حقيقية في كرة القدم: رسوم الانتقالات، والأهداف، والحضور الجماهيري. الأقرب يفوز، منفردًا أو مباشرةً مع أصدقائك.",
    solo: "العب التحدي اليومي",
    done: (time) => `أنهيت التحدي اليوم · عُد بعد ${time}`,
    friends: "العب مع الأصدقاء (2–6)",
    friendsHint: "غرفة خاصة برابط: يجيب الجميع عن السؤال نفسه في الوقت نفسه.",
    rules: "طريقة اللعب",
    rulesTitle: "طريقة اللعب",
    rulesList: [
      "10 أسئلة عن أرقام حقيقية: رسوم انتقال، أهداف موسم، حضور نهائي.",
      "التحدي اليومي (فردي): حرّك المؤشر إلى تخمينك؛ كلما اقتربت زادت نقاطك. 100 تعني إصابة الهدف.",
      "مع الأصدقاء (من 2 إلى 6): يرى الجميع السؤال نفسه ويكتبون رقمًا خلال 20 ثانية.",
      "لاعبان: يفوز الأقرب بالجولة. 3 لاعبين أو أكثر: يحصل الأقرب على أكبر عدد من النقاط (حتى 3)، ثم الذي يليه؛ +1 للإجابة الدقيقة.",
      "يفوز صاحب أكبر عدد من النقاط بعد 10 أسئلة.",
    ],
  },
  it: {
    description: "Dieci numeri reali del calcio: costi dei trasferimenti, gol, spettatori. Vince chi si avvicina di più, da solo o in diretta con gli amici.",
    solo: "Gioca alla sfida di oggi",
    done: (time) => `Sfida di oggi completata · torna tra ${time}`,
    friends: "Gioca con gli amici (2–6)",
    friendsHint: "Una stanza privata con un link: tutti rispondono alla stessa domanda nello stesso momento.",
    rules: "Come si gioca",
    rulesTitle: "Come si gioca",
    rulesList: [
      "Dieci domande con una risposta numerica: il costo di un trasferimento, i gol in una stagione, gli spettatori a una finale.",
      "Sfida giornaliera (in solitaria): sposta il cursore per dare la tua risposta; più ti avvicini, più punti fai. 100 punti: centro perfetto.",
      "Con gli amici (da 2 a 6): tutti vedono la stessa domanda e inseriscono un numero entro 20 secondi.",
      "In 2: chi si avvicina di più vince il turno. In 3 o più: chi si avvicina di più ottiene più punti (fino a 3), poi chi arriva dopo; +1 per una risposta esatta.",
      "Vince chi totalizza più punti dopo dieci domande.",
    ],
  },
  fr: {
    description: "Dix chiffres réels du football : montants des transferts, buts, affluence. Le plus proche l’emporte, en solo ou en direct avec tes amis.",
    solo: "Jouer au défi du jour",
    done: (time) => `Défi du jour terminé · reviens dans ${time}`,
    friends: "Jouer entre amis (2–6)",
    friendsHint: "Salon privé avec un lien : tout le monde répond à la même question en même temps.",
    rules: "Comment jouer",
    rulesTitle: "Comment jouer",
    rulesList: [
      "Dix questions avec un chiffre réel : montant d’un transfert, buts d’une saison, affluence d’une finale.",
      "Défi du jour (solo) : fais glisser le curseur jusqu’à ta réponse ; plus tu es proche, plus tu marques de points. 100, c’est un sans-faute.",
      "Avec tes amis (2 à 6) : tout le monde voit la même question et saisit un chiffre en 20 secondes.",
      "À 2 joueurs : le plus proche remporte la manche. À partir de 3 : le plus proche marque le plus de points (jusqu’à 3), puis le suivant ; +1 pour une réponse exacte.",
      "Le joueur qui totalise le plus de points après dix questions l’emporte.",
    ],
  },
  el: {
    description: "Δέκα πραγματικά ποδοσφαιρικά νούμερα: ποσά μεταγραφών, γκολ, θεατές. Κερδίζει όποιος πλησιάζει περισσότερο — μόνος ή ζωντανά με τους φίλους σου.",
    solo: "Παίξε τη σημερινή πρόκληση",
    done: (time) => `Η σημερινή πρόκληση ολοκληρώθηκε · ξανά διαθέσιμη σε ${time}`,
    friends: "Παίξε με φίλους (2–6)",
    friendsHint: "Ιδιωτικό δωμάτιο με σύνδεσμο: όλοι απαντούν ταυτόχρονα στην ίδια ερώτηση.",
    rules: "Πώς παίζεις",
    rulesTitle: "Πώς παίζεις",
    rulesList: [
      "Δέκα ερωτήσεις με έναν πραγματικό αριθμό: αξία μεταγραφής, γκολ μιας σεζόν, θεατές σε έναν τελικό.",
      "Καθημερινή πρόκληση (ατομικά): σύρε για την απάντησή σου· όσο πιο κοντά, τόσο περισσότεροι πόντοι. Το 100 είναι διάνα.",
      "Με φίλους (2 έως 6): όλοι βλέπουν την ίδια ερώτηση και πληκτρολογούν έναν αριθμό μέσα σε 20 δευτερόλεπτα.",
      "2 παίκτες: η πιο κοντινή απάντηση κερδίζει τον γύρο. Από 3 και πάνω: η πιο κοντινή απάντηση παίρνει τους περισσότερους πόντους (έως 3), μετά η επόμενη· +1 για ακριβή απάντηση.",
      "Κερδίζει όποιος συγκεντρώσει τους περισσότερους πόντους στις δέκα ερωτήσεις.",
    ],
  },
};

/**
 * These dialogs open from elements outside any Radix trigger (a carousel card, a button in another dialog), so Radix
 * cannot return focus on its own: remember what had focus when the dialog opened and put it back on close.
 */
function useReturnFocus() {
  const opener = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: () => { opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; },
    onCloseAutoFocus: (e: Event) => { if (opener.current?.isConnected) { e.preventDefault(); opener.current.focus(); } },
  };
}

function RulesModal({ isOpen, onOpenChange, title, rules }: { isOpen: boolean; onOpenChange: (open: boolean) => void; title: string; rules: string[] }) {
  const returnFocus = useReturnFocus();
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent {...returnFocus} className={cn("max-w-md w-[92vw] rounded-[24px] border-0", "!flex max-h-[85vh] flex-col !gap-0 px-6 pt-7 pb-6 sm:px-7", "[&>button]:hidden")} style={{ backgroundColor: CARD_BG }}>
        <div className="absolute top-5 right-5 z-30">
          <ModalCloseButton onClose={() => onOpenChange(false)} className="!static !size-9 rounded-lg [&>svg]:size-4" />
        </div>
        <DialogTitle className="pr-10 text-left text-2xl uppercase leading-[0.95] text-brand-yellow" style={poppins}>{title}</DialogTitle>
        <DialogDescription className="sr-only">{title}</DialogDescription>
        <ol className="mt-4 space-y-2.5 overflow-y-auto">
          {rules.map((rule, i) => (
            <li key={rule} className="flex items-start gap-3 rounded-xl bg-black/25 px-3.5 py-2.5">
              <span className="mt-px w-4 shrink-0 text-center font-poppins text-sm font-black tabular-nums text-brand-yellow">{i + 1}</span>
              <p className="text-[13px] font-medium leading-snug text-white/90 sm:text-sm">{rule}</p>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The Stat Sniper card's entry dialog on the Play screen (signed in): today's daily (solo) or a 2–6 player room with
 * friends, plus the rules. Once today's daily is done the solo button says when it unlocks; friends stay available.
 */
export function StatSniperModeModal({ isOpen, onOpenChange, completed, unlockLabel, onPlaySolo, onPlayWithFriends }: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  completed: boolean;
  unlockLabel: string;
  onPlaySolo: () => void;
  onPlayWithFriends: () => void;
}) {
  const { t, locale } = useLocale();
  const c = COPY[locale as Locale] ?? COPY.en;
  const [rulesOpen, setRulesOpen] = useState(false);
  const returnFocus = useReturnFocus();
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent {...returnFocus} className={cn("max-w-md w-[92vw] rounded-[24px] border-0", "!flex max-h-[calc(100dvh-1.5rem)] flex-col !gap-0 overflow-y-auto px-6 pt-8 pb-6 sm:px-8", "[&>button]:hidden")} style={{ backgroundColor: CARD_BG }}>
        <div className="absolute top-5 right-5 z-30">
          <ModalCloseButton onClose={() => onOpenChange(false)} className="!static" />
        </div>
        {/* Short screens (a phone held sideways): drop the art so the buttons fit; the dialog scrolls past that. */}
        <div className="mb-3 flex justify-center [@media(max-height:520px)]:hidden">
          <DemoModeArt slug="daily-statSniper" className="h-32 w-56 overflow-hidden rounded-2xl drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)] sm:h-36 sm:w-64" />
        </div>
        <DialogTitle className="text-center text-3xl uppercase leading-[0.95] text-brand-yellow sm:text-4xl" style={poppins}>{t("play.statSniperTitle")}</DialogTitle>
        <DialogDescription className="mx-auto mt-3 mb-5 max-w-[22rem] text-center text-[13px] font-medium leading-snug text-white/85 sm:text-sm">{c.description}</DialogDescription>
        <div>
          {completed ? (
            <div role="status" className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-black/20 px-4 text-center font-poppins text-sm font-bold uppercase text-white/75">
              <CheckCircle2 className="size-5 shrink-0 text-brand-green-light" aria-hidden />
              {c.done(unlockLabel || "—")}
            </div>
          ) : (
            <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={onPlaySolo}
              className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-brand-yellow uppercase text-black transition-colors hover:bg-brand-yellow-deep"
              style={{ fontSize: "clamp(15px, 2.4vw, 18px)", ...poppins }}>
              <User className="size-5" strokeWidth={2.5} aria-hidden />
              {c.solo}
            </motion.button>
          )}
          <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={onPlayWithFriends} aria-describedby="stat-sniper-friends-hint"
            className={cn("mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl uppercase transition-colors",
              completed ? "bg-brand-yellow text-black hover:bg-brand-yellow-deep" : "bg-white text-brand-blue hover:bg-white/90")}
            style={{ fontSize: "clamp(14px, 2.2vw, 16px)", ...poppins }}>
            <Users className="size-5" strokeWidth={2.5} aria-hidden />
            {c.friends}
          </motion.button>
          <p id="stat-sniper-friends-hint" className="mt-1.5 text-center text-xs font-medium text-white/70">{c.friendsHint}</p>
          <button type="button" onClick={() => setRulesOpen(true)}
            className="mx-auto mt-3 flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 font-poppins text-sm font-bold uppercase tracking-wide text-white/85 transition-colors hover:bg-black/20 hover:text-white">
            <ScrollText className="size-4" strokeWidth={2.5} aria-hidden />
            {c.rules}
          </button>
        </div>
      </DialogContent>
      <RulesModal isOpen={rulesOpen} onOpenChange={setRulesOpen} title={c.rulesTitle} rules={c.rulesList} />
    </Dialog>
  );
}

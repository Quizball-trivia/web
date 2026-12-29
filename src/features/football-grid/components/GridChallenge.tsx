'use client';

/**
 * "Prove it" (a staging trial): a player who doubts the rival really knew the footballer they named may challenge
 * that answer once per series. The rival then answers two quick questions about the footballer. Both right: the
 * square stands. Otherwise it is cleared. The server decides everything; this file only shows it.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useFootballGridStore } from '@/stores/footballGrid.store';
import { AnimatePresence, motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FootballGridChallenge, FootballGridChallengeQuestion, FootballGridState } from '@/lib/realtime/socket.types';
import { challengePlayerName, challengeTarget } from '../realtime/useRealtimeFootballGrid';
import { PossessionQuestionPanel } from '@/components/game/PossessionQuestionPanel';
import type { AnswerState, AnswerStateArray } from '@/lib/types/game.types';
import type { Locale } from '@/lib/i18n/locale-config';

type Fill = Record<string, string | number>;

const COPY = {
  en: {
    call: "Prove it",
    callHint: "Doubt {name}? Make them prove it. One per match.",
    windowTitle: "{rival} wins the board with {name}",
    windowBody: "Don’t believe they knew that? You get one challenge per match.",
    letStand: "Let it stand",
    windowWaiting: "That wins the board — {rival} can still ask you to prove it",
    nationality: "What is his nationality?",
    position: "What was his position?",
    birth_decade: "When was he born?",
    decade: "{year}s",
    GK: "Goalkeeper",
    DEF: "Defender",
    MID: "Midfielder",
    FWD: "Forward",
    seconds: "{n}s",
    tag: "Prove it",
    counter: "Prove it · {n}/{total}",
    quizLead: "Two questions about {name}",
    quizLeadOne: "One question about {name}",
    watchLead: "{rival} is answering about {name}",
    checking: "Checking…",
    proved: "Proved",
    notProved: "Not proved",
    outOfTime: "Out of time",
    stands: "{name} stays on the board",
    off: "{name} is off the board",
    noAnswer: "No answer",
    right: "Right",
    wrong: "Wrong",
    England: "England",
    Scotland: "Scotland",
    Wales: "Wales",
  },
  ka: {
    call: "დაამტკიცე",
    callHint: "გეეჭვება, რომ მეტოქემ {name} მართლა იცოდა? დაამტკიცოს. მატჩში ერთხელ.",
    windowTitle: "{rival} დაფას იგებს: {name}",
    windowBody: "არ გჯერა, რომ იცოდა? მატჩში ერთი გამოწვევა გაქვს.",
    letStand: "დარჩეს",
    windowWaiting: "ამ პასუხით იგებ — {rival} შეიძლება დამტკიცება მოგთხოვოს",
    nationality: "რომელი ქვეყნის მოქალაქეა?",
    position: "რა პოზიციაზე თამაშობდა?",
    birth_decade: "როდის დაიბადა?",
    decade: "{year}-იანები",
    GK: "მეკარე",
    DEF: "მცველი",
    MID: "ნახევარმცველი",
    FWD: "თავდამსხმელი",
    seconds: "{n}წმ",
    tag: "დაამტკიცე",
    counter: "დამტკიცება · {n}/{total}",
    quizLead: "ორი კითხვა: {name}",
    quizLeadOne: "ერთი კითხვა: {name}",
    watchLead: "{rival} პასუხობს: {name}",
    checking: "ვამოწმებთ…",
    proved: "დაამტკიცა",
    notProved: "ვერ დაამტკიცა",
    outOfTime: "დრო ამოიწურა",
    stands: "{name} დაფაზე რჩება",
    off: "{name} დაფიდან მოიხსნა",
    noAnswer: "პასუხი არ არის",
    right: "სწორია",
    wrong: "არასწორია",
    England: "ინგლისი",
    Scotland: "შოტლანდია",
    Wales: "უელსი",
  },
  es: {
    call: "Demuéstralo",
    callHint: "¿Dudas de {name}? Que lo demuestre. Una vez por partida.",
    windowTitle: "{rival} gana el tablero con {name}",
    windowBody: "¿No crees que lo sabía? Tienes un desafío por partida.",
    letStand: "Dejarlo pasar",
    windowWaiting: "Eso gana el tablero: {rival} aún puede pedirte que lo demuestres",
    nationality: "¿Cuál es su nacionalidad?",
    position: "¿En qué posición jugaba?",
    birth_decade: "¿Cuándo nació?",
    decade: "Años {year}",
    GK: "Portero",
    DEF: "Defensa",
    MID: "Centrocampista",
    FWD: "Delantero",
    seconds: "{n} s",
    tag: "Demuéstralo",
    counter: "Demuéstralo · {n}/{total}",
    quizLead: "Dos preguntas sobre {name}",
    quizLeadOne: "Una pregunta sobre {name}",
    watchLead: "{rival} responde sobre {name}",
    checking: "Comprobando…",
    proved: "Demostrado",
    notProved: "No demostrado",
    outOfTime: "Sin tiempo",
    stands: "{name} se queda en el tablero",
    off: "{name} sale del tablero",
    noAnswer: "Sin respuesta",
    right: "Correcto",
    wrong: "Incorrecto",
    England: "Inglaterra",
    Scotland: "Escocia",
    Wales: "Gales",
  },
  tr: {
    call: "Kanıtla",
    callHint: "{name} konusunda şüphen mi var? Kanıtlasın. Maç başına bir kez.",
    windowTitle: "{rival}, {name} ile tahtayı kazanıyor",
    windowBody: "Bildiğine inanmıyor musun? Maç başına bir itiraz hakkın var.",
    letStand: "Geçerli olsun",
    windowWaiting: "Bu tahtayı kazandırıyor — {rival} hâlâ kanıtlamanı isteyebilir",
    nationality: "Milliyeti nedir?",
    position: "Mevkisi neydi?",
    birth_decade: "Ne zaman doğdu?",
    decade: "{year}'{suffix}",
    GK: "Kaleci",
    DEF: "Defans",
    MID: "Orta saha",
    FWD: "Forvet",
    seconds: "{n} sn",
    tag: "Kanıtla",
    counter: "Kanıtla · {n}/{total}",
    quizLead: "{name} hakkında iki soru",
    quizLeadOne: "{name} hakkında bir soru",
    watchLead: "{rival}, {name} hakkındaki soruları yanıtlıyor",
    checking: "Kontrol ediliyor…",
    proved: "Kanıtladı",
    notProved: "Kanıtlayamadı",
    outOfTime: "Süre doldu",
    stands: "{name} tahtada kalıyor",
    off: "{name} tahtadan çıkarıldı",
    noAnswer: "Cevap yok",
    right: "Doğru",
    wrong: "Yanlış",
    England: "İngiltere",
    Scotland: "İskoçya",
    Wales: "Galler",
  },
  ru: {
    call: "Докажи",
    callHint: "Сомневаешься насчёт {name}? Пусть докажет. Один раз за матч.",
    windowTitle: "{rival} выигрывает поле: {name}",
    windowBody: "Не веришь, что соперник это знал? У тебя один вызов за матч.",
    letStand: "Пусть останется",
    windowWaiting: "Это победа — {rival} ещё может попросить тебя доказать",
    nationality: "Какое у него гражданство?",
    position: "На какой позиции он играл?",
    birth_decade: "Когда он родился?",
    decade: "{year}-е",
    GK: "Вратарь",
    DEF: "Защитник",
    MID: "Полузащитник",
    FWD: "Нападающий",
    seconds: "{n} с",
    tag: "Докажи",
    counter: "Докажи · {n}/{total}",
    quizLead: "Два вопроса: {name}",
    quizLeadOne: "Один вопрос: {name}",
    watchLead: "{rival} отвечает: {name}",
    checking: "Проверяем…",
    proved: "Доказано",
    notProved: "Не доказано",
    outOfTime: "Время вышло",
    stands: "{name} остаётся на поле",
    off: "{name} убран с поля",
    noAnswer: "Нет ответа",
    right: "Верно",
    wrong: "Неверно",
    England: "Англия",
    Scotland: "Шотландия",
    Wales: "Уэльс",
  },
  pt: {
    call: "Prove",
    callHint: "Duvida de {name}? Peça para provar. Uma vez por partida.",
    windowTitle: "{rival} vence o tabuleiro com {name}",
    windowBody: "Não acredita que sabia? Você tem um desafio por partida.",
    letStand: "Deixar valer",
    windowWaiting: "Isso vence o tabuleiro — {rival} ainda pode pedir que você prove",
    nationality: "Qual é a nacionalidade dele?",
    position: "Qual era a posição dele?",
    birth_decade: "Quando ele nasceu?",
    decade: "Anos {year}",
    GK: "Goleiro",
    DEF: "Defensor",
    MID: "Meio-campista",
    FWD: "Atacante",
    seconds: "{n}s",
    tag: "Prove",
    counter: "Prove · {n}/{total}",
    quizLead: "Duas perguntas sobre {name}",
    quizLeadOne: "Uma pergunta sobre {name}",
    watchLead: "{rival} responde sobre {name}",
    checking: "Verificando…",
    proved: "Provado",
    notProved: "Não provado",
    outOfTime: "Tempo esgotado",
    stands: "{name} fica no tabuleiro",
    off: "{name} sai do tabuleiro",
    noAnswer: "Sem resposta",
    right: "Certo",
    wrong: "Errado",
    England: "Inglaterra",
    Scotland: "Escócia",
    Wales: "País de Gales",
  },
  de: {
    call: "Beweis es",
    callHint: "Zweifel an {name}? Lass es beweisen. Einmal pro Spiel.",
    windowTitle: "{rival} gewinnt diese Runde mit {name}",
    windowBody: "Glaubst du das nicht? Du hast eine Herausforderung pro Spiel.",
    letStand: "Gelten lassen",
    windowWaiting: "Das gewinnt das Brett – {rival} kann noch einen Beweis verlangen",
    nationality: "Welche Nationalität hat er?",
    position: "Auf welcher Position spielte er?",
    birth_decade: "Wann wurde er geboren?",
    decade: "{year}er",
    GK: "Torwart",
    DEF: "Verteidiger",
    MID: "Mittelfeldspieler",
    FWD: "Stürmer",
    seconds: "{n} s",
    tag: "Beweis es",
    counter: "Beweis es · {n}/{total}",
    quizLead: "Zwei Fragen zu {name}",
    quizLeadOne: "Eine Frage zu {name}",
    watchLead: "{rival} antwortet zu {name}",
    checking: "Wird geprüft…",
    proved: "Bewiesen",
    notProved: "Nicht bewiesen",
    outOfTime: "Zeit abgelaufen",
    stands: "{name} bleibt auf dem Brett",
    off: "{name} fliegt vom Brett",
    noAnswer: "Keine Antwort",
    right: "Richtig",
    wrong: "Falsch",
    England: "England",
    Scotland: "Schottland",
    Wales: "Wales",
  },
  fr: {
    call: "Prouve-le",
    callHint: "Tu doutes de {name} ? Demande à ton adversaire de le prouver. Une fois par match.",
    windowTitle: "{rival} gagne la grille avec {name}",
    windowBody: "Tu n’y crois pas ? Tu as un défi par match.",
    letStand: "Laisser passer",
    windowWaiting: "Ça gagne la grille — {rival} peut encore te demander de le prouver",
    nationality: "Quelle est sa nationalité ?",
    position: "À quel poste jouait-il ?",
    birth_decade: "Quand est-il né ?",
    decade: "Années {year}",
    GK: "Gardien",
    DEF: "Défenseur",
    MID: "Milieu",
    FWD: "Attaquant",
    seconds: "{n} s",
    tag: "Prouve-le",
    counter: "Prouve-le · {n}/{total}",
    quizLead: "Deux questions sur {name}",
    quizLeadOne: "Une question sur {name}",
    watchLead: "{rival} répond sur {name}",
    checking: "Vérification…",
    proved: "Prouvé",
    notProved: "Pas prouvé",
    outOfTime: "Temps écoulé",
    stands: "{name} reste sur la grille",
    off: "{name} quitte la grille",
    noAnswer: "Pas de réponse",
    right: "Juste",
    wrong: "Faux",
    England: "Angleterre",
    Scotland: "Écosse",
    Wales: "Pays de Galles",
  },
  el: {
    call: "Απόδειξέ το",
    callHint: "Αμφιβάλλεις για {name}; Ας το αποδείξει. Μία φορά ανά αγώνα.",
    windowTitle: "{rival} κερδίζει τον πίνακα με {name}",
    windowBody: "Δεν πιστεύεις ότι το ήξερε; Έχεις μία πρόκληση ανά αγώνα.",
    letStand: "Να μείνει",
    windowWaiting: "Αυτό κερδίζει τον πίνακα — {rival} μπορεί ακόμα να ζητήσει απόδειξη",
    nationality: "Ποια είναι η εθνικότητά του;",
    position: "Σε ποια θέση έπαιζε;",
    birth_decade: "Πότε γεννήθηκε;",
    decade: "Δεκαετία {year}",
    GK: "Τερματοφύλακας",
    DEF: "Αμυντικός",
    MID: "Μέσος",
    FWD: "Επιθετικός",
    seconds: "{n} δευτ.",
    tag: "Απόδειξέ το",
    counter: "Απόδειξη · {n}/{total}",
    quizLead: "Δύο ερωτήσεις: {name}",
    quizLeadOne: "Μία ερώτηση: {name}",
    watchLead: "{rival} απαντά: {name}",
    checking: "Έλεγχος…",
    proved: "Αποδείχτηκε",
    notProved: "Δεν αποδείχτηκε",
    outOfTime: "Τέλος χρόνου",
    stands: "{name} μένει στον πίνακα",
    off: "{name} βγαίνει από τον πίνακα",
    noAnswer: "Καμία απάντηση",
    right: "Σωστό",
    wrong: "Λάθος",
    England: "Αγγλία",
    Scotland: "Σκωτία",
    Wales: "Ουαλία",
  },
  it: {
    call: "Dimostralo",
    callHint: "Dubiti di {name}? Fallo dimostrare. Una volta per partita.",
    windowTitle: "{rival} vince la griglia con {name}",
    windowBody: "Non ci credi? Hai una sfida per partita.",
    letStand: "Lascia stare",
    windowWaiting: "Questo vince la griglia — {rival} può ancora chiederti di dimostrarlo",
    nationality: "Qual è la sua nazionalità?",
    position: "In che ruolo giocava?",
    birth_decade: "Quando è nato?",
    decade: "Anni {year}",
    GK: "Portiere",
    DEF: "Difensore",
    MID: "Centrocampista",
    FWD: "Attaccante",
    seconds: "{n}s",
    tag: "Dimostralo",
    counter: "Dimostralo · {n}/{total}",
    quizLead: "Due domande su {name}",
    quizLeadOne: "Una domanda su {name}",
    watchLead: "{rival} risponde su {name}",
    checking: "Verifica…",
    proved: "Dimostrato",
    notProved: "Non dimostrato",
    outOfTime: "Tempo scaduto",
    stands: "{name} resta sulla griglia",
    off: "{name} esce dalla griglia",
    noAnswer: "Nessuna risposta",
    right: "Giusto",
    wrong: "Sbagliato",
    England: "Inghilterra",
    Scotland: "Scozia",
    Wales: "Galles",
  },
  id: {
    call: "Buktikan",
    callHint: "Ragu dengan {name}? Minta dia membuktikan. Sekali per pertandingan.",
    windowTitle: "{rival} memenangkan ronde ini dengan {name}",
    windowBody: "Tidak percaya dia tahu? Kamu punya satu tantangan per pertandingan.",
    letStand: "Biarkan",
    windowWaiting: "Itu memenangkan papan — {rival} masih bisa memintamu membuktikannya",
    nationality: "Apa kewarganegaraannya?",
    position: "Apa posisinya?",
    birth_decade: "Kapan dia lahir?",
    decade: "Tahun {year}-an",
    GK: "Kiper",
    DEF: "Bek",
    MID: "Gelandang",
    FWD: "Penyerang",
    seconds: "{n} dtk",
    tag: "Buktikan",
    counter: "Buktikan · {n}/{total}",
    quizLead: "Dua pertanyaan tentang {name}",
    quizLeadOne: "Satu pertanyaan tentang {name}",
    watchLead: "{rival} menjawab tentang {name}",
    checking: "Memeriksa…",
    proved: "Terbukti",
    notProved: "Tidak terbukti",
    outOfTime: "Waktu habis",
    stands: "{name} tetap di papan",
    off: "{name} dicoret dari papan",
    noAnswer: "Tidak dijawab",
    right: "Benar",
    wrong: "Salah",
    England: "Inggris",
    Scotland: "Skotlandia",
    Wales: "Wales",
  },
  ar: {
    call: "أثبتها",
    callHint: "تشكّ في {name}؟ اطلب الإثبات. مرة واحدة في كل مباراة.",
    windowTitle: "{rival} يفوز باللوحة بـ{name}",
    windowBody: "لا تصدّق أنه كان يعرف؟ لديك تحدٍّ واحد في كل مباراة.",
    letStand: "دعها تمر",
    windowWaiting: "هذا يحسم اللوحة — ما زال بإمكان {rival} أن يطلب منك الإثبات",
    nationality: "ما جنسيته؟",
    position: "في أي مركز كان يلعب؟",
    birth_decade: "متى وُلد؟",
    decade: "عقد {year}",
    GK: "حارس مرمى",
    DEF: "مدافع",
    MID: "لاعب وسط",
    FWD: "مهاجم",
    seconds: "{n} ث",
    tag: "أثبتها",
    counter: "أثبتها · {n}/{total}",
    quizLead: "سؤالان عن {name}",
    quizLeadOne: "سؤال واحد عن {name}",
    watchLead: "{rival} يجيب عن {name}",
    checking: "جارٍ التحقق…",
    proved: "تم الإثبات",
    notProved: "لم يُثبت",
    outOfTime: "انتهى الوقت",
    stands: "{name} يبقى على اللوحة",
    off: "أُزيل {name} من اللوحة",
    noAnswer: "لا إجابة",
    right: "صحيح",
    wrong: "خطأ",
    England: "إنجلترا",
    Scotland: "اسكتلندا",
    Wales: "ويلز",
  },
} as const satisfies Record<Locale, Record<string, string>>;

type ChallengeCopy = { [K in keyof (typeof COPY)['en']]: string } & { locale: Locale };

export function copyFor(locale: string): ChallengeCopy {
  const key = (locale.split('-')[0] in COPY ? locale.split('-')[0] : 'en') as Locale;
  return { ...COPY[key], locale: key };
}

/** The wrong-option pool's countries (the server's spelling) as region codes, so each reads in the player's language. */
const NATION_REGIONS: Record<string, string> = {
  Argentina: 'AR', Brazil: 'BR', France: 'FR', Germany: 'DE', Spain: 'ES', Italy: 'IT', Portugal: 'PT', Netherlands: 'NL',
  Belgium: 'BE', Croatia: 'HR', Uruguay: 'UY', Colombia: 'CO', Nigeria: 'NG', Ghana: 'GH', Senegal: 'SN', Cameroon: 'CM',
  Morocco: 'MA', Egypt: 'EG', Algeria: 'DZ', Japan: 'JP', 'South Korea': 'KR', 'United States': 'US', Mexico: 'MX',
  Serbia: 'RS', Poland: 'PL', Denmark: 'DK', Sweden: 'SE', Norway: 'NO', Turkey: 'TR', Georgia: 'GE', Chile: 'CL',
  Switzerland: 'CH', Austria: 'AT', 'Czech Republic': 'CZ', Ukraine: 'UA', Greece: 'GR', Ireland: 'IE',
};

function nationLabel(option: string, copy: ChallengeCopy): string {
  if (option === 'England' || option === 'Scotland' || option === 'Wales') return copy[option];
  const region = NATION_REGIONS[option];
  if (!region) return option;
  try {
    return new Intl.DisplayNames([copy.locale], { type: 'region' }).of(region) ?? option;
  } catch {
    return option;
  }
}

/** Turkish joins the decade's suffix to the number by vowel harmony: 1970'ler, 1990'lar. */
function turkishDecadeSuffix(year: number): string {
  return [10, 30, 40, 60, 90].includes(year % 100) ? 'lar' : 'ler';
}

function fill(template: string, values: Fill): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

export function challengeOptionLabel(question: FootballGridChallengeQuestion, option: string, copy: ChallengeCopy): string {
  if (question.kind === 'position') return option in copy ? copy[option as 'GK' | 'DEF' | 'MID' | 'FWD'] : option;
  if (question.kind === 'birth_decade') return fill(copy.decade, { year: option, suffix: turkishDecadeSuffix(Number(option)) });
  return nationLabel(option, copy);
}

/** What one player sees of the challenge in `state`, or null when there is nothing to show. */
export function challengeView(state: FootballGridState, selfUserId: string | null):
  | { kind: 'decide' | 'awaiting' | 'quiz' | 'watch'; challenge: FootballGridChallenge }
  | null {
  const challenge = state.challenge;
  if (!challenge || !selfUserId || state.phase !== 'turn') return null;
  if (challenge.status === 'window') return { kind: challenge.byUserId === selfUserId ? 'decide' : 'awaiting', challenge };
  if (challenge.status === 'quiz') return { kind: challenge.targetUserId === selfUserId ? 'quiz' : 'watch', challenge };
  return null;
}

/** One challenge across its states: the quiz and its result share it. */
export function challengeKey(matchId: string, challenge: Pick<FootballGridChallenge, 'byUserId' | 'cellIndex'>): string {
  return `${matchId}:${challenge.byUserId}:${challenge.cellIndex}`;
}

/** How one question reads right now: the pick on it and the right answer, once the server has judged it. */
export function questionMarks(challenge: FootballGridChallenge, question: number, localPick: number | null):
  { pick: number | null; correct: number | null; judged: boolean } {
  const judgedPick = challenge.picks?.[question];
  const correct = challenge.correct?.[question] ?? null;
  const judged = judgedPick !== undefined && correct !== null;
  return { pick: judged ? judgedPick ?? null : localPick, correct: judged || challenge.status === 'resolved' ? correct : null, judged };
}

/** After a right answer, the question the quiz moves on to; on a decided quiz, the one it was decided on. */
export function questionShown(challenge: FootballGridChallenge): number {
  const count = challenge.questions?.length ?? 0;
  if (count === 0) return 0;
  if (challenge.status === 'resolved') {
    const picks = Array.from({ length: count }, (_, index) => challenge.picks?.[index] ?? null);
    const wrong = picks.findIndex((pick, index) => pick !== null && pick !== challenge.correct?.[index]);
    if (wrong >= 0) return wrong;
    const missing = picks.indexOf(null);
    return missing >= 0 ? missing : count - 1;
  }
  return Math.min(challenge.picks?.length ?? 0, count - 1);
}

/** What a screen reader hears once a question is judged: the answer given and whether it was right. */
function announce(question: FootballGridChallengeQuestion, marks: { pick: number | null; correct: number | null; judged: boolean }, copy: ChallengeCopy): string {
  if (!marks.judged) return '';
  if (marks.pick === null) return copy.noAnswer;
  return `${challengeOptionLabel(question, question.options[marks.pick] ?? '', copy)}: ${marks.pick === marks.correct ? copy.right : copy.wrong}`;
}

function Clock({ remaining, copy }: { remaining: number; copy: ChallengeCopy }) {
  return (
    <span className={cn('rounded-full px-2.5 py-0.5 font-poppins text-xs font-black tabular-nums', remaining <= 3_000 ? 'bg-brand-red text-white' : 'bg-white/15 text-white')}>
      {fill(copy.seconds, { n: Math.max(0, Math.ceil(remaining / 1_000)) })}
    </span>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      role="dialog"
      aria-live="assertive"
      className="w-full max-w-sm rounded-3xl border-2 border-brand-orange bg-surface-page-alt p-4 text-center shadow-2xl"
    >
      {children}
    </motion.div>
  );
}

/** A draining bar over the whole quiz clock. */
function ClockBar({ remaining, total }: { remaining: number; total: number }) {
  const ratio = Math.max(0, Math.min(1, remaining / total));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
      <div className={cn('h-full rounded-full transition-[width] duration-200 ease-linear', remaining <= 3_000 ? 'bg-brand-red' : 'bg-brand-yellow')} style={{ width: `${ratio * 100}%` }} />
    </div>
  );
}

const QUIZ_MS = 12_000;
/** A right answer stays green this long before the next question. */
const NEXT_QUESTION_MS = 700;
/** The deciding answer stays on screen this long before the result card. */
const LINGER_MS = 1_300;
const RESULT_SHOWN_MS = 3_200;
/** The deciding answer plus the result card. The server adds the same time to the challenger's next turn. */
export const CHALLENGE_REVEAL_MS = LINGER_MS + RESULT_SHOWN_MS;

/**
 * The quiz as ranked Quiz Match draws a question, for both players: the challenged one answers, the challenger
 * watches the same question and sees each answer land. Every answer is judged by the server at once.
 */
function LiveQuiz({ challenge, remaining, copy, title, watching, pending, onPick }: {
  challenge: FootballGridChallenge;
  remaining: number;
  copy: ChallengeCopy;
  title: string;
  watching: boolean;
  pending: boolean;
  onPick: (question: number, option: number) => boolean;
}) {
  const questions = challenge.questions ?? [];
  const judgedCount = challenge.picks?.length ?? 0;
  const target = questionShown(challenge);
  // A right answer stays up for a moment before the next question replaces it.
  const [shown, setShown] = useState(target);
  useEffect(() => {
    if (target <= shown) return;
    const timer = window.setTimeout(() => setShown(target), NEXT_QUESTION_MS);
    return () => window.clearTimeout(timer);
  }, [target, shown]);
  // A decided quiz shows its deciding question at once, even when the state jumped straight there.
  // Near the end of the clock the next question comes at once: the hold must not eat the time left for it.
  const current = challenge.status === 'resolved' || remaining <= NEXT_QUESTION_MS + 1_500 ? target : Math.min(shown, target);
  const focusRef = useRef<HTMLDivElement>(null);
  useEffect(() => { focusRef.current?.focus({ preventScroll: true }); }, [current]);
  const [local, setLocal] = useState<{ question: number; option: number } | null>(null);
  // A pick the server refused (a stale version, say) opens the question again.
  const [wasPending, setWasPending] = useState(pending);
  if (wasPending !== pending) {
    setWasPending(pending);
    if (!pending && local && judgedCount <= local.question) setLocal(null);
  }
  const question = questions[current];
  if (!question) return null;
  const marks = questionMarks(challenge, current, local?.question === current ? local.option : null);
  const states = Array.from({ length: Math.max(4, question.options.length) }, () => 'default' as AnswerState);
  if (marks.correct !== null) states[marks.correct] = 'correct';
  if (marks.pick !== null && marks.correct !== null && marks.pick !== marks.correct) states[marks.pick] = 'wrong';
  const open = !watching && challenge.status === 'quiz' && remaining > 0 && marks.pick === null && current === judgedCount;
  const pick = (option: number) => {
    if (!open || pending) return;
    setLocal({ question: current, option });
    if (!onPick(current, option)) setLocal(null);
  };
  return (
    <div ref={focusRef} tabIndex={-1} className="w-full max-w-xl outline-none">
      <div className="flex items-center gap-2 px-3 sm:px-4">
        <span className="shrink-0 rounded-full bg-brand-orange px-2.5 py-1 font-poppins text-[10px] font-black uppercase tracking-wide text-white">{copy.tag}</span>
        <p className="line-clamp-2 min-w-0 flex-1 break-words font-poppins text-[13px] font-bold leading-snug text-white">{title}</p>
        {watching && challenge.status === 'quiz' && (
          <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <motion.span key={dot} className="size-1.5 rounded-full bg-white" animate={{ opacity: [0.25, 1, 0.25] }} transition={{ duration: 1, repeat: Infinity, delay: dot * 0.18 }} />
            ))}
          </span>
        )}
      </div>
      <div className="mt-2 px-3 sm:px-4"><ClockBar remaining={challenge.status === 'quiz' ? remaining : 0} total={QUIZ_MS} /></div>
      <PossessionQuestionPanel
        phase={open ? 'shot' : 'reveal'}
        isPenaltyPhase={false}
        isShotPhase={open}
        isLastAttackPhase={false}
        question={{ id: `${challenge.cellIndex}:${current}:${question.kind}`, prompt: copy[question.kind], options: question.options.map((option) => challengeOptionLabel(question, option, copy)), correctIndex: -1 }}
        qIndex={current}
        totalQuestions={questions.length}
        counterLabel={fill(copy.counter, { n: current + 1, total: questions.length })}
        timeRemaining={challenge.status === 'quiz' ? Math.max(0, Math.ceil(remaining / 1_000)) : 0}
        showOptions
        selectedAnswer={marks.pick}
        answerStates={states as AnswerStateArray}
        opponentAnswer={null}
        onAnswer={pick}
      />
      <p className="sr-only" aria-live="assertive">{announce(question, marks, copy)}</p>
      {!watching && marks.pick !== null && !marks.judged && (
        <p role="status" className="mt-3 text-center font-poppins text-[12px] font-bold uppercase tracking-wide text-white/70">{copy.checking}</p>
      )}
    </div>
  );
}

/** The challenge prompts, drawn over the board while a challenge is being decided (and a moment after). */
export function GridChallengeOverlay({ state, selfUserId, rivalName, remaining, locale, pending, onCall, onWaive, onPick }: {
  state: FootballGridState;
  selfUserId: string | null;
  rivalName: string;
  remaining: number;
  locale: string;
  pending: boolean;
  onCall: () => void;
  onWaive: () => void;
  /** Sends one answer; false when the command could not be sent. */
  onPick: (question: number, option: number) => boolean;
}) {
  const copy = copyFor(locale);
  const view = challengeView(state, selfUserId);
  const name = challengePlayerName(state);
  // The quiz each player saw stays up a moment once it is decided, so the deciding answer is seen.
  const [live, setLive] = useState<{ key: string; kind: 'quiz' | 'watch' } | null>(null);
  const liveKey = view && (view.kind === 'quiz' || view.kind === 'watch') ? challengeKey(state.matchId, view.challenge) : null;
  if (view && liveKey && (live?.key !== liveKey || live.kind !== view.kind)) setLive({ key: liveKey, kind: view.kind as 'quiz' | 'watch' });
  const resolved = state.challenge?.status === 'resolved' ? state.challenge : null;
  const lingerKey = resolved && live && live.key === challengeKey(state.matchId, resolved) ? live.key : null;
  const [doneKey, setDoneKey] = useState<string | null>(null);
  useEffect(() => {
    if (!lingerKey) return;
    const timer = window.setTimeout(() => setDoneKey(lingerKey), LINGER_MS);
    return () => window.clearTimeout(timer);
  }, [lingerKey]);
  const lingering = lingerKey && lingerKey !== doneKey && resolved && live ? { kind: live.kind, challenge: resolved } : null;
  const shown = view ?? lingering;
  const quizTitle = (kind: 'quiz' | 'watch', challenge: FootballGridChallenge) =>
    kind === 'quiz'
      ? fill((challenge.questions?.length ?? 0) === 1 ? copy.quizLeadOne : copy.quizLead, { name: challenge.playerName })
      : fill(copy.watchLead, { rival: rivalName, name: challenge.playerName });
  return (
    <AnimatePresence>
      {shown && (
        <motion.div
          key={`${state.matchId}:${shown.kind}:${shown.challenge.cellIndex}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role={shown.kind === 'quiz' || shown.kind === 'watch' ? 'dialog' : undefined}
          aria-modal={shown.kind === 'quiz' || shown.kind === 'watch' ? true : undefined}
          aria-label={shown.kind === 'quiz' || shown.kind === 'watch' ? quizTitle(shown.kind, shown.challenge) : undefined}
          className={cn('absolute inset-0 z-40 grid place-items-center', shown.kind === 'awaiting' ? 'pointer-events-none items-start px-4 pt-16' : shown.kind === 'decide' ? 'bg-black/60 px-4 backdrop-blur-[2px]' : 'overflow-y-auto bg-black/80 py-4 backdrop-blur-sm')}
        >
          {shown.kind === 'decide' && (
            <Card>
              <div className="flex items-start justify-between gap-2">
                <p className="text-left font-poppins text-sm font-black uppercase tracking-wide text-brand-orange">{fill(copy.windowTitle, { rival: rivalName, name })}</p>
                <Clock remaining={remaining} copy={copy} />
              </div>
              <p className="mt-1 text-left font-poppins text-[12px] font-semibold text-white/70">{copy.windowBody}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" disabled={pending || remaining <= 0} onClick={onCall} className="h-11 flex-1 rounded-xl bg-brand-orange font-poppins text-xs font-black uppercase text-white hover:brightness-110 disabled:opacity-50">{copy.call}</button>
                <button type="button" disabled={pending || remaining <= 0} onClick={onWaive} className="h-11 flex-1 rounded-xl border-2 border-white/15 font-poppins text-xs font-black uppercase text-white/80 hover:bg-white/5 disabled:opacity-50">{copy.letStand}</button>
              </div>
            </Card>
          )}
          {shown.kind === 'awaiting' && (
            <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-full bg-black/75 px-4 py-2 shadow-lg">
              <span className="font-poppins text-[11px] font-black uppercase tracking-wide text-white">{fill(copy.windowWaiting, { rival: rivalName })}</span>
              <Clock remaining={remaining} copy={copy} />
            </div>
          )}
          {(shown.kind === 'quiz' || shown.kind === 'watch') && (
            <LiveQuiz
              key={challengeKey(state.matchId, shown.challenge)}
              challenge={shown.challenge}
              remaining={remaining}
              copy={copy}
              title={quizTitle(shown.kind, shown.challenge)}
              watching={shown.kind === 'watch'}
              pending={pending}
              onPick={onPick}
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function msUntil(iso: string, serverTimeOffsetMs: number): number {
  return Date.parse(iso) - (Date.now() + serverTimeOffsetMs);
}

/** The outcome of the last challenge, shown once to both players for a few seconds, after the deciding answer. */
export function GridChallengeResult({ state, locale, serverTimeOffsetMs = 0 }: { state: FootballGridState; locale: string; serverTimeOffsetMs?: number }) {
  const copy = copyFor(locale);
  const resolved = state.challenge?.status === 'resolved' ? state.challenge : null;
  // One card per resolved challenge: the same result arrives again with every later state.
  const key = resolved ? `${challengeKey(state.matchId, resolved)}:${resolved.outcome}` : null;
  const [seenKey, setSeenKey] = useState<string | null>(null);
  const [phase, setPhase] = useState<{ key: string; step: 'shown' | 'hidden' } | null>(null);
  // Seen first late in the turn (a reload, say): the card would cover the last seconds of play, so it is skipped. Judged
  // by the state's own deadline (the new turn's), and only once the game is not paused.
  const [skipKey, setSkipKey] = useState<string | null>(null);
  if (key && key !== seenKey && state.phase !== 'paused') {
    setSeenKey(key);
    if (state.phase === 'turn' && state.turnDeadlineAt && msUntil(state.turnDeadlineAt, serverTimeOffsetMs) < CHALLENGE_REVEAL_MS + 3_000) {
      setSkipKey(key);
    }
  }
  useEffect(() => {
    if (!seenKey) return;
    const show = window.setTimeout(() => setPhase({ key: seenKey, step: 'shown' }), LINGER_MS);
    const hide = window.setTimeout(() => setPhase({ key: seenKey, step: 'hidden' }), LINGER_MS + RESULT_SHOWN_MS);
    return () => { window.clearTimeout(show); window.clearTimeout(hide); };
  }, [seenKey]);
  const visible = resolved && key === seenKey && key !== skipKey && phase?.key === key && phase.step === 'shown';
  const passed = resolved?.outcome === 'passed';
  const verdict = resolved?.outcome === 'passed' ? copy.proved : resolved?.outcome === 'timeout' ? copy.outOfTime : copy.notProved;
  return (
    <AnimatePresence>
      {visible && resolved && (
        <motion.div
          key={key}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26 }}
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-40 grid place-items-center px-4"
        >
          <div className="w-full max-w-sm overflow-hidden rounded-[24px] bg-surface-page shadow-2xl">
            <div className={cn('flex flex-col items-center px-4 pb-4 pt-5 text-white', passed ? 'bg-brand-green' : 'bg-brand-red')}>
              <motion.span
                initial={{ scale: 0.4, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 16, delay: 0.08 }}
                className="grid size-12 place-items-center rounded-full bg-white"
              >
                {passed
                  ? <Check className="size-7 text-brand-green" strokeWidth={3.5} />
                  : <X className="size-7 text-brand-red" strokeWidth={3.5} />}
              </motion.span>
              <p className="mt-2 font-poppins text-2xl font-black uppercase leading-none tracking-wide">{verdict}</p>
              <p className="mt-1.5 font-poppins text-[13px] font-semibold text-white/90">{fill(passed ? copy.stands : copy.off, { name: resolved.playerName })}</p>
            </div>
            {resolved.questions && resolved.correct && (
              <div className="divide-y divide-white/10 px-4">
                {resolved.questions.map((question, index) => {
                  const right = resolved.correct![index];
                  const picked = resolved.picks?.[index] ?? null;
                  const ok = picked !== null && picked === right;
                  return (
                    <div key={question.kind} className="flex items-center gap-3 py-3 text-left">
                      <span className={cn('grid size-6 shrink-0 place-items-center rounded-full', ok ? 'bg-brand-green' : 'bg-brand-red')}>
                        {ok ? <Check className="size-3.5 text-white" strokeWidth={3.5} /> : <X className="size-3.5 text-white" strokeWidth={3.5} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-poppins text-[11px] font-semibold text-white/60">{copy[question.kind]}</p>
                        <p className="font-poppins text-[14px] font-black uppercase text-white">{challengeOptionLabel(question, question.options[right] ?? '', copy)}</p>
                      </div>
                      {!ok && (
                        <span className="shrink-0 rounded-[10px] border-2 border-brand-red px-2 py-1 font-poppins text-[11px] font-bold uppercase text-brand-red line-through decoration-2">
                          {picked === null ? copy.noAnswer : challengeOptionLabel(question, question.options[picked] ?? '', copy)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The "Prove it" button under the board: there at the start of your turn, about the square the rival just took. */
export function ProveItButton({ state, selfUserId, locale, pending, onCall }: {
  state: FootballGridState;
  selfUserId: string | null;
  locale: string;
  pending: boolean;
  onCall: () => void;
}) {
  const copy = copyFor(locale);
  const target = challengeTarget(state, selfUserId);
  const targetKey = target ? `${state.matchId}:${target.cellIndex}:${state.turnNumber}` : null;
  // Some answers have no quiz to ask (too little is known about the footballer): once the server says so, the
  // button goes for that answer.
  const error = useFootballGridStore((current) => current.error);
  const [seenError, setSeenError] = useState(error);
  const [refusedKey, setRefusedKey] = useState<string | null>(null);
  if (error !== seenError) {
    setSeenError(error);
    if (error?.meta?.gridCode === 'CHALLENGE_UNAVAILABLE' && targetKey) setRefusedKey(targetKey);
  }
  if (!target || state.challenge?.status === 'window' || refusedKey === targetKey) return null;
  return (
    <div data-prove-it className="mt-3 flex items-center gap-3 rounded-2xl border-2 border-brand-orange/60 bg-brand-orange/10 px-3 py-2">
      <p className="flex-1 text-left font-poppins text-[12px] font-semibold text-white/80">{fill(copy.callHint, { name: target.playerName })}</p>
      <button type="button" disabled={pending} onClick={onCall} className="h-10 shrink-0 rounded-xl bg-brand-orange px-4 font-poppins text-xs font-black uppercase text-white hover:brightness-110 disabled:opacity-50">{copy.call}</button>
    </div>
  );
}

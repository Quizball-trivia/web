import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Brain,
  CalendarCheck,
  Clock3,
  LockKeyhole,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { AppShellPageChrome } from '@/components/layout/app-shell/AppShellPageChrome';
import { CampaignQuizGame } from './CampaignQuizGame';
import { CampaignQuizPageView } from './CampaignQuizPageView';
import { CampaignQuizRating } from './CampaignQuizRating';
import { CampaignSignupLink } from './CampaignSignupLink';
import { CampaignTrackedLink } from './CampaignTrackedLink';
import {
  CAMPAIGN_QUIZ_CONTENT,
  splitHeading,
  type CampaignQuizPageContent,
} from './campaignQuiz.content';
import { getCampaignQuizGuide } from './campaignQuiz.guides';
import type { CampaignQuiz, CampaignQuizAboutBlock } from './campaignQuiz.types';
import { campaignHubPath, campaignQuizPath, type CampaignQuizLocale } from './campaignQuiz.routes';
import { russianPlural } from './campaignQuiz.plural';
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher';

interface CampaignQuizLandingProps {
  content: CampaignQuizPageContent;
  quiz: CampaignQuiz;
  locale?: CampaignQuizLocale;
  previewToken?: string;
  /** The languages offered in the switcher: the editions this quiz has. */
  editions: readonly CampaignQuizLocale[];
  /** The quizzes that can be linked to in this language; absent means all of them. */
  openSlugs?: ReadonlySet<string>;
}

const CLUB_QUIZ_LOGOS: Record<string, string> = {
  arsenal: '/clubs/arsenal-fc.webp',
  'aston-villa': '/clubs/aston-villa.webp',
  bournemouth: '/clubs/afc-bournemouth.webp',
  brentford: '/clubs/brentford-fc.webp',
  brighton: '/clubs/brighton-hove-albion.webp',
  chelsea: '/clubs/chelsea-fc.webp',
  'crystal-palace': '/clubs/crystal-palace.webp',
  everton: '/clubs/everton-fc.webp',
  fulham: '/clubs/fulham-fc.webp',
  'leeds-united': '/clubs/leeds-united.webp',
  liverpool: '/clubs/liverpool-fc.webp',
  'manchester-city': '/clubs/manchester-city.webp',
  'manchester-united': '/clubs/manchester-united.webp',
  'newcastle-united': '/clubs/newcastle-united.webp',
  'nottingham-forest': '/clubs/nottingham-forest.webp',
  sunderland: '/clubs/sunderland-afc.webp',
  tottenham: '/clubs/tottenham-hotspur.webp',
};

const COPY = {
  en: {
    rankedTrivia: 'Ranked football trivia',
    playRanked: 'Play Ranked',
    home: 'Home',
    footballQuiz: 'Football Quiz',
    verifiedQuestions: 'verified questions',
    startQuiz: 'Start the quiz',
    noLogin: 'No login needed',
    easy: 'easy',
    medium: 'medium',
    hard: 'hard',
    soloWarmup: 'Solo warm-up',
    answerPrompt: 'Pick one answer for each question. Your score arrives instantly.',
    factChecked: 'Fact-checked questions',
    updated: 'Updated {date}',
    fiveMinutes: 'About 5 minutes',
    instantScore: 'Instant score',
    readyRanked: 'Ready for ranked?',
    fairPlay: 'Built for fair play',
    publicOnly: 'These public warm-up questions stay separate from the ranked question pool.',
    keepPlaying: 'Keep playing',
    relatedQuizzes: 'Related football quizzes',
    allQuizzes: 'All football quizzes',
    playQuiz: 'Play',
    footer: '© 2026 QuizBall. Football trivia built for proper competition.',
  },
  ka: {
    rankedTrivia: 'რეიტინგული ფეხბურთის ტრივია',
    playRanked: 'ითამაშე რეიტინგული',
    home: 'მთავარი',
    footballQuiz: 'ფეხბურთის ქვიზი',
    verifiedQuestions: 'დადასტურებული კითხვა',
    startQuiz: 'დაიწყე ქვიზი',
    noLogin: 'ავტორიზაცია არ არის საჭირო',
    easy: 'მარტივი',
    medium: 'საშუალო',
    hard: 'რთული',
    soloWarmup: 'სოლო გახურება',
    answerPrompt: 'აირჩიე თითო პასუხი. შედეგს მყისიერად მიიღებ.',
    factChecked: 'გადამოწმებული კითხვები',
    updated: 'განახლდა: {date}',
    fiveMinutes: 'დაახლოებით 5 წუთი',
    instantScore: 'მყისიერი შედეგი',
    readyRanked: 'მზად ხარ რეიტინგისთვის?',
    fairPlay: 'შექმნილია სამართლიანი თამაშისთვის',
    publicOnly: 'ეს საჯარო სავარჯიშო კითხვები რეიტინგული კითხვებისგან განცალკევებულია.',
    keepPlaying: 'განაგრძე თამაში',
    relatedQuizzes: 'მსგავსი ფეხბურთის ქვიზები',
    allQuizzes: 'ყველა ფეხბურთის ქვიზი',
    playQuiz: 'ითამაშე',
    footer: '© 2026 QuizBall. ფეხბურთის ტრივია ნამდვილი შეჯიბრებისთვის.',
  },
  es: {
    rankedTrivia: 'Trivia de fútbol clasificatoria',
    playRanked: 'Jugar clasificatoria',
    home: 'Inicio',
    footballQuiz: 'Quiz de Fútbol',
    verifiedQuestions: 'preguntas verificadas',
    startQuiz: 'Empezar el quiz',
    noLogin: 'No necesitas iniciar sesión',
    easy: 'fáciles',
    medium: 'medias',
    hard: 'difíciles',
    soloWarmup: 'Calentamiento individual',
    answerPrompt: 'Elige una respuesta para cada pregunta. Tu puntuación aparece al instante.',
    factChecked: 'Preguntas verificadas',
    updated: 'Actualizado el {date}',
    fiveMinutes: 'Unos 5 minutos',
    instantScore: 'Puntuación instantánea',
    readyRanked: '¿Listo para la clasificatoria?',
    fairPlay: 'Creado para el juego limpio',
    publicOnly: 'Estas preguntas públicas de calentamiento están separadas del banco clasificatorio.',
    keepPlaying: 'Sigue jugando',
    relatedQuizzes: 'Quizzes de fútbol relacionados',
    allQuizzes: 'Todos los quizzes de fútbol',
    playQuiz: 'Jugar',
    footer: '© 2026 QuizBall. Trivia de fútbol creada para competir de verdad.',
  },
  ru: {
    rankedTrivia: 'Рейтинговая футбольная викторина',
    playRanked: 'Рейтинговый матч',
    home: 'Главная',
    footballQuiz: 'Футбольная викторина',
    verifiedQuestions: 'проверенных вопросов',
    startQuiz: 'Начать викторину',
    noLogin: 'Без регистрации',
    easy: 'лёгких',
    medium: 'средних',
    hard: 'сложных',
    soloWarmup: 'Одиночная разминка',
    answerPrompt: 'Выбери один ответ на каждый вопрос. Результат появится сразу.',
    factChecked: 'Вопросы с проверенными фактами',
    updated: 'Обновлено {date}',
    fiveMinutes: 'Около 5 минут',
    instantScore: 'Результат сразу',
    readyRanked: 'Готов к рейтинговым матчам?',
    fairPlay: 'Только честная игра',
    publicOnly: 'Эти открытые вопросы для разминки не входят в базу вопросов рейтинговых матчей.',
    keepPlaying: 'Продолжай играть',
    relatedQuizzes: 'Похожие футбольные викторины',
    allQuizzes: 'Все футбольные викторины',
    playQuiz: 'Играть',
    footer: '© 2026 QuizBall. Футбольная викторина для настоящего соперничества.',
  },
  pt: {
    rankedTrivia: 'Quiz de futebol ranqueado',
    playRanked: 'Jogar no ranqueado',
    home: 'Início',
    footballQuiz: 'Quiz de futebol',
    verifiedQuestions: 'perguntas verificadas',
    startQuiz: 'Começar o quiz',
    noLogin: 'Sem precisar de conta',
    easy: 'fáceis',
    medium: 'médias',
    hard: 'difíceis',
    soloWarmup: 'Aquecimento individual',
    answerPrompt: 'Escolha uma resposta para cada pergunta. Seu resultado aparece na hora.',
    factChecked: 'Perguntas com fatos verificados',
    updated: 'Atualizado em {date}',
    fiveMinutes: 'Cerca de 5 minutos',
    instantScore: 'Resultado na hora',
    readyRanked: 'Pronto para o ranqueado?',
    fairPlay: 'Feito para o jogo limpo',
    publicOnly: 'Estas perguntas públicas de aquecimento ficam separadas do banco de perguntas das partidas ranqueadas.',
    keepPlaying: 'Continue jogando',
    relatedQuizzes: 'Quizzes de futebol relacionados',
    allQuizzes: 'Todos os quizzes de futebol',
    playQuiz: 'Jogar',
    footer: '© 2026 QuizBall. Quiz de futebol feito para competir de verdade.',
  },
  de: {
    rankedTrivia: 'Ranked-Fußballquiz',
    playRanked: 'Ranked spielen',
    home: 'Startseite',
    footballQuiz: 'Fußballquiz',
    verifiedQuestions: 'verifizierte Fragen',
    startQuiz: 'Quiz starten',
    noLogin: 'Keine Anmeldung nötig',
    easy: 'einfache',
    medium: 'mittlere',
    hard: 'schwere',
    soloWarmup: 'Solo-Aufwärmrunde',
    answerPrompt: 'Wähle pro Frage eine Antwort. Dein Ergebnis siehst du sofort.',
    factChecked: 'Geprüfte Fragen',
    updated: 'Aktualisiert am {date}',
    fiveMinutes: 'Etwa 5 Minuten',
    instantScore: 'Sofortiges Ergebnis',
    readyRanked: 'Bereit für Ranked?',
    fairPlay: 'Für faires Spielen',
    publicOnly: 'Diese öffentlichen Aufwärmfragen bleiben getrennt von der Ranked-Fragensammlung.',
    keepPlaying: 'Weiter spielen',
    relatedQuizzes: 'Ähnliche Fußballquizze',
    allQuizzes: 'Alle Fußballquizze',
    playQuiz: 'Spielen',
    footer: '© 2026 QuizBall. Fußballquiz für echten Wettbewerb.',
  },
  id: {
    rankedTrivia: "Trivia sepak bola berperingkat",
    playRanked: "Mainkan Mode Peringkat",
    home: "Beranda",
    footballQuiz: "Kuis Sepak Bola",
    verifiedQuestions: "pertanyaan terverifikasi",
    startQuiz: "Mulai kuis",
    noLogin: "Tidak perlu masuk",
    easy: "mudah",
    medium: "sedang",
    hard: "sulit",
    soloWarmup: "Pemanasan solo",
    answerPrompt: "Pilih satu jawaban untuk setiap pertanyaan. Skormu langsung muncul.",
    factChecked: "Pertanyaan yang telah diperiksa faktanya",
    updated: "Diperbarui {date}",
    fiveMinutes: "Sekitar 5 menit",
    instantScore: "Skor langsung",
    readyRanked: "Siap masuk peringkat?",
    fairPlay: "Dirancang untuk bermain adil",
    publicOnly: "Pertanyaan pemanasan publik ini terpisah dari kumpulan pertanyaan berperingkat.",
    keepPlaying: "Lanjut bermain",
    relatedQuizzes: "Kuis sepak bola terkait",
    allQuizzes: "Semua kuis sepak bola",
    playQuiz: "Main",
    footer: "© 2026 QuizBall. Kuis sepak bola untuk persaingan sengit.",
  },
  ar: {
    rankedTrivia: "اختبار معلومات كرة القدم التنافسي",
    playRanked: "العب ضمن التصنيف",
    home: "الرئيسية",
    footballQuiz: "اختبار كرة القدم",
    verifiedQuestions: "أسئلة موثقة",
    startQuiz: "ابدأ الاختبار",
    noLogin: "لا حاجة إلى تسجيل الدخول",
    easy: "سهل",
    medium: "متوسط",
    hard: "صعب",
    soloWarmup: "إحماء فردي",
    answerPrompt: "اختر إجابة واحدة لكل سؤال. ستظهر نتيجتك فورًا.",
    factChecked: "أسئلة مدققة الحقائق",
    updated: "تم التحديث في {date}",
    fiveMinutes: "نحو 5 دقائق",
    instantScore: "نتيجة فورية",
    readyRanked: "هل أنت مستعد للمنافسة على لوحة الصدارة؟",
    fairPlay: "مصمم للعب النزيه",
    publicOnly: "تبقى أسئلة الإحماء العامة هذه منفصلة عن مجموعة أسئلة التصنيف.",
    keepPlaying: "تابع اللعب",
    relatedQuizzes: "اختبارات كرة قدم ذات صلة",
    allQuizzes: "كل اختبارات كرة القدم",
    playQuiz: "العب",
    footer: "© 2026 QuizBall. اختبار معلومات كرة القدم مصمم لمنافسة حقيقية.",
  },
  it: {
    rankedTrivia: "Quiz di calcio in modalità classificata",
    playRanked: "Gioca in modalità classificata",
    home: "Home",
    footballQuiz: "Quiz di calcio",
    verifiedQuestions: "domande verificate",
    startQuiz: "Inizia il quiz",
    noLogin: "Non serve effettuare l’accesso",
    easy: "facile",
    medium: "media",
    hard: "difficile",
    soloWarmup: "Riscaldamento in solitaria",
    answerPrompt: "Scegli una risposta per ogni domanda. Scopri subito il tuo punteggio.",
    factChecked: "Domande verificate",
    updated: "Aggiornato il {date}",
    fiveMinutes: "Circa 5 minuti",
    instantScore: "Punteggio immediato",
    readyRanked: "Pronto per la modalità classificata?",
    fairPlay: "Pensato per un gioco equo",
    publicOnly: "Queste domande pubbliche di riscaldamento restano separate da quelle della modalità classificata.",
    keepPlaying: "Continua a giocare",
    relatedQuizzes: "Quiz di calcio correlati",
    allQuizzes: "Tutti i quiz di calcio",
    playQuiz: "Gioca",
    footer: "© 2026 Quizball. Quiz di calcio pensati per vere competizioni.",
  },
  fr: {
    rankedTrivia: 'Quiz de foot en mode classé',
    playRanked: 'Jouer en mode classé',
    home: 'Accueil',
    footballQuiz: 'Quiz de foot',
    verifiedQuestions: 'questions vérifiées',
    startQuiz: 'Commencer le quiz',
    noLogin: 'Pas besoin de se connecter',
    easy: 'questions faciles',
    medium: 'questions moyennes',
    hard: 'questions difficiles',
    soloWarmup: 'Échauffement en solo',
    answerPrompt: 'Choisis une réponse par question. Ton score s’affiche instantanément.',
    factChecked: 'Questions vérifiées',
    updated: 'Mis à jour le {date}',
    fiveMinutes: 'Environ 5 minutes',
    instantScore: 'Score instantané',
    readyRanked: 'Prêt pour le mode classé ?',
    fairPlay: 'Conçu pour le fair-play',
    publicOnly: 'Ces questions publiques d’échauffement restent séparées de la banque de questions du mode classé.',
    keepPlaying: 'Continuer à jouer',
    relatedQuizzes: 'Quiz de foot associés',
    allQuizzes: 'Tous les quiz de foot',
    playQuiz: 'Jouer',
    footer: '© 2026 QuizBall. Des quiz de foot conçus pour la compétition.',
  },
  el: {
    rankedTrivia: 'Ποδοσφαιρικό κουίζ κατάταξης',
    playRanked: 'Παίξε αγώνα κατάταξης',
    home: 'Αρχική',
    footballQuiz: 'Ποδοσφαιρικό κουίζ',
    verifiedQuestions: 'επαληθευμένες ερωτήσεις',
    startQuiz: 'Ξεκίνα το κουίζ',
    noLogin: 'Δεν χρειάζεται σύνδεση',
    easy: 'εύκολες ερωτήσεις',
    medium: 'μέτριες ερωτήσεις',
    hard: 'δύσκολες ερωτήσεις',
    soloWarmup: 'Ατομική προθέρμανση',
    answerPrompt: 'Διάλεξε μία απάντηση για κάθε ερώτηση. Βλέπεις το αποτέλεσμα αμέσως.',
    factChecked: 'Ερωτήσεις με επαληθευμένα στοιχεία',
    updated: 'Ενημερώθηκε {date}',
    fiveMinutes: 'Περίπου 5 λεπτά',
    instantScore: 'Άμεσο αποτέλεσμα',
    readyRanked: 'Έτοιμος για αγώνα κατάταξης;',
    fairPlay: 'Φτιαγμένο για δίκαιο παιχνίδι',
    publicOnly: 'Αυτές οι δημόσιες ερωτήσεις προθέρμανσης είναι ξεχωριστές από τη βάση ερωτήσεων για αγώνες κατάταξης.',
    keepPlaying: 'Συνέχισε να παίζεις',
    relatedQuizzes: 'Σχετικά ποδοσφαιρικά κουίζ',
    allQuizzes: 'Όλα τα ποδοσφαιρικά κουίζ',
    playQuiz: 'Παίξε',
    footer: '© 2026 QuizBall. Ποδοσφαιρικό κουίζ για πραγματικό ανταγωνισμό.',
  },
  tr: {
    rankedTrivia: 'Sıralamalı futbol bilgi yarışması',
    playRanked: 'Sıralamalı Oyna',
    home: 'Ana sayfa',
    footballQuiz: 'Futbol Bilgi Yarışması',
    verifiedQuestions: 'doğrulanmış soru',
    startQuiz: 'Teste başla',
    noLogin: 'Giriş yapman gerekmez',
    easy: 'kolay',
    medium: 'orta',
    hard: 'zor',
    soloWarmup: 'Tek başına ısınma turu',
    answerPrompt: 'Her soru için bir cevap seç. Puanını anında gör.',
    factChecked: 'Bilgileri doğrulanmış sorular',
    updated: 'Güncelleme: {date}',
    fiveMinutes: 'Yaklaşık 5 dakika',
    instantScore: 'Anında puan',
    readyRanked: 'Sıralamalı oynamaya hazır mısın?',
    fairPlay: 'Adil oyun için tasarlandı',
    publicOnly: 'Bu açık ısınma soruları, sıralamalı soru havuzundan ayrı tutulur.',
    keepPlaying: 'Oynamaya devam et',
    relatedQuizzes: 'İlgili futbol testleri',
    allQuizzes: 'Tüm futbol testleri',
    playQuiz: 'Oyna',
    footer: '© 2026 QuizBall. Gerçek rekabet için hazırlanmış futbol bilgi yarışması.',
  },
} as const satisfies Record<CampaignQuizLocale, Record<string, string>>;

/** Russian words after a count change form (1 лёгкий, 3 лёгких); the other editions use the COPY string as is. */
const RUSSIAN_COUNT_FORMS = {
  verifiedQuestions: ['проверенный вопрос', 'проверенных вопроса', 'проверенных вопросов'],
  easy: ['лёгкий', 'лёгких', 'лёгких'],
  medium: ['средний', 'средних', 'средних'],
  hard: ['сложный', 'сложных', 'сложных'],
} as const;

/** Portuguese takes the singular only for exactly one (1 pergunta verificada, 0 perguntas). */
const PORTUGUESE_SINGULAR = {
  verifiedQuestions: 'pergunta verificada',
  easy: 'fácil',
  medium: 'média',
  hard: 'difícil',
} as const satisfies Record<keyof typeof RUSSIAN_COUNT_FORMS, string>;

const GERMAN_SINGULAR = {
  verifiedQuestions: 'verifizierte Frage',
  easy: 'einfache',
  medium: 'mittlere',
  hard: 'schwere',
} as const satisfies Record<keyof typeof RUSSIAN_COUNT_FORMS, string>;

const FRENCH_SINGULAR = {
  verifiedQuestions: 'question vérifiée',
  easy: 'question facile',
  medium: 'question moyenne',
  hard: 'question difficile',
} as const satisfies Record<keyof typeof RUSSIAN_COUNT_FORMS, string>;

const GREEK_SINGULAR = {
  verifiedQuestions: 'επαληθευμένη ερώτηση',
  easy: 'εύκολη ερώτηση',
  medium: 'μέτρια ερώτηση',
  hard: 'δύσκολη ερώτηση',
} as const satisfies Record<keyof typeof RUSSIAN_COUNT_FORMS, string>;

function countLabel(locale: CampaignQuizLocale, count: number, key: keyof typeof RUSSIAN_COUNT_FORMS): string {
  if (locale === 'pt' && count === 1) return PORTUGUESE_SINGULAR[key];
  if (locale === 'de' && count === 1) return GERMAN_SINGULAR[key];
  if (locale === 'it' && count === 1) return { verifiedQuestions: 'domanda verificata', easy: 'domanda facile', medium: 'domanda di media difficoltà', hard: 'domanda difficile' }[key];
  if (locale === 'fr' && count <= 1) return FRENCH_SINGULAR[key];
  if (locale === 'el' && count === 1) return GREEK_SINGULAR[key];
  if (locale !== 'ru') return COPY[locale][key];
  const [one, few, many] = RUSSIAN_COUNT_FORMS[key];
  return russianPlural(count, one, few, many);
}

type AboutSection =
  | { id: string; type: 'paragraph'; text: string }
  | { id: string; type: 'bullet_list'; items: CampaignQuizAboutBlock[] };

function groupAboutBlocks(blocks: CampaignQuizAboutBlock[]): AboutSection[] {
  return blocks.reduce<AboutSection[]>((sections, block) => {
    if (block.type === 'paragraph') {
      sections.push({ id: block.id, type: 'paragraph', text: block.text });
      return sections;
    }

    const previous = sections.at(-1);
    if (previous?.type === 'bullet_list') {
      previous.items.push(block);
    } else {
      sections.push({ id: block.id, type: 'bullet_list', items: [block] });
    }
    return sections;
  }, []);
}

const DATE_LOCALE: Record<CampaignQuizLocale, string> = {
  en: 'en-GB', ka: 'ka-GE', es: 'es-ES', ru: 'ru-RU', pt: 'pt-BR', de: 'de-DE', tr: 'tr-TR', ar: "ar-u-ca-gregory-nu-latn", id: "id-ID", it: "it-IT", fr: 'fr-FR', el: 'el-GR',
};

/** The date the page's content last changed, for the visible "Updated" line (UTC, so server and client agree). */
function contentDate(value: string | undefined, locale: CampaignQuizLocale): { iso: string; label: string } | null {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return {
    iso: date.toISOString(),
    label: new Intl.DateTimeFormat(DATE_LOCALE[locale], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date),
  };
}

export function CampaignQuizLanding({ content, quiz, locale = 'en', previewToken, editions, openSlugs }: CampaignQuizLandingProps) {
  const playId = `play-${content.slug}-quiz`;
  const copy = COPY[locale];
  const updatedOn = contentDate(quiz.page?.content_modified_at, locale);
  const hubPath = campaignHubPath(locale);
  const difficultyCounts = quiz.difficulty_counts ?? quiz.questions.reduce(
    (counts, question) => {
      counts[question.difficulty] += 1;
      return counts;
    },
    { easy: 0, medium: 0, hard: 0 },
  );
  const localizedH1 = locale === 'ka' && content.kaH1 ? content.kaH1 : content.title;
  const localizedHeading = splitHeading(localizedH1);
  const localizedLede = locale === 'ka' && content.kaLede ? content.kaLede : content.lede;
  const hasDifficultyMix = difficultyCounts.easy + difficultyCounts.medium + difficultyCounts.hard > 0;
  const aboutSections = groupAboutBlocks(
    content.aboutBlocks
      ?? content.aboutParagraphs.map((text, index) => ({ id: String(index), type: 'paragraph' as const, text })),
  );
  const guide = getCampaignQuizGuide(content.slug, locale);
  const isOpen = (slug: string) => !openSlugs || openSlugs.has(slug);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-surface-page-alt font-poppins text-white">
      <AppShellPageChrome />
      <CampaignQuizPageView
        slug={quiz.slug}
        totalQuestions={quiz.total_questions}
        publicSlugs={previewToken ? undefined : quiz.public_slugs}
      />
      <header className="sticky top-0 z-50 bg-surface-page-alt/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-8">
          <Link href={`/${locale}`} aria-label={locale === "it" ? "Pagina iniziale di Quizball" : locale === "ar" ? "الصفحة الرئيسية لـ Quizball" : locale === "id" ? "Beranda Quizball" : "QuizBall home"} className="shrink-0">
            <Image
              src="/assets/brand/quizball-logo.webp"
              alt="QuizBall"
              width={218}
              height={64}
              className="h-10 w-auto object-contain sm:h-12"
            />
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-sm font-semibold text-white/55 md:flex">
              <Swords className="size-4 text-brand-yellow" aria-hidden />
              {copy.rankedTrivia}
            </span>
            <LanguageSwitcher
              locale={locale}
              locales={editions}
              className="hidden sm:inline-flex"
            />
            <CampaignSignupLink
              slug={quiz.slug}
              placement="header"
              href={`/${locale}?signup=1&source=${content.slug}-quiz-header`}
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-yellow px-4 text-sm font-semibold text-black transition-colors hover:bg-brand-yellow/90 sm:px-5"
            >
              {copy.playRanked}
            </CampaignSignupLink>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
          <Breadcrumb>
            <BreadcrumbList className="text-xs font-semibold text-white/40 sm:text-sm">
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href={`/${locale}`} className="hover:text-brand-yellow">
                    {copy.home}
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="text-white/25" />
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href={hubPath} className="text-white/50 hover:text-brand-yellow">
                    {copy.footballQuiz}
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="text-white/25" />
              <BreadcrumbItem>
                <BreadcrumbPage className="font-semibold text-white">
                  {content.breadcrumbLabel}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <section>
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-20">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-yellow">
                <BadgeCheck className="size-4" aria-hidden />
                {quiz.total_questions} {countLabel(locale, quiz.total_questions, 'verifiedQuestions')}
              </div>
              <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-5xl lg:text-6xl">
                {localizedHeading.heroLead}{' '}
                {localizedHeading.heroHighlight ? <span className="text-brand-yellow">{localizedHeading.heroHighlight}</span> : null}
              </h1>
              <p className="mt-5 max-w-2xl text-pretty text-base font-medium leading-relaxed text-white/68 sm:text-lg">
                {localizedLede}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href={`#${playId}`}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-brand-blue px-5 font-semibold text-white transition-colors hover:bg-brand-blue/90"
                >
                  {copy.startQuiz}
                  <ArrowRight className="size-5" aria-hidden />
                </a>
                <div className="flex min-h-12 items-center gap-2 px-1 text-sm font-medium text-white/55">
                  <LockKeyhole className="size-4 text-brand-cyan" aria-hidden />
                  {copy.noLogin}
                </div>
              </div>

              {hasDifficultyMix ? (
                <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white/55">
                  <span><strong className="font-semibold text-white">{difficultyCounts.easy}</strong> {countLabel(locale, difficultyCounts.easy, 'easy')}</span>
                  <span><strong className="font-semibold text-white">{difficultyCounts.medium}</strong> {countLabel(locale, difficultyCounts.medium, 'medium')}</span>
                  <span><strong className="font-semibold text-white">{difficultyCounts.hard}</strong> {countLabel(locale, difficultyCounts.hard, 'hard')}</span>
                </div>
              ) : null}
            </div>

            <div className="mx-auto w-full max-w-lg">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-surface-card-deeper">
                <Image
                  src={content.heroImage}
                  alt={content.heroImageAlt}
                  fill
                  sizes="(min-width: 1024px) min(40vw, 512px), calc(100vw - 2rem)"
                  priority
                  fetchPriority="high"
                  quality={60}
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        <section
          id={playId}
          aria-labelledby={`${playId}-heading`}
          className="scroll-mt-24 py-12 sm:py-16"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-cyan">
                {copy.soloWarmup}
              </p>
              <h2
                id={`${playId}-heading`}
                className="mt-2 text-3xl font-semibold text-white sm:text-4xl"
              >
                {content.playHeading}
              </h2>
              <p className="mt-2 font-medium text-white/50">
                {copy.answerPrompt}
              </p>
            </div>
            <CampaignQuizGame
              slug={quiz.slug}
              questions={quiz.questions}
              locale={locale}
              scoreTemplate={content.scoreTemplate}
              previewToken={previewToken}
              setVersion={quiz.set_version}
            />
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-white/40">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-brand-green-light" aria-hidden />
                {copy.factChecked}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-4 text-brand-cyan" aria-hidden />
                {copy.fiveMinutes}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Brain className="size-4 text-brand-yellow" aria-hidden />
                {copy.instantScore}
              </span>
              {updatedOn ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarCheck className="size-4 text-brand-cyan" aria-hidden />
                  <time dateTime={updatedOn.iso}>{copy.updated.replace('{date}', updatedOn.label)}</time>
                </span>
              ) : null}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-7 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1fr_320px] lg:px-8">
          <article className="py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-yellow">
              {content.aboutEyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-white sm:text-3xl">
              {content.aboutHeading}
            </h2>

            <div className="mt-6 space-y-4 text-[15px] font-medium leading-7 text-white/65 sm:text-base">
              {aboutSections.map((section) => (
                section.type === 'bullet_list'
                  ? (
                      <ul key={section.id} className="list-disc space-y-2 pl-5 marker:text-brand-cyan">
                        {section.items.map((item) => <li key={item.id} className="pl-1">{item.text}</li>)}
                      </ul>
                    )
                  : <p key={section.id}>{section.text}</p>
              ))}
            </div>

            {guide ? (
              <section className="mt-10 border-t border-white/10 pt-8" aria-labelledby={`${content.slug}-guide-heading`}>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-cyan">
                  {guide.eyebrow}
                </p>
                <h3 id={`${content.slug}-guide-heading`} className="mt-2 text-xl font-semibold text-white sm:text-2xl">
                  {guide.heading}
                </h3>
                <p className="mt-4 text-[15px] font-medium leading-7 text-white/65 sm:text-base">
                  {guide.introduction}
                </p>
                <ul className="mt-5 list-disc space-y-3 pl-5 text-[15px] font-medium leading-7 text-white/65 marker:text-brand-yellow sm:text-base">
                  {guide.tips.map((tip) => (
                    <li key={tip} className="pl-2">{tip}</li>
                  ))}
                </ul>
                {isOpen(guide.practiceSlug) ? (
                  <Link
                    href={campaignQuizPath(guide.practiceSlug, locale)}
                    prefetch={false}
                    className="mt-6 inline-flex items-center gap-2 font-semibold text-brand-yellow transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
                  >
                    {guide.practiceLabel}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                ) : null}
              </section>
            ) : null}
          </article>

          <div>
            <section
              id="ranked-quiz-cta"
              className="scroll-mt-24 rounded-[24px] bg-brand-blue px-5 py-7 sm:px-6"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-yellow">
                {copy.readyRanked}
              </p>
              <h2 className="mt-2 text-balance text-xl font-semibold leading-snug text-white sm:text-2xl">
                {content.footerCta}
              </h2>
              <CampaignSignupLink
                slug={quiz.slug}
                placement="footer"
                href={`/${locale}?signup=1&source=${content.slug}-quiz-footer`}
                className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-yellow px-6 font-semibold text-black transition-colors hover:bg-brand-yellow/90"
              >
                {content.footerButtonLabel ?? 'Play Ranked'}
                <ArrowRight className="size-5" aria-hidden />
              </CampaignSignupLink>
            </section>
            <div className="mt-5 px-1 pt-3">
              <p className="text-xs font-semibold uppercase tracking-[0.17em] text-brand-cyan">
                {copy.fairPlay}
              </p>
              <p className="mt-2 text-sm font-medium leading-relaxed text-white/60">
                {copy.publicOnly}
              </p>
            </div>
          </div>
        </section>

        <section
          id="related-football-quizzes"
          aria-labelledby="related-football-quizzes-heading"
          className="scroll-mt-24 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-cyan">
                {copy.keepPlaying}
              </p>
              <h2
                id="related-football-quizzes-heading"
                className="mt-1 text-2xl font-semibold text-white"
              >
                {copy.relatedQuizzes}
              </h2>
            </div>
            <Link
              href={hubPath}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-brand-yellow transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
            >
              {copy.allQuizzes}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
            {content.relatedSlugs.filter(isOpen).map((slug) => {
              const managedRelated = content.relatedPages?.find((page) => page.slug === slug);
              const legacyRelated = CAMPAIGN_QUIZ_CONTENT[slug];
              const relatedLabel = managedRelated?.breadcrumb_label ?? legacyRelated?.breadcrumbLabel ?? slug;
              const relatedImage = managedRelated?.hero_image_url ?? legacyRelated?.heroImage;
              const clubLogo = CLUB_QUIZ_LOGOS[slug];
              if (!clubLogo && !relatedImage) return null;
              return (
                <CampaignTrackedLink
                  key={slug}
                  fromSlug={quiz.slug}
                  targetSlug={slug}
                  href={campaignQuizPath(slug, locale)}
                  aria-label={`${copy.playQuiz} ${relatedLabel}`}
                  title={relatedLabel}
                  className="group flex min-h-28 items-center justify-center py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
                >
                  <Image
                    src={clubLogo ?? relatedImage!}
                    alt=""
                    aria-hidden
                    width={120}
                    height={120}
                    className={`size-20 transition-transform duration-200 group-hover:scale-105 sm:size-24 ${
                      clubLogo
                        ? `object-contain ${
                            slug === 'tottenham' ? 'brightness-0 invert' : ''
                          }`
                        : 'rounded-xl object-cover'
                    }`}
                  />
                </CampaignTrackedLink>
              );
            })}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <CampaignQuizRating slug={quiz.slug} initialRating={quiz.rating} locale={locale} />
        </section>
      </main>

      <footer className="relative z-10 bg-surface-page-alt/80 px-4 py-10 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
          <Link href={`/${locale}`} aria-label={locale === "it" ? "Pagina iniziale di Quizball" : locale === "ar" ? "الصفحة الرئيسية لـ Quizball" : locale === "id" ? "Beranda Quizball" : "QuizBall home"}>
            <Image
              src="/assets/brand/quizball-logo.webp"
              alt="QuizBall"
              width={180}
              height={54}
              className="h-10 w-auto object-contain"
            />
          </Link>
          <p className="text-center text-xs font-medium text-white/35 sm:text-right">
            {copy.footer}
          </p>
        </div>
      </footer>
    </div>
  );
}

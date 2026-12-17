import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { GameDetailPreview } from "@/features/play/season3/GameplayPreview";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SIGN_UP_PATH } from "@/lib/seo/public-game-runtime";
import { guestRankCopy } from "./public/guestRankCopy";
import { GuestRankNote } from "./public/GuestRankNote";
import { GUEST_LOBBIES_ENABLED, RANKED_V2_ENABLED, ZONE_BOT_ENABLED } from "@/lib/config";
import type { SeoPageLocale } from "@/lib/seo/game-pages";
import { GAME_PAGE_DETAILS } from "@/lib/seo/game-page-details";
import { HOME_COPY } from "@/lib/seo/home-copy";
import { relatedPublishedGames, type PublicGame } from "@/lib/seo/public-games";
import { PublicCardGrid, PublicPageFrame } from "./public/PublicCards";
import { PlayNowLink } from "./public/PlayNowLink";
import { SignInLink } from "./public/PublicLinks";
import { AccessText } from "./public/AccessText";
import { PublicPageBoard } from "./public/PublicPageBoard";

/** The Season 3 games with a public page (public-games.ts SEASON3_GAME_META). */
export const SEASON3_LANDING_MODES = new Set(["quizMatch", "treble", "chess"]);

type Labels = {
  howTo: string; details: string; related: string; all: string; playNow: string;
  quick: string; cpu: string; quickNote: string; quickNoteSignIn: string; cpuNote: string;
  quickNoteMember: string; cpuNoteMember: string; rankedTextMember: string;
  ranked: string; rankedText: string; rankedSoon: string; top10: string; soon: string; fullBoard: string;
};

const L: Record<SeoPageLocale, Labels> = {
  en: {
    howTo: "How to play", details: "Rules and details", related: "Related games", all: "All football games", playNow: "Play now",
    quick: "Quick match", cpu: "Against the computer",
    quickNote: "Play as a guest without helplines. No account needed.",
    quickNoteSignIn: "Sign in to find a live match against another player.",
    cpuNote: "No account needed. You play in your browser against the computer; nothing counts toward the rankings.",
    quickNoteMember: "You play with your account and the helplines in your bag.", cpuNoteMember: "You play in your browser against the computer; nothing counts toward the rankings.", rankedTextMember: "Play with your account to climb the Kick Off leaderboard.",
    ranked: "Play ranked", rankedText: "Sign up to earn ranked points and get on the leaderboard.",
    rankedSoon: "Ranked starts with Season 3. Until then, games against the computer are just for fun.",
    top10: "Top 10", soon: "Ranked starts with Season 3", fullBoard: "Full leaderboard",
  },
  ka: {
    howTo: "როგორ ვითამაშო", details: "წესები და დეტალები", related: "მსგავსი თამაშები", all: "ყველა საფეხბურთო თამაში", playNow: "ითამაშე ახლა",
    quick: "სწრაფი მატჩი", cpu: "კომპიუტერის წინააღმდეგ",
    quickNote: "ითამაშე სტუმრად, დახმარებების გარეშე. რეგისტრაცია არ გჭირდება.",
    quickNoteSignIn: "შედი, რომ ცოცხალი მატჩი სხვა მოთამაშესთან იპოვო.",
    cpuNote: "ანგარიში არ გჭირდება. ბრაუზერში კომპიუტერის წინააღმდეგ თამაშობ; რეიტინგში არაფერი ითვლება.",
    quickNoteMember: "თამაშობ შენი ანგარიშით და ჩანთაში არსებული დახმარებებით.", cpuNoteMember: "ბრაუზერში კომპიუტერის წინააღმდეგ თამაშობ; რეიტინგში არაფერი ითვლება.", rankedTextMember: "ითამაშე შენი ანგარიშით და აიწიე Kick Offს ლიდერბორდზე.",
    ranked: "ითამაშე რეიტინგული", rankedText: "დარეგისტრირდი, დააგროვე რეიტინგული ქულები და მოხვდი ლიდერბორდზე.",
    rankedSoon: "რეიტინგული თამაში მე-3 სეზონიდან იწყება. მანამდე კომპიუტერთან თამაში მხოლოდ გასართობია.",
    top10: "ტოპ 10", soon: "რეიტინგული თამაში მე-3 სეზონიდან იწყება", fullBoard: "სრული ლიდერბორდი",
  },
  es: {
    howTo: "Cómo jugar", details: "Reglas y detalles", related: "Juegos relacionados", all: "Todos los juegos de fútbol", playNow: "Jugar ahora",
    quick: "Partida rápida", cpu: "Contra la computadora",
    quickNote: "Juega como invitado sin comodines ni cuenta.",
    quickNoteSignIn: "Inicia sesión para buscar una partida en vivo contra otro jugador.",
    cpuNote: "Sin cuenta. Juegas en el navegador contra la computadora; nada cuenta para las clasificaciones.",
    quickNoteMember: "Juegas con tu cuenta y los comodines de tu bolsa.", cpuNoteMember: "Juegas en el navegador contra la computadora; nada cuenta para las clasificaciones.", rankedTextMember: "Juega con tu cuenta y sube en la tabla de Kick Off.",
    ranked: "Jugar clasificatoria", rankedText: "Regístrate para ganar puntos de clasificación y entrar en la tabla.",
    rankedSoon: "El clasificatorio empieza con la Temporada 3. Hasta entonces, las partidas contra la computadora son solo por diversión.",
    top10: "Top 10", soon: "El clasificatorio empieza con la Temporada 3", fullBoard: "Clasificación completa",
  },
  tr: {
    howTo: "Nasıl oynanır", details: "Kurallar ve ayrıntılar", related: "Benzer oyunlar", all: "Tüm futbol oyunları", playNow: "Hemen oyna",
    quick: "Hızlı maç", cpu: "Bilgisayara karşı",
    quickNote: "Hesap açmadan, jokersiz misafir olarak oyna.",
    quickNoteSignIn: "Başka bir oyuncuyla canlı maç bulmak için giriş yap.",
    cpuNote: "Hesap gerekmez. Tarayıcında bilgisayara karşı oynarsın; hiçbir şey sıralamaya sayılmaz.",
    quickNoteMember: "Hesabınla ve çantandaki jokerlerle oynarsın.", cpuNoteMember: "Tarayıcında bilgisayara karşı oynarsın; hiçbir şey sıralamaya sayılmaz.", rankedTextMember: "Hesabınla oyna ve Kick Off liderlik tablosunda yüksel.",
    ranked: "Dereceli oyna", rankedText: "Kaydol, dereceli puan kazan ve liderlik tablosuna gir.",
    rankedSoon: "Sıralamalı maçlar 3. Sezon ile başlıyor. O zamana kadar bilgisayara karşı oyunlar sadece eğlence için.",
    top10: "İlk 10", soon: "Sıralamalı maçlar 3. Sezon ile başlıyor", fullBoard: "Tüm liderlik tablosu",
  },
  ru: {
    howTo: "Как играть", details: "Правила и подробности", related: "Похожие игры", all: "Все футбольные игры", playNow: "Играть сейчас",
    quick: "Быстрый матч", cpu: "Против компьютера",
    quickNote: "Играй гостем без подсказок и регистрации.",
    quickNoteSignIn: "Войди, чтобы найти живой матч против другого игрока.",
    cpuNote: "Аккаунт не нужен. Ты играешь в браузере против компьютера, и это не влияет на рейтинг.",
    quickNoteMember: "Ты играешь со своим аккаунтом и подсказками из своей сумки.", cpuNoteMember: "Ты играешь в браузере против компьютера, и это не влияет на рейтинг.", rankedTextMember: "Играй со своим аккаунтом и поднимайся в таблице Kick Offа.",
    ranked: "Играть в рейтинговом режиме", rankedText: "Зарегистрируйся, чтобы зарабатывать рейтинговые очки и попасть в рейтинг.",
    rankedSoon: "Рейтинговые матчи начнутся в 3-м сезоне. А пока игры против компьютера — просто для удовольствия.",
    top10: "Топ-10", soon: "Рейтинговые матчи начнутся в 3-м сезоне", fullBoard: "Вся таблица",
  },
  pt: {
    howTo: "Como jogar", details: "Regras e detalhes", related: "Jogos relacionados", all: "Todos os jogos de futebol", playNow: "Jogue agora",
    quick: "Partida rápida", cpu: "Contra o computador",
    quickNote: "Jogue como visitante sem ajudas e sem conta.",
    quickNoteSignIn: "Entre para encontrar uma partida ao vivo contra outro jogador.",
    cpuNote: "Não precisa de conta. Você joga no navegador contra o computador; nada conta para o ranking.",
    quickNoteMember: "Você joga com a sua conta e as ajudas da sua bolsa.", cpuNoteMember: "Você joga no navegador contra o computador; nada conta para o ranking.", rankedTextMember: "Jogue com a sua conta e suba na classificação do Kick Off.",
    ranked: "Jogue no modo ranqueado", rankedText: "Cadastre-se para ganhar pontos no ranking e entrar na classificação.",
    rankedSoon: "O ranqueado começa na Temporada 3. Até lá, as partidas contra o computador são só por diversão.",
    top10: "Top 10", soon: "O ranqueado começa na Temporada 3", fullBoard: "Classificação completa",
  },
  de: {
    howTo: "So spielst du", details: "Regeln und Details", related: "Ähnliche Spiele", all: "Alle Fußballspiele", playNow: "Jetzt spielen",
    quick: "Schnelles Match", cpu: "Gegen den Computer",
    quickNote: "Spiele als Gast ohne Joker und ohne Konto.",
    quickNoteSignIn: "Melde dich an, um ein Live-Match gegen einen anderen Spieler zu finden.",
    cpuNote: "Kein Konto nötig. Du spielst im Browser gegen den Computer; nichts zählt für die Rangliste.",
    quickNoteMember: "Du spielst mit deinem Konto und den Jokern aus deiner Tasche.", cpuNoteMember: "Du spielst im Browser gegen den Computer; nichts zählt für die Rangliste.", rankedTextMember: "Spiel mit deinem Konto und steig in der Quiz-Match-Rangliste auf.",
    ranked: "Ranked spielen", rankedText: "Melde dich an, sammle Ranked-Punkte und komm in die Rangliste.",
    rankedSoon: "Ranked startet mit Saison 3. Bis dahin sind Spiele gegen den Computer nur zum Spaß.",
    top10: "Top 10", soon: "Ranked startet mit Saison 3", fullBoard: "Ganze Rangliste",
  },
  id: {
    howTo: "Cara bermain", details: "Aturan dan detail", related: "Game terkait", all: "Semua game sepak bola", playNow: "Main sekarang",
    quick: "Laga cepat", cpu: "Melawan komputer",
    quickNote: "Main sebagai tamu tanpa bantuan. Tidak perlu akun.",
    quickNoteSignIn: "Masuk untuk mencari laga langsung melawan pemain lain.",
    cpuNote: "Tak perlu akun. Kamu bermain di browser melawan komputer; tak ada yang dihitung ke peringkat.",
    quickNoteMember: "Kamu bermain dengan akunmu dan menggunakan bantuan yang ada di tasmu.", cpuNoteMember: "Kamu bermain di browser melawan komputer; tak ada yang dihitung ke peringkat.", rankedTextMember: "Main dengan akunmu untuk naik di papan peringkat Kick Off.",
    ranked: "Main berperingkat", rankedText: "Daftar untuk meraih poin peringkat dan masuk papan peringkat.",
    rankedSoon: "Mode berperingkat dimulai pada Season 3. Sampai saat itu, laga melawan komputer hanya untuk bersenang-senang.",
    top10: "Top 10", soon: "Mode berperingkat dimulai pada Season 3", fullBoard: "Papan peringkat lengkap",
  },
  ar: {
    howTo: "طريقة اللعب", details: "القواعد والتفاصيل", related: "ألعاب ذات صلة", all: "كل ألعاب كرة القدم", playNow: "العب الآن",
    quick: "مباراة سريعة", cpu: "ضد الكمبيوتر",
    quickNote: "العب كضيف دون وسائل مساعدة. لا حاجة إلى حساب.",
    quickNoteSignIn: "سجّل الدخول للعثور على مباراة مباشرة ضد لاعب آخر.",
    cpuNote: "لا حاجة إلى حساب. العب في متصفحك ضد الكمبيوتر؛ لن يُحتسب أي شيء ضمن التصنيفات.",
    quickNoteMember: "تلعب بحسابك وبوسائل المساعدة الموجودة في حقيبتك.", cpuNoteMember: "تلعب في متصفحك ضد الكمبيوتر؛ لن يُحتسب أي شيء ضمن التصنيفات.", rankedTextMember: "العب بحسابك لتتقدم في لوحة صدارة Kick Off.",
    ranked: "العب في التصنيف", rankedText: "أنشئ حسابًا لكسب نقاط التصنيف والوصول إلى لوحة الصدارة.",
    rankedSoon: "يبدأ اللعب المصنف مع الموسم 3. وحتى ذلك الحين، مباريات الكمبيوتر للتسلية فقط.",
    top10: "أفضل 10", soon: "يبدأ اللعب المصنف مع الموسم 3", fullBoard: "لوحة الصدارة الكاملة",
  },
  it: {
    howTo: "Come si gioca", details: "Regole e dettagli", related: "Giochi correlati", all: "Tutti i giochi di calcio", playNow: "Gioca ora",
    quick: "Partita rapida", cpu: "Contro il computer",
    quickNote: "Non serve un account. Le partite da ospite non valgono per la classifica e per usare gli aiuti serve un account.",
    quickNoteSignIn: "Accedi per trovare una partita in diretta contro un altro giocatore.",
    cpuNote: "Non serve un account. Giochi nel browser contro il computer; le partite non valgono per la classifica.",
    quickNoteMember: "Giochi con il tuo account e gli aiuti a disposizione.", cpuNoteMember: "Giochi nel browser contro il computer; le partite non valgono per la classifica.", rankedTextMember: "Gioca con il tuo account per scalare la classifica di Kick Off.",
    ranked: "Gioca in classifica", rankedText: "Registrati per ottenere punti in classifica e scalarla.",
    rankedSoon: "Le partite classificate iniziano con la Stagione 3. Fino ad allora, le sfide contro il computer sono solo per divertimento.",
    top10: "Top 10", soon: "Le partite classificate iniziano con la Stagione 3", fullBoard: "Classifica completa",
  },
  fr: {
    howTo: "Comment jouer", details: "Règles et détails", related: "Jeux similaires", all: "Tous les jeux de football", playNow: "Jouer",
    quick: "Match rapide", cpu: "Contre l’ordinateur",
    quickNote: "Joue en invité sans joker et sans compte.",
    quickNoteSignIn: "Connecte-toi pour trouver un match en direct contre un autre joueur.",
    cpuNote: "Aucun compte nécessaire. Tu joues dans ton navigateur contre l’ordinateur ; rien ne compte pour le classement.",
    quickNoteMember: "Tu joues avec ton compte et les jokers de ton sac.", cpuNoteMember: "Tu joues dans ton navigateur contre l’ordinateur\u00a0; rien ne compte pour le classement.", rankedTextMember: "Joue avec ton compte et grimpe au classement de Kick Off.",
    ranked: "Jouer en mode classé", rankedText: "Inscris-toi pour gagner des points en mode classé et figurer au classement.",
    rankedSoon: "Les duels classés arrivent avec la saison 3. D’ici là, les parties contre l’ordinateur sont juste pour le plaisir.",
    top10: "Top 10", soon: "Les duels classés arrivent avec la saison 3", fullBoard: "Classement complet",
  },
  el: {
    howTo: "Πώς παίζεται", details: "Κανόνες και λεπτομέρειες", related: "Σχετικά παιχνίδια", all: "Όλα τα ποδοσφαιρικά παιχνίδια", playNow: "Παίξε τώρα",
    quick: "Γρήγορος αγώνας", cpu: "Με τον υπολογιστή",
    quickNote: "Παίξε ως επισκέπτης χωρίς βοήθειες και χωρίς λογαριασμό.",
    quickNoteSignIn: "Συνδέσου για να βρεις ζωντανό αγώνα με άλλον παίκτη.",
    cpuNote: "Δεν χρειάζεται λογαριασμός. Παίζεις στον browser με τον υπολογιστή· τίποτα δεν μετράει στην κατάταξη.",
    quickNoteMember: "Παίζεις με τον λογαριασμό σου και τις βοήθειες της τσάντας σου.", cpuNoteMember: "Παίζεις στον browser με τον υπολογιστή· τίποτα δεν μετράει στην κατάταξη.", rankedTextMember: "Παίξε με τον λογαριασμό σου και ανέβα στην κατάταξη του Kick Off.",
    ranked: "Παίξε αγώνα κατάταξης", rankedText: "Κάνε εγγραφή για να κερδίσεις βαθμούς κατάταξης και να μπεις στην κατάταξη.",
    rankedSoon: "Οι αγώνες κατάταξης ξεκινούν με τη Σεζόν 3. Μέχρι τότε, τα παιχνίδια με τον υπολογιστή είναι για πλάκα.",
    top10: "Top 10", soon: "Οι αγώνες κατάταξης ξεκινούν με τη Σεζόν 3", fullBoard: "Όλη η κατάταξη",
  },
};

/** Where Quiz Match starts: the queue when the Ranked 2.0 flags are on (same check as /ranked2), else the Play page's Ranked dialog. */
const QUIZ_MATCH_HREF = RANKED_V2_ENABLED && ZONE_BOT_ENABLED ? "/ranked2" : "/play?mode=ranked";
/** Guests may queue only where /ranked2 is a guest route (publicHub isGuestLobbyPath). */
const QUIZ_MATCH_GUEST_HREF = RANKED_V2_ENABLED && ZONE_BOT_ENABLED && GUEST_LOBBIES_ENABLED ? "/ranked2" : null;

const CTA = "inline-flex h-14 items-center justify-center gap-2 rounded-full bg-brand-green px-8 text-base font-bold uppercase tracking-wide text-white transition-colors hover:bg-brand-green-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-70";
const PILL = "mt-4 inline-flex h-11 items-center rounded-full bg-brand-yellow px-6 text-sm font-bold uppercase tracking-wide text-black hover:bg-brand-yellow-deep";

/**
 * Public page of a Season 3 game, laid out like the Auction page: hero with Play now, the game's art, a Play ranked
 * card, the Top 10 (Quiz Match reads today's ranked board; Treble and Chess show "Ranked starts with Season 3"),
 * how to play, rules and related games. Quiz Match queues live; Treble and Chess play locally against the computer.
 */
export function Season3GameScreen({ game, locale }: { game: PublicGame; locale: SeoPageLocale }) {
  const copy = game.copy[locale];
  const labels = L[locale];
  const home = HOME_COPY[locale];
  const details = GAME_PAGE_DETAILS[game.slug]?.[locale] ?? [];
  const related = relatedPublishedGames(game);
  const live = game.modeId === "quizMatch";
  const guestHref = live ? QUIZ_MATCH_GUEST_HREF : game.playPath;
  const memberHref = live ? QUIZ_MATCH_HREF : game.playPath;
  const note = live ? (guestHref ? labels.quickNote : labels.quickNoteSignIn) : labels.cpuNote;
  const memberNote = live ? labels.quickNoteMember : labels.cpuNoteMember;
  const boardTitle = `${labels.top10} — ${copy.title}`;
  return (
    <PublicPageFrame>
      <nav aria-label={locale === "it" ? "Percorso di navigazione" : locale === "ar" ? "مسار التنقل" : locale === "id" ? "Jejak navigasi" : "Breadcrumb"} className="text-xs font-semibold uppercase tracking-wide text-white/55">
        <ol className="flex flex-wrap items-center gap-1">
          <li><Link href={`/${locale}`} className="hover:text-white">{home.nav.games}</Link></li>
          <li aria-hidden><ChevronRight className="size-3" /></li>
          <li className="text-white/85" aria-current="page">{copy.title}</li>
        </ol>
      </nav>

      <section className="mt-4 grid items-start gap-8 md:grid-cols-[1.2fr_1fr] md:grid-rows-[auto_1fr]" data-season3-landing={game.modeId}>
        <div className="min-w-0 md:col-start-1 md:row-start-1">
          <h1 className="break-words text-3xl font-black uppercase leading-tight md:text-5xl">{copy.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-white/80 md:text-lg">{copy.intro}</p>
          <p className="mt-3 text-sm font-semibold text-brand-yellow">{live ? labels.quick : labels.cpu}</p>
          <section aria-label={labels.playNow} className="mt-6 flex flex-col items-start gap-3">
            <PlayNowLink modeId={game.modeId} locale={locale} guestHref={guestHref} memberHref={memberHref} guestSession={live} className={CTA}>
              {labels.playNow}
            </PlayNowLink>
            <p className="text-sm text-white/75"><AccessText guest={note} member={memberNote} /></p>
          </section>
        </div>

        <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
          <GameDetailPreview slug={game.artSlug} />
          <section aria-label={labels.ranked} className="mt-6 rounded-2xl bg-brand-blue p-5" data-season3-ranked>
            <h2 className="text-lg font-bold uppercase">{labels.ranked}</h2>
            {live ? (
              <>
                <p className="mt-2 text-sm text-white/85"><AccessText guest={guestHref ? <GuestRankNote fallback={labels.rankedText} provisional={guestRankCopy[locale].provisional} /> : labels.rankedText} member={labels.rankedTextMember} /></p>
                <SignInLink href={SIGN_UP_PATH} memberLabel={labels.ranked} placement="game_page_ranked" modeId={game.modeId} returnTo={memberHref} memberHref={memberHref} className={PILL}>{guestRankCopy[locale].signup}</SignInLink>
              </>
            ) : (
              <p className="mt-2 text-sm text-white/85">{labels.rankedSoon}</p>
            )}
          </section>
          {live ? (
            <div data-season3-board>
              <PublicPageBoard modeId="ranked" locale={locale} playPath={game.playPath} title={boardTitle} compact />
              <Link href="/leaderboard?game=match" prefetch={false} className="mt-3 inline-block text-sm font-bold uppercase tracking-wide text-brand-yellow hover:underline">{labels.fullBoard}</Link>
            </div>
          ) : (
            <section aria-label={boardTitle} className="mt-6" data-season3-board>
              <h2 className="mb-3 text-lg font-bold uppercase">{boardTitle}</h2>
              <div className="overflow-hidden rounded-[18px] bg-white/[0.04] ring-1 ring-white/10" data-season3-soon>
                <ArtPanel slug={game.artSlug} className="aspect-[16/7] w-full" artClassName="size-[78%]" sizes="(min-width: 768px) 436px, 100vw" />
                <div className="px-5 py-5">
                  <p className="text-xl font-bold uppercase leading-tight">{copy.title}</p>
                  <p className="mt-2 text-[13px] font-semibold text-white/65">{labels.soon}</p>
                </div>
              </div>
            </section>
          )}
        </div>

        <div className="min-w-0 md:col-start-1 md:row-start-2">
          <section className="mt-4 max-w-3xl md:mt-0">
            <h2 className="text-xl font-bold uppercase md:text-2xl">{labels.howTo}</h2>
            <ol className="mt-4 space-y-3">
              {copy.howToPlay.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-yellow text-sm font-black text-black">{index + 1}</span>
                  <p className="pt-0.5 text-sm leading-relaxed text-white/85 md:text-base">{step}</p>
                </li>
              ))}
            </ol>
          </section>

          {details.length > 0 && (
            <section className="mt-12 max-w-3xl">
              <h2 className="text-xl font-bold uppercase md:text-2xl">{labels.details}</h2>
              {details.map((paragraph) => <p key={paragraph} className="mt-3 text-sm leading-relaxed text-white/75 md:text-base">{paragraph}</p>)}
              <p className="mt-3 text-sm font-semibold text-brand-yellow">{copy.reward}</p>
            </section>
          )}
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-xl font-bold uppercase md:text-2xl">{labels.related}</h2>
          <Link href={`/${locale}`} className="text-sm font-bold uppercase tracking-wide text-brand-yellow hover:underline">{labels.all}</Link>
        </div>
        <div className="mt-4"><PublicCardGrid games={related} locale={locale} surface="public_game" deferArtwork /></div>
      </section>
    </PublicPageFrame>
  );
}

import type { Locale } from "@/lib/i18n/locale";
import type { SeoPageLocale } from "./game-pages";

export interface HomeCopy {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  accessLine: string;
  nav: { games: string; quizzes: string; signIn: string };
  sections: { competitive: string; daily: string; dailyHint: string; dailyAll: string; whyAccount: string; quizzes: string; faq: string };
  cards: { practice: string; accountRequired: string; guest: string; playLabel: string; rankedTitle: string; rankedText: string; rankedCta: string; wlTitle: string; wlText: string; wlCta: string; quizPage: string };
  whyAccount: string[];
  about: { title: string; text: string };
  quizLinks: { hub: string; guessPlayer: string; careerPath: string };
  faq: Array<{ q: string; a: string }>;
}

export const HOME_COPY: Record<Locale, HomeCopy> = {
  en: {
    metaTitle: "Quizball — Football Games and Soccer Trivia",
    metaDescription: "Play football trivia games online, including Tic Tac Toe, Auction and friendly matches. Start as a guest, then join Ranked play and Weekend League.",
    h1: "Football Games and Multiplayer Online Trivia",
    intro: "Play football trivia on Quizball, the official game at quizball.io. Try Football Tic Tac Toe or Football Auction in your browser, or download Quizball for Android. Create an account for Ranked play and Weekend League, with in-game coins and rare cosmetic reward packs shown for each event.",
    accessLine: "Guest games need no account. Ranked play and Weekend League require sign-in.",
    nav: { games: "Football Games", quizzes: "Football Quizzes", signIn: "Sign in" },
    sections: { competitive: "Compete and earn in-game rewards", daily: "Daily challenges", dailyHint: "A new set every day. Practice here, play the real one in the app.", dailyAll: "All daily challenges", whyAccount: "Why create a Quizball account", quizzes: "Football quizzes", faq: "Questions" },
    cards: { practice: "Practice round", accountRequired: "Account required", guest: "Play as guest", playLabel: "Play", rankedTitle: "Ranked Play", rankedText: "Test your football knowledge against other players and build your rank. Account required.", rankedCta: "Sign up for Ranked", wlTitle: "Weekend League", wlText: "Enter Quizball's weekend competition for in-game coins and rare cosmetic items. Account required; qualification and event rules apply.", wlCta: "View Weekend League details", quizPage: "Open the quiz" },
    whyAccount: [
      "Guest games let you try Quizball straight away. Create an account when you want to compete in Ranked play and Weekend League.",
      "Build your rank and follow the standings. Weekend League rewards are in-game coins and rare cosmetic packs, not cash, gift cards or vouchers. Check the current event's schedule, qualification requirements and reward details before entering.",
      "Guest practice results do not award Ranked points, coins or Weekend League qualification.",
    ],
    about: { title: "About the games", text: "Quizball brings football knowledge into games you can play online. Match players to categories in Football Tic Tac Toe, make your choices in Auction, or answer football trivia in a friendly match. Pick the format you enjoy and read its rules on the game page. You can also explore football quizzes about players, clubs and leagues, then move into account-based competitions when you are ready." },
    quizLinks: { hub: "All football quizzes", guessPlayer: "Guess the Player", careerPath: "Career Path quiz" },
    faq: [
      { q: "Can I play without an account?", a: "Yes. The guest games shown here can be played without signing up. Ranked play and Weekend League require an account." },
      { q: "What are the Weekend League rewards?", a: "Weekend League offers in-game coins and rare cosmetic reward packs. Rewards vary by event and result. They are not cash, gift cards or vouchers and cannot be exchanged for money. Check the current event for its qualification requirements and rewards." },
      { q: "Do mini-game scores count toward Ranked play?", a: "Guest mini-game results do not award Ranked points or qualify you for Weekend League. Ranked progression follows the competitive mode's own rules." },
      { q: "What happens if I register after a game?", a: "You return to the game you were playing." },
    ],
  },
  es: {
    metaTitle: "Quizball — Juegos de fútbol y trivia online",
    metaDescription: "Juega a juegos de trivia de fútbol online: Tic Tac Toe futbolero, subasta futbolera y partidos amistosos. Empieza como invitado y luego únete al modo clasificatorio y a la Weekend League.",
    h1: "Juegos de Fútbol y Trivia Online",
    intro: "Juega a trivia de fútbol en Quizball, el juego oficial de quizball.io. Prueba el Tic Tac Toe futbolero o la subasta en tu navegador, o descarga Quizball para Android. Crea una cuenta para el modo clasificatorio y la Weekend League, con monedas del juego y packs de cosméticos raros indicados en cada evento.",
    accessLine: "Los juegos de invitado no necesitan cuenta. El modo clasificatorio y la Weekend League requieren iniciar sesión.",
    nav: { games: "Juegos de fútbol", quizzes: "Quizzes de fútbol", signIn: "Iniciar sesión" },
    sections: { competitive: "Compite y gana recompensas del juego", daily: "Retos diarios", dailyHint: "Un set nuevo cada día. Practica aquí, juega el real en la app.", dailyAll: "Todos los retos diarios", whyAccount: "Por qué crear una cuenta de Quizball", quizzes: "Quizzes de fútbol", faq: "Preguntas" },
    cards: { practice: "Ronda de práctica", accountRequired: "Requiere cuenta", guest: "Jugar como invitado", playLabel: "Jugar", rankedTitle: "Modo clasificatorio", rankedText: "Pon a prueba tu fútbol contra otros jugadores y construye tu rango. Requiere cuenta.", rankedCta: "Regístrate para clasificatorio", wlTitle: "Weekend League", wlText: "Participa en la competición de fin de semana de Quizball para ganar monedas del juego y cosméticos raros. Requiere cuenta; se aplican las condiciones de clasificación y del evento.", wlCta: "Ver detalles de la Weekend League", quizPage: "Abrir el quiz" },
    whyAccount: [
      "Los juegos de invitado te permiten probar Quizball al instante. Crea una cuenta cuando quieras competir en clasificatorio y en la Weekend League.",
      "Sube de rango y sigue la clasificación. Las recompensas de la Weekend League son monedas del juego y packs de cosméticos raros, no dinero, tarjetas regalo ni vales. Consulta los requisitos, el calendario y las recompensas del evento antes de participar.",
      "Los resultados de práctica como invitado no dan puntos de clasificación, monedas ni acceso a la Weekend League.",
    ],
    about: { title: "Sobre los juegos", text: "Quizball convierte el conocimiento futbolero en juegos online. Empareja jugadores con categorías en el Tic Tac Toe futbolero, decide en la subasta futbolera o responde trivia en un amistoso. Elige el formato que te guste y lee sus reglas en la página del juego. También puedes explorar quizzes sobre jugadores, clubes y ligas, y pasar a las competiciones con cuenta cuando quieras." },
    quizLinks: { hub: "Todos los quizzes de fútbol", guessPlayer: "Adivina el jugador", careerPath: "Quiz de trayectoria" },
    faq: [
      { q: "¿Puedo jugar sin cuenta?", a: "Sí. Los juegos de invitado que ves aquí se juegan sin registrarse. El modo clasificatorio y la Weekend League requieren cuenta." },
      { q: "¿Cuáles son las recompensas de la Weekend League?", a: "La Weekend League ofrece monedas del juego y packs de cosméticos raros. Las recompensas varían según el evento y el resultado. No son dinero, tarjetas regalo ni vales, y no se pueden cambiar por dinero. Consulta el evento actual para conocer los requisitos y las recompensas." },
      { q: "¿Los minijuegos cuentan para el clasificatorio?", a: "Los resultados de invitado no dan puntos de clasificación ni acceso a la Weekend League. La progresión clasificatoria sigue sus propias reglas." },
      { q: "¿Qué pasa si me registro después de una partida?", a: "Vuelves al juego que estabas jugando." },
    ],
  },
  ka: {
    metaTitle: "Quizball — საფეხბურთო თამაშები და ქვიზები",
    metaDescription: "ითამაშე საფეხბურთო ტრივია ონლაინ: იქს-ნული, აუქციონი და მეგობრული მატჩები. დაიწყე სტუმრად, შემდეგ შეუერთდი რეიტინგულ თამაშსა და შაბათ-კვირის ლიგას.",
    h1: "საფეხბურთო თამაშები და ქვიზები",
    intro: "ითამაშე საფეხბურთო ქვიზი Quizball-ზე — ოფიციალურ თამაშზე quizball.io-ზე. სცადე იქს-ნული ან აუქციონი ბრაუზერში, ან ჩამოტვირთე Quizball Android-ზე. რეიტინგული თამაშისა და შაბათ-კვირის ლიგისთვის შექმენი ანგარიში. თითოეულ ტურნირზე ნახავ სათამაშო ქოინებისა და იშვიათი კოსმეტიკური ნივთების ნაკრებების ჯილდოებს.",
    accessLine: "სტუმრის თამაშებს ანგარიში არ სჭირდება. რეიტინგულ თამაშსა და შაბათ-კვირის ლიგას შესვლა სჭირდება.",
    nav: { games: "საფეხბურთო თამაშები", quizzes: "საფეხბურთო ქვიზები", signIn: "შესვლა" },
    sections: { competitive: "შეეჯიბრე და მოიპოვე სათამაშო ჯილდოები", daily: "ყოველდღიური გამოწვევები", dailyHint: "ყოველდღე ახალი ნაკრები. ივარჯიშე აქ, ნამდვილი აპლიკაციაში ითამაშე.", dailyAll: "ყველა ყოველდღიური გამოწვევა", whyAccount: "რატომ შექმნა Quizball-ის ანგარიში", quizzes: "საფეხბურთო ქვიზები", faq: "კითხვები" },
    cards: { practice: "სავარჯიშო რაუნდი", accountRequired: "ანგარიშია საჭირო", guest: "ითამაშე სტუმრად", playLabel: "თამაში", rankedTitle: "რეიტინგული თამაში", rankedText: "შეამოწმე ცოდნა სხვა მოთამაშეების წინააღმდეგ და აიწიე რეიტინგში. ანგარიშია საჭირო.", rankedCta: "დარეგისტრირდი რეიტინგულისთვის", wlTitle: "შაბათ-კვირის ლიგა", wlText: "შეუერთდი Quizball-ის შაბათ-კვირის შეჯიბრს სათამაშო ქოინებისა და იშვიათი კოსმეტიკური ნივთებისთვის. ანგარიშია საჭირო; მოქმედებს კვალიფიკაციის პირობები და ტურნირის წესები.", wlCta: "ლიგის დეტალები", quizPage: "ქვიზის გახსნა" },
    whyAccount: [
      "სტუმრის თამაშები Quizball-ს მაშინვე გაცნობს. შექმენი ანგარიში, როცა რეიტინგულ თამაშსა და შაბათ-კვირის ლიგაში შეჯიბრი გინდა.",
      "აიწიე რეიტინგში და ადევნე თვალი ცხრილს. შაბათ-კვირის ლიგის ჯილდოებია სათამაშო ქოინები და იშვიათი კოსმეტიკური ნივთების ნაკრებები — არა ფული, სასაჩუქრე ბარათები ან ვაუჩერები. მონაწილეობამდე გადაამოწმე ტურნირის განრიგი, კვალიფიკაციის პირობები და ჯილდოები.",
      "სტუმრის სავარჯიშო შედეგები რეიტინგულ ქულებს, ქოინებს ან შაბათ-კვირის ლიგის კვალიფიკაციას არ იძლევა.",
    ],
    about: { title: "თამაშების შესახებ", text: "Quizball საფეხბურთო ცოდნას ონლაინ თამაშებად აქცევს. დაუკავშირე ფეხბურთელები კატეგორიებს იქს-ნულში, გააკეთე არჩევანი აუქციონზე ან უპასუხე ტრივიას მეგობრულ მატჩში. აირჩიე ფორმატი და წაიკითხე წესები თამაშის გვერდზე. შეგიძლია ასევე ფეხბურთელების, კლუბებისა და ლიგების ქვიზები გაიარო და მზადყოფნისას ანგარიშიან შეჯიბრებზე გადახვიდე." },
    quizLinks: { hub: "ყველა საფეხბურთო ქვიზი", guessPlayer: "გამოიცანი ფეხბურთელი", careerPath: "კარიერის გზის ქვიზი" },
    faq: [
      { q: "შემიძლია ანგარიშის გარეშე თამაში?", a: "დიახ. აქ ნაჩვენები სტუმრის თამაშები რეგისტრაციის გარეშე თამაშდება. რეიტინგულ თამაშსა და შაბათ-კვირის ლიგას ანგარიში სჭირდება." },
      { q: "რა ჯილდოებია შაბათ-კვირის ლიგაში?", a: "შაბათ-კვირის ლიგის ჯილდოებია სათამაშო ქოინები და იშვიათი კოსმეტიკური ნივთების ნაკრებები. ჯილდო დამოკიდებულია ტურნირსა და შედეგზე. ეს არ არის ფული, სასაჩუქრე ბარათები ან ვაუჩერები და ფულზე არ იცვლება. მიმდინარე ტურნირზე ნახავ კვალიფიკაციის პირობებსა და ჯილდოებს." },
      { q: "ითვლება მინი-თამაშების ქულები რეიტინგულში?", a: "სტუმრის შედეგები რეიტინგულ ქულებს ან შაბათ-კვირის ლიგის კვალიფიკაციას არ იძლევა. რეიტინგული პროგრესი თავისი წესებით მიდის." },
      { q: "რა ხდება, თუ თამაშის შემდეგ დავრეგისტრირდები?", a: "იმავე თამაშს უბრუნდები, რომელსაც თამაშობდი." },
    ],
  },
  tr: {
    metaTitle: "Quizball — Futbol Oyunları ve Bilgi Yarışması",
    metaDescription: "Futbol bilgi oyunlarını çevrimiçi oyna: Futbol XOX (Tic Tac Toe), Açık Artırma ve dostluk maçları. Misafir olarak başla, sonra Sıralamalı oyuna ve Hafta Sonu Ligi'ne katıl.",
    h1: "Futbol Oyunları ve Çok Oyunculu Bilgi Yarışması",
    intro: "Quizball’u resmî adresi quizball.io’da oyna. Tarayıcında Futbol XOX (Tic Tac Toe) veya Futbol Açık Artırma’yı dene ya da Android için Quizball’u indir. Dereceli oyun ve Hafta Sonu Ligi için hesap aç; her etkinlikte oyun içi jetonları ve nadir kozmetik ödül paketlerini görebilirsin.",
    accessLine: "Misafir oyunları için hesap gerekmez. Sıralamalı oyun ve Hafta Sonu Ligi giriş gerektirir.",
    nav: { games: "Futbol Oyunları", quizzes: "Futbol Quizleri", signIn: "Giriş yap" },
    sections: { competitive: "Yarış ve oyun içi ödüller kazan", daily: "Günlük görevler", dailyHint: "Her gün yeni bir set. Burada alıştır, gerçeğini uygulamada oyna.", dailyAll: "Tüm günlük görevler", whyAccount: "Neden Quizball hesabı açmalısın", quizzes: "Futbol quizleri", faq: "Sorular" },
    cards: { practice: "Alıştırma turu", accountRequired: "Hesap gerekir", guest: "Misafir olarak oyna", playLabel: "Oyna", rankedTitle: "Sıralamalı Oyun", rankedText: "Futbol bilgini diğer oyunculara karşı sına ve sıralamanı yükselt. Hesap gerekir.", rankedCta: "Sıralamalı için kaydol", wlTitle: "Hafta Sonu Ligi", wlText: "Oyun içi jetonlar ve nadir kozmetik eşyalar için Quizball'un hafta sonu yarışmasına katıl. Hesap gerekir; katılım koşulları ve etkinlik kuralları geçerlidir.", wlCta: "Hafta Sonu Ligi ayrıntıları", quizPage: "Quizi aç" },
    whyAccount: [
      "Misafir oyunları Quizball'u hemen denemeni sağlar. Sıralamalı oyun ve Hafta Sonu Ligi'nde yarışmak istediğinde hesap aç.",
      "Sıralamanı yükselt ve puan tablosunu takip et. Hafta Sonu Ligi ödülleri oyun içi jetonlar ve nadir kozmetik paketleridir; nakit, hediye kartı veya kupon değildir. Katılmadan önce etkinliğin takvimini, katılım koşullarını ve ödüllerini kontrol et.",
      "Misafir alıştırma sonuçları Sıralama puanı, jeton ya da Hafta Sonu Ligi katılım hakkı kazandırmaz.",
    ],
    about: { title: "Oyunlar hakkında", text: "Quizball futbol bilgisini çevrimiçi oynayabileceğin oyunlara dönüştürür. Futbol XOX oyununda oyuncuları kategorilerle eşleştir, Açık Artırma'da seçimlerini yap ya da bir dostluk maçında futbol sorularını cevapla. Sevdiğin formatı seç ve kurallarını oyun sayfasında oku. Oyuncular, kulüpler ve ligler hakkındaki futbol quizlerini de keşfedebilir, hazır olduğunda hesap gerektiren yarışmalara geçebilirsin." },
    quizLinks: { hub: "Tüm futbol quizleri", guessPlayer: "Oyuncuyu Tahmin Et", careerPath: "Kariyer Yolu quizi" },
    faq: [
      { q: "Hesap açmadan oynayabilir miyim?", a: "Evet. Buradaki misafir oyunları kaydolmadan oynanabilir. Sıralamalı oyun ve Hafta Sonu Ligi hesap gerektirir." },
      { q: "Hafta Sonu Ligi ödülleri nelerdir?", a: "Hafta Sonu Ligi oyun içi jetonlar ve nadir kozmetik ödül paketleri sunar. Ödüller etkinliğe ve sonuca göre değişir. Nakit, hediye kartı veya kupon değildir ve paraya çevrilemez. Katılım koşulları ve ödüller için güncel etkinliği kontrol et." },
      { q: "Mini oyun puanları Sıralamalı oyuna sayılır mı?", a: "Misafir mini oyun sonuçları Sıralama puanı vermez ve Hafta Sonu Ligi katılım hakkı kazandırmaz. Sıralama ilerlemesi rekabet modunun kendi kurallarına göre işler." },
      { q: "Bir oyundan sonra kaydolursam ne olur?", a: "Oynadığın oyuna geri dönersin." },
    ],
  },
  ru: {
    metaTitle: "Quizball — Футбольные игры и викторины",
    metaDescription: "Играй онлайн в футбольные викторины: крестики-нолики, аукцион и товарищеские матчи. Начни как гость, а потом присоединяйся к рейтинговым играм и Лиге выходного дня.",
    h1: "Футбольные игры и многопользовательские викторины онлайн",
    intro: "Играй в футбольные викторины на Quizball — официальной игре на quizball.io. Попробуй футбольные крестики-нолики или аукцион в браузере либо скачай Quizball для Android. Создай аккаунт, чтобы играть в рейтинговом режиме и Лиге выходного дня. В каждом событии указаны игровые монеты и наборы с редкими косметическими предметами.",
    accessLine: "Для игры в гостевом режиме аккаунт не нужен. Для рейтинговых игр и Лиги выходного дня нужно войти в аккаунт.",
    nav: { games: "Футбольные игры", quizzes: "Футбольные викторины", signIn: "Вход" },
    sections: { competitive: "Соревнуйся и получай игровые награды", daily: "Ежедневные испытания", dailyHint: "Новый набор каждый день. Тренируйся здесь, а настоящее испытание проходи в приложении.", dailyAll: "Все ежедневные испытания", whyAccount: "Зачем создавать аккаунт Quizball", quizzes: "Футбольные викторины", faq: "Вопросы" },
    cards: { practice: "Тренировочный раунд", accountRequired: "Нужен аккаунт", guest: "Играть как гость", playLabel: "Играть", rankedTitle: "Рейтинговый режим", rankedText: "Проверь свои знания футбола в игре против других и поднимайся в рейтинге. Нужен аккаунт.", rankedCta: "Зарегистрируйся для рейтинговых игр", wlTitle: "Лига выходного дня", wlText: "Участвуй в соревновании Quizball по выходным и получай игровые монеты и редкие косметические предметы. Нужен аккаунт; действуют условия отбора и правила события.", wlCta: "Подробнее о Лиге выходного дня", quizPage: "Открыть викторину" },
    whyAccount: [
      "В гостевом режиме можно сразу попробовать Quizball. Создай аккаунт, когда захочешь соревноваться в рейтинговом режиме и Лиге выходного дня.",
      "Поднимайся в рейтинге и следи за таблицей результатов. В Лиге выходного дня дают игровые монеты и наборы с редкими косметическими предметами — не деньги, подарочные карты или сертификаты. Перед участием проверь расписание события, условия отбора и награды.",
      "За результаты тренировок в гостевом режиме не начисляются рейтинговые очки и монеты, и они не дают права на участие в Лиге выходного дня.",
    ],
    about: { title: "Об играх", text: "Quizball превращает знания о футболе в игры, в которые можно играть онлайн. Соединяй игроков с категориями в футбольных крестиках-ноликах, делай выбор в аукционе или отвечай на вопросы о футболе в товарищеском матче. Выбери формат по душе и прочитай правила на странице игры. Ещё можно пройти футбольные викторины об игроках, клубах и лигах, а когда будешь готов — перейти к соревнованиям, для которых нужен аккаунт." },
    quizLinks: { hub: "Все футбольные викторины", guessPlayer: "Угадай игрока", careerPath: "Викторина «Карьерный путь»" },
    faq: [
      { q: "Можно играть без аккаунта?", a: "Да. В игры в гостевом режиме, которые показаны здесь, можно играть без регистрации. Для рейтинговых игр и Лиги выходного дня нужен аккаунт." },
      { q: "Какие награды дают в Лиге выходного дня?", a: "В Лиге выходного дня можно получить игровые монеты и наборы с редкими косметическими предметами. Награды зависят от события и результата. Это не деньги, подарочные карты или сертификаты, и их нельзя обменять на деньги. Проверь условия отбора и награды текущего события." },
      { q: "Очки в мини-играх учитываются в рейтинговом режиме?", a: "Результаты мини-игр в гостевом режиме не дают рейтинговых очков и права на участие в Лиге выходного дня. Рейтинг растёт по правилам соревновательного режима." },
      { q: "Что будет, если я зарегистрируюсь после игры?", a: "Ты вернёшься в игру, в которую играл." },
    ],
  },
  pt: {
    metaTitle: "Quizball — Jogos de futebol e quiz online",
    metaDescription: "Jogue quizzes de futebol online, incluindo Jogo da velha de futebol, Leilão de jogadores e Quiz de futebol com amigos. Comece como visitante e depois participe do modo Ranqueado e da Weekend League.",
    h1: "Jogos de futebol e quiz multiplayer online",
    intro: "Jogue quiz de futebol no Quizball, o jogo oficial em quizball.io. Experimente Jogo da velha de futebol ou Leilão de jogadores no navegador, ou baixe Quizball para Android. Crie uma conta para jogar no modo Ranqueado e na Weekend League. Cada evento mostra as moedas do jogo e os pacotes de itens cosméticos raros como recompensas.",
    accessLine: "Você pode jogar como visitante sem criar uma conta. Para jogar no modo Ranqueado e na Weekend League, é preciso entrar na conta.",
    nav: { games: "Jogos de futebol", quizzes: "Quizzes de futebol", signIn: "Entrar" },
    sections: { competitive: "Compita e ganhe recompensas no jogo", daily: "Desafios diários", dailyHint: "Uma nova seleção por dia. Treine aqui e jogue o desafio oficial no app.", dailyAll: "Todos os desafios diários", whyAccount: "Por que criar uma conta no Quizball", quizzes: "Quizzes de futebol", faq: "Dúvidas" },
    cards: { practice: "Rodada de treino", accountRequired: "Conta necessária", guest: "Jogar como visitante", playLabel: "Jogar", rankedTitle: "Modo Ranqueado", rankedText: "Teste seus conhecimentos de futebol contra outros jogadores e suba no ranking. É necessário ter uma conta.", rankedCta: "Inscreva-se no modo Ranqueado", wlTitle: "Weekend League", wlText: "Participe da competição de fim de semana do Quizball para ganhar moedas do jogo e itens cosméticos raros. É preciso ter uma conta; há requisitos de qualificação e regras do evento.", wlCta: "Ver detalhes da Weekend League", quizPage: "Abrir o quiz" },
    whyAccount: [
      "Jogue como visitante para experimentar Quizball na hora. Crie uma conta quando quiser competir no modo Ranqueado e na Weekend League.",
      "Suba no ranking e acompanhe sua posição. As recompensas da Weekend League são moedas do jogo e pacotes de itens cosméticos raros, não dinheiro, cartões-presente ou vouchers. Consulte o calendário, os requisitos de qualificação e os detalhes das recompensas do evento atual antes de participar.",
      "Os resultados dos jogos de treino como visitante não dão pontos no Ranqueado, moedas nem qualificação para a Weekend League.",
    ],
    about: { title: "Sobre os jogos", text: "O Quizball transforma seu conhecimento de futebol em jogos online. Relacione jogadores às categorias no Jogo da velha de futebol, faça suas escolhas no Leilão de jogadores ou responda a perguntas de futebol em um Quiz de futebol com amigos. Escolha o formato de que você mais gosta e consulte as regras na página do jogo. Você também pode explorar quizzes sobre jogadores, clubes e ligas e, quando quiser, participar das competições que exigem uma conta." },
    quizLinks: { hub: "Todos os quizzes de futebol", guessPlayer: "Adivinhe o jogador", careerPath: "Adivinhe o jogador pela carreira" },
    faq: [
      { q: "Posso jogar sem criar uma conta?", a: "Sim. Você pode jogar como visitante nos jogos exibidos aqui, sem se cadastrar. O modo Ranqueado e a Weekend League exigem uma conta." },
      { q: "Quais são as recompensas da Weekend League?", a: "A Weekend League oferece moedas do jogo e pacotes de itens cosméticos raros. As recompensas variam conforme o evento e o resultado. Não são dinheiro, cartões-presente ou vouchers e não podem ser trocadas por dinheiro. Consulte os requisitos e as recompensas do evento atual." },
      { q: "As pontuações dos minijogos contam no modo Ranqueado?", a: "Os resultados dos minijogos como visitante não dão pontos no Ranqueado nem qualificam você para a Weekend League. A progressão no modo Ranqueado segue as regras da própria competição." },
      { q: "O que acontece se eu me cadastrar depois de uma partida?", a: "Você volta para a partida que estava jogando." },
    ],
  },
  de: {
    metaTitle: "Quizball — Fußballspiele und Fußballquiz",
    metaDescription: "Spiele online Fußballquizze wie Fußball Tic Tac Toe, Fußball-Auktion und Freundschaftsspiele. Starte als Gast und mach dann bei Ranked und der Weekend League mit.",
    h1: "Fußballspiele und Multiplayer-Quiz online",
    intro: "Spiele Fußballquiz auf Quizball, dem offiziellen Spiel auf quizball.io. Probiere Fußball Tic Tac Toe oder die Fußball-Auktion im Browser aus oder lade Quizball für Android herunter. Erstelle ein Konto für Ranked und die Weekend League. Bei jedem Event siehst du Münzen im Spiel und seltene Kosmetikpakete als Belohnungen.",
    accessLine: "Gastspiele erfordern kein Konto. Für Ranked und die Weekend League musst du dich anmelden.",
    nav: { games: "Fußballspiele", quizzes: "Fußballquizze", signIn: "Anmelden" },
    sections: { competitive: "Tritt an und erhalte Belohnungen im Spiel", daily: "Tages-Challenges", dailyHint: "Jeden Tag ein neues Set. Übe hier und spiele das echte in der App.", dailyAll: "Alle Tages-Challenges", whyAccount: "Warum ein Quizball-Konto erstellen?", quizzes: "Fußballquizze", faq: "Fragen" },
    cards: { practice: "Übungsrunde", accountRequired: "Konto erforderlich", guest: "Als Gast spielen", playLabel: "Spielen", rankedTitle: "Ranked", rankedText: "Teste dein Fußballwissen gegen andere Spieler und steige im Rang auf. Konto erforderlich.", rankedCta: "Für Ranked anmelden", wlTitle: "Weekend League", wlText: "Nimm an Quizballs Wochenendwettbewerb teil und hol dir Münzen im Spiel und seltene Kosmetikgegenstände. Konto erforderlich; Qualifikationsbedingungen und Eventregeln gelten.", wlCta: "Details zur Weekend League", quizPage: "Quiz öffnen" },
    whyAccount: [
      "Mit Gastspielen kannst du Quizball sofort ausprobieren. Erstelle ein Konto, wenn du bei Ranked und der Weekend League antreten möchtest.",
      "Steige im Rang auf und verfolge die Rangliste. Die Belohnungen der Weekend League sind Münzen im Spiel und seltene Kosmetikpakete, kein Bargeld, keine Geschenkkarten oder Gutscheine. Prüfe vor dem Einstieg den Zeitplan, die Teilnahmebedingungen und Belohnungen des aktuellen Events.",
      "Gast-Übungsergebnisse bringen keine Ranked-Punkte, Münzen oder eine Qualifikation für die Weekend League.",
    ],
    about: { title: "Über die Spiele", text: "Quizball macht Fußballwissen online spielbar. Ordne in Fußball Tic Tac Toe Spieler Kategorien zu, triff deine Entscheidungen bei der Fußball-Auktion oder beantworte Fußballfragen in einem Freundschaftsspiel. Wähle dein Format und lies die Regeln auf der Spielseite. Entdecke außerdem Fußballquizze über Spieler, Vereine und Ligen und wechsle zu Wettbewerben mit Konto, wenn du bereit bist." },
    quizLinks: { hub: "Alle Fußballquizze", guessPlayer: "Errate den Spieler", careerPath: "Karrierestationen-Quiz" },
    faq: [
      { q: "Kann ich ohne Konto spielen?", a: "Ja. Die Gastspiele hier kannst du ohne Registrierung spielen. Für Ranked und die Weekend League brauchst du ein Konto." },
      { q: "Welche Belohnungen gibt es in der Weekend League?", a: "Die Weekend League bietet Münzen im Spiel und seltene Kosmetikpakete. Die Belohnungen hängen von Event und Ergebnis ab. Es gibt kein Bargeld, keine Geschenkkarten oder Gutscheine; die Belohnungen lassen sich nicht gegen Geld eintauschen. Prüfe die Teilnahmebedingungen und Belohnungen des aktuellen Events." },
      { q: "Zählen Minispiel-Ergebnisse für Ranked?", a: "Ergebnisse aus Gast-Minispielen bringen keine Ranked-Punkte und qualifizieren dich nicht für die Weekend League. Für den Aufstieg bei Ranked gelten die Regeln des Wettbewerbsmodus." },
      { q: "Was passiert, wenn ich mich nach einem Spiel registriere?", a: "Du kehrst zum Spiel zurück, das du gerade gespielt hast." },
    ],
  },
  it: {
    metaTitle: "Giochi di calcio online e quiz gratis | Quizball",
    metaDescription: "Gioca gratis a Tris di calcio, Missing 11 e Asta. Indovina i calciatori, sfida gli amici nei quiz di calcio online e prova le sfide giornaliere di Quizball.",
    h1: "Giochi di calcio e quiz online multigiocatore",
    intro: "Indovina la formazione in Missing 11, completa la griglia di Tris di calcio o crea la tua squadra all’asta. Gioca nel browser oppure scarica Quizball per Android. Crea un account per partecipare alla modalità classificata e alla Weekend League, con monete di gioco e pacchetti rari di oggetti estetici indicati per ogni evento.",
    accessLine: "Per giocare come ospite non serve un account. Per la modalità classificata e la Weekend League devi accedere.",
    nav: { games: "Giochi di calcio", quizzes: "Quiz di calcio", signIn: "Accedi" },
    sections: { competitive: "Competi e ottieni ricompense nel gioco", daily: "Sfide giornaliere", dailyHint: "Ogni giorno un nuovo set. Allenati qui e gioca la sfida vera nell'app.", dailyAll: "Tutte le sfide giornaliere", whyAccount: "Perché creare un account Quizball", quizzes: "Quiz di calcio", faq: "Domande frequenti" },
    cards: { practice: "Partita di allenamento", accountRequired: "Serve un account", guest: "Gioca come ospite", playLabel: "Gioca", rankedTitle: "Modalità classificata", rankedText: "Metti alla prova la tua conoscenza del calcio contro altri giocatori e scala la classifica. Serve un account.", rankedCta: "Iscriviti alla modalità classificata", wlTitle: "Lega del weekend", wlText: "Partecipa alla competizione del fine settimana di Quizball per ottenere monete di gioco e oggetti estetici rari. Serve un account; si applicano i requisiti di qualificazione e il regolamento dell'evento.", wlCta: "Scopri i dettagli della Weekend League", quizPage: "Apri il quiz" },
    whyAccount: [
      "Le partite da ospite ti permettono di provare subito Quizball. Crea un account quando vuoi competere nella modalità classificata e nella Weekend League.",
      "Scala la classifica e segui i risultati. I premi della Weekend League sono monete di gioco e pacchetti rari di oggetti estetici, non denaro, carte regalo o buoni. Prima di partecipare, controlla il calendario dell'evento in corso, i requisiti di qualificazione e i dettagli dei premi.",
      "I risultati delle partite di pratica da ospite non assegnano punti per la modalità classificata o monete, né permettono di qualificarsi per la Weekend League.",
    ],
    about: { title: "Informazioni sui giochi", text: "Quizball porta la tua conoscenza del calcio nei giochi online. Abbina i calciatori alle categorie in Tris di calcio, fai le tue scelte in Asta oppure rispondi a domande sul calcio in una partita amichevole. Scegli il formato che preferisci e consulta le regole nella pagina del gioco. Puoi anche esplorare quiz sui calciatori, le squadre e i campionati, poi passare alle competizioni con account quando vuoi." },
    quizLinks: { hub: "Tutti i quiz di calcio", guessPlayer: "Indovina il calciatore", careerPath: "Indovina il calciatore dalla carriera" },
    faq: [
      { q: "Posso giocare senza un account?", a: "Sì. Puoi giocare senza registrarti ai giochi da ospite mostrati qui. Per la modalità classificata e la Weekend League serve un account." },
      { q: "Quali sono i premi della Weekend League?", a: "La Weekend League offre monete di gioco e pacchetti premio cosmetici rari. Le ricompense variano in base all'evento e al risultato. Non sono denaro, carte regalo o buoni e non possono essere convertite in denaro. Controlla i requisiti di qualificazione e i premi dell'evento in corso." },
      { q: "I punteggi dei minigiochi valgono per la modalità classificata?", a: "I risultati dei minigiochi da ospite non assegnano punti per la modalità classificata e non permettono di qualificarsi per la Weekend League. La progressione nella modalità classificata segue le regole della modalità competitiva." },
      { q: "Cosa succede se mi registro dopo una partita?", a: "Torni alla partita che stavi giocando." },
    ],
  },
  fr: {
    metaTitle: "Quizball — Jeux de foot en ligne et quiz de football",
    metaDescription: "Jeux de foot en ligne gratuits, sans inscription : quiz de culture foot, Morpion foot et défis entre amis sur Quizball.",
    h1: "Jeux de foot en ligne : quiz et défis de culture foot",
    intro: "Joue aux quiz de foot sur Quizball, le jeu officiel sur quizball.io. Essaie Morpion foot ou Enchères foot dans ton navigateur, ou télécharge Quizball sur Android. Crée un compte pour jouer en Duel classé et à la Weekend League. Chaque événement indique les récompenses en pièces du jeu et en packs cosmétiques rares.",
    accessLine: "Joue en invité sans compte. Pour le Duel classé et la Weekend League, connecte-toi.",
    nav: { games: "Jeux de foot", quizzes: "Quiz de foot", signIn: "Se connecter" },
    sections: { competitive: "Défis et récompenses en jeu", daily: "Défis du jour", dailyHint: "Un nouveau défi chaque jour. Entraîne-toi ici, joue au vrai défi dans l’app.", dailyAll: "Tous les défis du jour", whyAccount: "Pourquoi créer un compte Quizball", quizzes: "Quiz de foot", faq: "Questions fréquentes" },
    cards: { practice: "Manche d’entraînement", accountRequired: "Compte requis", guest: "Jouer en invité", playLabel: "Jouer", rankedTitle: "Duel classé", rankedText: "Teste tes connaissances en foot contre d’autres joueurs et améliore ton rang. Compte requis.", rankedCta: "S’inscrire en classé", wlTitle: "Weekend League", wlText: "Participe à la compétition du week-end de Quizball pour remporter des pièces du jeu et des objets cosmétiques rares. Compte requis ; les conditions de qualification et les règles de l’événement s’appliquent.", wlCta: "Voir les détails de la Weekend League", quizPage: "Ouvrir le quiz" },
    whyAccount: [
      "Joue en invité pour découvrir Quizball tout de suite. Crée un compte quand tu veux participer au Duel classé et à la Weekend League.",
      "Améliore ton rang et suis le classement. Les récompenses de la Weekend League sont des pièces du jeu et des packs cosmétiques rares, jamais des espèces, des cartes cadeaux ou des bons d’achat. Avant de participer, vérifie le calendrier, les conditions de qualification et les récompenses de l’événement en cours.",
      "Les résultats des parties d’entraînement en invité ne rapportent ni points de Duel classé ni pièces, et ne permettent pas de se qualifier pour la Weekend League.",
    ],
    about: { title: "À propos des jeux", text: "Quizball transforme tes connaissances du foot en jeux en ligne. Associe des joueurs à des catégories dans Morpion foot, fais tes choix dans Enchères foot ou réponds à des quiz de foot en mode Entre amis. Choisis le format qui te plaît et lis ses règles sur la page du jeu. Tu peux aussi découvrir des quiz sur les joueurs, les clubs et les championnats, puis rejoindre des compétitions avec compte quand tu es prêt." },
    quizLinks: { hub: "Tous les quiz de foot", guessPlayer: "Devine le joueur", careerPath: "Quiz Parcours du joueur" },
    faq: [
      { q: "Tu peux jouer sans compte ?", a: "Oui. Les jeux en invité affichés ici sont accessibles sans inscription. Un compte est nécessaire pour le Duel classé et la Weekend League." },
      { q: "Quelles sont les récompenses de la Weekend League ?", a: "La Weekend League offre des pièces du jeu et des packs cosmétiques rares. Les récompenses varient selon l’événement et le résultat. Elles restent dans le jeu : aucun versement, aucune carte cadeau ni aucun bon d’achat. Vérifie les conditions de qualification et les récompenses de l’événement actuel." },
      { q: "Les scores des mini-jeux comptent-ils en Duel classé ?", a: "Les résultats des mini-jeux en invité ne rapportent pas de points de Duel classé et ne comptent pas pour la qualification à la Weekend League. La progression en Duel classé suit ses propres règles." },
      { q: "Que se passe-t-il si tu t’inscris après une partie ?", a: "Tu retournes à la partie en cours." },
    ],
  },
  el: {
    metaTitle: "Quizball — Ποδοσφαιρικά παιχνίδια και κουίζ ποδοσφαίρου",
    metaDescription: "Παίξε online ποδοσφαιρικά κουίζ, όπως Ποδοσφαιρική τρίλιζα, Δημοπρασία ποδοσφαιριστών και παιχνίδια με φίλους. Ξεκίνα ως επισκέπτης και μετά παίξε Αγώνα κατάταξης και Weekend League.",
    h1: "Ποδοσφαιρικά παιχνίδια και online κουίζ για πολλούς παίκτες",
    intro: "Παίξε ποδοσφαιρικά κουίζ στο Quizball, το επίσημο παιχνίδι στο quizball.io. Δοκίμασε την Ποδοσφαιρική τρίλιζα ή τη Δημοπρασία ποδοσφαιριστών στο πρόγραμμα περιήγησής σου ή κατέβασε το Quizball για Android. Δημιούργησε λογαριασμό για Αγώνες κατάταξης και Weekend League. Σε κάθε διοργάνωση θα δεις τις ανταμοιβές σε νομίσματα εντός παιχνιδιού και σπάνια πακέτα αισθητικών αντικειμένων.",
    accessLine: "Παίξε ως επισκέπτης χωρίς λογαριασμό. Για Αγώνα κατάταξης και Weekend League, συνδέσου.",
    nav: { games: "Ποδοσφαιρικά παιχνίδια", quizzes: "Ποδοσφαιρικά κουίζ", signIn: "Σύνδεση" },
    sections: { competitive: "Αγωνίσου και κέρδισε ανταμοιβές εντός παιχνιδιού", daily: "Καθημερινές προκλήσεις", dailyHint: "Νέο σετ κάθε μέρα. Κάνε εξάσκηση εδώ και παίξε το κανονικό στην εφαρμογή.", dailyAll: "Όλες οι καθημερινές προκλήσεις", whyAccount: "Γιατί να δημιουργήσεις λογαριασμό Quizball", quizzes: "Ποδοσφαιρικά κουίζ", faq: "Συχνές ερωτήσεις" },
    cards: { practice: "Γύρος εξάσκησης", accountRequired: "Απαιτείται λογαριασμός", guest: "Παίξε ως επισκέπτης", playLabel: "Παίξε", rankedTitle: "Αγώνας κατάταξης", rankedText: "Δοκίμασε τις γνώσεις σου στο ποδόσφαιρο απέναντι σε άλλους παίκτες και ανέβα θέση. Απαιτείται λογαριασμός.", rankedCta: "Εγγραφή για κατάταξη", wlTitle: "Weekend League", wlText: "Συμμετείχε στη διοργάνωση του Σαββατοκύριακου του Quizball για να κερδίσεις νομίσματα εντός παιχνιδιού και σπάνια αισθητικά αντικείμενα. Απαιτείται λογαριασμός· ισχύουν οι προϋποθέσεις πρόκρισης και οι κανόνες της διοργάνωσης.", wlCta: "Δες λεπτομέρειες για τη Weekend League", quizPage: "Άνοιξε το κουίζ" },
    whyAccount: [
      "Τα παιχνίδια ως επισκέπτης σού επιτρέπουν να δοκιμάσεις αμέσως το Quizball. Δημιούργησε λογαριασμό όταν θελήσεις να αγωνιστείς στην κατάταξη και στη Weekend League.",
      "Ανέβα θέση και παρακολούθησε την κατάταξη. Οι ανταμοιβές της Weekend League είναι νομίσματα εντός παιχνιδιού και σπάνια πακέτα αισθητικών αντικειμένων· δεν εξαργυρώνονται και δεν περιλαμβάνουν δωροκάρτες ή κουπόνια. Πριν συμμετάσχεις, έλεγξε το πρόγραμμα, τις προϋποθέσεις πρόκρισης και τις ανταμοιβές της τρέχουσας διοργάνωσης.",
      "Τα αποτελέσματα εξάσκησης ως επισκέπτης δεν δίνουν βαθμούς κατάταξης ή νομίσματα ούτε πρόκριση στη Weekend League.",
    ],
    about: { title: "Σχετικά με τα παιχνίδια", text: "Το Quizball μετατρέπει τις ποδοσφαιρικές γνώσεις σε online παιχνίδια. Σύνδεσε παίκτες με κατηγορίες στην Ποδοσφαιρική τρίλιζα, κάνε τις επιλογές σου στη Δημοπρασία ποδοσφαιριστών ή απάντησε σε ποδοσφαιρικά κουίζ στο «Με φίλους». Διάλεξε τη μορφή που σου αρέσει και διάβασε τους κανόνες στη σελίδα του παιχνιδιού. Μπορείς επίσης να εξερευνήσεις ποδοσφαιρικά κουίζ για παίκτες, συλλόγους και πρωταθλήματα και, όταν είσαι έτοιμος, να συμμετάσχεις σε διοργανώσεις που απαιτούν λογαριασμό." },
    quizLinks: { hub: "Όλα τα ποδοσφαιρικά κουίζ", guessPlayer: "Μάντεψε τον παίκτη", careerPath: "Βρες τον παίκτη από την καριέρα" },
    faq: [
      { q: "Μπορώ να παίξω χωρίς λογαριασμό;", a: "Ναι. Τα παιχνίδια ως επισκέπτης που εμφανίζονται εδώ παίζονται χωρίς εγγραφή. Για Αγώνα κατάταξης και Weekend League χρειάζεται λογαριασμός." },
      { q: "Τι ανταμοιβές έχει η Weekend League;", a: "Η Weekend League προσφέρει νομίσματα εντός παιχνιδιού και σπάνια πακέτα αισθητικών αντικειμένων. Οι ανταμοιβές διαφέρουν ανάλογα με τη διοργάνωση και το αποτέλεσμα. Δεν εξαργυρώνονται ούτε ανταλλάσσονται με δωροκάρτες ή κουπόνια. Δες τις προϋποθέσεις πρόκρισης και τις ανταμοιβές της τρέχουσας διοργάνωσης." },
      { q: "Οι βαθμολογίες των μίνι παιχνιδιών μετρούν στον Αγώνα κατάταξης;", a: "Τα αποτελέσματα από μίνι παιχνίδια ως επισκέπτης δεν δίνουν βαθμούς κατάταξης ούτε πρόκριση στη Weekend League. Η άνοδος στην κατάταξη ακολουθεί τους δικούς της κανόνες." },
      { q: "Τι γίνεται αν εγγραφώ μετά από έναν αγώνα;", a: "Επιστρέφεις στο παιχνίδι που έπαιζες." },
    ],
  },
};

export const COLLECTION_COPY: Record<SeoPageLocale, { metaTitle: string; metaDescription: string; h1: string; intro: string; reset: string }> = {
  en: { metaTitle: "Daily Football Challenges — A New Set Every Day | QuizBall", metaDescription: "Quizball's daily football challenges: Money Drop, True or False, Countdown, Higher or Lower, Imposter and Card Detective. Practice as a guest; play the real daily in the app.", h1: "Daily football challenges", intro: "A fresh set of football puzzles every day. Try a practice round of each here without an account; the real daily set, coins and streaks live in the app.", reset: "Daily sets reset at 04:00 Georgia time (midnight UTC)." },
  es: { metaTitle: "Retos diarios de fútbol — un set nuevo cada día | QuizBall", metaDescription: "Los retos diarios de Quizball: Money Drop, Verdadero o falso futbolero, Contrarreloj, Higher or Lower futbolero, Impostor y Adivina el jugador por su carta. Practica como invitado; juega el diario real en la app.", h1: "Retos diarios de fútbol", intro: "Un set nuevo de puzles futboleros cada día. Prueba aquí una ronda de práctica de cada uno sin cuenta; el set diario real, las monedas y las rachas están en la app.", reset: "Los sets diarios se renuevan a las 04:00, hora de Georgia (medianoche UTC)." },
  ka: { metaTitle: "ყოველდღიური საფეხბურთო გამოწვევები — ახალი ნაკრები ყოველდღე | QuizBall", metaDescription: "Quizball-ის ყოველდღიური გამოწვევები: Money Drop, სწორია თუ არა, Countdown, მეტი თუ ნაკლები, შემპარავი და ბარათის დეტექტივი. ივარჯიშე სტუმრად; ნამდვილი აპლიკაციაშია.", h1: "ყოველდღიური საფეხბურთო გამოწვევები", intro: "ყოველდღე ახალი საფეხბურთო თავსატეხები. სცადე თითოეულის სავარჯიშო რაუნდი აქ ანგარიშის გარეშე; ნამდვილი ყოველდღიური ნაკრები, ქოინები და სერიები აპლიკაციაშია.", reset: "ყოველდღიური ნაკრები 04:00-ზე, საქართველოს დროით (UTC შუაღამე) განახლდება." },
  tr: { metaTitle: "Günlük Futbol Görevleri — Her Gün Yeni Bir Set | QuizBall", metaDescription: "Quizball'un günlük futbol görevleri: Money Drop, Doğru mu Yanlış mı, Countdown, Higher or Lower Futbolcu, Köstebek ve Kart Dedektifi. Misafir olarak alıştır, gerçeğini uygulamada oyna.", h1: "Günlük futbol görevleri", intro: "Her gün her tür için yeni bir set. Burada misafir olarak alıştırma turu oyna; gerçek set, jetonlar ve seri için uygulamaya giriş yap.", reset: "Setler her gün 04:00'te, Gürcistan saatiyle (UTC gece yarısı) yenilenir." },
  ru: { metaTitle: "Ежедневные футбольные испытания — новый набор каждый день | QuizBall", metaDescription: "Ежедневные футбольные испытания Quizball: Money Drop, «Верно или неверно», Countdown, Higher or Lower, Imposter и Card Detective. Тренируйся как гость, а настоящее ежедневное испытание проходи в приложении.", h1: "Ежедневные футбольные испытания", intro: "Каждый день — новый набор футбольных головоломок. Попробуй тренировочный раунд каждого испытания здесь, без аккаунта; настоящий ежедневный набор, монеты и серии ждут тебя в приложении.", reset: "Ежедневные наборы обновляются в 04:00 по времени Грузии (в полночь UTC)." },
  pt: { metaTitle: "Jogos diários de futebol — novos desafios todos os dias | QuizBall", metaDescription: "Os desafios diários do Quizball: Moedas nas respostas, Verdadeiro ou falso do futebol, Fale jogadores de futebol contra o relógio, Higher or Lower do futebol: quem vale mais?, Encontre o intruso e Adivinhe o jogador pela carta. Treine como visitante; jogue o desafio diário oficial no app.", h1: "Jogos diários de futebol", intro: "Todos os dias, você encontra novos desafios de futebol. Experimente aqui uma rodada de treino de cada jogo sem criar uma conta. O desafio diário oficial, as moedas e sua sequência ficam no app.", reset: "Os desafios diários são renovados às 04:00 no horário da Geórgia (meia-noite UTC)." },
  de: { metaTitle: "Tägliche Fußball-Rätsel — jeden Tag neue Challenges | QuizBall", metaDescription: "Quizballs tägliche Fußball-Rätsel: Münzen verteilen, Wahr oder falsch, Countdown, Higher or Lower, Wer passt nicht? und Spielerkarte erraten. Übe als Gast; spiele die echte Tages-Challenge in der App.", h1: "Tägliche Fußball-Rätsel", intro: "Jeden Tag neue Fußballrätsel. Probiere hier von jedem eine Übungsrunde ohne Konto aus; das echte Tages-Set, Münzen und Serien findest du in der App.", reset: "Die Tages-Sets werden um 04:00 Uhr georgischer Zeit (Mitternacht UTC) zurückgesetzt." },
  it: { metaTitle: "Sfide giornaliere – Quiz e giochi di calcio | Quizball", metaDescription: "Prova un nuovo quiz di calcio ogni giorno. Gioca a Money Drop, Vero o falso e Higher or Lower, oppure trova gli intrusi e indovina la carta del calciatore.", h1: "Sfide giornaliere di calcio", intro: "Ogni giorno ti aspettano nuovi quiz di calcio. Prova qui un turno di allenamento per ciascuno, senza account; la vera serie giornaliera, le monete e le serie di vittorie sono nell’app.", reset: "Le serie giornaliere si aggiornano alle 04:00, ora della Georgia (mezzanotte UTC)." },
  fr: { metaTitle: "Défis de foot du jour — un nouveau défi chaque jour | QuizBall", metaDescription: "Défis du jour de Quizball : Répartis tes pièces, Vrai ou faux, Cite le plus de joueurs, Higher or Lower, Trouve l’intrus et Devine la carte. Entraîne-toi en invité, joue au défi officiel dans l’app.", h1: "Jeux quotidiens de foot", intro: "Chaque jour, une nouvelle sélection de quiz de foot. Essaie ici une manche d’entraînement de chaque jeu sans compte ; le vrai défi du jour, les pièces et ta série sont dans l’app.", reset: "Les sélections quotidiennes se renouvellent à 04 h 00, heure de Géorgie (minuit UTC)." },
  el: { metaTitle: "Καθημερινές ποδοσφαιρικές προκλήσεις — νέο σετ κάθε μέρα | QuizBall", metaDescription: "Οι καθημερινές ποδοσφαιρικές προκλήσεις του QuizBall: Μοίρασε τα νομίσματα, Σωστό ή λάθος, Ονόμασε ποδοσφαιριστές, Higher or Lower, Ποιος δεν ταιριάζει; και Βρες τον παίκτη από την κάρτα. Κάνε εξάσκηση ως επισκέπτης· παίξε το κανονικό καθημερινό κουίζ στην εφαρμογή.", h1: "Καθημερινές ποδοσφαιρικές προκλήσεις", intro: "Κάθε μέρα, νέο σετ ποδοσφαιρικών γρίφων. Δοκίμασε εδώ έναν γύρο εξάσκησης από το καθένα χωρίς λογαριασμό· το κανονικό καθημερινό σετ, τα νομίσματα και τα σερί είναι στην εφαρμογή.", reset: "Τα καθημερινά σετ ανανεώνονται στις 04:00, ώρα Γεωργίας (μεσάνυχτα UTC)." },
};

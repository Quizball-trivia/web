import type { Locale } from "@/lib/i18n/locale";

export type AboutModeId = "ranked" | "friendly" | "daily" | "auction";

interface AboutModeCopy {
  id: AboutModeId;
  title: string;
  body: string;
}

interface RankedStepCopy {
  title: string;
  body: string;
}

export interface AboutGameModesCopy {
  overviewEyebrow: string;
  overviewTitle: string;
  modesEyebrow: string;
  modesTitle: string;
  modesIntro: string;
  modes: AboutModeCopy[];
  rankedEyebrow: string;
  rankedTitle: string;
  rankedIntro: string;
  rankedSteps: RankedStepCopy[];
  rankedMeta: string;
}

export const ABOUT_GAME_MODES_COPY: Record<Locale, AboutGameModesCopy> = {
  en: {
    overviewEyebrow: "The game",
    overviewTitle: "Football knowledge that plays like a match",
    modesEyebrow: "Game modes",
    modesTitle: "Ways to play QuizBall",
    modesIntro:
      "Warm up with a daily challenge, play a friend without rank pressure, or enter a competitive 1v1 and climb the table. Each mode uses football knowledge differently.",
    modes: [
      {
        id: "ranked",
        title: "Ranked 1v1",
        body:
          "Play a live head-to-head match, win possession with correct answers, score goals and earn RP to move through the QuizBall ranks.",
      },
      {
        id: "friendly",
        title: "Friendly 1v1",
        body:
          "Create or join a private room and play a friend with custom rules. No Rank Points are at stake.",
      },
      {
        id: "daily",
        title: "Daily challenges",
        body:
          "Play a rotating set of short football games, including clues, true or false, career paths, high-low and Money Drop, then return for fresh challenges.",
      },
      {
        id: "auction",
        title: "Football auction",
        body:
          "Use a €350M budget to bid on mystery footballers and build a seven-player squad. Smart prices, profit and squad chemistry decide the winner.",
      },
    ],
    rankedEyebrow: "Competitive mode",
    rankedTitle: "How Ranked 1v1 works",
    rankedIntro:
      "Ranked turns the same football questions into a short live match against another player.",
    rankedSteps: [
      {
        title: "Block a category",
        body:
          "Three random football categories appear. Each player blocks one, and the match uses the category left on the pitch.",
      },
      {
        title: "Win possession",
        body:
          "Both players answer live questions. Correct answers move possession, build attacks and create chances to score.",
      },
      {
        title: "Score and climb",
        body:
          "Goals decide the result. After the match, Rank Points update your tier and position on the leaderboard.",
      },
    ],
    rankedMeta: "Usually 12–18 questions · Around 5 minutes · Rank Points at stake",
  },
  ka: {
    overviewEyebrow: "თამაში",
    overviewTitle: "საფეხბურთო ცოდნა, რომელიც ნამდვილ მატჩად იქცევა",
    modesEyebrow: "თამაშის რეჟიმები",
    modesTitle: "როგორ ითამაშო QuizBall",
    modesIntro:
      "დაიწყე ყოველდღიური გამოწვევით, ეთამაშე მეგობარს რეიტინგის რისკის გარეშე ან ჩაერთე რეიტინგულ 1v1-ში და დაწინაურდი ცხრილში. თითოეულ რეჟიმში საფეხბურთო ცოდნა განსხვავებულად მუშაობს.",
    modes: [
      {
        id: "ranked",
        title: "რეიტინგული 1v1",
        body:
          "ითამაშე ცოცხალი პირისპირ მატჩი, სწორი პასუხებით მოიპოვე ბურთი, გაიტანე გოლები და დააგროვე RP QuizBall-ის რეიტინგში დასაწინაურებლად.",
      },
      {
        id: "friendly",
        title: "მეგობრული 1v1",
        body:
          "შექმენი პირადი ოთახი ან შეუერთდი მეგობარს და ითამაშე მორგებული წესებით. ამ რეჟიმში სარეიტინგო ქულები არ იცვლება.",
      },
      {
        id: "daily",
        title: "ყოველდღიური გამოწვევები",
        body:
          "ითამაშე მოკლე, განახლებადი ფორმატები: მინიშნებები, სწორია თუ არა, კარიერის გზა, მეტი-ნაკლები და Money Drop — შემდეგ დაბრუნდი ახალი გამოწვევებისთვის.",
      },
      {
        id: "auction",
        title: "საფეხბურთო აუქციონი",
        body:
          "€350M ბიუჯეტით ივაჭრე უცნობ ფეხბურთელებზე და შექმენი შვიდკაციანი გუნდი. გამარჯვებულს ჭკვიანი ფასები, მოგება და გუნდის ქიმია განსაზღვრავს.",
      },
    ],
    rankedEyebrow: "შეჯიბრებითი რეჟიმი",
    rankedTitle: "როგორ მუშაობს რეიტინგული 1v1",
    rankedIntro:
      "რეიტინგულ რეჟიმში საფეხბურთო კითხვები სხვა მოთამაშესთან მოკლე, ცოცხალ მატჩად იქცევა.",
    rankedSteps: [
      {
        title: "დაბლოკე კატეგორია",
        body:
          "ჩნდება სამი შემთხვევითი საფეხბურთო კატეგორია. თითოეული მოთამაშე ბლოკავს ერთს და მატჩი დარჩენილ კატეგორიაში ტარდება.",
      },
      {
        title: "მოიპოვე ბურთი",
        body:
          "ორივე მოთამაშე ერთდროულად პასუხობს კითხვებს. სწორი პასუხები გაძლევს ბურთის ფლობას, ავითარებს შეტევას და ქმნის საგოლე შანსებს.",
      },
      {
        title: "გაიტანე და დაწინაურდი",
        body:
          "მატჩის შედეგს გოლები წყვეტს. თამაშის შემდეგ RP ცვლის შენს კატეგორიასა და ადგილს ლიდერბორდზე.",
      },
    ],
    rankedMeta: "ჩვეულებრივ 12–18 კითხვა · დაახლოებით 5 წუთი · RP თამაშშია",
  },
  es: {
    overviewEyebrow: "El juego",
    overviewTitle: "Conocimiento futbolístico que se juega como un partido",
    modesEyebrow: "Modos de juego",
    modesTitle: "Formas de jugar a QuizBall",
    modesIntro:
      "Empieza con un desafío diario, juega contra un amigo sin arriesgar tu rango o entra en un 1 contra 1 competitivo y sube en la clasificación. Cada modo usa tus conocimientos de una forma distinta.",
    modes: [
      {
        id: "ranked",
        title: "1 contra 1 clasificatorio",
        body:
          "Juega un partido en vivo, gana la posesión con respuestas correctas, marca goles y consigue RP para avanzar por los rangos de QuizBall.",
      },
      {
        id: "friendly",
        title: "1 contra 1 amistoso",
        body:
          "Crea una sala privada o únete a la de un amigo y juega con reglas personalizadas. No hay Puntos de Rango en juego.",
      },
      {
        id: "daily",
        title: "Desafíos diarios",
        body:
          "Prueba formatos cortos que van rotando: pistas, verdadero o falso, trayectorias, mayor o menor y Money Drop. Vuelve para descubrir nuevos desafíos.",
      },
      {
        id: "auction",
        title: "Subasta futbolera",
        body:
          "Usa un presupuesto de €350M para pujar por futbolistas misteriosos y crear una plantilla de siete jugadores. El precio, el beneficio y la química deciden al ganador.",
      },
    ],
    rankedEyebrow: "Modo competitivo",
    rankedTitle: "Cómo funciona el 1 contra 1 clasificatorio",
    rankedIntro:
      "El modo clasificatorio convierte las preguntas de fútbol en un partido corto y en vivo contra otro jugador.",
    rankedSteps: [
      {
        title: "Bloquea una categoría",
        body:
          "Aparecen tres categorías de fútbol al azar. Cada jugador bloquea una y el partido se disputa con la categoría restante.",
      },
      {
        title: "Gana la posesión",
        body:
          "Los dos jugadores responden preguntas en vivo. Las respuestas correctas mueven la posesión, construyen ataques y crean ocasiones de gol.",
      },
      {
        title: "Marca y sube",
        body:
          "Los goles deciden el resultado. Al terminar, los Puntos de Rango actualizan tu nivel y tu posición en la clasificación.",
      },
    ],
    rankedMeta: "Normalmente 12–18 preguntas · Unos 5 minutos · Puntos de Rango en juego",
  },
  tr: {
    overviewEyebrow: "Oyun",
    overviewTitle: "Maç gibi oynanan futbol bilgisi",
    modesEyebrow: "Oyun modları",
    modesTitle: "QuizBall'u oynama yolları",
    modesIntro:
      "Günlük bir görevle ısın, sıralama baskısı olmadan bir arkadaşınla oyna ya da rekabetçi bir 1v1 maça girip tabloda yüksel. Her mod futbol bilgisini farklı şekilde kullanır.",
    modes: [
      {
        id: "ranked",
        title: "1v1 Futbol Bilgi Yarışması",
        body:
          "Canlı bir karşılaşma oyna, doğru cevaplarla topu kazan, gol at ve QuizBall sıralamasında yükselmek için RP kazan.",
      },
      {
        id: "friendly",
        title: "Dostluk 1v1",
        body:
          "Özel bir oda kur ya da bir odaya katıl ve bir arkadaşınla özel kurallarla oyna. Sıralama Puanı riske girmez.",
      },
      {
        id: "daily",
        title: "Günlük görevler",
        body:
          "İpuçları, doğru mu yanlış mı, kariyer yolları, yüksek-düşük ve Money Drop gibi kısa futbol oyunlarından oluşan dönüşümlü bir set oyna, sonra yeni görevler için geri dön.",
      },
      {
        id: "auction",
        title: "Futbol açık artırması",
        body:
          "350M€ bütçeyle gizemli futbolculara teklif ver ve yedi oyunculuk bir kadro kur. Akıllı fiyatlar, kâr ve kadro uyumu kazananı belirler.",
      },
    ],
    rankedEyebrow: "Rekabetçi mod",
    rankedTitle: "1v1 Futbol Bilgi Yarışması nasıl işler",
    rankedIntro:
      "Dereceli mod, aynı futbol sorularını başka bir oyuncuya karşı kısa bir canlı maça dönüştürür.",
    rankedSteps: [
      {
        title: "Bir kategori engelle",
        body:
          "Rastgele üç futbol kategorisi çıkar. Her oyuncu birini engeller ve maç sahada kalan kategoriyle oynanır.",
      },
      {
        title: "Topu kazan",
        body:
          "İki oyuncu da canlı soruları yanıtlar. Doğru cevaplar topu ilerletir, atak kurar ve gol fırsatı yaratır.",
      },
      {
        title: "Gol at ve yüksel",
        body:
          "Sonucu goller belirler. Maçtan sonra Sıralama Puanı kademeni ve liderlik tablosundaki yerini günceller.",
      },
    ],
    rankedMeta: "Genellikle 12–18 soru · Yaklaşık 5 dakika · Sıralama Puanı riskte",
  },
  ru: {
    overviewEyebrow: "Игра",
    overviewTitle: "Футбольная эрудиция в формате настоящего матча",
    modesEyebrow: "Режимы игры",
    modesTitle: "Как играть в QuizBall",
    modesIntro:
      "Разомнись в ежедневном испытании, сыграй с другом без давления рейтинга или выйди на соревновательный матч 1 на 1 и поднимайся в таблице. В каждом режиме футбольные знания пригодятся по-своему.",
    modes: [
      {
        id: "ranked",
        title: "Рейтинговый матч 1 на 1",
        body:
          "Сыграй матч в реальном времени, завоёвывай мяч правильными ответами, забивай голы и получай RP, чтобы подниматься в рейтинге QuizBall.",
      },
      {
        id: "friendly",
        title: "Дружеский матч 1 на 1",
        body:
          "Создай закрытую комнату или присоединись к ней и сыграй с другом по своим правилам. Очки рейтинга не затрагиваются.",
      },
      {
        id: "daily",
        title: "Ежедневные испытания",
        body:
          "Играй в короткие футбольные игры, которые меняются каждый день: подсказки, правда или ложь, карьерный путь, выше или ниже и Money Drop. Возвращайся за новыми испытаниями.",
      },
      {
        id: "auction",
        title: "Футбольный аукцион",
        body:
          "Используй бюджет в €350M, чтобы побороться за неизвестных футболистов и собрать состав из семи игроков. Победителя определят выгодные цены, прибыль и сыгранность состава.",
      },
    ],
    rankedEyebrow: "Соревновательный режим",
    rankedTitle: "Как устроен рейтинговый матч 1 на 1",
    rankedIntro:
      "В рейтинговом режиме те же футбольные вопросы становятся коротким матчем в реальном времени против другого игрока.",
    rankedSteps: [
      {
        title: "Заблокируй категорию",
        body:
          "Появятся три случайные футбольные категории. Каждый игрок блокирует одну, и матч проходит по оставшейся категории.",
      },
      {
        title: "Завладей мячом",
        body:
          "Оба игрока отвечают на вопросы в реальном времени. Правильные ответы помогают продвигать мяч, строить атаки и создавать моменты для гола.",
      },
      {
        title: "Забивай и поднимайся",
        body:
          "Исход матча решают голы. После игры очки рейтинга обновят твой дивизион и место в таблице.",
      },
    ],
    rankedMeta: "Обычно 12–18 вопросов · Около 5 минут · На кону очки рейтинга",
  },
  pt: {
    overviewEyebrow: "O jogo",
    overviewTitle: "Conhecimento de futebol com clima de partida",
    modesEyebrow: "Modos de jogo",
    modesTitle: "Como jogar QuizBall",
    modesIntro:
      "Aqueça com um desafio diário, jogue com um amigo sem se preocupar com o ranking ou entre em um 1v1 competitivo e suba na classificação. Cada modo usa seu conhecimento de futebol de um jeito diferente.",
    modes: [
      {
        id: "ranked",
        title: "Quem sabe mais de futebol? Quiz 1v1 online",
        body:
          "Jogue uma partida ao vivo contra outro jogador, conquiste a posse de bola com respostas certas, marque gols e ganhe RP para avançar pelos níveis do QuizBall.",
      },
      {
        id: "friendly",
        title: "Quiz de futebol com amigos",
        body:
          "Crie ou entre em uma sala privada e jogue com um amigo usando regras personalizadas. Seus Pontos de Ranking não estão em jogo.",
      },
      {
        id: "daily",
        title: "Jogos diários de futebol",
        body:
          "Jogue uma seleção rotativa de jogos rápidos de futebol, como Adivinhe o jogador pelas dicas, Verdadeiro ou falso do futebol, Adivinhe o jogador pela carreira, Higher or Lower do futebol: quem vale mais? e Moedas nas respostas. Volte para novos desafios.",
      },
      {
        id: "auction",
        title: "Leilão de jogadores",
        body:
          "Use um orçamento de €350M para dar lances por jogadores misteriosos e montar um time com sete jogadores. Preços inteligentes, lucro e entrosamento do time definem quem vence.",
      },
    ],
    rankedEyebrow: "Modo competitivo",
    rankedTitle: "Como funciona o 1v1 ranqueado",
    rankedIntro:
      "No modo ranqueado, as mesmas perguntas de futebol viram uma partida curta ao vivo contra outro jogador.",
    rankedSteps: [
      {
        title: "Bloqueie uma categoria",
        body:
          "Três categorias aleatórias de futebol aparecem. Cada jogador bloqueia uma, e a partida usa a categoria que sobrar.",
      },
      {
        title: "Conquiste a posse de bola",
        body:
          "Os dois jogadores respondem a perguntas ao vivo. Respostas certas mudam a posse de bola, constroem ataques e criam chances de gol.",
      },
      {
        title: "Marque gols e suba no ranking",
        body:
          "Os gols definem o resultado. Depois da partida, seus Pontos de Ranking atualizam seu nível e sua posição no ranking.",
      },
    ],
    rankedMeta: "Geralmente 12–18 perguntas · Cerca de 5 minutos · Pontos de Ranking em jogo",
  },
  de: {
    overviewEyebrow: "Das Spiel",
    overviewTitle: "Fußballwissen im Matchformat",
    modesEyebrow: "Spielmodi",
    modesTitle: "So spielst du QuizBall",
    modesIntro:
      "Wärme dich mit einer Tages-Challenge auf, spiele mit einem Freund ohne Rangdruck oder starte ein kompetitives 1v1 und klettere in der Rangliste nach oben. Jeder Modus nutzt dein Fußballwissen anders.",
    modes: [
      {
        id: "ranked",
        title: "Ranked 1v1",
        body:
          "Spiele ein Live-Duell, erobere mit richtigen Antworten den Ball, schieße Tore und sammle RP, um in den QuizBall-Rängen aufzusteigen.",
      },
      {
        id: "friendly",
        title: "Freundschaftliches 1v1",
        body:
          "Erstelle einen privaten Raum oder tritt einem bei und spiele mit einem Freund nach eigenen Regeln. Dabei zählen keine Rangpunkte.",
      },
      {
        id: "daily",
        title: "Tages-Challenges",
        body:
          "Spiele eine wechselnde Auswahl kurzer Fußballspiele: Fußballer erraten, Wahr oder falsch, Karrierestationen, Higher or Lower und Münzen verteilen. Komm für neue Challenges zurück.",
      },
      {
        id: "auction",
        title: "Fußball-Auktion",
        body:
          "Nutze ein Budget von €350M, um auf unbekannte Fußballspieler zu bieten und einen Kader aus sieben Spielern zusammenzustellen. Preise, Überschuss und Teamchemie entscheiden über den Sieg.",
      },
    ],
    rankedEyebrow: "Wettkampfmodus",
    rankedTitle: "So funktioniert Ranked 1v1",
    rankedIntro:
      "In Ranked werden dieselben Fußballfragen zu einem kurzen Live-Match gegen einen anderen Spieler.",
    rankedSteps: [
      {
        title: "Sperre eine Kategorie",
        body:
          "Drei zufällige Fußballkategorien erscheinen. Jeder Spieler sperrt eine; das Match wird mit der verbleibenden Kategorie gespielt.",
      },
      {
        title: "Erobere den Ball",
        body:
          "Beide Spieler beantworten Live-Fragen. Richtige Antworten bringen den Ball nach vorn, leiten Angriffe ein und schaffen Torchancen.",
      },
      {
        title: "Tore schießen und aufsteigen",
        body:
          "Die Tore entscheiden das Ergebnis. Nach dem Match aktualisieren Rangpunkte deine Stufe und deinen Platz in der Rangliste.",
      },
    ],
    rankedMeta: "Meist 12–18 Fragen · etwa 5 Minuten · Rangpunkte zählen",
  },
  id: {
    overviewEyebrow: "Tentang game",
    overviewTitle: "Pengetahuan sepak bola yang terasa seperti pertandingan",
    modesEyebrow: "Mode permainan",
    modesTitle: "Cara bermain QuizBall",
    modesIntro:
      "Asah kemampuan lewat tantangan harian, tantang teman tanpa tekanan peringkat, atau ikuti duel kompetitif 1v1 dan naikkan peringkat. Tiap mode menguji pengetahuan sepak bola dengan cara berbeda.",
    modes: [
      {
        id: "ranked",
        title: "Duel 1v1 Berperingkat",
        body:
          "Mainkan duel langsung, rebut penguasaan bola dengan jawaban benar, cetak gol, dan raih RP untuk naik peringkat di QuizBall.",
      },
      {
        id: "friendly",
        title: "Duel 1v1 Persahabatan",
        body:
          "Buat atau gabung ke ruang privat dan mainkan pertandingan dengan teman memakai aturan khusus. Tidak ada Poin Peringkat yang dipertaruhkan.",
      },
      {
        id: "daily",
        title: "Tantangan harian",
        body:
          "Mainkan rangkaian kuis sepak bola singkat yang berganti-ganti, termasuk Tebak Pemain, Benar atau Salah, Jejak Karier, Lebih Tinggi atau Lebih Rendah, dan Money Drop. Kembali lagi untuk tantangan baru.",
      },
      {
        id: "auction",
        title: "Lelang Pemain",
        body:
          "Ikuti lelang pemain bola online. Atur anggaran, ajukan tawaran, dan susun tim impianmu. Kamu bisa mencoba mode latihan gratis tanpa akun.",
      },
    ],
    rankedEyebrow: "Mode kompetitif",
    rankedTitle: "Cara Kerja Duel 1v1 Berperingkat",
    rankedIntro:
      "Di Mode Peringkat, kamu menjawab pertanyaan sepak bola dalam laga singkat melawan pemain lain secara langsung.",
    rankedSteps: [
      {
        title: "Blokir kategori",
        body:
          "Tiga kategori sepak bola acak akan muncul. Setiap pemain mencoret satu kategori, lalu laga berlangsung dengan kategori yang tersisa.",
      },
      {
        title: "Rebut penguasaan bola",
        body:
          "Kedua pemain menjawab pertanyaan secara langsung. Jawaban benar mengubah penguasaan bola, membangun serangan, dan membuka peluang untuk mencetak gol.",
      },
      {
        title: "Cetak gol dan naik peringkat",
        body:
          "Gol menentukan hasil. Setelah laga, Poin Peringkat memperbarui tingkat dan posisi kamu di papan peringkat.",
      },
    ],
    rankedMeta: "Biasanya 12–18 pertanyaan · Sekitar 5 menit · Poin Peringkat dipertaruhkan",
  },
  ar: {
    overviewEyebrow: "اللعبة",
    overviewTitle: "معرفة كرة القدم بأسلوب يحاكي المباراة",
    modesEyebrow: "أنماط اللعب",
    modesTitle: "طرق لعب QuizBall",
    modesIntro:
      "استعد مع التحدي اليومي، أو العب مع صديق دون ضغط الترتيب، أو خض منافسة 1v1 وارتقِ في الترتيب. يوظف كل نمط معرفة كرة القدم بطريقة مختلفة.",
    modes: [
      {
        id: "ranked",
        title: "مباراة 1v1 ضمن التصنيف",
        body:
          "خض مباراة مباشرة وجهًا لوجه، واستحوذ على الكرة بالإجابات الصحيحة، وسجّل الأهداف واكسب نقاط الترتيب (RP) للتقدم عبر رتب QuizBall.",
      },
      {
        id: "friendly",
        title: "مباراة 1v1 ودية",
        body:
          "أنشئ غرفة خاصة أو انضم إليها والعب مع صديق وفق قواعد مخصصة. لا توجد نقاط ترتيب على المحك.",
      },
      {
        id: "daily",
        title: "التحديات اليومية",
        body:
          "العب مجموعة متجددة من ألعاب كرة القدم القصيرة، تشمل التلميحات والصح أو الخطأ ومسارات المسيرة والاختيار بين الأعلى والأدنى وتحدي المليون، ثم عُد لخوض تحديات جديدة.",
      },
      {
        id: "auction",
        title: "مزاد اللاعبين",
        body:
          "زايد على لاعبين مجهولي الهوية بميزانية €350M. استدلّ على كل لاعب من 5 إحصائيات وكوّن فريقًا من 7 لاعبين. الانسجام يضاعف أرباحك.",
      },
    ],
    rankedEyebrow: "النمط التنافسي",
    rankedTitle: "كيف تعمل مباريات 1 ضد 1 المصنفة",
    rankedIntro:
      "يحوّل النمط المصنف أسئلة كرة القدم نفسها إلى مباراة مباشرة قصيرة ضد لاعب آخر.",
    rankedSteps: [
      {
        title: "احظر فئة",
        body:
          "تظهر ثلاث فئات عشوائية. يحظر كل لاعب فئة واحدة، وتُقام المباراة ضمن الفئة المتبقية.",
      },
      {
        title: "استحوذ على الكرة",
        body:
          "يجيب اللاعبان عن أسئلة مباشرة. تنقل الإجابات الصحيحة الاستحواذ، وتبني الهجمات، وتتيح فرصًا للتسجيل.",
      },
      {
        title: "سجّل وارتقِ",
        body:
          "تحسم الأهداف النتيجة. وبعد المباراة، تحدّث نقاط الترتيب درجتك ومركزك في لوحة الصدارة.",
      },
    ],
    rankedMeta: "عادةً من 12 إلى 18 سؤالًا · نحو 5 دقائق · نقاط الترتيب على المحك",
  },
  it: {
    overviewEyebrow: "Il gioco",
    overviewTitle: "La conoscenza del calcio si gioca come una partita",
    modesEyebrow: "Modalità di gioco",
    modesTitle: "Come giocare a Quizball",
    modesIntro:
      "Riscaldati con una sfida giornaliera, gioca con un amico senza pressioni in classifica oppure affronta una sfida competitiva 1 contro 1 e scala la classifica. Ogni modalità mette alla prova la tua conoscenza del calcio in modo diverso.",
    modes: [
      {
        id: "ranked",
        title: "Sfida classificata 1 contro 1",
        body:
          "Gioca una partita in diretta uno contro uno, conquista il possesso con le risposte corrette, segna gol e guadagna RP per avanzare nelle categorie di Quizball.",
      },
      {
        id: "friendly",
        title: "Sfida amichevole 1 contro 1",
        body:
          "Crea o raggiungi una stanza privata e gioca con un amico usando regole personalizzate. Non sono in palio punti classifica.",
      },
      {
        id: "daily",
        title: "Sfide giornaliere",
        body:
          "Gioca a una selezione a rotazione di brevi giochi di calcio: indizi, vero o falso, percorsi di carriera, più o meno e Money Drop. Torna per affrontare nuove sfide.",
      },
      {
        id: "auction",
        title: "Asta di calcio",
        body:
          "Usa un budget di 350 milioni di euro per fare offerte sui calciatori misteriosi e formare una rosa di sette giocatori. Prezzi intelligenti, profitto e affiatamento della squadra decidono il vincitore.",
      },
    ],
    rankedEyebrow: "Modalità competitiva",
    rankedTitle: "Come funziona la sfida classificata 1 contro 1",
    rankedIntro:
      "Nella modalità classificata, le stesse domande di calcio diventano una breve partita in diretta contro un altro giocatore.",
    rankedSteps: [
      {
        title: "Blocca una categoria",
        body:
          "Compaiono tre categorie di calcio casuali. Ogni giocatore ne blocca una e la partita si gioca con la categoria rimasta in campo.",
      },
      {
        title: "Conquista il possesso",
        body:
          "Entrambi i giocatori rispondono alle domande in diretta. Le risposte corrette fanno avanzare il possesso, costruiscono le azioni e creano occasioni da gol.",
      },
      {
        title: "Segna e scala la classifica",
        body:
          "Il risultato dipende dai gol. Dopo la partita, i punti classifica aggiornano la tua categoria e la tua posizione in classifica.",
      },
    ],
    rankedMeta: "Di solito 12–18 domande · Circa 5 minuti · Punti classifica in palio",
  },
  fr: {
    overviewEyebrow: "Le jeu",
    overviewTitle: "La culture foot, comme dans un match",
    modesEyebrow: "Modes de jeu",
    modesTitle: "Comment jouer à QuizBall",
    modesIntro:
      "Échauffe-toi avec le défi du jour, joue avec un ami sans pression sur ton rang ou lance un duel classé en 1 contre 1 pour grimper au classement. Chaque mode fait appel à ta culture foot d’une façon différente.",
    modes: [
      {
        id: "ranked",
        title: "Duel classé en 1 contre 1",
        body:
          "Joue un duel en direct, prends la possession grâce à tes bonnes réponses, marque des buts et obtiens des RP pour gravir les rangs de QuizBall.",
      },
      {
        id: "friendly",
        title: "Entre amis en 1 contre 1",
        body:
          "Crée un salon privé ou rejoins celui d’un ami pour jouer avec tes propres règles. Aucun point de rang n’est en jeu.",
      },
      {
        id: "daily",
        title: "Défis du jour",
        body:
          "Joue à une sélection de jeux de foot courts qui changent régulièrement : Qui suis-je ?, Vrai ou faux, Parcours du joueur, Higher or Lower et Répartis tes pièces. Reviens pour de nouveaux défis.",
      },
      {
        id: "auction",
        title: "Enchères foot",
        body:
          "Utilise un budget de €350M pour choisir des footballeurs mystères et composer un effectif de sept joueurs. Tes prix, le bénéfice et la cohésion de l’effectif déterminent le vainqueur.",
      },
    ],
    rankedEyebrow: "Mode compétitif",
    rankedTitle: "Comment fonctionne le duel classé en 1 contre 1",
    rankedIntro:
      "Le duel classé transforme les mêmes questions de foot en un match court en direct contre un autre joueur.",
    rankedSteps: [
      {
        title: "Bloque une catégorie",
        body:
          "Trois catégories de foot sont tirées au sort. Chaque joueur en bloque une, puis le match se joue dans la catégorie restante.",
      },
      {
        title: "Prends la possession",
        body:
          "Les deux joueurs répondent à des questions en direct. Les bonnes réponses font avancer le ballon, lancent des attaques et créent des occasions de but.",
      },
      {
        title: "Marque des buts et grimpe au classement",
        body:
          "Les buts déterminent le résultat. Après le match, tes RP actualisent ton niveau et ta place au classement.",
      },
    ],
    rankedMeta: "En général 12–18 questions · environ 5 minutes · RP en jeu",
  },
  el: {
    overviewEyebrow: "Το παιχνίδι",
    overviewTitle: "Ποδοσφαιρικές γνώσεις σε μορφή αγώνα",
    modesEyebrow: "Τρόποι παιχνιδιού",
    modesTitle: "Πώς να παίξεις QuizBall",
    modesIntro:
      "Ζέστανε με μια καθημερινή πρόκληση, παίξε με φίλο χωρίς πίεση για τη θέση σου ή μπες σε ανταγωνιστικό 1v1 και ανέβα στην κατάταξη. Κάθε τρόπος παιχνιδιού αξιοποιεί διαφορετικά τις ποδοσφαιρικές σου γνώσεις.",
    modes: [
      {
        id: "ranked",
        title: "Αγώνας κατάταξης 1v1",
        body:
          "Παίξε έναν ζωντανό αγώνα ένας εναντίον ενός, κέρδισε την κατοχή με σωστές απαντήσεις, βάλε γκολ και κέρδισε RP για να ανέβεις στις βαθμίδες του QuizBall.",
      },
      {
        id: "friendly",
        title: "Με φίλους 1v1",
        body:
          "Δημιούργησε ένα ιδιωτικό δωμάτιο ή μπες σε ένα και παίξε με φίλο με δικούς σου κανόνες. Δεν επηρεάζονται οι RP κατάταξης.",
      },
      {
        id: "daily",
        title: "Καθημερινές προκλήσεις",
        body:
          "Παίξε μια εναλλασσόμενη σειρά από σύντομα ποδοσφαιρικά παιχνίδια: Ποιος είμαι;, Σωστό ή λάθος, Βρες τον παίκτη από την καριέρα, Higher or Lower και Μοίρασε τα νομίσματα. Επέστρεψε για νέες προκλήσεις.",
      },
      {
        id: "auction",
        title: "Δημοπρασία ποδοσφαιριστών",
        body:
          "Χρησιμοποίησε προϋπολογισμό 350 εκατ. € για να αποκτήσεις μυστηριώδεις ποδοσφαιριστές και να φτιάξεις ομάδα επτά παικτών. Η σωστή τιμολόγηση, η υπεραξία και η χημεία της ομάδας κρίνουν τον νικητή.",
      },
    ],
    rankedEyebrow: "Ανταγωνιστικός τρόπος παιχνιδιού",
    rankedTitle: "Πώς λειτουργεί ο αγώνας κατάταξης 1v1",
    rankedIntro:
      "Ο αγώνας κατάταξης μετατρέπει τις ίδιες ποδοσφαιρικές ερωτήσεις σε σύντομο ζωντανό ματς απέναντι σε άλλον παίκτη.",
    rankedSteps: [
      {
        title: "Απέκλεισε μια κατηγορία",
        body:
          "Εμφανίζονται τρεις τυχαίες ποδοσφαιρικές κατηγορίες. Κάθε παίκτης αποκλείει μία και ο αγώνας παίζεται στην κατηγορία που απομένει.",
      },
      {
        title: "Απόκτησε την κατοχή",
        body:
          "Και οι δύο παίκτες απαντούν ζωντανά στις ερωτήσεις. Οι σωστές απαντήσεις αλλάζουν την κατοχή, χτίζουν επιθέσεις και δημιουργούν ευκαιρίες για γκολ.",
      },
      {
        title: "Σκόραρε και ανέβα",
        body:
          "Τα γκολ κρίνουν το αποτέλεσμα. Μετά τον αγώνα, οι RP ενημερώνουν την κατηγορία σου και τη θέση σου στην κατάταξη.",
      },
    ],
    rankedMeta: "Συνήθως 12–18 ερωτήσεις · Περίπου 5 λεπτά · Μετράνε οι RP",
  },
};

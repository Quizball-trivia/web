import type { Locale } from "@/lib/i18n/locale";

interface MethodologySection {
  title: string;
  body: string;
}

export interface EditorialMethodologyCopy {
  metaTitle: string;
  metaDescription: string;
  backLabel: string;
  eyebrow: string;
  title: string;
  intro: string;
  updated: string;
  sections: MethodologySection[];
  correctionHeading: string;
  correctionBody: string;
  correctionLink: string;
  exploreHeading: string;
  exploreBody: string;
  hubLink: string;
  careerPathLink: string;
  clubBadgesLink: string;
}

export interface AboutCredibilityCopy {
  eyebrow: string;
  title: string;
  body: string;
  methodologyLink: string;
  reportLink: string;
  pressLink: string;
  exploreHeading: string;
  exploreBody: string;
  hubLink: string;
  careerPathLink: string;
  clubBadgesLink: string;
}

const methodologyCopy: Record<Locale, EditorialMethodologyCopy> = {
  en: {
    metaTitle: "QuizBall Editorial Methodology — How Questions Are Checked",
    metaDescription:
      "See how QuizBall researches, reviews, updates and corrects football trivia questions for its free quizzes and multiplayer game.",
    backLabel: "About QuizBall",
    eyebrow: "Editorial standards",
    title: "How QuizBall checks football quiz questions",
    intro:
      "Good football trivia should test knowledge, not vague wording. This is the process we use to make questions clear, current and fair.",
    updated: "Last updated: 30 August 2026",
    sections: [
      {
        title: "1. Start with a verifiable football fact",
        body:
          "Each question begins with an identifiable fact about a player, club, competition, match or record. Where possible, we prefer official competition and club sources, established statistical databases and reputable reporting over unsourced lists.",
      },
      {
        title: "2. Check the answer and the alternatives",
        body:
          "We review the correct answer, the wording and every alternative together. A distractor should be plausible enough to make the question interesting, but it must not create a second defensible answer.",
      },
      {
        title: "3. Add a date or season when facts can change",
        body:
          "Transfers, records, rankings and current squads change. Questions about moving facts should include the relevant season, competition or date so the answer remains unambiguous.",
      },
      {
        title: "4. Set difficulty without using tricks",
        body:
          "Difficulty should come from the football knowledge required, not confusing grammar or hidden assumptions. We mix accessible questions with deeper facts and review performance data when enough players have answered.",
      },
      {
        title: "5. Keep public quizzes separate from ranked availability",
        body:
          "Publishing a quiz for search visitors does not automatically publish those questions into ranked matches. Public quiz pages and the competitive question pool have separate availability controls.",
      },
      {
        title: "6. Correct material errors and record real updates",
        body:
          "When we find a material error, we correct or remove the affected question. Page update signals, including sitemap dates, should change only after a meaningful content update—not automatically on every request.",
      },
    ],
    correctionHeading: "Found a question that needs another look?",
    correctionBody:
      "Send the quiz name, question and the source you believe supports a correction. We will review the underlying fact and wording.",
    correctionLink: "Email nika@quizball.io",
    exploreHeading: "See the method in action",
    exploreBody:
      "Start with two of QuizBall’s most useful football knowledge formats, or browse every free quiz.",
    hubLink: "Browse all football quizzes",
    careerPathLink: "Football Career Path Quiz",
    clubBadgesLink: "Football Club Badges Quiz",
  },
  ka: {
    metaTitle: "QuizBall-ის სარედაქციო მეთოდოლოგია — კითხვების გადამოწმება",
    metaDescription:
      "გაიგეთ, როგორ იკვლევს, ამოწმებს, აახლებს და ასწორებს QuizBall საფეხბურთო ქვიზის კითხვებს.",
    backLabel: "QuizBall-ის შესახებ",
    eyebrow: "სარედაქციო სტანდარტები",
    title: "როგორ ამოწმებს QuizBall საფეხბურთო ქვიზის კითხვებს",
    intro:
      "კარგი საფეხბურთო ქვიზი ცოდნას უნდა ამოწმებდეს და არა ბუნდოვან ფორმულირებას. ამ პროცესით კითხვებს მკაფიოს, აქტუალურსა და სამართლიანს ვხდით.",
    updated: "ბოლო განახლება: 30 აგვისტო, 2026",
    sections: [
      {
        title: "1. ვიწყებთ გადამოწმებადი საფეხბურთო ფაქტით",
        body:
          "თითოეული კითხვა ეფუძნება მოთამაშის, კლუბის, ტურნირის, მატჩის ან რეკორდის იდენტიფიცირებად ფაქტს. შეძლებისდაგვარად, უპირატესობას ვანიჭებთ ოფიციალურ წყაროებს, სანდო სტატისტიკურ ბაზებსა და ავტორიტეტულ მედიას.",
      },
      {
        title: "2. ვამოწმებთ პასუხსა და ყველა ვარიანტს",
        body:
          "სწორ პასუხს, კითხვის ფორმულირებასა და ყველა ვარიანტს ერთად ვამოწმებთ. არასწორი ვარიანტი საინტერესო უნდა იყოს, მაგრამ მეორე დასაბუთებულ პასუხს არ უნდა ქმნიდეს.",
      },
      {
        title: "3. ცვალებად ფაქტებს ვურთავთ თარიღს ან სეზონს",
        body:
          "ტრანსფერები, რეკორდები, რეიტინგები და შემადგენლობები იცვლება. ასეთ კითხვებში ვუთითებთ შესაბამის სეზონს, ტურნირს ან თარიღს, რათა პასუხი ერთმნიშვნელოვანი დარჩეს.",
      },
      {
        title: "4. სირთულე ცოდნაზეა დაფუძნებული და არა ხრიკებზე",
        body:
          "კითხვის სირთულე საჭირო საფეხბურთო ცოდნიდან უნდა მოდიოდეს და არა გაუგებარი გრამატიკიდან ან ფარული დაშვებებიდან. საკმარისი პასუხების დაგროვების შემდეგ მოთამაშეთა შედეგებსაც ვაანალიზებთ.",
      },
      {
        title: "5. საჯარო ქვიზები რეიტინგული თამაშისგან განცალკევებულია",
        body:
          "საძიებო ვიზიტორებისთვის ქვიზის გამოქვეყნება კითხვებს ავტომატურად არ ამატებს რეიტინგულ მატჩებში. საჯარო გვერდებსა და შეჯიბრებით კითხვების ბანკს ცალკე ხელმისაწვდომობის კონტროლი აქვს.",
      },
      {
        title: "6. მნიშვნელოვან შეცდომებს ვასწორებთ და რეალურ განახლებებს ვაფიქსირებთ",
        body:
          "მნიშვნელოვანი შეცდომის აღმოჩენისას კითხვას ვასწორებთ ან ვშლით. გვერდის განახლების სიგნალი, მათ შორის sitemap-ის თარიღი, მხოლოდ შინაარსობრივი ცვლილების შემდეგ იცვლება.",
      },
    ],
    correctionHeading: "იპოვეთ კითხვა, რომელიც ხელახლა უნდა გადავამოწმოთ?",
    correctionBody:
      "გამოგვიგზავნეთ ქვიზის სახელი, კითხვა და წყარო, რომელიც შესწორებას ადასტურებს. ჩვენ ფაქტსა და ფორმულირებას გადავამოწმებთ.",
    correctionLink: "მისწერეთ nika@quizball.io-ს",
    exploreHeading: "ნახეთ მეთოდი პრაქტიკაში",
    exploreBody:
      "დაიწყეთ QuizBall-ის ორი გამორჩეული ფორმატით ან დაათვალიერეთ ყველა უფასო ქვიზი.",
    hubLink: "ყველა საფეხბურთო ქვიზი",
    careerPathLink: "ფეხბურთელის კარიერის ქვიზი",
    clubBadgesLink: "საფეხბურთო კლუბების ემბლემების ქვიზი",
  },
  es: {
    metaTitle: "Metodología editorial de QuizBall — Cómo revisamos las preguntas",
    metaDescription:
      "Descubre cómo QuizBall investiga, revisa, actualiza y corrige las preguntas de trivia de fútbol.",
    backLabel: "Acerca de QuizBall",
    eyebrow: "Estándares editoriales",
    title: "Cómo revisa QuizBall las preguntas de fútbol",
    intro:
      "Una buena trivia de fútbol debe poner a prueba tus conocimientos, no una redacción ambigua. Este es el proceso que usamos para crear preguntas claras, actuales y justas.",
    updated: "Última actualización: 30 de agosto de 2026",
    sections: [
      {
        title: "1. Empezamos con un dato de fútbol verificable",
        body:
          "Cada pregunta parte de un dato identificable sobre un jugador, club, competición, partido o récord. Siempre que es posible, preferimos fuentes oficiales, bases estadísticas reconocidas y medios fiables frente a listas sin referencias.",
      },
      {
        title: "2. Revisamos la respuesta y todas las alternativas",
        body:
          "Comprobamos juntos la respuesta correcta, la redacción y cada opción. Una alternativa debe ser plausible para que la pregunta resulte interesante, pero no puede crear una segunda respuesta defendible.",
      },
      {
        title: "3. Añadimos fecha o temporada cuando el dato puede cambiar",
        body:
          "Los fichajes, récords, clasificaciones y plantillas cambian. Estas preguntas deben incluir la temporada, competición o fecha relevante para que la respuesta siga siendo inequívoca.",
      },
      {
        title: "4. La dificultad viene del conocimiento, no de trucos",
        body:
          "La dificultad debe depender del conocimiento futbolístico necesario, no de una gramática confusa ni de supuestos ocultos. Cuando hay suficientes respuestas, también revisamos el rendimiento de los jugadores.",
      },
      {
        title: "5. Los quizzes públicos están separados del modo clasificatorio",
        body:
          "Publicar un quiz para visitantes de buscadores no publica automáticamente sus preguntas en partidas clasificatorias. Las páginas públicas y el banco competitivo tienen controles de disponibilidad separados.",
      },
      {
        title: "6. Corregimos errores materiales y registramos cambios reales",
        body:
          "Si encontramos un error material, corregimos o retiramos la pregunta. Las señales de actualización, incluidas las fechas del sitemap, solo deben cambiar tras una modificación relevante del contenido.",
      },
    ],
    correctionHeading: "¿Has encontrado una pregunta que deberíamos revisar?",
    correctionBody:
      "Envíanos el nombre del quiz, la pregunta y la fuente que respalda la corrección. Revisaremos el dato y la redacción.",
    correctionLink: "Escribir a nika@quizball.io",
    exploreHeading: "Mira el método en acción",
    exploreBody:
      "Empieza con dos de los formatos más útiles de QuizBall o explora todos los quizzes gratuitos.",
    hubLink: "Ver todos los quizzes de fútbol",
    careerPathLink: "Quiz de Trayectoria del Jugador",
    clubBadgesLink: "Quiz de Escudos de Fútbol",
  },
  tr: {
    metaTitle: "QuizBall Editoryal Metodolojisi — Sorular Nasıl Kontrol Edilir",
    metaDescription:
      "QuizBall'un ücretsiz quizleri ve çok oyunculu oyunu için futbol bilgi sorularını nasıl araştırdığını, incelediğini, güncellediğini ve düzelttiğini gör.",
    backLabel: "QuizBall Hakkında",
    eyebrow: "Editoryal standartlar",
    title: "QuizBall futbol quiz sorularını nasıl kontrol eder",
    intro:
      "İyi bir futbol bilgi yarışması belirsiz ifadeleri değil bilgiyi sınamalı. Soruları açık, güncel ve adil yapmak için kullandığımız süreç bu.",
    updated: "Son güncelleme: 30 Ağustos 2026",
    sections: [
      {
        title: "1. Doğrulanabilir bir futbol gerçeğiyle başla",
        body:
          "Her soru bir oyuncu, kulüp, turnuva, maç veya rekor hakkında tanımlanabilir bir gerçekle başlar. Mümkün olduğunda kaynaksız listeler yerine resmi turnuva ve kulüp kaynaklarını, yerleşik istatistik veri tabanlarını ve güvenilir haberciliği tercih ederiz.",
      },
      {
        title: "2. Cevabı ve alternatifleri kontrol et",
        body:
          "Doğru cevabı, ifadeyi ve her alternatifi birlikte inceleriz. Bir çeldirici soruyu ilginç kılacak kadar makul olmalı, ancak savunulabilir ikinci bir cevap yaratmamalıdır.",
      },
      {
        title: "3. Gerçekler değişebiliyorsa tarih veya sezon ekle",
        body:
          "Transferler, rekorlar, sıralamalar ve güncel kadrolar değişir. Değişken gerçeklerle ilgili sorular, cevabın belirsizliğe düşmemesi için ilgili sezonu, turnuvayı veya tarihi içermelidir.",
      },
      {
        title: "4. Zorluğu hile kullanmadan belirle",
        body:
          "Zorluk kafa karıştırıcı dil bilgisinden veya gizli varsayımlardan değil, gereken futbol bilgisinden gelmelidir. Erişilebilir soruları daha derin gerçeklerle harmanlarız ve yeterince oyuncu cevapladığında performans verilerini inceleriz.",
      },
      {
        title: "5. Herkese açık quizleri dereceli havuzdan ayrı tut",
        body:
          "Arama ziyaretçileri için bir quiz yayınlamak, o soruları otomatik olarak dereceli maçlara eklemez. Herkese açık quiz sayfaları ile rekabetçi soru havuzunun ayrı kullanılabilirlik kontrolleri vardır.",
      },
      {
        title: "6. Önemli hataları düzelt ve gerçek güncellemeleri kaydet",
        body:
          "Önemli bir hata bulduğumuzda ilgili soruyu düzeltir veya kaldırırız. Site haritası tarihleri dahil sayfa güncelleme sinyalleri her istekte otomatik olarak değil, yalnızca anlamlı bir içerik güncellemesinden sonra değişmelidir.",
      },
    ],
    correctionHeading: "Yeniden bakılması gereken bir soru mu buldun?",
    correctionBody:
      "Quiz adını, soruyu ve düzeltmeyi desteklediğini düşündüğün kaynağı gönder. Temel gerçeği ve ifadeyi inceleyeceğiz.",
    correctionLink: "nika@quizball.io adresine yaz",
    exploreHeading: "Yöntemi iş başında gör",
    exploreBody:
      "QuizBall'un en faydalı iki futbol bilgisi formatıyla başla ya da tüm ücretsiz quizlere göz at.",
    hubLink: "Tüm futbol quizlerine göz at",
    careerPathLink: "Futbol Kariyer Yolu Quizi",
    clubBadgesLink: "Futbol Kulüp Armaları Quizi",
  },
  ru: {
    metaTitle: "Редакционная методика QuizBall — как проверяются вопросы",
    metaDescription:
      "Узнай, как QuizBall изучает, проверяет, обновляет и исправляет футбольные вопросы для бесплатных викторин и многопользовательской игры.",
    backLabel: "О QuizBall",
    eyebrow: "Редакционные стандарты",
    title: "Как QuizBall проверяет вопросы о футболе",
    intro:
      "Хорошие вопросы о футболе должны проверять знания, а не умение разбираться в расплывчатых формулировках. Вот как мы делаем вопросы понятными, актуальными и честными.",
    updated: "Последнее обновление: 30 августа 2026 года",
    sections: [
      {
        title: "1. Начинаем с проверяемого футбольного факта",
        body:
          "В основе каждого вопроса — конкретный факт об игроке, клубе, турнире, матче или рекорде. По возможности мы опираемся на официальные источники турниров и клубов, авторитетные статистические базы и надёжные СМИ, а не на списки без источников.",
      },
      {
        title: "2. Проверяем ответ и все варианты",
        body:
          "Мы вместе проверяем правильный ответ, формулировку вопроса и каждый вариант. Неправильный вариант должен выглядеть правдоподобно, чтобы вопрос был интересным, но не создавать ещё один ответ, который тоже можно обосновать.",
      },
      {
        title: "3. Указываем дату или сезон, если факты могут измениться",
        body:
          "Трансферы, рекорды, рейтинги и составы меняются. Вопросы о таких фактах должны содержать нужный сезон, турнир или дату, чтобы ответ оставался однозначным.",
      },
      {
        title: "4. Подбираем сложность без подвохов",
        body:
          "Сложность должна зависеть от нужных футбольных знаний, а не от запутанной грамматики или скрытых допущений. Мы чередуем простые вопросы с менее очевидными фактами и изучаем статистику ответов, когда игроков накопится достаточно.",
      },
      {
        title: "5. Отделяем открытые викторины от рейтинговых матчей",
        body:
          "Публикация викторины для посетителей из поисковиков не добавляет её вопросы в рейтинговые матчи автоматически. Для открытых страниц викторин и соревновательного пула вопросов предусмотрены отдельные настройки доступности.",
      },
      {
        title: "6. Исправляем существенные ошибки и отмечаем реальные обновления",
        body:
          "Если мы обнаруживаем существенную ошибку, то исправляем или удаляем соответствующий вопрос. Даты обновления страницы, включая даты в карте сайта, должны меняться только после значимого обновления контента, а не автоматически при каждом запросе.",
      },
    ],
    correctionHeading: "Нашёл вопрос, который стоит перепроверить?",
    correctionBody:
      "Пришли название викторины, вопрос и источник, который подтверждает исправление. Мы перепроверим сам факт и формулировку.",
    correctionLink: "Напиши на nika@quizball.io",
    exploreHeading: "Посмотри, как это работает",
    exploreBody:
      "Начни с двух самых полезных форматов QuizBall для проверки футбольных знаний или загляни во все бесплатные викторины.",
    hubLink: "Все футбольные викторины",
    careerPathLink: "Викторина «Карьера футболиста»",
    clubBadgesLink: "Викторина «Эмблемы футбольных клубов»",
  },
  pt: {
    metaTitle: "Metodologia editorial do QuizBall — Como verificamos as perguntas",
    metaDescription:
      "Veja como o QuizBall pesquisa, revisa, atualiza e corrige perguntas sobre futebol para seus quizzes gratuitos e seu jogo multijogador.",
    backLabel: "Sobre o QuizBall",
    eyebrow: "Padrões editoriais",
    title: "Como o QuizBall verifica as perguntas sobre futebol",
    intro:
      "Um bom quiz de futebol deve testar seu conhecimento, sem depender de enunciados vagos. Este é o processo que usamos para deixar as perguntas claras, atualizadas e justas.",
    updated: "Última atualização: 30 de agosto de 2026",
    sections: [
      {
        title: "1. Começamos com um fato verificável sobre futebol",
        body:
          "Cada pergunta começa com um fato identificável sobre um jogador, clube, competição, partida ou recorde. Sempre que possível, preferimos fontes oficiais de competições e clubes, bancos de dados estatísticos reconhecidos e reportagens confiáveis, em vez de listas sem fontes.",
      },
      {
        title: "2. Conferimos a resposta e todas as alternativas",
        body:
          "Revisamos juntos a resposta correta, o enunciado e cada alternativa. Uma opção incorreta deve ser plausível o bastante para deixar a pergunta interessante, mas não pode criar uma segunda resposta defensável.",
      },
      {
        title: "3. Incluímos a data ou a temporada quando os fatos podem mudar",
        body:
          "Transferências, recordes, rankings e elencos atuais mudam. Perguntas sobre fatos que podem mudar devem incluir a temporada, a competição ou a data relevante para que a resposta continue inequívoca.",
      },
      {
        title: "4. Definimos a dificuldade sem truques",
        body:
          "A dificuldade deve vir do conhecimento de futebol necessário, não de uma gramática confusa nem de suposições ocultas. Misturamos perguntas acessíveis com fatos menos conhecidos e analisamos os dados de desempenho quando há respostas de jogadores suficientes.",
      },
      {
        title: "5. Separamos os quizzes públicos das partidas ranqueadas",
        body:
          "Publicar um quiz para quem chega pelos mecanismos de busca não inclui automaticamente suas perguntas nas partidas ranqueadas. As páginas públicas de quiz e o banco de perguntas para partidas ranqueadas têm controles de disponibilidade separados.",
      },
      {
        title: "6. Corrigimos erros relevantes e registramos atualizações reais",
        body:
          "Quando encontramos um erro relevante, corrigimos ou removemos a pergunta afetada. Os sinais de atualização da página, incluindo as datas do sitemap, só devem mudar após uma atualização significativa do conteúdo, não automaticamente a cada solicitação.",
      },
    ],
    correctionHeading: "Encontrou uma pergunta que merece ser revista?",
    correctionBody:
      "Envie o nome do quiz, a pergunta e a fonte que, na sua opinião, confirma a correção. Vamos revisar o fato e o enunciado.",
    correctionLink: "Fale com a gente pelo e-mail nika@quizball.io",
    exploreHeading: "Veja o método na prática",
    exploreBody:
      "Comece por dois dos formatos do QuizBall que melhor testam seus conhecimentos sobre futebol ou explore todos os quizzes gratuitos.",
    hubLink: "Explore todos os quizzes de futebol",
    careerPathLink: "Adivinhe o jogador pela carreira",
    clubBadgesLink: "Quiz dos escudos de clubes de futebol",
  },
  de: {
    metaTitle: "Redaktionelle Methodik von QuizBall — So prüfen wir Fragen",
    metaDescription:
      "Erfahre, wie QuizBall Fußballquizfragen für kostenlose Quizze und das Mehrspieler-Spiel recherchiert, prüft, aktualisiert und korrigiert.",
    backLabel: "Über QuizBall",
    eyebrow: "Redaktionelle Standards",
    title: "So prüft QuizBall Fußballquizfragen",
    intro:
      "Gute Fußballfragen sollten Wissen testen, nicht vage Formulierungen. So sorgen wir für klare, aktuelle und faire Fragen.",
    updated: "Zuletzt aktualisiert: 30. August 2026",
    sections: [
      {
        title: "1. Mit einer überprüfbaren Fußballtatsache beginnen",
        body:
          "Jede Frage beruht auf einer konkreten Tatsache über einen Spieler, einen Verein, einen Wettbewerb, ein Match oder einen Rekord. Wo möglich, bevorzugen wir offizielle Quellen von Wettbewerben und Vereinen, etablierte Statistikdatenbanken und seriöse Berichterstattung statt unbelegter Listen.",
      },
      {
        title: "2. Antwort und Alternativen prüfen",
        body:
          "Wir prüfen die richtige Antwort, die Formulierung und alle Alternativen gemeinsam. Eine falsche Antwortoption sollte plausibel genug sein, um die Frage interessant zu machen, aber keine zweite vertretbare Antwort ermöglichen.",
      },
      {
        title: "3. Bei veränderlichen Fakten Datum oder Saison angeben",
        body:
          "Transfers, Rekorde, Ranglisten und aktuelle Kader ändern sich. Fragen zu solchen Fakten sollten die passende Saison, den Wettbewerb oder das Datum nennen, damit die Antwort eindeutig bleibt.",
      },
      {
        title: "4. Den Schwierigkeitsgrad ohne Tricks festlegen",
        body:
          "Der Schwierigkeitsgrad sollte vom nötigen Fußballwissen abhängen, nicht von verwirrender Grammatik oder versteckten Annahmen. Wir mischen zugängliche Fragen mit weniger bekannten Fakten und werten die Antwortdaten aus, sobald genügend Spieler geantwortet haben.",
      },
      {
        title: "5. Öffentliche Quizze getrennt von Ranked-Matches halten",
        body:
          "Ein Quiz für Besucher über Suchmaschinen zu veröffentlichen, fügt seine Fragen nicht automatisch zu Ranked-Matches hinzu. Für öffentliche Quizseiten und den Wettbewerbsfragenpool gelten getrennte Verfügbarkeitskontrollen.",
      },
      {
        title: "6. Wesentliche Fehler korrigieren und echte Änderungen festhalten",
        body:
          "Wenn wir einen wesentlichen Fehler finden, korrigieren oder entfernen wir die betroffene Frage. Aktualisierungshinweise für Seiten, einschließlich Sitemap-Daten, sollten sich nur nach einer relevanten Inhaltsänderung ändern – nicht automatisch bei jeder Anfrage.",
      },
    ],
    correctionHeading: "Eine Frage entdeckt, die wir noch einmal prüfen sollten?",
    correctionBody:
      "Schick uns den Quiznamen, die Frage und die Quelle, die deiner Meinung nach eine Korrektur stützt. Wir prüfen die zugrunde liegende Tatsache und die Formulierung.",
    correctionLink: "E-Mail an nika@quizball.io",
    exploreHeading: "Die Methodik in der Praxis",
    exploreBody:
      "Starte mit zwei besonders nützlichen Fußballquiz-Formaten von QuizBall oder entdecke alle kostenlosen Quizze.",
    hubLink: "Alle Fußballquizze ansehen",
    careerPathLink: "Quiz zum Karriereweg eines Fußballers",
    clubBadgesLink: "Quiz zu Fußballvereinswappen",
  },
  id: {
    metaTitle: "Metodologi Editorial QuizBall — Cara Pertanyaan Kuis Diperiksa",
    metaDescription:
      "Lihat cara QuizBall meriset, meninjau, memperbarui, dan mengoreksi pertanyaan trivia sepak bola untuk kuis gratis dan game multipemain.",
    backLabel: "Tentang QuizBall",
    eyebrow: "Standar editorial",
    title: "Cara QuizBall memeriksa pertanyaan kuis sepak bola",
    intro:
      "Kuis sepak bola yang baik seharusnya menguji pengetahuan, bukan menebak maksud kalimat yang samar. Inilah proses kami untuk membuat pertanyaan yang jelas, terkini, dan adil.",
    updated: "Terakhir diperbarui: 30 Agustus 2026",
    sections: [
      {
        title: "1. Mulai dari fakta sepak bola yang bisa diverifikasi",
        body:
          "Setiap pertanyaan berawal dari fakta yang bisa diidentifikasi tentang pemain, klub, kompetisi, pertandingan, atau rekor. Jika memungkinkan, kami mengutamakan sumber resmi kompetisi dan klub, basis data statistik tepercaya, serta laporan media bereputasi daripada daftar tanpa sumber.",
      },
      {
        title: "2. Periksa jawaban dan pilihan lainnya",
        body:
          "Kami meninjau jawaban yang benar, susunan kata, dan setiap pilihan lainnya secara bersamaan. Pilihan pengecoh harus cukup masuk akal agar pertanyaan menarik, tetapi tidak boleh membuka peluang untuk jawaban kedua yang juga bisa dibenarkan.",
      },
      {
        title: "3. Cantumkan tanggal atau musim jika fakta bisa berubah",
        body:
          "Transfer, rekor, peringkat, dan skuad saat ini bisa berubah. Pertanyaan tentang fakta yang berubah sebaiknya mencantumkan musim, kompetisi, atau tanggal terkait agar jawabannya tetap jelas.",
      },
      {
        title: "4. Atur tingkat kesulitan tanpa menjebak pemain",
        body:
          "Tingkat kesulitan sebaiknya ditentukan oleh pengetahuan sepak bola yang dibutuhkan, bukan tata bahasa yang membingungkan atau asumsi tersembunyi. Kami memadukan pertanyaan yang mudah dijawab dengan fakta yang lebih mendalam, lalu meninjau data performa setelah cukup banyak pemain menjawab.",
      },
      {
        title: "5. Pisahkan kuis publik dari ketersediaan di laga peringkat",
        body:
          "Menerbitkan kuis untuk pengunjung dari hasil pencarian tidak otomatis memasukkan pertanyaannya ke laga Ranked. Halaman kuis publik dan kumpulan pertanyaan kompetitif memiliki pengaturan ketersediaan masing-masing.",
      },
      {
        title: "6. Perbaiki kesalahan penting dan catat pembaruan yang nyata",
        body:
          "Jika menemukan kesalahan penting, kami memperbaiki atau menghapus pertanyaan yang terdampak. Penanda pembaruan halaman, termasuk tanggal di sitemap, hanya berubah setelah ada pembaruan konten yang berarti—bukan otomatis setiap kali halaman diminta.",
      },
    ],
    correctionHeading: "Menemukan pertanyaan yang perlu ditinjau ulang?",
    correctionBody:
      "Kirim nama kuis, pertanyaan, dan sumber yang menurutmu mendukung koreksi. Kami akan meninjau fakta dan susunan katanya.",
    correctionLink: "Email nika@quizball.io",
    exploreHeading: "Lihat metodenya langsung",
    exploreBody:
      "Coba dua format kuis sepak bola QuizBall yang paling bermanfaat, atau jelajahi semua kuis gratis.",
    hubLink: "Jelajahi semua kuis sepak bola",
    careerPathLink: "Kuis Jejak Karier Sepak Bola",
    clubBadgesLink: "Kuis Logo Klub Sepak Bola",
  },
  ar: {
    metaTitle: "المنهجية التحريرية لـ QuizBall — كيف نتحقق من الأسئلة",
    metaDescription:
      "تعرّف على كيفية بحث QuizBall في أسئلة معلومات كرة القدم لاختباراته المجانية ولعبته متعددة اللاعبين، ومراجعتها وتحديثها وتصحيحها.",
    backLabel: "عن QuizBall",
    eyebrow: "المعايير التحريرية",
    title: "كيف تتحقق QuizBall من أسئلة اختبارات كرة القدم",
    intro:
      "ينبغي لأسئلة معلومات كرة القدم الجيدة أن تختبر المعرفة، لا أن تعتمد على صياغة مبهمة. هذه هي العملية التي نتبعها لجعل الأسئلة واضحة وحديثة ومنصفة.",
    updated: "آخر تحديث: 30 أغسطس 2026",
    sections: [
      {
        title: "1. ابدأ بحقيقة كروية قابلة للتحقق",
        body:
          "يبدأ كل سؤال بحقيقة محددة عن لاعب أو نادٍ أو بطولة أو مباراة أو رقم قياسي. ونفضّل، متى أمكن، المصادر الرسمية للبطولات والأندية وقواعد البيانات الإحصائية المعتمدة والتغطيات الصحفية الموثوقة على القوائم التي لا تذكر مصادرها.",
      },
      {
        title: "2. تحقق من الإجابة والخيارات البديلة",
        body:
          "نراجع الإجابة الصحيحة والصياغة وكل الخيارات معًا. ينبغي أن يكون الخيار الخاطئ معقولًا بما يكفي لجعل السؤال ممتعًا، من دون أن يتيح إجابة ثانية يمكن الدفاع عنها.",
      },
      {
        title: "3. أضف تاريخًا أو موسمًا عندما تكون الحقائق قابلة للتغيير",
        body:
          "تتغير الانتقالات والأرقام القياسية والتصنيفات وقوائم الفرق الحالية. وينبغي أن تتضمن الأسئلة المتعلقة بحقائق متغيرة الموسم أو البطولة أو التاريخ المعني، لتظل الإجابة واضحة لا تحتمل اللبس.",
      },
      {
        title: "4. حدّد مستوى الصعوبة من دون حيل",
        body:
          "ينبغي أن تنبع الصعوبة من المعرفة الكروية المطلوبة، لا من صياغة مربكة أو افتراضات خفية. نمزج بين الأسئلة السهلة وتلك التي تتطلب معرفة أعمق، ونراجع بيانات الأداء عندما يتوفر عدد كافٍ من إجابات اللاعبين.",
      },
      {
        title: "5. افصل الاختبارات العامة عن إتاحتها في المباريات المصنفة",
        body:
          "نشر اختبار لزوار البحث لا يعني تلقائياً إضافة أسئلته إلى المباريات المصنفة. لصفحات الاختبارات العامة ومجموعة أسئلة المنافسة إعدادات إتاحة منفصلة.",
      },
      {
        title: "6. صحح الأخطاء الجوهرية وسجّل التحديثات الفعلية",
        body:
          "عندما نكتشف خطأً جوهرياً، نصحح السؤال المتأثر أو نحذفه. ولا ينبغي تغيير إشارات تحديث الصفحة، بما فيها تواريخ خريطة الموقع، إلا بعد تحديث جوهري للمحتوى، لا تلقائياً عند كل طلب.",
      },
    ],
    correctionHeading: "وجدت سؤالاً يحتاج إلى مراجعة؟",
    correctionBody:
      "أرسل اسم الاختبار والسؤال والمصدر الذي ترى أنه يدعم التصحيح. سنراجع الحقيقة والصياغة المعنيتين.",
    correctionLink: "راسلنا على nika@quizball.io",
    exploreHeading: "شاهد المنهجية عملياً",
    exploreBody:
      "ابدأ باثنين من أكثر صيغ QuizBall فائدةً لاختبار المعرفة الكروية، أو تصفح كل الاختبارات المجانية.",
    hubLink: "تصفح كل اختبارات كرة القدم",
    careerPathLink: "اختبار مسيرة اللاعب في كرة القدم",
    clubBadgesLink: "اختبار شعارات أندية كرة القدم",
  },
  it: {
    metaTitle: "Metodo editoriale di Quizball: come verifichiamo le domande",
    metaDescription:
      "Scopri come Quizball ricerca, revisiona, aggiorna e corregge le domande di quiz sul calcio per i suoi quiz gratuiti e il gioco multigiocatore.",
    backLabel: "Cos’è Quizball",
    eyebrow: "Standard editoriali",
    title: "Come Quizball verifica le domande dei quiz di calcio",
    intro:
      "Un buon quiz sul calcio mette alla prova le tue conoscenze, non la tua capacità di interpretare formulazioni vaghe. Ecco il processo che seguiamo per rendere le domande chiare, aggiornate e corrette.",
    updated: "Ultimo aggiornamento: 30 agosto 2026",
    sections: [
      {
        title: "1. Partiamo da un fatto verificabile sul calcio",
        body:
          "Ogni domanda si basa su un fatto preciso relativo a un calciatore, una squadra, una competizione, una partita o un record. Quando possibile, preferiamo fonti ufficiali di competizioni e squadre, banche dati statistiche consolidate e testate affidabili a elenchi senza fonti.",
      },
      {
        title: "2. Verifichiamo la risposta e le alternative",
        body:
          "Esaminiamo insieme la risposta corretta, la formulazione e tutte le alternative. Una risposta errata deve essere abbastanza plausibile da rendere interessante la domanda, ma non deve ammettere una seconda risposta difendibile.",
      },
      {
        title: "3. Indichiamo la data o la stagione quando i fatti possono cambiare",
        body:
          "Mercato, record, classifiche e rose attuali cambiano. Le domande su fatti soggetti a cambiamenti riportano la stagione, la competizione o la data di riferimento, così la risposta non lascia dubbi.",
      },
      {
        title: "4. Stabiliamo la difficoltà senza ricorrere a trabocchetti",
        body:
          "La difficoltà deve dipendere dalle conoscenze calcistiche richieste, non da una grammatica confusa o da presupposti nascosti. Alterniamo domande accessibili a fatti più approfonditi e analizziamo i dati sulle risposte quando ne abbiamo raccolti abbastanza.",
      },
      {
        title: "5. Teniamo i quiz pubblici separati dalla disponibilità in Classificata",
        body:
          "Pubblicare un quiz per chi arriva dai motori di ricerca non inserisce automaticamente quelle domande nelle partite classificate. Le pagine dei quiz pubblici e il catalogo delle domande competitive hanno controlli di disponibilità separati.",
      },
      {
        title: "6. Correggiamo gli errori rilevanti e registriamo gli aggiornamenti effettivi",
        body:
          "Quando troviamo un errore rilevante, correggiamo o rimuoviamo la domanda interessata. Gli indicatori di aggiornamento della pagina, comprese le date della sitemap, cambiano solo dopo un aggiornamento significativo dei contenuti, non automaticamente a ogni richiesta.",
      },
    ],
    correctionHeading: "Hai trovato una domanda da ricontrollare?",
    correctionBody:
      "Indicaci il nome del quiz, la domanda e la fonte che ritieni giustifichi una correzione. Verificheremo il fatto e la formulazione.",
    correctionLink: "Scrivi a nika@quizball.io",
    exploreHeading: "Scopri il metodo in pratica",
    exploreBody:
      "Prova due dei formati di Quizball più utili per mettere alla prova le tue conoscenze sul calcio oppure esplora tutti i quiz gratuiti.",
    hubLink: "Esplora tutti i quiz di calcio",
    careerPathLink: "Quiz sul percorso di carriera di un calciatore",
    clubBadgesLink: "Quiz sugli stemmi delle squadre di calcio",
  },
  fr: {
    metaTitle: "Méthodologie éditoriale de QuizBall — Comment les questions sont vérifiées",
    metaDescription:
      "Découvre comment QuizBall recherche, vérifie, met à jour et corrige les questions de quiz de football pour ses quiz gratuits et son jeu multijoueur.",
    backLabel: "À propos de QuizBall",
    eyebrow: "Normes éditoriales",
    title: "Comment QuizBall vérifie les questions de quiz sur le football",
    intro:
      "Un bon quiz de football doit tester tes connaissances, pas te confronter à des formulations vagues. Voici notre méthode pour proposer des questions claires, actuelles et équitables.",
    updated: "Dernière mise à jour : 30 août 2026",
    sections: [
      {
        title: "1. Partir d’un fait vérifiable sur le football",
        body:
          "Chaque question part d’un fait identifiable sur un joueur, un club, une compétition, un match ou un record. Dans la mesure du possible, nous privilégions les sources officielles des compétitions et des clubs, les bases de données statistiques reconnues et les médias fiables plutôt que les listes sans sources.",
      },
      {
        title: "2. Vérifier la réponse et les autres options",
        body:
          "Nous vérifions ensemble la bonne réponse, la formulation et chaque option. Une mauvaise réponse doit être assez plausible pour rendre la question intéressante, sans pouvoir constituer une seconde réponse défendable.",
      },
      {
        title: "3. Ajouter une date ou une saison lorsque les faits peuvent changer",
        body:
          "Les transferts, les records, les classements et les effectifs actuels évoluent. Les questions portant sur des faits susceptibles d’évoluer doivent préciser la saison, la compétition ou la date concernée pour que la réponse reste sans ambiguïté.",
      },
      {
        title: "4. Définir la difficulté sans recourir à des pièges",
        body:
          "La difficulté doit venir des connaissances foot requises, pas d’une grammaire confuse ni de présupposés cachés. Nous mélangeons des questions accessibles et des faits plus pointus, puis analysons les résultats lorsque suffisamment de joueurs ont répondu.",
      },
      {
        title: "5. Séparer les quiz publics du mode classé",
        body:
          "La publication d’un quiz destiné aux visiteurs des moteurs de recherche n’ajoute pas automatiquement ses questions aux matchs classés. Les pages de quiz publiques et la banque de questions compétitives disposent de contrôles de disponibilité distincts.",
      },
      {
        title: "6. Corriger les erreurs importantes et consigner les véritables mises à jour",
        body:
          "Lorsqu’une erreur importante est détectée, nous corrigeons ou retirons la question concernée. Les indicateurs de mise à jour d’une page, y compris les dates du sitemap, ne doivent changer qu’après une mise à jour importante du contenu, et non automatiquement à chaque requête.",
      },
    ],
    correctionHeading: "Tu as repéré une question à vérifier ?",
    correctionBody:
      "Envoie le nom du quiz, la question et la source qui, selon toi, justifie une correction. Nous vérifierons le fait concerné et la formulation.",
    correctionLink: "Écrire à nika@quizball.io",
    exploreHeading: "Voir la méthode en pratique",
    exploreBody:
      "Commence par deux des formats de QuizBall les plus utiles pour tester tes connaissances du football, ou parcours tous les quiz gratuits.",
    hubLink: "Voir tous les quiz de football",
    careerPathLink: "Quiz Parcours du joueur",
    clubBadgesLink: "Quiz des écussons de clubs de football",
  },
  el: {
    metaTitle: "Συντακτική μεθοδολογία του QuizBall — Πώς ελέγχονται οι ερωτήσεις",
    metaDescription:
      "Δες πώς το QuizBall ερευνά, ελέγχει, ενημερώνει και διορθώνει ερωτήσεις ποδοσφαιρικού κουίζ για τα δωρεάν κουίζ και το παιχνίδι πολλών παικτών.",
    backLabel: "Σχετικά με το QuizBall",
    eyebrow: "Συντακτικά πρότυπα",
    title: "Πώς ελέγχει το QuizBall τις ερωτήσεις ποδοσφαιρικού κουίζ",
    intro:
      "Ένα καλό ποδοσφαιρικό κουίζ πρέπει να δοκιμάζει τις γνώσεις σου, όχι να βασίζεται σε ασαφείς διατυπώσεις. Αυτή είναι η διαδικασία που ακολουθούμε για σαφείς, επίκαιρες και δίκαιες ερωτήσεις.",
    updated: "Τελευταία ενημέρωση: 30 Αυγούστου 2026",
    sections: [
      {
        title: "1. Ξεκινάμε από ένα επαληθεύσιμο ποδοσφαιρικό γεγονός",
        body:
          "Κάθε ερώτηση ξεκινά από ένα συγκεκριμένο γεγονός για έναν παίκτη, σύλλογο, διοργάνωση, αγώνα ή ρεκόρ. Όπου είναι δυνατό, προτιμάμε επίσημες πηγές διοργανώσεων και συλλόγων, καθιερωμένες στατιστικές βάσεις δεδομένων και αξιόπιστα μέσα ενημέρωσης αντί για λίστες χωρίς πηγές.",
      },
      {
        title: "2. Ελέγχουμε την απάντηση και τις εναλλακτικές",
        body:
          "Εξετάζουμε μαζί τη σωστή απάντηση, τη διατύπωση και κάθε εναλλακτική. Μια παραπλανητική επιλογή πρέπει να είναι αρκετά εύλογη ώστε να κάνει την ερώτηση ενδιαφέρουσα, χωρίς όμως να δημιουργεί και δεύτερη απάντηση που μπορεί να υποστηριχθεί.",
      },
      {
        title: "3. Προσθέτουμε ημερομηνία ή σεζόν όταν τα στοιχεία μπορεί να αλλάξουν",
        body:
          "Οι μεταγραφές, τα ρεκόρ, οι κατατάξεις και τα τρέχοντα ρόστερ αλλάζουν. Οι ερωτήσεις για στοιχεία που μεταβάλλονται πρέπει να αναφέρουν τη σχετική σεζόν, διοργάνωση ή ημερομηνία, ώστε η απάντηση να παραμένει σαφής.",
      },
      {
        title: "4. Ορίζουμε τη δυσκολία χωρίς τεχνάσματα",
        body:
          "Η δυσκολία πρέπει να προκύπτει από τις απαιτούμενες ποδοσφαιρικές γνώσεις, όχι από μπερδεμένη γραμματική ή κρυφές παραδοχές. Συνδυάζουμε προσιτές ερωτήσεις με πιο εξειδικευμένα στοιχεία και εξετάζουμε τα δεδομένα επίδοσης όταν έχουν απαντήσει αρκετοί παίκτες.",
      },
      {
        title: "5. Κρατάμε τα δημόσια κουίζ χωριστά από τους αγώνες κατάταξης",
        body:
          "Η δημοσίευση ενός κουίζ για επισκέπτες από μηχανές αναζήτησης δεν προσθέτει αυτόματα τις ερωτήσεις του σε αγώνες κατάταξης. Οι δημόσιες σελίδες κουίζ και η δεξαμενή ερωτήσεων για τους αγώνες κατάταξης έχουν ξεχωριστούς ελέγχους διαθεσιμότητας.",
      },
      {
        title: "6. Διορθώνουμε ουσιαστικά λάθη και καταγράφουμε πραγματικές ενημερώσεις",
        body:
          "Όταν εντοπίζουμε ουσιαστικό λάθος, διορθώνουμε ή αφαιρούμε την ερώτηση. Οι ενδείξεις ενημέρωσης μιας σελίδας, όπως οι ημερομηνίες του sitemap, πρέπει να αλλάζουν μόνο μετά από ουσιαστική ενημέρωση περιεχομένου — όχι αυτόματα σε κάθε αίτημα.",
      },
    ],
    correctionHeading: "Βρήκες ερώτηση που χρειάζεται δεύτερο έλεγχο;",
    correctionBody:
      "Στείλε μας το όνομα του κουίζ, την ερώτηση και την πηγή που θεωρείς ότι στηρίζει τη διόρθωση. Θα ελέγξουμε το ίδιο το γεγονός και τη διατύπωση.",
    correctionLink: "Στείλε email στο nika@quizball.io",
    exploreHeading: "Δες τη μέθοδο στην πράξη",
    exploreBody:
      "Ξεκίνα με δύο από τις πιο χρήσιμες μορφές ποδοσφαιρικών γνώσεων του QuizBall ή δες όλα τα δωρεάν κουίζ.",
    hubLink: "Δες όλα τα ποδοσφαιρικά κουίζ",
    careerPathLink: "Βρες τον παίκτη από την καριέρα",
    clubBadgesLink: "Κουίζ εμβλημάτων ποδοσφαιρικών συλλόγων",
  },
};

export const ABOUT_CREDIBILITY_COPY: Record<Locale, AboutCredibilityCopy> = {
  en: {
    eyebrow: "Built for trustworthy football trivia",
    title: "Clear questions, checked facts and transparent updates",
    body:
      "QuizBall documents how questions are sourced, reviewed and corrected. Public search quizzes also remain separately controlled from the ranked match pool.",
    methodologyLink: "Read our editorial methodology",
    reportLink: "Read the 2026 Football Knowledge Index",
    pressLink: "Press and citation resources",
    exploreHeading: "Explore QuizBall",
    exploreBody:
      "Browse every free football quiz or start with Career Path and Club Badges—two formats fans engage with most.",
    hubLink: "All football quizzes",
    careerPathLink: "Career Path Quiz",
    clubBadgesLink: "Club Badges Quiz",
  },
  ka: {
    eyebrow: "სანდო საფეხბურთო ტრივიისთვის შექმნილი",
    title: "მკაფიო კითხვები, გადამოწმებული ფაქტები და გამჭვირვალე განახლებები",
    body:
      "QuizBall განმარტავს, როგორ ვეძებთ, ვამოწმებთ და ვასწორებთ კითხვებს. საჯარო საძიებო ქვიზები რეიტინგული მატჩების კითხვების ბანკისგან ცალკე იმართება.",
    methodologyLink: "წაიკითხეთ ჩვენი სარედაქციო მეთოდოლოგია",
    reportLink: "წაიკითხეთ 2026 წლის Football Knowledge Index",
    pressLink: "პრესისა და ციტირების რესურსები",
    exploreHeading: "აღმოაჩინეთ QuizBall",
    exploreBody:
      "დაათვალიერეთ ყველა უფასო საფეხბურთო ქვიზი ან დაიწყეთ კარიერისა და ემბლემების ყველაზე პოპულარული ფორმატებით.",
    hubLink: "ყველა საფეხბურთო ქვიზი",
    careerPathLink: "კარიერის ქვიზი",
    clubBadgesLink: "ემბლემების ქვიზი",
  },
  es: {
    eyebrow: "Trivia de fútbol en la que puedes confiar",
    title: "Preguntas claras, datos revisados y actualizaciones transparentes",
    body:
      "QuizBall explica cómo se investigan, revisan y corrigen las preguntas. Los quizzes públicos también se gestionan por separado del banco de partidas clasificatorias.",
    methodologyLink: "Lee nuestra metodología editorial",
    reportLink: "Lee el Índice de conocimiento futbolístico 2026",
    pressLink: "Recursos para prensa y citas",
    exploreHeading: "Explora QuizBall",
    exploreBody:
      "Descubre todos los quizzes de fútbol o empieza con Trayectorias y Escudos, dos formatos especialmente útiles para los aficionados.",
    hubLink: "Todos los quizzes de fútbol",
    careerPathLink: "Quiz de Trayectoria",
    clubBadgesLink: "Quiz de Escudos",
  },
  tr: {
    eyebrow: "Güvenilir futbol bilgi yarışması için tasarlandı",
    title: "Açık sorular, kontrol edilmiş gerçekler ve şeffaf güncellemeler",
    body:
      "QuizBall soruların nasıl kaynaklandığını, incelendiğini ve düzeltildiğini belgeler. Herkese açık arama quizleri de dereceli maç havuzundan ayrı olarak kontrol edilir.",
    methodologyLink: "Editoryal metodolojimizi oku",
    reportLink: "2026 Futbol Bilgi Endeksi'ni oku",
    pressLink: "Basın ve alıntı kaynakları",
    exploreHeading: "QuizBall'u keşfet",
    exploreBody:
      "Tüm ücretsiz futbol quizlerine göz at ya da taraftarların en çok ilgi gösterdiği iki format olan Kariyer Yolu ve Kulüp Armaları ile başla.",
    hubLink: "Tüm futbol quizleri",
    careerPathLink: "Kariyer Yolu Quizi",
    clubBadgesLink: "Kulüp Armaları Quizi",
  },
  ru: {
    eyebrow: "Футбольные викторины, которым можно доверять",
    title: "Понятные вопросы, проверенные факты и прозрачные обновления",
    body:
      "QuizBall рассказывает, откуда берутся вопросы, как их проверяют и исправляют. Открытые викторины для поисковиков также управляются отдельно от пула рейтинговых матчей.",
    methodologyLink: "Читай нашу редакционную методику",
    reportLink: "Читай Индекс футбольных знаний 2026 года",
    pressLink: "Материалы для прессы и источники",
    exploreHeading: "Открой QuizBall",
    exploreBody:
      "Загляни во все бесплатные футбольные викторины или начни с «Карьеры футболиста» и «Эмблем клубов» — эти форматы особенно увлекают болельщиков.",
    hubLink: "Все футбольные викторины",
    careerPathLink: "Викторина «Карьера футболиста»",
    clubBadgesLink: "Викторина «Эмблемы клубов»",
  },
  pt: {
    eyebrow: "Quizzes de futebol em que você pode confiar",
    title: "Perguntas claras, fatos verificados e atualizações transparentes",
    body:
      "O QuizBall mostra como as perguntas são pesquisadas, revisadas e corrigidas. Os quizzes públicos encontrados pelos mecanismos de busca também são gerenciados separadamente do banco de partidas ranqueadas.",
    methodologyLink: "Leia nossa metodologia editorial",
    reportLink: "Leia o Índice de Conhecimento sobre Futebol 2026",
    pressLink: "Recursos para imprensa e citações",
    exploreHeading: "Explore o QuizBall",
    exploreBody:
      "Explore todos os quizzes gratuitos de futebol ou experimente Adivinhe o jogador pela carreira e o quiz de escudos de clubes, dois formatos preferidos pelos torcedores.",
    hubLink: "Todos os quizzes de futebol",
    careerPathLink: "Adivinhe o jogador pela carreira",
    clubBadgesLink: "Quiz dos escudos de clubes",
  },
  de: {
    eyebrow: "Fußballwissen, dem du vertrauen kannst",
    title: "Klare Fragen, geprüfte Fakten und transparente Aktualisierungen",
    body:
      "QuizBall dokumentiert, wie Fragen recherchiert, geprüft und korrigiert werden. Öffentliche Suchquizze werden außerdem getrennt vom Fragenpool für Ranked-Matches verwaltet.",
    methodologyLink: "Unsere redaktionelle Methodik lesen",
    reportLink: "Den Fußball-Wissensindex 2026 lesen",
    pressLink: "Presse- und Quellenmaterial",
    exploreHeading: "QuizBall entdecken",
    exploreBody:
      "Entdecke alle kostenlosen Fußballquizze oder starte mit Karriereweg und Vereinswappen – zwei Formaten, die Fans besonders gern spielen.",
    hubLink: "Alle Fußballquizze",
    careerPathLink: "Karriereweg-Quiz",
    clubBadgesLink: "Vereinswappen-Quiz",
  },
  id: {
    eyebrow: "Dirancang untuk kuis trivia sepak bola yang tepercaya",
    title: "Pertanyaan jelas, fakta terverifikasi, pembaruan transparan",
    body:
      "QuizBall mendokumentasikan cara pertanyaan bersumber, ditinjau, dan dikoreksi. Ketersediaan kuis publik dari hasil pencarian juga diatur secara terpisah dari kumpulan pertanyaan laga Ranked.",
    methodologyLink: "Baca metodologi editorial kami",
    reportLink: "Baca Indeks Pengetahuan Sepak Bola 2026",
    pressLink: "Sumber untuk media dan kutipan",
    exploreHeading: "Jelajahi QuizBall",
    exploreBody:
      "Jelajahi semua kuis sepak bola gratis atau mulai dengan Jejak Karier dan Kuis Logo Klub—dua format yang paling diminati penggemar.",
    hubLink: "Semua kuis sepak bola",
    careerPathLink: "Kuis Jejak Karier",
    clubBadgesLink: "Kuis Logo Klub",
  },
  ar: {
    eyebrow: "موثوقية أسئلة معلومات كرة القدم",
    title: "أسئلة واضحة، وحقائق تم التحقق منها، وتحديثات شفافة",
    body:
      "توضح QuizBall مصادر الأسئلة وكيفية مراجعتها وتصحيحها. كما تظل الاختبارات العامة التي تظهر في البحث خاضعة لإدارة منفصلة عن مجموعة أسئلة المباريات المصنفة.",
    methodologyLink: "اقرأ منهجيتنا التحريرية",
    reportLink: "اقرأ مؤشر المعرفة بكرة القدم لعام 2026",
    pressLink: "موارد الصحافة والاستشهادات",
    exploreHeading: "استكشف QuizBall",
    exploreBody:
      "تصفح كل اختبارات كرة القدم المجانية، أو ابدأ باختبار مسيرة اللاعب واختبار شعارات الأندية، وهما من الصيغ الأكثر تفاعلًا لدى المشجعين.",
    hubLink: "كل اختبارات كرة القدم",
    careerPathLink: "اختبار مسيرة اللاعب",
    clubBadgesLink: "اختبار شعارات الأندية",
  },
  it: {
    eyebrow: "Quiz sul calcio basati su fonti affidabili",
    title: "Domande chiare, fatti verificati e aggiornamenti trasparenti",
    body:
      "Quizball documenta le fonti delle domande e spiega come le revisiona e le corregge. Inoltre, la disponibilità dei quiz pubblici nei risultati di ricerca è gestita separatamente dal catalogo delle partite classificate.",
    methodologyLink: "Leggi il nostro metodo editoriale",
    reportLink: "Leggi l’Indice della conoscenza calcistica 2026",
    pressLink: "Risorse per la stampa e le citazioni",
    exploreHeading: "Scopri Quizball",
    exploreBody:
      "Esplora tutti i quiz di calcio gratuiti oppure prova Percorso di carriera e Stemmi delle squadre, due dei formati più apprezzati dai tifosi.",
    hubLink: "Tutti i quiz di calcio",
    careerPathLink: "Quiz sul percorso di carriera",
    clubBadgesLink: "Quiz sugli stemmi delle squadre",
  },
  fr: {
    eyebrow: "Des quiz de football fiables",
    title: "Des questions claires, des faits vérifiés et des mises à jour transparentes",
    body:
      "QuizBall explique comment les questions sont documentées, vérifiées et corrigées. Les quiz publics accessibles depuis les moteurs de recherche sont aussi gérés séparément de la banque de matchs classés.",
    methodologyLink: "Lire notre méthodologie éditoriale",
    reportLink: "Lire l’Indice des connaissances footballistiques 2026",
    pressLink: "Ressources pour la presse et les citations",
    exploreHeading: "Découvrir QuizBall",
    exploreBody:
      "Parcours tous les quiz de football gratuits ou commence par Parcours du joueur et les écussons de clubs, deux formats qui plaisent particulièrement aux supporters.",
    hubLink: "Tous les quiz de football",
    careerPathLink: "Quiz Parcours du joueur",
    clubBadgesLink: "Quiz des écussons de clubs",
  },
  el: {
    eyebrow: "Φτιαγμένο για αξιόπιστα ποδοσφαιρικά κουίζ",
    title: "Σαφείς ερωτήσεις, ελεγμένα στοιχεία και διαφανείς ενημερώσεις",
    body:
      "Το QuizBall καταγράφει πώς συλλέγονται, ελέγχονται και διορθώνονται οι ερωτήσεις. Τα δημόσια κουίζ από αναζητήσεις ελέγχονται επίσης ξεχωριστά από τη δεξαμενή ερωτήσεων για αγώνες κατάταξης.",
    methodologyLink: "Διάβασε τη συντακτική μεθοδολογία μας",
    reportLink: "Διάβασε τον Δείκτη Ποδοσφαιρικών Γνώσεων 2026",
    pressLink: "Υλικό για τον Τύπο και πηγές",
    exploreHeading: "Ανακάλυψε το QuizBall",
    exploreBody:
      "Δες όλα τα δωρεάν ποδοσφαιρικά κουίζ ή ξεκίνα με το «Βρες τον παίκτη από την καριέρα» και τα εμβλήματα συλλόγων — δύο μορφές που αγαπούν ιδιαίτερα οι φίλαθλοι.",
    hubLink: "Όλα τα ποδοσφαιρικά κουίζ",
    careerPathLink: "Βρες τον παίκτη από την καριέρα",
    clubBadgesLink: "Κουίζ εμβλημάτων συλλόγων",
  },
};

export function getEditorialMethodologyCopy(locale: Locale): EditorialMethodologyCopy {
  return methodologyCopy[locale];
}

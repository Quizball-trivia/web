import type { Locale } from "@/lib/i18n/locale";
import type { GamePageCopy, SeoPageLocale } from "./game-pages";

/**
 * Public page copy for the Season 3 games (Quiz Match, Football Treble, Football Chess). They are only published while
 * SEASON_3_ENABLED is on (game-pages.ts / public-games.ts / game-page-details.ts add them behind the flag). Rules follow
 * today's game code: zone-match (Quiz Match), football-board (Treble: online table of four, friend rooms), football-chess (vs computer).
 */
export type Season3PageSlug = "quiz-match" | "football-treble";
type PageCopy = Record<Locale, Omit<GamePageCopy, "cta">>;
type PageDetails = Record<SeoPageLocale, string[]>;

export const SEASON3_PAGE_COPY: Record<Season3PageSlug, PageCopy> = {
  "quiz-match": {
    en: {
      metaTitle: "Kick Off — Live 1v1 Football Quiz | QuizBall",
      metaDescription: "Play Kick Off, a live 1v1 football quiz. Ban and draft your categories, attack in turns and score more goals than your rival. Guests can play without an account.",
      title: "Kick Off",
      intro: "A live football quiz against one rival. You both draft five categories, take turns to attack, and every right answer moves the ball up the pitch. Score more goals than your rival in ten rounds to win.",
      howToPlay: [
        "Each of you bans one category, then you take turns to draft five each.",
        "On your attack, pick one of your categories. Win the question and the ball moves one zone forward; win it in your rival's half and you score.",
        "Both right? A number question decides it: the closest guess wins. Level after ten rounds? Penalties.",
      ],
      reward: "Sign up to earn ranked points and get on the leaderboard.",
    },
    ka: {
      metaTitle: "Kick Off — ცოცხალი საფეხბურთო ქვიზი 1-1-ზე | QuizBall",
      metaDescription: "ითამაშე Kick Off — ცოცხალი საფეხბურთო ქვიზი 1-1-ზე. დაბლოკე და აირჩიე კატეგორიები, შეუტიე რიგრიგობით და გაიტანე მეტოქეზე მეტი გოლი. სტუმრად თამაში ანგარიშის გარეშეც შეიძლება.",
      title: "Kick Off",
      intro: "ცოცხალი საფეხბურთო ქვიზი ერთი მეტოქის წინააღმდეგ. ორივე ირჩევთ ხუთ-ხუთ კატეგორიას, რიგრიგობით უტევთ და ყოველი სწორი პასუხი ბურთს წინ წევს. ათ რაუნდში მეტოქეზე მეტი გოლი გაიტანე და მოიგე.",
      howToPlay: [
        "თითოეული ერთ კატეგორიას ბლოკავთ, შემდეგ რიგრიგობით ირჩევთ ხუთ-ხუთს.",
        "შენს შეტევაზე აირჩიე შენი ერთ-ერთი კატეგორია. მოიგე კითხვა და ბურთი ერთი ზონით წინ მიდის; მოიგე მეტოქის ნახევარზე და გოლს გაიტან.",
        "ორივე სწორია? წყვეტს რიცხვითი კითხვა: იგებს უახლოესი პასუხი. ათი რაუნდის შემდეგ ფრეა? პენალტები.",
      ],
      reward: "დარეგისტრირდი, დააგროვე რეიტინგული ქულები და მოხვდი ლიდერბორდზე.",
    },
    es: {
      metaTitle: "Kick Off — Quiz de fútbol 1 contra 1 en vivo | QuizBall",
      metaDescription: "Juega Kick Off, un quiz de fútbol 1 contra 1 en vivo. Veta y elige tus categorías, ataca por turnos y márcale más goles a tu rival. Puedes jugar como invitado sin cuenta.",
      title: "Kick Off",
      intro: "Un quiz de fútbol en vivo contra un rival. Cada uno elige cinco categorías, atacan por turnos y cada acierto hace avanzar el balón. Márcale más goles a tu rival en diez rondas para ganar.",
      howToPlay: [
        "Cada uno veta una categoría y luego eligen por turnos cinco cada uno.",
        "En tu ataque, elige una de tus categorías. Gana la pregunta y el balón avanza una zona; gánala en el campo rival y marcas.",
        "¿Aciertan los dos? Decide una pregunta numérica: gana la respuesta más cercana. ¿Empate tras diez rondas? Penaltis.",
      ],
      reward: "Regístrate para ganar puntos de clasificación y entrar en la tabla.",
    },
    tr: {
      metaTitle: "Kick Off — Canlı 1'e 1 Futbol Bilgi Yarışması | QuizBall",
      metaDescription: "Kick Off oyna: canlı 1'e 1 futbol bilgi yarışması. Kategorilerini yasakla ve seç, sırayla atak yap ve rakibinden fazla gol at. Misafir olarak hesapsız oynayabilirsin.",
      title: "Kick Off",
      intro: "Tek bir rakibe karşı canlı futbol bilgi yarışması. İkiniz de beşer kategori seçersiniz, sırayla atak yaparsınız ve her doğru cevap topu ileri taşır. Kazanmak için on rauntta rakibinden fazla gol at.",
      howToPlay: [
        "Her biriniz bir kategoriyi yasaklar, sonra sırayla beşer kategori seçersiniz.",
        "Kendi atağında kategorilerinden birini seç. Soruyu kazanırsan top bir bölge ilerler; rakip yarı sahada kazanırsan gol atarsın.",
        "İkiniz de doğru mu bildiniz? Sayı sorusu karar verir: en yakın tahmin kazanır. On raunttan sonra eşitlik mi? Penaltılar.",
      ],
      reward: "Kaydol, dereceli puan kazan ve liderlik tablosuna gir.",
    },
    ru: {
      metaTitle: "Kick Off — футбольный квиз 1 на 1 онлайн | QuizBall",
      metaDescription: "Играй в Kick Off — футбольный квиз 1 на 1 в прямом эфире. Забань и выбери категории, атакуй по очереди и забей больше соперника. Гостям аккаунт не нужен.",
      title: "Kick Off",
      intro: "Футбольный квиз в прямом эфире против одного соперника. Вы оба выбираете по пять категорий, атакуете по очереди, и каждый верный ответ продвигает мяч вперёд. Забей больше соперника за десять раундов, чтобы победить.",
      howToPlay: [
        "Каждый банит одну категорию, затем вы по очереди выбираете по пять.",
        "В своей атаке выбери одну из своих категорий. Выиграл вопрос — мяч продвигается на одну зону; выиграл на половине соперника — гол.",
        "Оба ответили верно? Решает числовой вопрос: побеждает самый близкий ответ. Ничья после десяти раундов? Пенальти.",
      ],
      reward: "Зарегистрируйся, чтобы зарабатывать рейтинговые очки и попасть в рейтинг.",
    },
    pt: {
      metaTitle: "Kick Off — Quiz de futebol 1x1 ao vivo | QuizBall",
      metaDescription: "Jogue Kick Off, um quiz de futebol 1x1 ao vivo. Vete e escolha suas categorias, ataque em turnos e marque mais gols que o rival. Dá para jogar como convidado, sem conta.",
      title: "Kick Off",
      intro: "Um quiz de futebol ao vivo contra um rival. Cada um escolhe cinco categorias, vocês atacam em turnos e cada resposta certa leva a bola para a frente. Marque mais gols que o rival em dez rodadas para vencer.",
      howToPlay: [
        "Cada um veta uma categoria e depois vocês escolhem cinco cada um, em turnos.",
        "No seu ataque, escolha uma das suas categorias. Ganhe a pergunta e a bola avança uma zona; ganhe no campo do rival e é gol.",
        "Os dois acertaram? Uma pergunta numérica decide: vence o palpite mais próximo. Empate depois de dez rodadas? Pênaltis.",
      ],
      reward: "Cadastre-se para ganhar pontos no ranking e entrar na classificação.",
    },
    de: {
      metaTitle: "Kick Off — Live-Fußballquiz 1 gegen 1 | QuizBall",
      metaDescription: "Spiel Kick Off, ein Live-Fußballquiz 1 gegen 1. Sperre und wähle deine Kategorien, greif abwechselnd an und schieß mehr Tore als dein Gegner. Als Gast ohne Konto spielbar.",
      title: "Kick Off",
      intro: "Ein Live-Fußballquiz gegen einen Gegner. Ihr wählt beide fünf Kategorien, greift abwechselnd an, und jede richtige Antwort bringt den Ball nach vorn. Schieß in zehn Runden mehr Tore als dein Gegner, um zu gewinnen.",
      howToPlay: [
        "Jeder sperrt eine Kategorie, dann wählt ihr abwechselnd je fünf.",
        "Bei deinem Angriff wählst du eine deiner Kategorien. Gewinnst du die Frage, rückt der Ball eine Zone vor; gewinnst du sie in der gegnerischen Hälfte, ist es ein Tor.",
        "Beide richtig? Eine Schätzfrage entscheidet: Die nächste Schätzung gewinnt. Nach zehn Runden unentschieden? Elfmeterschießen.",
      ],
      reward: "Melde dich an, sammle Ranked-Punkte und komm in die Rangliste.",
    },
    id: {
      metaTitle: "Kick Off — Kuis Sepak Bola 1v1 Langsung | Quizball",
      metaDescription: "Mainkan Kick Off, kuis sepak bola 1v1 langsung. Blokir kategori dan pilih kategori untuk timmu, serang bergiliran, lalu cetak lebih banyak gol daripada lawanmu. Tamu bisa bermain tanpa akun.",
      title: "Kick Off",
      intro: "Kuis sepak bola langsung melawan satu lawan. Kalian memilih lima kategori, bergantian menyerang, dan setiap jawaban benar membawa bola maju. Cetak lebih banyak gol daripada lawan dalam sepuluh ronde untuk menang.",
      howToPlay: [
        "Kalian masing-masing memblokir satu kategori, lalu bergantian memilih lima kategori.",
        "Saat menyerang, pilih salah satu kategorimu. Menangkan pertanyaan dan bola maju satu zona; jika menang di area lawan, kamu mencetak gol.",
        "Kalian sama-sama benar? Pertanyaan angka menentukan pemenang: tebakan terdekat menang. Imbang setelah sepuluh ronde? Adu penalti.",
      ],
      reward: "Daftar untuk meraih poin peringkat dan masuk papan peringkat.",
    },
    ar: {
      metaTitle: "ضربة البداية — اختبار كرة قدم مباشر 1 ضد 1 | QuizBall",
      metaDescription: "العب ضربة البداية، اختبار كرة قدم مباشر 1 ضد 1. احظر الفئات واختر فئاتك، وهاجم بالتناوب، وسجل أهدافًا أكثر من منافسك. يمكن للضيوف اللعب دون حساب.",
      title: "ضربة البداية",
      intro: "اختبار كرة قدم مباشر ضد منافس واحد. تختاران معًا خمس فئات، وتهاجمان بالتناوب، وكل إجابة صحيحة تحرك الكرة إلى الأمام في الملعب. سجل أهدافًا أكثر من منافسك خلال 10 جولات لتفوز.",
      howToPlay: [
        "يحظر كل منكما فئة واحدة، ثم تختاران بالتناوب خمس فئات لكل منكما.",
        "في هجومك، اختر إحدى فئاتك. اربح السؤال فتتقدم الكرة منطقة واحدة؛ وإذا فزت به في نصف ملعب منافسك تسجل هدفًا.",
        "كلاكما أجاب صحيحًا؟ يحسم سؤال الأرقام النتيجة: يفوز أقرب تخمين. تعادل بعد عشر جولات؟ ركلات الترجيح.",
      ],
      reward: "أنشئ حسابًا لكسب نقاط التصنيف والوصول إلى لوحة الصدارة.",
    },
    it: {
      metaTitle: "Kick Off: quiz di calcio 1 contro 1 in diretta | QuizBall",
      metaDescription: "Gioca a Kick Off, un quiz di calcio 1 contro 1 in diretta. Escludi e scegli le categorie, attacca a turno e segna più gol del tuo avversario. Puoi giocare come ospite, senza account.",
      title: "Kick Off",
      intro: "Un quiz di calcio in diretta contro un avversario. Scegliete cinque categorie a testa, attaccate a turno e ogni risposta esatta fa avanzare il pallone sul campo. Segna più gol del tuo avversario in dieci turni per vincere.",
      howToPlay: [
        "Ognuno esclude una categoria, poi scegliete a turno cinque categorie a testa.",
        "Quando attacchi, scegli una delle tue categorie. Se vinci la sfida, il pallone avanza di una zona; se vinci nella metà campo avversaria, segni.",
        "Avete risposto entrambi correttamente? Decide una domanda numerica: vince chi si avvicina di più. Pari dopo dieci turni? Si va ai rigori.",
      ],
      reward: "Con un account, le partite valgono punti in classifica; quelle giocate come ospite no.",
    },
    fr: {
      metaTitle: "Kick Off — quiz de foot en 1v1 en direct | QuizBall",
      metaDescription: "Joue à Kick Off, un quiz de foot en 1v1 en direct. Bannis et choisis tes catégories, attaque à tour de rôle et marque plus de buts que ton adversaire. Jouable sans compte.",
      title: "Kick Off",
      intro: "Un quiz de foot en direct face à un adversaire. Vous choisissez chacun cinq catégories, vous attaquez à tour de rôle et chaque bonne réponse fait avancer le ballon. Marque plus de buts que ton adversaire en dix manches pour gagner.",
      howToPlay: [
        "Chacun bannit une catégorie, puis vous en choisissez cinq chacun à tour de rôle.",
        "Sur ton attaque, choisis une de tes catégories. Gagne la question et le ballon avance d’une zone ; gagne-la dans le camp adverse et tu marques.",
        "Vous avez juste tous les deux ? Une question à chiffre tranche : la réponse la plus proche gagne. Égalité après dix manches ? Tirs au but.",
      ],
      reward: "Inscris-toi pour gagner des points en mode classé et figurer au classement.",
    },
    el: {
      metaTitle: "Kick Off — ζωντανό ποδοσφαιρικό κουίζ 1v1 | QuizBall",
      metaDescription: "Παίξε Kick Off, ζωντανό ποδοσφαιρικό κουίζ 1 εναντίον 1. Απέκλεισε και διάλεξε κατηγορίες, επιτέσου εναλλάξ και βάλε περισσότερα γκολ από τον αντίπαλο. Παίζεις και χωρίς λογαριασμό.",
      title: "Kick Off",
      intro: "Ζωντανό ποδοσφαιρικό κουίζ απέναντι σε έναν αντίπαλο. Διαλέγετε από πέντε κατηγορίες, επιτίθεστε εναλλάξ και κάθε σωστή απάντηση φέρνει την μπάλα πιο μπροστά. Βάλε περισσότερα γκολ από τον αντίπαλο σε δέκα γύρους για να κερδίσεις.",
      howToPlay: [
        "Ο καθένας αποκλείει μία κατηγορία και μετά διαλέγετε εναλλάξ από πέντε.",
        "Στην επίθεσή σου διάλεξε μία από τις κατηγορίες σου. Κέρδισε την ερώτηση και η μπάλα προχωρά μία ζώνη· κέρδισέ την στο μισό του αντιπάλου και σκοράρεις.",
        "Σωστοί και οι δύο; Αποφασίζει μια αριθμητική ερώτηση: κερδίζει η πιο κοντινή απάντηση. Ισοπαλία μετά από δέκα γύρους; Πέναλτι.",
      ],
      reward: "Κάνε εγγραφή για να κερδίσεις βαθμούς κατάταξης και να μπεις στην κατάταξη.",
    },
  },
  "football-treble": {
    en: {
      metaTitle: "Football Treble — Football Board Game with Trivia | QuizBall",
      metaDescription: "Play Football Treble online or with friends: roll the die, sign footballers, answer football questions and be the first to win the League Cup, the League and the Champions League.",
      title: "Football Treble",
      intro: "A football board game for an online table of four or a room with friends. Roll the die, sign footballers on league squares and answer football questions for points. Points win trophies, and the first treble ends the game.",
      howToPlay: [
        "Roll the die and move around the board. Every lap is a season.",
        "On a league square, sign one of three footballers. Better players cost more and give more points.",
        "On a challenge square, answer a football question: right wins money and points, wrong loses money.",
        "Pass New season to collect every trophy your points reach. The first treble ends the game after that round.",
      ],
      reward: "Signed-in players win coins at online tables: 500 for 1st place, 300 for 2nd.",
    },
    ka: {
      metaTitle: "ფეხბურთის ტრებლი — სამაგიდო თამაში საფეხბურთო კითხვებით | QuizBall",
      metaDescription: "ითამაშე ფეხბურთის ტრებლი ონლაინ ან მეგობრებთან: გააგორე კამათელი, შეიძინე ფეხბურთელები, უპასუხე კითხვებს და პირველმა მოიგე ლიგის თასი, ლიგა და ჩემპიონთა ლიგა.",
      title: "ფეხბურთის ტრებლი",
      intro: "საფეხბურთო სამაგიდო თამაში ონლაინ, ოთხკაციან მაგიდასთან, ან მეგობრებთან ერთად ოთახში. გააგორე კამათელი, ლიგის უჯრებზე შეიძინე ფეხბურთელები და ქულებისთვის უპასუხე საფეხბურთო კითხვებს. ქულები თასებს მოგაგებინებს, პირველი ტრებლი კი თამაშს ამთავრებს.",
      howToPlay: [
        "გააგორე კამათელი და იარე დაფაზე. ყოველი წრე ერთი სეზონია.",
        "ლიგის უჯრაზე აირჩიე სამი ფეხბურთელიდან ერთი. უკეთესი ძვირია და მეტ ქულას იძლევა.",
        "გამოწვევის უჯრაზე უპასუხე საფეხბურთო კითხვას: სწორი პასუხით იგებ ფულს და ქულებს, არასწორით კარგავ ფულს.",
        "გაიარე ახალი სეზონი და აიღე ყველა თასი, რომელსაც შენი ქულები სწვდება. პირველი ტრებლი თამაშს იმ რაუნდის ბოლოს ამთავრებს.",
      ],
      reward: "ონლაინ მაგიდასთან ანგარიშით შესული მოთამაშეები მონეტებს იგებენ: 1-ლი ადგილი 500, მე-2 ადგილი 300.",
    },
    es: {
      metaTitle: "Triplete Futbolero — Juego de mesa de fútbol con preguntas | QuizBall",
      metaDescription: "Juega al Triplete Futbolero en línea o con amigos: tira el dado, ficha futbolistas, responde preguntas de fútbol y gana antes que nadie la Copa de la Liga, la Liga y la Champions.",
      title: "Triplete Futbolero",
      intro: "Un juego de mesa de fútbol para una mesa en línea de cuatro o una sala con amigos. Tira el dado, ficha futbolistas en las casillas de liga y responde preguntas de fútbol para sumar puntos. Los puntos ganan títulos y el primer triplete termina la partida.",
      howToPlay: [
        "Tira el dado y avanza por el tablero. Cada vuelta es una temporada.",
        "En una casilla de liga, ficha a uno de tres futbolistas. Los mejores cuestan más y dan más puntos.",
        "En una casilla de desafío, responde una pregunta de fútbol: si aciertas ganas dinero y puntos, si fallas pierdes dinero.",
        "Pasa por Nueva temporada para llevarte cada título que alcancen tus puntos. El primer triplete termina la partida al final de esa ronda.",
      ],
      reward: "Con la sesión iniciada ganas monedas en las mesas en línea: 500 para el 1.º y 300 para el 2.º.",
    },
    tr: {
      metaTitle: "Futbol Treble — Futbol Sorulu Kutu Oyunu | QuizBall",
      metaDescription: "Futbol Treble'ı online ya da arkadaşlarınla oyna: zarı at, futbolcu transfer et, futbol sorularını yanıtla ve Lig Kupası, Lig ve Şampiyonlar Ligi'ni ilk kazanan ol.",
      title: "Futbol Treble",
      intro: "Dört kişilik online masa ya da arkadaşlarınla oda için bir futbol kutu oyunu. Zarı at, lig karelerinde futbolcu transfer et ve puan için futbol sorularını yanıtla. Puanlar kupa kazandırır, ilk treble oyunu bitirir.",
      howToPlay: [
        "Zarı at ve tahtada ilerle. Her tur bir sezondur.",
        "Lig karesinde üç futbolcudan birini transfer et. Daha iyi oyuncular daha pahalıdır ve daha çok puan verir.",
        "Meydan okuma karesinde bir futbol sorusunu yanıtla: doğru cevap para ve puan kazandırır, yanlış para kaybettirir.",
        "Yeni sezondan geçerek puanının yettiği her kupayı al. İlk treble, o raunttan sonra oyunu bitirir.",
      ],
      reward: "Giriş yapan oyuncular online masalarda coin kazanır: 1. için 500, 2. için 300.",
    },
    ru: {
      metaTitle: "Футбольный требл — настольная игра с футбольными вопросами | QuizBall",
      metaDescription: "Играй в Футбольный требл онлайн или с друзьями: бросай кубик, подписывай футболистов, отвечай на футбольные вопросы и первым выиграй Кубок лиги, Лигу и Лигу чемпионов.",
      title: "Футбольный требл",
      intro: "Футбольная настольная игра для онлайн-стола на четверых или комнаты с друзьями. Бросай кубик, подписывай футболистов на клетках лиг и отвечай на футбольные вопросы за очки. Очки приносят трофеи, а первый требл завершает игру.",
      howToPlay: [
        "Бросай кубик и двигайся по полю. Каждый круг — один сезон.",
        "На клетке лиги подпиши одного из трёх футболистов. Чем лучше игрок, тем он дороже и тем больше очков даёт.",
        "На клетке вызова ответь на футбольный вопрос: верно — получаешь деньги и очки, неверно — теряешь деньги.",
        "Проходи «Новый сезон» и забирай все трофеи, на которые хватает очков. Первый требл завершает игру после этого раунда.",
      ],
      reward: "Игроки с аккаунтом получают монеты за онлайн-столами: 500 за 1-е место и 300 за 2-е.",
    },
    pt: {
      metaTitle: "Tríplice do Futebol — Jogo de tabuleiro com perguntas de futebol | QuizBall",
      metaDescription: "Jogue Tríplice do Futebol online ou com amigos: role o dado, contrate jogadores, responda perguntas de futebol e seja o primeiro a ganhar a Copa da Liga, a Liga e a Liga dos Campeões.",
      title: "Tríplice do Futebol",
      intro: "Um jogo de tabuleiro de futebol para uma mesa online de quatro ou uma sala com amigos. Role o dado, contrate jogadores nas casas de liga e responda perguntas de futebol para somar pontos. Os pontos ganham troféus, e a primeira tríplice coroa encerra o jogo.",
      howToPlay: [
        "Role o dado e ande pelo tabuleiro. Cada volta é uma temporada.",
        "Numa casa de liga, contrate um de três jogadores. Os melhores custam mais e dão mais pontos.",
        "Numa casa de desafio, responda uma pergunta de futebol: acertou, ganha dinheiro e pontos; errou, perde dinheiro.",
        "Passe pela Nova temporada para levar cada troféu que seus pontos alcançam. A primeira tríplice encerra o jogo ao fim daquela rodada.",
      ],
      reward: "Quem entra na conta ganha moedas nas mesas online: 500 para o 1º e 300 para o 2º.",
    },
    de: {
      metaTitle: "Fußball-Triple — Fußball-Brettspiel mit Quizfragen | QuizBall",
      metaDescription: "Spiel Fußball-Triple online oder mit Freunden: Würfle, verpflichte Fußballer, beantworte Fußballfragen und gewinne als Erster Ligapokal, Liga und Champions League.",
      title: "Fußball-Triple",
      intro: "Ein Fußball-Brettspiel für einen Online-Tisch zu viert oder einen Raum mit Freunden. Würfle, verpflichte Fußballer auf Liga-Feldern und beantworte Fußballfragen für Punkte. Punkte bringen Titel, und das erste Triple beendet das Spiel.",
      howToPlay: [
        "Würfle und zieh über das Brett. Jeder Umlauf ist eine Saison.",
        "Verpflichte auf einem Liga-Feld einen von drei Fußballern. Bessere Spieler kosten mehr und geben mehr Punkte.",
        "Beantworte auf einem Herausforderungsfeld eine Fußballfrage: Richtig bringt Geld und Punkte, falsch kostet Geld.",
        "Passiere Neue Saison und hol dir jeden Titel, den deine Punkte erreichen. Das erste Triple beendet das Spiel nach dieser Runde.",
      ],
      reward: "Angemeldete Spieler gewinnen an Online-Tischen Coins: 500 für Platz 1, 300 für Platz 2.",
    },
    id: {
      metaTitle: "Treble — Permainan Papan Sepak Bola dan Kuis | Quizball",
      metaDescription: "Mainkan Treble online atau bersama teman: lempar dadu, rekrut pemain sepak bola, jawab kuis sepak bola, dan jadilah yang pertama meraih Piala Liga, gelar liga, dan Liga Champions.",
      title: "Treble",
      intro: "Permainan papan sepak bola untuk meja online berisi empat pemain atau ruang bersama teman. Lempar dadu, rekrut pemain sepak bola di petak liga, dan jawab kuis sepak bola untuk mendapat poin. Poin memberimu trofi, dan treble pertama mengakhiri permainan.",
      howToPlay: [
        "Lempar dadu dan bergerak mengelilingi papan. Setiap putaran adalah satu musim.",
        "Di petak liga, rekrut satu dari tiga pemain. Pemain yang lebih bagus harganya lebih mahal dan memberi lebih banyak poin.",
        "Di petak tantangan, jawab kuis sepak bola: jawaban benar memberimu uang dan poin, jawaban salah mengurangi uangmu.",
        "Lewati Musim Baru untuk mengumpulkan semua trofi yang bisa kamu raih dengan poinmu. Treble pertama mengakhiri permainan setelah ronde itu.",
      ],
      reward: "Pemain yang masuk ke akun mendapat koin di meja online: 500 untuk juara 1, 300 untuk juara 2.",
    },
    ar: {
      metaTitle: "الثلاثية — لعبة لوحية واختبار معلومات كرة القدم | QuizBall",
      metaDescription: "العب ثلاثية كرة القدم عبر الإنترنت أو مع الأصدقاء: ارمِ النرد، وتعاقد مع اللاعبين، وأجب عن أسئلة كرة القدم، وكن أول من يفوز بكأس الرابطة والدوري ودوري أبطال أوروبا.",
      title: "الثلاثية",
      intro: "لعبة لوحية عن كرة القدم لطاولة من أربعة لاعبين عبر الإنترنت أو غرفة مع الأصدقاء. ألقِ النرد، وتعاقد مع لاعبين في مربعات الدوريات، وأجب عن أسئلة كرة القدم لتحصل على النقاط. تكسبك النقاط الكؤوس، وتنهي أول ثلاثية المباراة.",
      howToPlay: [
        "ارمِ النرد وتحرك حول اللوحة. كل دورة تمثل موسمًا.",
        "في مربع الدوري، تعاقد مع لاعب واحد من بين ثلاثة لاعبين. اللاعبون الأفضل يكلفون أكثر ويمنحون نقاطًا أكثر.",
        "في مربع التحدي، أجب عن سؤال في كرة القدم: الإجابة الصحيحة تمنحك المال والنقاط، والخاطئة تخسرك المال.",
        "مرّ بمربع الموسم الجديد لتحصل على كل كأس بلغت نقاطك عتبته. تنهي أول ثلاثية المباراة بعد تلك الجولة.",
      ],
      reward: "يفوز اللاعبون المسجّلون بالعملات على طاولات الإنترنت: 500 للمركز الأول و300 للمركز الثاني.",
    },
    it: {
      metaTitle: "Triplete: gioco da tavolo e quiz di calcio | QuizBall",
      metaDescription: "Gioca a Triplete online o con gli amici: tira il dado, ingaggia calciatori, rispondi ai quiz di calcio e vinci per primo Coppa di Lega, campionato e Champions League.",
      title: "Triplete",
      intro: "Un gioco da tavolo di calcio per un tavolo online da quattro o una stanza con gli amici. Tira il dado, ingaggia calciatori sulle caselle dei campionati e rispondi ai quiz di calcio per fare punti. I punti ti fanno vincere trofei e la prima squadra a completare il tris conclude la partita.",
      howToPlay: [
        "Tira il dado e muoviti sul tabellone. Ogni giro corrisponde a una stagione.",
        "Sulla casella di un campionato, ingaggia uno dei tre calciatori disponibili. I più forti costano di più e danno più punti.",
        "Sulla casella sfida, rispondi a una domanda di calcio: se indovini, vinci soldi e punti; se sbagli, perdi soldi.",
        "Supera la casella Nuova stagione per ritirare tutti i trofei raggiunti con i tuoi punti. Il primo tris conclude la partita dopo quel turno.",
      ],
      reward: "Chi ha effettuato l’accesso vince monete ai tavoli online: 500 al 1º posto, 300 al 2º.",
    },
    fr: {
      metaTitle: "Triplé du Foot — jeu de plateau foot avec questions | QuizBall",
      metaDescription: "Joue au Triplé du Foot en ligne ou entre amis : lance le dé, recrute des footballeurs, réponds aux questions de foot et remporte en premier la Coupe de la Ligue, la Ligue et la Ligue des champions.",
      title: "Triplé du Foot",
      intro: "Un jeu de plateau de foot pour une table en ligne de quatre ou un salon entre amis. Lance le dé, recrute des footballeurs sur les cases de ligue et réponds aux questions de foot pour marquer des points. Les points font gagner des trophées, et le premier triplé met fin à la partie.",
      howToPlay: [
        "Lance le dé et avance sur le plateau. Chaque tour de plateau est une saison.",
        "Sur une case de ligue, recrute l’un des trois footballeurs. Les meilleurs coûtent plus cher et rapportent plus de points.",
        "Sur une case défi, réponds à une question de foot : une bonne réponse rapporte de l’argent et des points, une mauvaise en fait perdre.",
        "Passe par Nouvelle saison pour remporter chaque trophée que tes points atteignent. Le premier triplé met fin à la partie à la fin de cette manche.",
      ],
      reward: "Les joueurs connectés gagnent des pièces aux tables en ligne : 500 pour le 1er, 300 pour le 2e.",
    },
    el: {
      metaTitle: "Ποδοσφαιρικό Τρεμπλ — επιτραπέζιο με ποδοσφαιρικές ερωτήσεις | QuizBall",
      metaDescription: "Παίξε Ποδοσφαιρικό Τρεμπλ online ή με φίλους: ρίξε το ζάρι, κάνε μεταγραφές, απάντησε σε ποδοσφαιρικές ερωτήσεις και κέρδισε πρώτος Λιγκ Καπ, Πρωτάθλημα και Τσάμπιονς Λιγκ.",
      title: "Ποδοσφαιρικό Τρεμπλ",
      intro: "Ένα ποδοσφαιρικό επιτραπέζιο για online τραπέζι τεσσάρων ή δωμάτιο με φίλους. Ρίξε το ζάρι, υπόγραψε παίκτες στα τετράγωνα πρωταθλήματος και απάντησε σε ποδοσφαιρικές ερωτήσεις για βαθμούς. Οι βαθμοί φέρνουν τρόπαια και το πρώτο τρεμπλ τελειώνει το παιχνίδι.",
      howToPlay: [
        "Ρίξε το ζάρι και κινήσου στο ταμπλό. Κάθε κύκλος είναι μια σεζόν.",
        "Σε τετράγωνο πρωταθλήματος υπόγραψε έναν από τρεις παίκτες. Οι καλύτεροι κοστίζουν περισσότερο και δίνουν περισσότερους βαθμούς.",
        "Σε τετράγωνο πρόκλησης απάντησε σε μια ποδοσφαιρική ερώτηση: σωστά κερδίζεις χρήματα και βαθμούς, λάθος χάνεις χρήματα.",
        "Πέρνα τη Νέα σεζόν για να πάρεις κάθε τρόπαιο που φτάνουν οι βαθμοί σου. Το πρώτο τρεμπλ τελειώνει το παιχνίδι μετά από αυτόν τον γύρο.",
      ],
      reward: "Οι συνδεδεμένοι παίκτες κερδίζουν νομίσματα στα online τραπέζια: 500 για την 1η θέση, 300 για τη 2η.",
    },
  },
};

/**
 * Football Chess's texts are left out of the build while its switch is off. The variable is read right here, not through
 * config.ts: only a literal comparison lets the bundler drop the text from the shared client files (next.config.ts
 * inlines the variable even when it is unset).
 */
export const FOOTBALL_CHESS_PAGE_COPY: PageCopy | null = process.env.NEXT_PUBLIC_S3_FOOTBALL_CHESS === "1" ? {
    en: {
      metaTitle: "Football Chess — Tactics and Football Trivia Game | QuizBall",
      metaDescription: "Play Football Chess against the computer: plan three moves for your 7-a-side team, answer one football question, and the faster right answer moves first.",
      title: "Football Chess",
      intro: "Tactics meet ball knowledge. Each round you plan three moves for your seven-a-side team, then you and the computer answer the same football question. Right means your moves happen, and the faster right answer moves first.",
      howToPlay: [
        "Pick one of six formations and set up your players in your own half.",
        "Plan up to three moves in 30 seconds: run, dribble, pass, tackle or shoot.",
        "Answer the football question in 12 seconds. Right means your moves happen; wrong means they don't.",
        "Both right? Both plans play, faster first: the faster side makes all three moves, the slower side two. Score more goals in 20 rounds to win.",
      ],
      reward: "Matches against the computer need no account and do not count toward the rankings.",
    },
    ka: {
      metaTitle: "ფეხბურთის ჭადრაკი — ტაქტიკა და საფეხბურთო ქვიზი | QuizBall",
      metaDescription: "ითამაშე ფეხბურთის ჭადრაკი კომპიუტერთან: დაგეგმე სამი სვლა შენი 7-კაციანი გუნდისთვის, უპასუხე ერთ საფეხბურთო კითხვას — უფრო სწრაფი სწორი პასუხი პირველი მოძრაობს.",
      title: "ფეხბურთის ჭადრაკი",
      intro: "ტაქტიკა და ფეხბურთის ცოდნა ერთად. ყოველ რაუნდში შენი შვიდკაციანი გუნდისთვის სამ სვლას გეგმავ, შემდეგ შენ და კომპიუტერი ერთსა და იმავე საფეხბურთო კითხვას პასუხობთ. სწორი პასუხით შენი სვლები სრულდება, უფრო სწრაფი სწორი პასუხი კი პირველი მოძრაობს.",
      howToPlay: [
        "აირჩიე ექვსი სქემიდან ერთი და მოთამაშეები საკუთარ ნახევარზე დააწყვე.",
        "30 წამში დაგეგმე სამამდე სვლა: გარბენა, დრიბლინგი, პასი, შერკინება ან დარტყმა.",
        "12 წამში უპასუხე საფეხბურთო კითხვას. სწორი პასუხი — შენი სვლები სრულდება, არასწორი — არა.",
        "ორივე სწორია? ორივე გეგმა სრულდება, ჯერ უფრო სწრაფის: სწრაფი მხარე სამივე სვლას აკეთებს, ნელი — ორს. 20 რაუნდში მეტი გოლი გაიტანე და მოიგე.",
      ],
      reward: "კომპიუტერთან მატჩებს ანგარიში არ სჭირდება და რეიტინგში არ ითვლება.",
    },
    es: {
      metaTitle: "Ajedrez Futbolero — Juego de táctica y preguntas de fútbol | QuizBall",
      metaDescription: "Juega al Ajedrez Futbolero contra la computadora: planea tres jugadas para tu equipo de 7, responde una pregunta de fútbol y la respuesta correcta más rápida mueve primero.",
      title: "Ajedrez Futbolero",
      intro: "Táctica y conocimiento futbolero. En cada ronda planeas tres jugadas para tu equipo de siete y luego tú y la computadora responden la misma pregunta de fútbol. Si aciertas, tus jugadas se hacen, y la respuesta correcta más rápida mueve primero.",
      howToPlay: [
        "Elige una de seis formaciones y coloca a tus jugadores en tu propio campo.",
        "Planea hasta tres jugadas en 30 segundos: correr, regatear, pasar, entrar o tirar.",
        "Responde la pregunta de fútbol en 12 segundos. Si aciertas, tus jugadas se hacen; si fallas, no.",
        "¿Aciertan los dos? Se juegan ambos planes, primero el más rápido: el más rápido hace las tres jugadas y el más lento dos. Marca más goles en 20 rondas para ganar.",
      ],
      reward: "Los partidos contra la computadora no necesitan cuenta y no cuentan para las clasificaciones.",
    },
    tr: {
      metaTitle: "Futbol Satrancı — Taktik ve Futbol Bilgi Oyunu | QuizBall",
      metaDescription: "Bilgisayara karşı Futbol Satrancı oyna: 7 kişilik takımın için üç hamle planla, bir futbol sorusunu yanıtla; en hızlı doğru cevap önce oynar.",
      title: "Futbol Satrancı",
      intro: "Taktik ve futbol bilgisi bir arada. Her turda 7 kişilik takımın için üç hamle planlarsın, sonra sen ve bilgisayar aynı futbol sorusunu yanıtlarsınız. Doğru cevapla hamlelerin oynanır, en hızlı doğru cevap önce hareket eder.",
      howToPlay: [
        "Altı dizilişten birini seç ve oyuncularını kendi yarı sahana yerleştir.",
        "30 saniyede en fazla üç hamle planla: koş, çalım at, pas ver, top kap ya da şut çek.",
        "Futbol sorusunu 12 saniyede yanıtla. Doğruysa hamlelerin oynanır, yanlışsa oynanmaz.",
        "İkiniz de doğru mu bildiniz? İki plan da oynanır, önce hızlı olan: hızlı taraf üç hamlenin hepsini, yavaş taraf ikisini yapar. Kazanmak için 20 turda daha çok gol at.",
      ],
      reward: "Bilgisayara karşı maçlar hesap gerektirmez ve sıralamaya sayılmaz.",
    },
    ru: {
      metaTitle: "Футбольные шахматы — тактика и футбольная викторина | QuizBall",
      metaDescription: "Играй в Футбольные шахматы против компьютера: спланируй три хода для своей команды 7 на 7, ответь на футбольный вопрос — кто быстрее ответит верно, тот ходит первым.",
      title: "Футбольные шахматы",
      intro: "Тактика плюс знание футбола. Каждый раунд ты планируешь три хода для своей команды из семи игроков, а потом вы с компьютером отвечаете на один и тот же футбольный вопрос. Верный ответ — твои ходы выполняются, а кто быстрее ответил верно, тот ходит первым.",
      howToPlay: [
        "Выбери одну из шести схем и расставь игроков на своей половине.",
        "За 30 секунд спланируй до трёх ходов: рывок, дриблинг, пас, отбор или удар.",
        "Ответь на футбольный вопрос за 12 секунд. Верно — твои ходы выполняются, неверно — нет.",
        "Оба ответили верно? Играют оба плана, сначала более быстрый: быстрый делает все три хода, медленный — два. Забей больше голов за 20 раундов, чтобы победить.",
      ],
      reward: "Для матчей с компьютером аккаунт не нужен, и они не влияют на рейтинг.",
    },
    pt: {
      metaTitle: "Xadrez do Futebol — Jogo de tática e perguntas de futebol | QuizBall",
      metaDescription: "Jogue Xadrez do Futebol contra o computador: planeje três jogadas para o seu time de 7, responda uma pergunta de futebol e a resposta certa mais rápida joga primeiro.",
      title: "Xadrez do Futebol",
      intro: "Tática e conhecimento de futebol juntos. A cada rodada você planeja três jogadas para o seu time de sete, e depois você e o computador respondem à mesma pergunta de futebol. Acertou, suas jogadas acontecem, e a resposta certa mais rápida se move primeiro.",
      howToPlay: [
        "Escolha uma de seis formações e posicione seus jogadores no próprio campo.",
        "Planeje até três jogadas em 30 segundos: correr, driblar, passar, desarmar ou chutar.",
        "Responda a pergunta de futebol em 12 segundos. Acertou, suas jogadas acontecem; errou, não.",
        "Os dois acertaram? Os dois planos acontecem, primeiro o mais rápido: o mais rápido faz as três jogadas, o mais lento duas. Marque mais gols em 20 rodadas para vencer.",
      ],
      reward: "Partidas contra o computador não precisam de conta e não contam para o ranking.",
    },
    de: {
      metaTitle: "Fußball-Schach — Taktik- und Fußballquiz-Spiel | QuizBall",
      metaDescription: "Spiel Fußball-Schach gegen den Computer: Plane drei Züge für dein 7er-Team, beantworte eine Fußballfrage, und die schnellere richtige Antwort zieht zuerst.",
      title: "Fußball-Schach",
      intro: "Taktik trifft Fußballwissen. In jeder Runde planst du drei Züge für dein Siebener-Team, dann beantworten du und der Computer dieselbe Fußballfrage. Richtig heißt: deine Züge passieren, und die schnellere richtige Antwort zieht zuerst.",
      howToPlay: [
        "Wähle eine von sechs Formationen und stell deine Spieler in der eigenen Hälfte auf.",
        "Plane in 30 Sekunden bis zu drei Züge: laufen, dribbeln, passen, tacklen oder schießen.",
        "Beantworte die Fußballfrage in 12 Sekunden. Richtig heißt: deine Züge passieren. Falsch heißt: nicht.",
        "Beide richtig? Beide Pläne laufen, der schnellere zuerst: Die schnellere Seite macht alle drei Züge, die langsamere zwei. Schieß in 20 Runden mehr Tore, um zu gewinnen.",
      ],
      reward: "Spiele gegen den Computer brauchen kein Konto und zählen nicht für die Rangliste.",
    },
    id: {
      metaTitle: "Catur Sepak Bola — Taktik dan Kuis Sepak Bola | Quizball",
      metaDescription: "Main Catur Sepak Bola melawan komputer. Rencanakan tiga langkah untuk tim berisi 7 pemain, lalu jawab pertanyaan sepak bola untuk menjalankan taktikmu.",
      title: "Catur Sepak Bola",
      intro: "Taktik bertemu pengetahuan sepak bola. Setiap ronde, rencanakan tiga gerakan untuk tim tujuh lawan tujuhmu, lalu kamu dan komputer menjawab pertanyaan sepak bola yang sama. Jika jawabanmu benar, gerakanmu dijalankan; pemain yang menjawab benar lebih cepat mendapat giliran pertama.",
      howToPlay: [
        "Pilih satu dari enam formasi dan susun pemainmu di area sendiri.",
        "Rencanakan hingga tiga gerakan dalam 30 detik: berlari, menggiring bola, mengoper, merebut bola, atau menembak ke gawang.",
        "Jawab kuis sepak bola dalam 12 detik. Jawaban benar menjalankan gerakanmu; jawaban salah tidak.",
        "Sama-sama benar? Kedua rencana dijalankan, tetapi yang lebih cepat bergerak lebih dulu: pemain yang lebih cepat melakukan ketiga gerakan, sedangkan pemain yang lebih lambat hanya dua. Cetak lebih banyak gol dalam 20 ronde untuk menang.",
      ],
      reward: "Pertandingan melawan komputer tidak perlu akun dan tidak dihitung dalam peringkat.",
    },
    ar: {
      metaTitle: "شطرنج كرة القدم — لعبة تكتيكية ومعلومات كروية | QuizBall",
      metaDescription: "العب شطرنج كرة القدم ضد الكمبيوتر: خطط لثلاث تحركات لفريقك المكوّن من 7 لاعبين، وأجب عن سؤال في كرة القدم؛ والإجابة الصحيحة الأسرع تمنحك أسبقية التحرك.",
      title: "شطرنج كرة القدم",
      intro: "يلتقي التكتيك بمعرفة كرة القدم. في كل جولة، تخطط لثلاث تحركات لفريقك المكوّن من 7 لاعبين، ثم تجيب أنت والكمبيوتر عن السؤال نفسه في كرة القدم. الإجابة الصحيحة تنفذ تحركاتك، والإجابة الصحيحة الأسرع تمنحك أسبقية التحرك.",
      howToPlay: [
        "اختر خطة من ست خطط، ورتب لاعبيك في نصف ملعبك.",
        "خطط لما يصل إلى ثلاث تحركات خلال 30 ثانية: انطلاق، مراوغة، تمرير، افتكاك الكرة أو تسديد.",
        "أجب عن السؤال الكروي خلال 12 ثانية. الإجابة الصحيحة تنفذ تحركاتك؛ والخاطئة لا تنفذها.",
        "كلاكما أجاب صحيحًا؟ تُنفذ الخطتان، مع أسبقية الأسرع: ينفذ الطرف الأسرع التحركات الثلاث، والأبطأ تحركتين. سجل أهدافًا أكثر خلال 20 جولة لتفوز.",
      ],
      reward: "لا تحتاج المباريات ضد الكمبيوتر إلى حساب، ولا تُحتسب ضمن التصنيفات.",
    },
    it: {
      metaTitle: "Scacchi di calcio: tattica e quiz di calcio | QuizBall",
      metaDescription: "Gioca a Scacchi di calcio contro il computer: pianifica tre mosse per la tua squadra a sette, rispondi a una domanda di calcio e la risposta esatta più veloce fa muovere per prima.",
      title: "Scacchi di calcio",
      intro: "La tattica incontra la conoscenza del calcio. A ogni turno pianifichi tre mosse per la tua squadra a sette, poi tu e il computer rispondete alla stessa domanda di calcio. Se indovini, le tue mosse vengono eseguite; la risposta esatta più veloce muove per prima.",
      howToPlay: [
        "Scegli una delle sei formazioni e schiera i tuoi calciatori nella tua metà campo.",
        "Pianifica fino a tre mosse in 30 secondi: corri, dribbla, passa, contrasta o tira.",
        "Rispondi alla domanda di calcio in 12 secondi. Se indovini, le tue mosse vengono eseguite; se sbagli, no.",
        "Avete risposto entrambi correttamente? Si eseguono entrambi i piani, a partire da quello della risposta più veloce: la squadra più rapida fa tutte e tre le mosse, l’altra ne fa due. Vince chi segna più gol in 20 turni.",
      ],
      reward: "Le partite contro il computer non richiedono un account e non valgono per la classifica.",
    },
    fr: {
      metaTitle: "Échecs du Foot — jeu de tactique et de quiz foot | QuizBall",
      metaDescription: "Joue aux Échecs du Foot contre l’ordinateur : prévois trois coups pour ton équipe à 7, réponds à une question de foot, et la bonne réponse la plus rapide joue en premier.",
      title: "Échecs du Foot",
      intro: "La tactique rencontre la culture foot. À chaque manche, tu prévois trois coups pour ton équipe à sept, puis toi et l’ordinateur répondez à la même question de foot. Bonne réponse : tes coups se jouent, et la bonne réponse la plus rapide bouge en premier.",
      howToPlay: [
        "Choisis l’une des six formations et place tes joueurs dans ta moitié de terrain.",
        "Prévois jusqu’à trois coups en 30 secondes : course, dribble, passe, tacle ou tir.",
        "Réponds à la question de foot en 12 secondes. Bonne réponse : tes coups se jouent. Mauvaise : non.",
        "Vous avez juste tous les deux ? Les deux plans se jouent, le plus rapide d’abord : le plus rapide joue ses trois coups, le plus lent deux. Marque plus de buts en 20 manches pour gagner.",
      ],
      reward: "Les matchs contre l’ordinateur se jouent sans compte et ne comptent pas pour le classement.",
    },
    el: {
      metaTitle: "Ποδοσφαιρικό Σκάκι — τακτική και ποδοσφαιρικό κουίζ | QuizBall",
      metaDescription: "Παίξε Ποδοσφαιρικό Σκάκι με τον υπολογιστή: σχεδίασε τρεις κινήσεις για την ομάδα σου των 7, απάντησε σε μια ποδοσφαιρική ερώτηση και η πιο γρήγορη σωστή απάντηση παίζει πρώτη.",
      title: "Ποδοσφαιρικό Σκάκι",
      intro: "Τακτική και ποδοσφαιρικές γνώσεις μαζί. Σε κάθε γύρο σχεδιάζεις τρεις κινήσεις για την επτάδα σου και μετά εσύ και ο υπολογιστής απαντάτε στην ίδια ποδοσφαιρική ερώτηση. Σωστή απάντηση: οι κινήσεις σου γίνονται, και η πιο γρήγορη σωστή απάντηση κινείται πρώτη.",
      howToPlay: [
        "Διάλεξε έναν από έξι σχηματισμούς και στήσε τους παίκτες στο δικό σου μισό.",
        "Σχεδίασε έως τρεις κινήσεις σε 30 δευτερόλεπτα: τρέξιμο, ντρίμπλα, πάσα, τάκλιν ή σουτ.",
        "Απάντησε στην ποδοσφαιρική ερώτηση σε 12 δευτερόλεπτα. Σωστή απάντηση: οι κινήσεις σου γίνονται. Λάθος: όχι.",
        "Σωστοί και οι δύο; Παίζονται και τα δύο σχέδια, πρώτα το πιο γρήγορο: η πιο γρήγορη πλευρά κάνει και τις τρεις κινήσεις, η πιο αργή δύο. Βάλε περισσότερα γκολ σε 20 γύρους για να κερδίσεις.",
      ],
      reward: "Οι αγώνες με τον υπολογιστή δεν χρειάζονται λογαριασμό και δεν μετράνε στην κατάταξη.",
    },
  } : null;

/** "Rules and details" body of each Season 3 page (a page is only published with a body in every locale). */
export const SEASON3_PAGE_DETAILS: Record<Season3PageSlug, PageDetails> = {
  "quiz-match": {
    en: [
      "Kick Off is Quizball's live 1v1 football quiz. Once you are matched, both players draft from the same list of categories: each of you bans one in secret, then you take turns to pick until you have five each. A category one of you takes is gone for the other, and every ban and pick runs against the clock.",
      "A coin toss decides who kicks off. The match is ten rounds, five attacks each. On your attack you choose one of your categories and you both answer the same question. Win the duel and the ball moves one zone up the pitch; win it in your rival's half and you score. If you are both right, a number question decides the duel and the closest guess wins. If you both miss, you get one more question from the same category; miss that too and the ball changes hands. A defender who is right while the attacker is wrong steals the ball and carries it forward, and close to goal that is a goal straight away.",
      "Level after ten rounds? Penalties: shooter and keeper answer the same question, and a right answer faster than the keeper's is a goal. Five each, then sudden death.",
    ],
    ka: [
      "Kick Off Quizball-ის ცოცხალი საფეხბურთო ქვიზია 1-1-ზე. მეტოქის პოვნისთანავე ორივე ერთი და იმავე სიიდან ირჩევთ კატეგორიებს: თითოეული ფარულად ბლოკავს ერთს, შემდეგ რიგრიგობით ირჩევთ, სანამ ხუთ-ხუთი არ გექნებათ. კატეგორია, რომელსაც ერთი აიღებს, მეორისთვის აღარ არის ხელმისაწვდომი, ყოველ ბლოკსა და არჩევანს კი დრო აქვს.",
      "ვინ დაიწყებს, მონეტა წყვეტს. მატჩი ათი რაუნდია, თითოეულს ხუთი შეტევა აქვს. შენს შეტევაზე ირჩევ შენს ერთ-ერთ კატეგორიას და ორივე ერთსა და იმავე კითხვას პასუხობთ. მოიგე დუელი და ბურთი ერთი ზონით წინ მიდის; მოიგე მეტოქის ნახევარზე და გოლს გაიტან. თუ ორივე სწორია, დუელს რიცხვითი კითხვა წყვეტს და იგებს უახლოესი პასუხი. თუ ორივე შეცდით, იმავე კატეგორიიდან კიდევ ერთ კითხვას მიიღებთ; თუ იქაც ორივე შეცდით, ბურთი მეტოქეს გადადის. დამცველი, რომელიც სწორად პასუხობს, როცა თავდამსხმელი ცდება, ბურთს ართმევს და წინ მიაქვს — კართან ახლოს ეს მაშინვე გოლია.",
      "ათი რაუნდის შემდეგ ფრეა? პენალტები: დამრტყმელი და მეკარე ერთსა და იმავე კითხვას პასუხობენ, ხოლო მეკარეზე სწრაფი სწორი პასუხი გოლია. თითოეულს ხუთი, შემდეგ — პირველ შეცდომამდე.",
    ],
    es: [
      "Kick Off es el quiz de fútbol 1 contra 1 en vivo de Quizball. Cuando encuentras rival, los dos eligen de la misma lista de categorías: cada uno veta una en secreto y luego eligen por turnos hasta tener cinco cada uno. Una categoría que se lleva uno ya no está para el otro, y cada veto y cada elección van contra el reloj.",
      "Una moneda decide quién saca. El partido dura diez rondas, cinco ataques cada uno. En tu ataque eliges una de tus categorías y los dos responden la misma pregunta. Gana el duelo y el balón avanza una zona; gánalo en el campo rival y marcas. Si aciertan los dos, una pregunta numérica decide el duelo y gana la respuesta más cercana. Si fallan los dos, hay una pregunta más de la misma categoría; si también la fallan, el balón cambia de manos. Un defensor que acierta cuando el atacante falla roba el balón y lo lleva hacia delante, y cerca de la portería eso es gol directo.",
      "¿Empate tras diez rondas? Penaltis: el que tira y el portero responden la misma pregunta, y un acierto más rápido que el del portero es gol. Cinco cada uno y luego muerte súbita.",
    ],
    tr: [
      "Kick Off, Quizball'un canlı 1'e 1 futbol bilgi yarışmasıdır. Eşleşince ikiniz de aynı kategori listesinden seçersiniz: her biriniz gizlice bir kategoriyi yasaklar, sonra beşer kategoriniz olana kadar sırayla seçersiniz. Birinizin aldığı kategori diğerine kalmaz ve her yasak ile her seçim süreyle yarışır.",
      "Kimin başlayacağına yazı tura karar verir. Maç on raunttur, her birinize beş atak. Kendi atağında kategorilerinden birini seçersin ve ikiniz de aynı soruyu yanıtlarsınız. Düelloyu kazan, top bir bölge ilerlesin; rakip yarı sahada kazan, gol at. İkiniz de doğru bilirseniz düelloyu bir sayı sorusu belirler ve en yakın tahmin kazanır. İkiniz de yanılırsanız aynı kategoriden bir soru daha gelir; onda da yanılırsanız top el değiştirir. Hücumcu yanılırken doğru bilen savunmacı topu kapar ve ileri taşır; kaleye yakınsa bu doğrudan gol olur.",
      "On raunttan sonra eşitlik mi? Penaltılar: atıcı ve kaleci aynı soruyu yanıtlar, kaleciden hızlı doğru cevap goldür. Beşer atış, sonra ani ölüm.",
    ],
    ru: [
      "Kick Off — футбольный квиз 1 на 1 в прямом эфире от Quizball. Как только соперник найден, вы оба выбираете из одного списка категорий: каждый тайно банит одну, затем вы по очереди берёте категории, пока у каждого не станет пять. Категория, которую взял один, другому уже недоступна, а на каждый бан и выбор даётся ограниченное время.",
      "Кто начинает, решает жребий. Матч длится десять раундов, по пять атак у каждого. В своей атаке ты выбираешь одну из своих категорий, и вы оба отвечаете на один и тот же вопрос. Выиграл дуэль — мяч продвигается на одну зону; выиграл на половине соперника — гол. Если оба ответили верно, дуэль решает числовой вопрос, и побеждает самый близкий ответ. Если оба ошиблись, будет ещё один вопрос из той же категории; если оба ошиблись и в нём, мяч переходит к сопернику. Защитник, ответивший верно, когда нападающий ошибся, отбирает мяч и продвигает его вперёд, а у самых ворот это сразу гол.",
      "Ничья после десяти раундов? Пенальти: бьющий и вратарь отвечают на один вопрос, и верный ответ быстрее вратаря — это гол. По пять ударов, затем до первого промаха.",
    ],
    pt: [
      "Kick Off é o quiz de futebol 1x1 ao vivo do Quizball. Assim que o rival aparece, os dois escolhem da mesma lista de categorias: cada um veta uma em segredo e depois vocês escolhem em turnos até ter cinco cada um. Uma categoria que um pega não fica para o outro, e cada veto e escolha corre contra o relógio.",
      "Uma moeda decide quem dá a saída. A partida tem dez rodadas, cinco ataques para cada um. No seu ataque você escolhe uma das suas categorias e os dois respondem à mesma pergunta. Ganhe o duelo e a bola avança uma zona; ganhe no campo do rival e é gol. Se os dois acertam, uma pergunta numérica decide o duelo e vence o palpite mais próximo. Se os dois erram, vem mais uma pergunta da mesma categoria; se errarem de novo, a bola troca de lado. Um defensor que acerta quando o atacante erra rouba a bola e avança com ela, e perto do gol isso já é gol.",
      "Empate depois de dez rodadas? Pênaltis: batedor e goleiro respondem à mesma pergunta, e uma resposta certa mais rápida que a do goleiro é gol. Cinco para cada um, depois morte súbita.",
    ],
    de: [
      "Kick Off ist Quizballs Live-Fußballquiz 1 gegen 1. Sobald ihr gepaart seid, wählt ihr beide aus derselben Kategorienliste: Jeder sperrt geheim eine Kategorie, dann wählt ihr abwechselnd, bis jeder fünf hat. Eine Kategorie, die einer nimmt, ist für den anderen weg, und jede Sperre und jede Wahl läuft gegen die Uhr.",
      "Ein Münzwurf entscheidet über den Anstoß. Das Match hat zehn Runden, fünf Angriffe für jeden. Bei deinem Angriff wählst du eine deiner Kategorien, und ihr beantwortet beide dieselbe Frage. Gewinnst du das Duell, rückt der Ball eine Zone vor; gewinnst du es in der gegnerischen Hälfte, ist es ein Tor. Liegt ihr beide richtig, entscheidet eine Schätzfrage das Duell, und die nächste Schätzung gewinnt. Liegt ihr beide falsch, kommt noch eine Frage aus derselben Kategorie; liegt ihr wieder beide falsch, wechselt der Ballbesitz. Ein Verteidiger, der richtig liegt, während der Angreifer falsch liegt, erobert den Ball und trägt ihn nach vorn, und nahe am Tor ist das sofort ein Treffer.",
      "Nach zehn Runden unentschieden? Elfmeterschießen: Schütze und Torwart beantworten dieselbe Frage, und eine richtige Antwort, die schneller ist als die des Torwarts, ist ein Tor. Fünf für jeden, dann Sudden Death.",
    ],
    id: [
      "Kick Off adalah kuis sepak bola 1v1 langsung dari Quizball. Setelah dipertemukan, kalian menyusun pilihan dari daftar kategori yang sama: masing-masing diam-diam melarang satu kategori, lalu bergantian memilih hingga masing-masing punya lima kategori. Kategori yang dipilih salah satu pemain tidak bisa dipilih pemain lainnya, dan setiap larangan serta pilihan dibatasi waktu.",
      "Lempar koin menentukan siapa yang memulai. Pertandingan terdiri dari sepuluh ronde, masing-masing mendapat lima giliran menyerang. Saat menyerang, pilih salah satu kategorimu dan kalian berdua menjawab pertanyaan yang sama. Menangkan duel dan bola maju satu zona di lapangan; menang di area lawan berarti kamu mencetak gol. Jika kalian sama-sama benar, pertanyaan angka menentukan pemenang duel dan tebakan yang paling mendekati menang. Jika kalian sama-sama salah, ada satu pertanyaan lagi dari kategori yang sama; jika salah lagi, penguasaan bola berpindah. Bek yang menjawab benar saat penyerang salah merebut bola dan membawanya maju; jika sudah dekat gawang, itu langsung menjadi gol.",
      "Imbang setelah sepuluh ronde? Adu penalti: penendang dan penjaga gawang menjawab pertanyaan yang sama, dan jawaban benar yang lebih cepat daripada jawaban penjaga gawang menghasilkan gol. Masing-masing mendapat lima tendangan, lalu lanjut ke babak sudden death.",
    ],
    ar: [
      "ضربة البداية هي اختبار Quizball مباشر في كرة القدم بين لاعبين 1v1. بعد مطابقتك مع منافس، يختار كلاكما من القائمة نفسها من الفئات: يحظر كل منكما فئة سرًا، ثم تختاران بالتناوب حتى يكون لدى كل منكما خمس فئات. تُستبعد عن الآخر أي فئة يختارها أحدكما، وتجري كل عمليات الحظر والاختيار في وقت محدد.",
      "تحدد القرعة من يبدأ اللعب. تتكون المباراة من عشر جولات، ولكل لاعب خمس هجمات. في هجومك تختار إحدى فئاتك، ويجيب كلاكما عن السؤال نفسه. اربح المواجهة فتتقدم الكرة منطقة واحدة في الملعب؛ وإذا فزت بها في نصف ملعب منافسك تسجل هدفًا. إذا أجاب كلاكما إجابة صحيحة، يحسم سؤال الأرقام المواجهة ويفوز أقرب تخمين. إذا أخطأتما معًا، تحصلان على سؤال آخر من الفئة نفسها؛ وإذا أخطأتما فيه أيضًا، تنتقل الكرة إلى المنافس. أما المدافع الذي يجيب صحيحًا بينما يخطئ المهاجم فيستولي على الكرة ويتقدم بها، وإذا كان قريبًا من المرمى يسجل هدفًا فورًا.",
      "تعادل بعد عشر جولات؟ ركلات الترجيح: يجيب المسدد وحارس المرمى عن السؤال نفسه، وتُحتسب الإجابة الصحيحة الأسرع من إجابة الحارس هدفًا. خمس ركلات لكل لاعب، ثم الموت المفاجئ.",
    ],
    it: [
      "Kick Off è il quiz di calcio 1 contro 1 in diretta di Quizball. Dopo l’abbinamento, entrambi scegliete dalla stessa lista di categorie: ognuno ne esclude una in segreto, poi scegliete a turno fino ad averne cinque a testa. La categoria scelta da uno non è più disponibile per l’altro e ogni esclusione e scelta va fatta entro il tempo limite.",
      "Il lancio della moneta decide chi attacca per primo. La partita dura dieci turni, con cinque attacchi a testa. Quando attacchi, scegli una delle tue categorie e rispondete entrambi alla stessa domanda. Se vinci la sfida, il pallone avanza di una zona; se vinci nella metà campo avversaria, segni. Se indovinate entrambi, una domanda numerica decide la sfida e vince chi si avvicina di più. Se sbagliate entrambi, arriva un’altra domanda della stessa categoria; se sbagliate ancora, il possesso passa all’avversario. Se il difensore indovina e l’attaccante sbaglia, il difensore recupera il pallone e avanza; vicino alla porta, segna subito.",
      "Pari dopo dieci turni? Si va ai rigori: rigorista e portiere rispondono alla stessa domanda e, se il rigorista indovina prima del portiere, segna. Cinque rigori a testa, poi si va a oltranza.",
    ],
    fr: [
      "Kick Off est le quiz de foot en 1v1 en direct de Quizball. Dès que l’adversaire est trouvé, vous choisissez tous les deux dans la même liste de catégories : chacun en bannit une en secret, puis vous choisissez à tour de rôle jusqu’à en avoir cinq chacun. Une catégorie prise par l’un n’est plus disponible pour l’autre, et chaque bannissement et chaque choix se font contre la montre.",
      "Un tirage à pile ou face désigne qui donne le coup d’envoi. Le match dure dix manches, cinq attaques chacun. Sur ton attaque, tu choisis une de tes catégories et vous répondez tous les deux à la même question. Gagne le duel et le ballon avance d’une zone ; gagne-le dans le camp adverse et tu marques. Si vous avez juste tous les deux, une question à chiffre tranche le duel et la réponse la plus proche gagne. Si vous vous trompez tous les deux, vous avez encore une question de la même catégorie ; si vous la ratez aussi, le ballon change de camp. Un défenseur qui a juste quand l’attaquant se trompe récupère le ballon et le porte vers l’avant, et près du but, c’est but direct.",
      "Égalité après dix manches ? Tirs au but : le tireur et le gardien répondent à la même question, et une bonne réponse plus rapide que celle du gardien vaut un but. Cinq chacun, puis mort subite.",
    ],
    el: [
      "Το Kick Off είναι το ζωντανό ποδοσφαιρικό κουίζ 1 εναντίον 1 του Quizball. Μόλις βρεθεί αντίπαλος, διαλέγετε και οι δύο από την ίδια λίστα κατηγοριών: ο καθένας αποκλείει κρυφά μία και μετά διαλέγετε εναλλάξ μέχρι να έχει ο καθένας πέντε. Μια κατηγορία που παίρνει ο ένας δεν μένει για τον άλλον, και κάθε αποκλεισμός και επιλογή γίνεται με χρόνο.",
      "Ένα κέρμα αποφασίζει ποιος ξεκινά. Ο αγώνας έχει δέκα γύρους, πέντε επιθέσεις ο καθένας. Στην επίθεσή σου διαλέγεις μία από τις κατηγορίες σου και απαντάτε και οι δύο στην ίδια ερώτηση. Κέρδισε τη μονομαχία και η μπάλα προχωρά μία ζώνη· κέρδισέ τη στο μισό του αντιπάλου και σκοράρεις. Αν απαντήσετε και οι δύο σωστά, τη μονομαχία κρίνει μια αριθμητική ερώτηση και κερδίζει η πιο κοντινή απάντηση. Αν κάνετε και οι δύο λάθος, έρχεται άλλη μία ερώτηση από την ίδια κατηγορία· αν κάνετε πάλι λάθος, η μπάλα αλλάζει χέρια. Ένας αμυντικός που απαντά σωστά ενώ ο επιτιθέμενος κάνει λάθος κλέβει την μπάλα και την πάει μπροστά, και κοντά στην εστία αυτό είναι κατευθείαν γκολ.",
      "Ισοπαλία μετά από δέκα γύρους; Πέναλτι: εκτελεστής και τερματοφύλακας απαντούν στην ίδια ερώτηση, και μια σωστή απάντηση πιο γρήγορη από του τερματοφύλακα είναι γκολ. Πέντε ο καθένας, μετά ξαφνικός θάνατος.",
    ],
  },
  "football-treble": {
    en: [
      "Football Treble is a football board game you play online at a table of four, or with friends in a room for 2 to 6 players. Every lap of the board is a season. On a league square you sign one of three footballers from that league; better players cost more and give more points. Two footballers from the same league make a set worth extra points, and rivals who land on that league pay you image rights.",
      "On a challenge square everyone answers the same football question at once: the player who landed there plays for +€100M / −€50M and points, everyone else for +€40M. Every third challenge is a head to head against a rival of your choice, and once someone is one trophy from the treble, challenge cards give double points. Can't afford anyone? A right answer to a free-signing question gets you the cheapest footballer.",
      "Trophies are handed out when you pass New season: the League Cup, the League, then the Champions League, and enough points can win more than one in the same lap. The first treble ends the game after that round: most trophies wins, then points, then money. In a room with friends, choose a quick, normal or long game (about 5, 8 or 12 minutes) and switch on the extra rules for double-ups, release clauses, the season window and red cards for rivals.",
      "Play online to take a seat at a table of four, or open a room and send the link to your friends. Signed-in players win coins at online tables.",
    ],
    ka: [
      "ფეხბურთის ტრებლი საფეხბურთო სამაგიდო თამაშია: თამაშობ ონლაინ, ოთხკაციან მაგიდასთან, ან მეგობრებთან ერთად, 2-დან 6 მოთამაშემდე ოთახში. დაფის ყოველი წრე ერთი სეზონია. ლიგის უჯრაზე ამ ლიგის სამი ფეხბურთელიდან ერთს ირჩევ; უკეთესი ძვირია და მეტ ქულას იძლევა. ერთი ლიგის ორი ფეხბურთელი სეტია და დამატებით ქულებს იძლევა, იმ ლიგის უჯრაზე დამდგარი მეტოქეები კი გამოსახულების უფლებებს გიხდიან.",
      "გამოწვევის უჯრაზე ყველა ერთდროულად პასუხობს ერთსა და იმავე საფეხბურთო კითხვას: ვინც დადგა, თამაშობს +100/−50 მლნ-სა და ქულებზე, დანარჩენები +40 მლნ-ზე. ყოველი მესამე გამოწვევა პირისპირ დუელია შენ მიერ არჩეულ მეტოქესთან, ხოლო როცა ვინმეს ტრებლამდე ერთი თასი აკლია, გამოწვევის ბარათები ორმაგ ქულას იძლევა. ფული არავისთვის გყოფნის? უფასო ხელმოწერის კითხვაზე სწორი პასუხით ყველაზე იაფი ფეხბურთელი შენია.",
      "თასები ახალი სეზონის გავლისას გაიცემა: ლიგის თასი, ლიგა, შემდეგ ჩემპიონთა ლიგა; საკმარისი ქულით ერთ წრეზე რამდენიმესაც მოიგებ. პირველი ტრებლი თამაშს იმ რაუნდის ბოლოს ამთავრებს: იგებს, ვისაც მეტი თასი აქვს, შემდეგ მეტი ქულა, შემდეგ მეტი ფული. მეგობრებთან თამაშისას აირჩიე სწრაფი, ჩვეულებრივი ან გრძელი თამაში (დაახლოებით 5, 8 ან 12 წუთი) და სურვილისამებრ ჩართე დამატებითი წესები: გაორმაგება, საკომპენსაციო, სეზონის ფანჯარა და წითელი ბარათები მეტოქეებისთვის.",
      "ონლაინ თამაშისას ოთხკაციან მაგიდასთან ჯდები, მეგობრებთან სათამაშოდ კი ხსნი ოთახს და უგზავნი ბმულს. ანგარიშით შესული მოთამაშეები ონლაინ მაგიდებთან მონეტებს იგებენ.",
    ],
    es: [
      "El Triplete Futbolero es un juego de mesa de fútbol que se juega en línea, en una mesa de cuatro, o con amigos en una sala de 2 a 6 jugadores. Cada vuelta al tablero es una temporada. En una casilla de liga fichas a uno de tres futbolistas de esa liga; los mejores cuestan más y dan más puntos. Dos futbolistas de la misma liga forman un set que da puntos extra, y los rivales que caen en esa liga te pagan derechos de imagen.",
      "En una casilla de desafío todos responden la misma pregunta de fútbol a la vez: el que cayó juega por +100/−50 M y puntos, el resto por +40 M. Cada tres desafíos hay un mano a mano contra el rival que elijas, y cuando alguien está a un título del triplete, los desafíos dan el doble de puntos. ¿No te alcanza para nadie? Si aciertas la pregunta de fichaje gratis, el futbolista más barato es tuyo.",
      "Los títulos se reparten al pasar por Nueva temporada: Copa de la Liga, Liga y luego Champions, y con puntos suficientes puedes ganar más de uno en la misma vuelta. El primer triplete termina la partida al final de esa ronda: gana quien tenga más títulos, después más puntos y después más dinero. En una sala con amigos, elige partida rápida, normal o larga (unos 5, 8 o 12 minutos) y activa las reglas extra si quieres doblar, cláusulas, ventana de temporada y tarjetas rojas para rivales.",
      "Juega en línea para sentarte en una mesa de cuatro, o abre una sala y manda el enlace a tus amigos. Con la sesión iniciada ganas monedas en las mesas en línea.",
    ],
    tr: [
      "Futbol Treble, online olarak dört kişilik masada ya da 2-6 kişilik bir odada arkadaşlarınla oynadığın bir futbol kutu oyunudur. Tahtadaki her tur bir sezondur. Lig karesinde o ligden üç futbolcudan birini transfer edersin; daha iyi oyuncular daha pahalıdır ve daha çok puan verir. Aynı ligden iki futbolcu ekstra puanlı bir set oluşturur ve o lige gelen rakipler sana imaj hakkı öder.",
      "Meydan okuma karesinde herkes aynı futbol sorusunu aynı anda yanıtlar: karede duran oyuncu +€100M / −€50M ve puan için, diğerleri +€40M için oynar. Her üçüncü meydan okuma, seçtiğin bir rakiple kafa kafayadır; biri treble'a bir kupa kala, meydan okuma kartları çift puan verir. Kimseye paran yetmiyor mu? Bedava transfer sorusunu bilirsen en ucuz futbolcu senin olur.",
      "Kupalar Yeni sezondan geçerken verilir: Lig Kupası, Lig, sonra Şampiyonlar Ligi; yeterli puanla aynı turda birden fazla kupa kazanabilirsin. İlk treble, o raunttan sonra oyunu bitirir: en çok kupa kazanır, sonra puan, sonra para. Arkadaşlarınla odada kısa, normal ya da uzun oyun seç (yaklaşık 5, 8 ya da 12 dakika) ve istersen ikiye katlama, fesih bedeli, sezon penceresi ve rakiplere kırmızı kart için ek kuralları aç.",
      "Dört kişilik bir masaya oturmak için online oyna ya da bir oda açıp bağlantıyı arkadaşlarına gönder. Giriş yapan oyuncular online masalarda coin kazanır.",
    ],
    ru: [
      "Футбольный требл — футбольная настольная игра: играй онлайн за столом на четверых или с друзьями в комнате на 2–6 игроков. Каждый круг по полю — один сезон. На клетке лиги ты подписываешь одного из трёх футболистов этой лиги; чем лучше игрок, тем он дороже и тем больше очков даёт. Двое футболистов из одной лиги составляют комплект с дополнительными очками, а соперники, попавшие на эту лигу, платят тебе за права на имидж.",
      "На клетке вызова все одновременно отвечают на один футбольный вопрос: тот, кто встал на клетку, играет на +€100M / −€50M и очки, остальные — на +€40M. Каждый третий вызов — один на один с соперником по твоему выбору, а когда кому-то остаётся один трофей до требла, карточки вызова дают двойные очки. Никто не по карману? Верный ответ на вопрос о бесплатном подписании приносит самого дешёвого футболиста.",
      "Трофеи вручают при прохождении «Нового сезона»: Кубок лиги, Лига, затем Лига чемпионов, и при достаточном числе очков можно выиграть несколько за один круг. Первый требл завершает игру после этого раунда: побеждает тот, у кого больше трофеев, затем очков, затем денег. В комнате с друзьями выбери короткую, обычную или длинную игру (около 5, 8 или 12 минут) и при желании включи дополнительные правила: удвоение, отступные, окно сезона и красные карточки для соперников.",
      "Играй онлайн за столом на четверых или открой комнату и отправь ссылку друзьям. Игроки с аккаунтом получают монеты за онлайн-столами.",
    ],
    pt: [
      "Tríplice do Futebol é um jogo de tabuleiro de futebol para jogar online, numa mesa de quatro, ou com amigos numa sala de 2 a 6 jogadores. Cada volta no tabuleiro é uma temporada. Numa casa de liga você contrata um de três jogadores daquela liga; os melhores custam mais e dão mais pontos. Dois jogadores da mesma liga formam um conjunto que vale pontos extras, e os rivais que caem nessa liga pagam direitos de imagem para você.",
      "Numa casa de desafio, todos respondem à mesma pergunta de futebol ao mesmo tempo: quem caiu na casa joga por +€100M / −€50M e pontos, os demais por +€40M. Todo terceiro desafio é um mano a mano contra o rival que você escolher, e quando alguém está a um troféu da tríplice, as cartas de desafio valem pontos em dobro. Sem dinheiro para ninguém? Acerte a pergunta de contratação grátis e o jogador mais barato é seu.",
      "Os troféus são entregues ao passar pela Nova temporada: Copa da Liga, Liga e depois Liga dos Campeões, e com pontos suficientes dá para ganhar mais de um na mesma volta. A primeira tríplice encerra o jogo ao fim daquela rodada: vence quem tiver mais troféus, depois mais pontos, depois mais dinheiro. Numa sala com amigos, escolha um jogo rápido, normal ou longo (cerca de 5, 8 ou 12 minutos) e ative as regras extras se quiser dobrar, cláusulas, janela da temporada e cartões vermelhos para rivais.",
      "Jogue online para sentar numa mesa de quatro, ou abra uma sala e mande o link para os amigos. Quem entra na conta ganha moedas nas mesas online.",
    ],
    de: [
      "Fußball-Triple ist ein Fußball-Brettspiel, das du online an einem Vierertisch oder mit Freunden in einem Raum für 2 bis 6 Spieler spielst. Jeder Umlauf ist eine Saison. Auf einem Liga-Feld verpflichtest du einen von drei Fußballern dieser Liga; bessere Spieler kosten mehr und geben mehr Punkte. Zwei Fußballer aus derselben Liga bilden ein Set mit Extrapunkten, und Gegner, die auf dieser Liga landen, zahlen dir Bildrechte.",
      "Auf einem Herausforderungsfeld beantworten alle gleichzeitig dieselbe Fußballfrage: Wer dort steht, spielt um +€100M / −€50M und Punkte, alle anderen um +€40M. Jede dritte Herausforderung ist ein Mann gegen Mann gegen einen Gegner deiner Wahl, und sobald jemand einen Titel vom Triple entfernt ist, geben Herausforderungskarten doppelte Punkte. Kannst du dir niemanden leisten? Eine richtige Antwort auf die Frage für eine kostenlose Verpflichtung bringt dir den günstigsten Fußballer.",
      "Titel gibt es beim Passieren von Neue Saison: Ligapokal, Liga, dann Champions League, und mit genug Punkten holst du mehrere im selben Umlauf. Das erste Triple beendet das Spiel nach dieser Runde: Die meisten Titel gewinnen, dann Punkte, dann Geld. Wähle im Raum mit Freunden ein kurzes, normales oder langes Spiel (etwa 5, 8 oder 12 Minuten) und schalte bei Bedarf die Extraregeln ein: Verdoppeln, Ausstiegsklauseln, Saisonfenster und Rote Karten für Gegner.",
      "Spiel online an einem Vierertisch oder öffne einen Raum und schick deinen Freunden den Link. Angemeldete Spieler gewinnen an Online-Tischen Coins.",
    ],
    id: [
      "Treble adalah permainan papan sepak bola yang dimainkan online di meja berisi empat pemain, atau bersama teman di ruang untuk 2 sampai 6 pemain. Setiap putaran papan adalah satu musim. Di petak liga, rekrut satu dari tiga pemain sepak bola dari liga tersebut; pemain yang lebih bagus harganya lebih mahal dan memberi lebih banyak poin. Dua pemain sepak bola dari liga yang sama membentuk satu set bernilai poin ekstra, dan rival yang berhenti di liga itu membayar royalti hak citra kepadamu.",
      "Di petak tantangan, semua pemain menjawab kuis sepak bola yang sama sekaligus: pemain yang berhenti di sana bermain untuk +€100M / −€50M dan poin, sementara pemain lain bermain untuk +€40M. Setiap tantangan ketiga adalah duel langsung melawan rival pilihanmu, dan begitu seseorang hanya butuh satu trofi lagi untuk meraih treble, kartu tantangan memberi poin dua kali lipat. Tidak mampu membeli siapa pun? Jawab benar pertanyaan rekrutmen gratis untuk mendapatkan pemain termurah.",
      "Trofi dibagikan saat kamu melewati petak Musim baru: Piala Liga, liga, lalu Liga Champions. Poin yang cukup bisa memberimu lebih dari satu trofi dalam satu putaran. Treble pertama mengakhiri permainan setelah ronde itu: pemenang ditentukan dari jumlah trofi terbanyak, lalu poin, lalu uang. Di ruang bersama teman, pilih permainan cepat, normal, atau panjang (sekitar 5, 8, atau 12 menit), lalu aktifkan aturan tambahan untuk pemain ganda, klausul pelepasan, jendela transfer musim, dan kartu merah bagi rival.",
      "Main online untuk duduk di meja berisi empat pemain, atau buka ruang dan kirim tautannya ke teman-temanmu. Pemain yang masuk ke akun mendapat koin di meja online.",
    ],
    ar: [
      "ثلاثية كرة القدم لعبة لوحية تلعبها عبر الإنترنت على طاولة من أربعة لاعبين، أو مع أصدقائك في غرفة تتسع من لاعبين اثنين إلى 6 لاعبين. كل دورة حول اللوحة تمثل موسمًا. في مربع الدوري، تعاقد مع لاعب واحد من بين ثلاثة لاعبين من ذلك الدوري؛ اللاعبون الأفضل تكلفتهم أعلى ويمنحون نقاطًا أكثر. يشكل لاعبان من الدوري نفسه مجموعة تمنح نقاطًا إضافية، ويدفع لك المنافسون الذين يحلون في ذلك المربع حقوق الصور.",
      "في مربع التحدي، يجيب الجميع عن السؤال الكروي نفسه في آن واحد: اللاعب الذي وصل إلى المربع يلعب على +€100M / −€50M ونقاط، أما الآخرون فيلعبون على +€40M. كل تحدٍ ثالث مواجهة مباشرة ضد منافس تختاره، وعندما يصبح أحد اللاعبين على بُعد كأس واحد من الثلاثية، تمنح بطاقات التحدي نقاطًا مضاعفة. لا تستطيع تحمل كلفة أي لاعب؟ تمنحك الإجابة الصحيحة عن سؤال التعاقد المجاني أرخص لاعب.",
      "تُمنح الكؤوس عند مرورك بمربع الموسم الجديد: كأس الرابطة، ثم الدوري، ثم دوري أبطال أوروبا، ويمكن للنقاط الكافية أن تفوز بأكثر من كأس في الدورة نفسها. تنهي أول ثلاثية المباراة بعد تلك الجولة: يفوز الأكثر تتويجًا، ثم الأكثر نقاطًا، ثم الأكثر مالًا. في غرفة مع الأصدقاء، اختر مباراة سريعة أو عادية أو طويلة (نحو 5 أو 8 أو 12 دقيقة)، وفعّل القواعد الإضافية للمضاعفات وشروط التحرير ونافذة الموسم والبطاقات الحمراء للمنافسين.",
      "العب عبر الإنترنت لتجلس إلى طاولة من أربعة لاعبين، أو افتح غرفة وأرسل الرابط إلى أصدقائك. يفوز اللاعبون المسجّلون بالعملات على طاولات الإنترنت.",
    ],
    it: [
      "Triplete è un gioco da tavolo di calcio che si gioca online, a un tavolo da quattro, o con gli amici in una stanza da 2 a 6 giocatori. Ogni giro del tabellone corrisponde a una stagione. Sulla casella di un campionato, ingaggi uno dei tre calciatori di quel campionato; i più forti costano di più e danno più punti. Due calciatori dello stesso campionato formano una coppia che vale punti extra, e se un avversario finisce su quel campionato ti paga i diritti d’immagine.",
      "Sulla casella sfida, tutti rispondono insieme alla stessa domanda di calcio: chi è finito sulla casella gioca per +€100M / −€50M e punti, mentre tutti gli altri giocano per +€40M. Ogni tre sfide affronti un avversario a tua scelta e, quando a qualcuno manca un solo trofeo per completare il tris, le carte sfida valgono il doppio dei punti. Non puoi permetterti nessuno? Rispondi correttamente a una domanda per l’ingaggio gratuito e ottieni il calciatore meno costoso.",
      "I trofei vengono assegnati quando passi alla Nuova stagione: prima la Coppa di Lega, poi il campionato e infine la Champions League. Con abbastanza punti puoi vincerne più di uno nello stesso giro. Il primo tris conclude la partita dopo quel turno: vince chi ha più trofei, poi chi ha più punti e infine chi ha più soldi. In una stanza con gli amici, scegli una partita veloce, normale o lunga (circa 5, 8 o 12 minuti) e attiva le regole aggiuntive per i doppioni, le clausole rescissorie, la finestra di mercato e le espulsioni degli avversari.",
      "Gioca online per sederti a un tavolo da quattro, oppure apri una stanza e manda il link agli amici. Chi ha effettuato l’accesso vince monete ai tavoli online.",
    ],
    fr: [
      "Le Triplé du Foot est un jeu de plateau de foot qui se joue en ligne, à une table de quatre, ou entre amis dans un salon de 2 à 6 joueurs. Chaque tour de plateau est une saison. Sur une case de ligue, tu recrutes l’un des trois footballeurs de cette ligue ; les meilleurs coûtent plus cher et rapportent plus de points. Deux footballeurs de la même ligue forment un set qui rapporte des points en plus, et les rivaux qui tombent sur cette ligue te paient des droits à l’image.",
      "Sur une case défi, tout le monde répond en même temps à la même question de foot : le joueur tombé sur la case joue pour +€100M / −€50M et des points, les autres pour +€40M. Un défi sur trois est un face à face contre le rival de ton choix, et dès que quelqu’un est à un trophée du triplé, les cartes défi donnent le double de points. Pas les moyens de recruter ? Une bonne réponse à la question de recrutement gratuit t’offre le footballeur le moins cher.",
      "Les trophées sont remis en passant par Nouvelle saison : Coupe de la Ligue, Ligue, puis Ligue des champions, et avec assez de points tu peux en gagner plusieurs dans le même tour de plateau. Le premier triplé met fin à la partie à la fin de cette manche : le plus de trophées l’emporte, puis les points, puis l’argent. Dans un salon entre amis, choisis une partie courte, normale ou longue (environ 5, 8 ou 12 minutes) et active les règles en plus si tu veux doubler, les clauses, la fenêtre de saison et les cartons rouges pour les rivaux.",
      "Joue en ligne pour prendre place à une table de quatre, ou ouvre un salon et envoie le lien à tes amis. Les joueurs connectés gagnent des pièces aux tables en ligne.",
    ],
    el: [
      "Το Ποδοσφαιρικό Τρεμπλ είναι ένα ποδοσφαιρικό επιτραπέζιο που παίζεται online, σε τραπέζι τεσσάρων, ή με φίλους σε δωμάτιο για 2 έως 6 παίκτες. Κάθε κύκλος στο ταμπλό είναι μια σεζόν. Σε τετράγωνο πρωταθλήματος υπογράφεις έναν από τρεις παίκτες αυτού του πρωταθλήματος· οι καλύτεροι κοστίζουν περισσότερο και δίνουν περισσότερους βαθμούς. Δύο παίκτες από το ίδιο πρωτάθλημα κάνουν σετ με επιπλέον βαθμούς, και οι αντίπαλοι που πέφτουν σε αυτό το πρωτάθλημα σου πληρώνουν δικαιώματα εικόνας.",
      "Σε τετράγωνο πρόκλησης όλοι απαντούν ταυτόχρονα στην ίδια ποδοσφαιρική ερώτηση: όποιος πάτησε το τετράγωνο παίζει για +€100M / −€50M και βαθμούς, οι υπόλοιποι για +€40M. Κάθε τρίτη πρόκληση είναι μονομαχία με αντίπαλο της επιλογής σου, και όταν κάποιος απέχει ένα τρόπαιο από το τρεμπλ, οι κάρτες πρόκλησης δίνουν διπλούς βαθμούς. Δεν έχεις χρήματα για κανέναν; Μια σωστή απάντηση στην ερώτηση δωρεάν μεταγραφής σου φέρνει τον φθηνότερο παίκτη.",
      "Τα τρόπαια μοιράζονται όταν περνάς τη Νέα σεζόν: Λιγκ Καπ, Πρωτάθλημα, μετά Τσάμπιονς Λιγκ, και με αρκετούς βαθμούς κερδίζεις περισσότερα από ένα στον ίδιο κύκλο. Το πρώτο τρεμπλ τελειώνει το παιχνίδι μετά από αυτόν τον γύρο: κερδίζει όποιος έχει τα περισσότερα τρόπαια, μετά βαθμούς, μετά χρήματα. Σε δωμάτιο με φίλους διάλεξε σύντομο, κανονικό ή μεγάλο παιχνίδι (περίπου 5, 8 ή 12 λεπτά) και άνοιξε, αν θέλεις, τους επιπλέον κανόνες: διπλασιασμό, ρήτρες, μεταγραφικό παράθυρο και κόκκινες κάρτες για αντιπάλους.",
      "Παίξε online για να καθίσεις σε τραπέζι τεσσάρων ή άνοιξε δωμάτιο και στείλε τον σύνδεσμο στους φίλους σου. Οι συνδεδεμένοι παίκτες κερδίζουν νομίσματα στα online τραπέζια.",
    ],
  },
};

export const FOOTBALL_CHESS_PAGE_DETAILS: PageDetails | null = process.env.NEXT_PUBLIC_S3_FOOTBALL_CHESS === "1" ? {
    en: [
      "Football Chess is a tactics game on a 9 × 11 pitch with seven players a side. Choose one of six formations, move your players around your own half, and set how much the computer knows and how well it plays. A match is 20 rounds over 90 minutes.",
      "Each round you have 30 seconds to plan up to three moves while the computer plans in secret. Then you both answer the same football question in 12 seconds. Right means your moves happen, wrong means they don't. If you are both right, both plans play and the faster answer moves first: the faster side makes all three moves, the slower side only two. Both wrong: nothing happens. A move that is no longer possible when its turn comes is skipped.",
      "Anyone can go anywhere; the position only changes how well. Wingers are the fastest, defenders tackle from any side, playmakers pass over players, strikers are the best finishers, and the goalkeeper saves any shot aimed straight at him. To shoot, aim at one of the three goal squares: the goal shows how fast your right answer must be, and a slow answer sends the shot wide.",
      "Ranked 1v1 matches against other players are on the way. Today you play in your browser against the computer, with no account needed.",
    ],
    ka: [
      "ფეხბურთის ჭადრაკი ტაქტიკური თამაშია 9 × 11 მოედანზე, შვიდ-შვიდი მოთამაშით. აირჩიე ექვსი სქემიდან ერთი, მოთამაშეები საკუთარ ნახევარზე გადაადგილე და დააყენე, რამდენი იცის კომპიუტერმა და რამდენად კარგად თამაშობს. მატჩი 20 რაუნდია, 90 წუთი.",
      "ყოველ რაუნდში 30 წამი გაქვს სამამდე სვლის დასაგეგმად, კომპიუტერი კი ამავე დროს ფარულად გეგმავს. შემდეგ ორივე 12 წამში პასუხობთ ერთსა და იმავე საფეხბურთო კითხვას. სწორი პასუხი — შენი სვლები სრულდება, არასწორი — არა. თუ ორივე სწორია, ორივე გეგმა სრულდება და უფრო სწრაფი პასუხი პირველი მოძრაობს: სწრაფი მხარე სამივე სვლას აკეთებს, ნელი — მხოლოდ ორს. ორივე შეცდა — არაფერი ხდება. სვლა, რომელიც თავის რიგზე უკვე შეუძლებელია, გამოტოვდება.",
      "ნებისმიერ მოთამაშეს ყველგან შეუძლია წასვლა; პოზიცია მხოლოდ იმას ცვლის, რამდენად კარგად. ვინგერი ყველაზე სწრაფია, მცველი ნებისმიერი მხრიდან ერკინება, პლეიმეიკერი მოთამაშეებზე გადაცემას აკეთებს, თავდამსხმელი საუკეთესო დამრტყმელია, მეკარე კი ყოველთვის იგერიებს პირდაპირ მისკენ დარტყმულ ბურთს. დასარტყმელად დაუმიზნე კარის სამი უჯრიდან ერთს: კარი აჩვენებს, რამდენად სწრაფი უნდა იყოს სწორი პასუხი, ნელი პასუხით კი ბურთი ასცდება.",
      "სხვა მოთამაშეებთან რეიტინგული 1-1 მატჩები მალე დაემატება. ახლა თამაშობ ბრაუზერში კომპიუტერის წინააღმდეგ, ანგარიშის გარეშე.",
    ],
    es: [
      "El Ajedrez Futbolero es un juego de táctica en un campo de 9 × 11 con siete jugadores por lado. Elige una de seis formaciones, mueve a tus jugadores por tu propio campo y decide cuánto sabe la computadora y lo bien que juega. Un partido son 20 rondas en 90 minutos.",
      "En cada ronda tienes 30 segundos para planear hasta tres jugadas mientras la computadora planea en secreto. Luego los dos responden la misma pregunta de fútbol en 12 segundos. Si aciertas, tus jugadas se hacen; si fallas, no. Si aciertan los dos, se juegan ambos planes y la respuesta más rápida mueve primero: el más rápido hace las tres jugadas y el más lento solo dos. Si fallan los dos, no pasa nada. Una jugada que ya no es posible cuando le toca se salta.",
      "Cualquiera puede ir a cualquier parte; la posición solo cambia lo bien que lo hace. Los extremos son los más rápidos, los defensas entran desde cualquier lado, los mediapuntas pasan por encima de los jugadores, los delanteros son los mejores definidores y el portero para cualquier tiro directo hacia él. Para tirar, apunta a una de las tres casillas de la portería: la portería muestra lo rápido que debe ser tu acierto, y si tardas el tiro se va fuera.",
      "Los partidos clasificatorios 1 contra 1 con otros jugadores llegarán pronto. Hoy juegas en el navegador contra la computadora, sin cuenta.",
    ],
    tr: [
      "Futbol Satrancı, 9 × 11 sahada takım başına yedi oyuncuyla oynanan bir taktik oyunudur. Altı dizilişten birini seç, oyuncularını kendi yarı sahanda yerleştir ve bilgisayarın ne kadar bildiğini ve ne kadar iyi oynadığını ayarla. Bir maç 90 dakikada 20 turdur.",
      "Her turda bilgisayar gizlice plan yaparken senin en fazla üç hamle planlamak için 30 saniyen var. Sonra ikiniz de aynı futbol sorusunu 12 saniyede yanıtlarsınız. Doğruysa hamlelerin oynanır, yanlışsa oynanmaz. İkiniz de doğru bilirseniz iki plan da oynanır ve hızlı cevap önce hareket eder: hızlı taraf üç hamlenin hepsini, yavaş taraf sadece ikisini yapar. İkiniz de yanılırsanız hiçbir şey olmaz. Sırası geldiğinde artık mümkün olmayan hamle atlanır.",
      "Herkes her yere gidebilir; mevki sadece ne kadar iyi yaptığını değiştirir. Kanat oyuncuları en hızlısıdır, defans oyuncuları her yönden top kapar, oyun kurucular oyuncuların üzerinden pas atar, forvetler en iyi bitiricilerdir ve kaleci doğrudan kendisine çekilen her şutu kurtarır. Şut için kalenin üç karesinden birine nişan al: kale, doğru cevabının ne kadar hızlı olması gerektiğini gösterir; geç kalırsan şut auta gider.",
      "Diğer oyunculara karşı dereceli 1'e 1 maçlar yolda. Şimdilik tarayıcında bilgisayara karşı, hesap olmadan oynarsın.",
    ],
    ru: [
      "Футбольные шахматы — тактическая игра на поле 9 × 11, по семь игроков в команде. Выбери одну из шести схем, расставь игроков на своей половине и настрой, сколько знает компьютер и насколько хорошо он играет. Матч — 20 раундов за 90 минут.",
      "Каждый раунд у тебя 30 секунд, чтобы спланировать до трёх ходов, пока компьютер тайно планирует свои. Затем вы оба за 12 секунд отвечаете на один и тот же футбольный вопрос. Верно — твои ходы выполняются, неверно — нет. Если оба ответили верно, играют оба плана, и первым ходит тот, кто ответил быстрее: быстрый делает все три хода, медленный — только два. Оба ошиблись — ничего не происходит. Ход, который к своей очереди уже невозможен, пропускается.",
      "Любой игрок может пойти куда угодно; позиция меняет только то, насколько хорошо у него это получается. Вингеры самые быстрые, защитники отбирают мяч с любой стороны, плеймейкеры пасуют через головы, нападающие лучше всех завершают атаки, а вратарь отражает любой удар прямо в него. Чтобы ударить, целься в одну из трёх клеток ворот: ворота показывают, насколько быстрым должен быть верный ответ, а при медленном ответе мяч летит мимо.",
      "Рейтинговые матчи 1 на 1 с другими игроками скоро появятся. Сейчас ты играешь в браузере против компьютера, без аккаунта.",
    ],
    pt: [
      "Xadrez do Futebol é um jogo de tática num campo de 9 × 11 com sete jogadores de cada lado. Escolha uma de seis formações, mova seus jogadores pelo próprio campo e defina quanto o computador sabe e quão bem ele joga. Uma partida tem 20 rodadas em 90 minutos.",
      "A cada rodada você tem 30 segundos para planejar até três jogadas enquanto o computador planeja em segredo. Depois os dois respondem à mesma pergunta de futebol em 12 segundos. Acertou, suas jogadas acontecem; errou, não. Se os dois acertam, os dois planos acontecem e a resposta mais rápida se move primeiro: o mais rápido faz as três jogadas, o mais lento só duas. Os dois erraram: nada acontece. Uma jogada que não é mais possível quando chega a vez dela é pulada.",
      "Qualquer um pode ir a qualquer lugar; a posição só muda o quão bem ele faz isso. Os pontas são os mais rápidos, os zagueiros desarmam de qualquer lado, os meias passam por cima dos jogadores, os atacantes são os melhores finalizadores e o goleiro defende qualquer chute direto nele. Para chutar, mire numa das três casas do gol: o gol mostra o quão rápida a sua resposta certa precisa ser, e se demorar o chute sai.",
      "Partidas ranqueadas 1x1 contra outros jogadores estão a caminho. Hoje você joga no navegador contra o computador, sem conta.",
    ],
    de: [
      "Fußball-Schach ist ein Taktikspiel auf einem 9 × 11 Spielfeld mit sieben Spielern pro Team. Wähle eine von sechs Formationen, stell deine Spieler in der eigenen Hälfte um und lege fest, wie viel der Computer weiß und wie gut er spielt. Ein Match hat 20 Runden über 90 Minuten.",
      "In jeder Runde hast du 30 Sekunden, um bis zu drei Züge zu planen, während der Computer geheim plant. Dann beantwortet ihr beide dieselbe Fußballfrage in 12 Sekunden. Richtig heißt: deine Züge passieren, falsch heißt: nicht. Liegt ihr beide richtig, laufen beide Pläne, und die schnellere Antwort zieht zuerst: Die schnellere Seite macht alle drei Züge, die langsamere nur zwei. Beide falsch: Nichts passiert. Ein Zug, der nicht mehr möglich ist, wenn er dran ist, entfällt.",
      "Jeder kann überallhin; die Position ändert nur, wie gut. Flügelspieler sind die schnellsten, Verteidiger tacklen von jeder Seite, Spielmacher passen über Spieler hinweg, Stürmer sind die besten Abschlussspieler, und der Torwart hält jeden Schuss direkt auf ihn. Zum Schießen zielst du auf eines der drei Torfelder: Das Tor zeigt, wie schnell deine richtige Antwort sein muss, und bei einer langsamen Antwort geht der Schuss vorbei.",
      "Ranked-Matches 1 gegen 1 gegen andere Spieler sind unterwegs. Heute spielst du im Browser gegen den Computer, ohne Konto.",
    ],
    id: [
      "Catur Sepak Bola adalah permainan taktik di lapangan 9 × 11 dengan tujuh pemain di setiap tim. Pilih satu dari enam formasi, gerakkan pemain di area sendiri, dan atur seberapa banyak komputer tahu tentang permainan serta seberapa baik ia bermain. Pertandingan berlangsung selama 20 ronde dalam 90 menit.",
      "Setiap ronde, kamu punya 30 detik untuk merencanakan hingga tiga gerakan sementara komputer menyusun rencananya secara rahasia. Lalu kalian berdua menjawab kuis sepak bola yang sama dalam 12 detik. Jawaban benar menjalankan gerakanmu, jawaban salah tidak. Jika kalian sama-sama benar, kedua rencana dijalankan dan jawaban yang lebih cepat bergerak lebih dulu: pihak yang lebih cepat melakukan ketiga gerakan, pihak yang lebih lambat hanya dua. Jika sama-sama salah, tidak ada yang terjadi. Gerakan yang sudah tidak mungkin dilakukan saat gilirannya tiba akan dilewati.",
      "Pemain mana pun bisa bergerak ke mana saja; posisi hanya memengaruhi kemampuannya. Pemain sayap paling cepat, bek bisa merebut bola dari sisi mana pun, pengatur serangan bisa mengoper melewati pemain, penyerang paling piawai menyelesaikan peluang, dan penjaga gawang menepis setiap tembakan yang langsung mengarah kepadanya. Untuk menembak, bidik salah satu dari tiga kotak gawang: gawang menunjukkan seberapa cepat kamu harus menjawab dengan benar, dan jawaban yang lambat membuat tembakan melenceng.",
      "Pertandingan peringkat 1v1 melawan pemain lain akan segera hadir. Saat ini kamu bermain di browser melawan komputer tanpa perlu akun.",
    ],
    ar: [
      "شطرنج كرة القدم لعبة تكتيكية على ملعب 9 × 11، بسبعة لاعبين لكل فريق. اختر خطة من ست خطط، وحرك لاعبيك في نصف ملعبك، وحدد مستوى معرفة الكمبيوتر وجودة لعبه. تتكون المباراة من 20 جولة على مدى 90 دقيقة.",
      "لديك 30 ثانية في كل جولة للتخطيط لما يصل إلى ثلاث تحركات، بينما يخطط الكمبيوتر سرًا. ثم تجيبان عن السؤال الكروي نفسه خلال 12 ثانية. الإجابة الصحيحة تنفذ تحركاتك، والخاطئة لا تنفذها. إذا أجبتما إجابة صحيحة، تُنفذ الخطتان وتمنح الإجابة الأسرع أسبقية التحرك: ينفذ الطرف الأسرع التحركات الثلاث، والأبطأ تحركتين فقط. إذا أخطأتما معًا، فلا يحدث شيء. يُتخطى أي تحرك لم يعد ممكنًا عند حلول دوره.",
      "يمكن لأي لاعب التحرك إلى أي مكان؛ ومركزه يؤثر فقط في مدى إجادته. الأجنحة هم الأسرع، والمدافعون ينفذون التدخل من أي جهة، وصناع اللعب يمررون الكرة فوق اللاعبين، والمهاجمون الأفضل في إنهاء الهجمات، وحارس المرمى يصد أي تسديدة موجهة إليه مباشرة. للتسديد، صوب نحو أحد مربعات المرمى الثلاثة: يحدد المرمى مدى سرعة الإجابة الصحيحة المطلوبة، والإجابة البطيئة تجعل التسديدة خارج المرمى.",
      "المباريات المصنفة 1v1 ضد لاعبين آخرين قادمة. اليوم تلعب في متصفحك ضد الكمبيوتر، دون الحاجة إلى حساب.",
    ],
    it: [
      "Scacchi di calcio è un gioco tattico su un campo da 9 × 11 con sette calciatori per squadra. Scegli una delle sei formazioni, muovi i tuoi calciatori nella tua metà campo e imposta quanto il computer conosce il calcio e quanto bene gioca. La partita dura 20 turni, per un totale di 90 minuti.",
      "A ogni turno hai 30 secondi per pianificare fino a tre mosse mentre il computer pianifica in segreto. Poi rispondete entrambi alla stessa domanda di calcio in 12 secondi. Se indovini, le tue mosse vengono eseguite; se sbagli, no. Se indovinate entrambi, si eseguono entrambi i piani e la risposta più veloce muove per prima: la squadra più rapida fa tutte e tre le mosse, l’altra solo due. Se sbagliate entrambi, non succede nulla. Una mossa che non è più possibile quando arriva il suo turno viene saltata.",
      "Ogni calciatore può andare ovunque: la posizione cambia solo l’efficacia. Le ali sono le più veloci, i difensori contrastano da ogni lato, i registi passano il pallone sopra gli avversari, gli attaccanti sono i migliori finalizzatori e il portiere para ogni tiro diretto verso di lui. Per tirare, scegli uno dei tre riquadri della porta: la porta indica quanto deve essere veloce la tua risposta esatta; se rispondi troppo lentamente, il tiro finisce fuori.",
      "Presto potrai giocare partite 1 contro 1 in classifica contro altri giocatori. Per ora giochi nel browser contro il computer, senza bisogno di un account.",
    ],
    fr: [
      "Les Échecs du Foot sont un jeu de tactique sur un terrain de 9 × 11 avec sept joueurs par équipe. Choisis l’une des six formations, déplace tes joueurs dans ta moitié de terrain et règle ce que sait l’ordinateur et son niveau de jeu. Un match dure 20 manches sur 90 minutes.",
      "À chaque manche, tu as 30 secondes pour prévoir jusqu’à trois coups pendant que l’ordinateur prépare les siens en secret. Puis vous répondez tous les deux à la même question de foot en 12 secondes. Bonne réponse : tes coups se jouent ; mauvaise : non. Si vous avez juste tous les deux, les deux plans se jouent et la réponse la plus rapide bouge en premier : le plus rapide joue ses trois coups, le plus lent seulement deux. Deux mauvaises réponses : rien ne se passe. Un coup qui n’est plus possible quand vient son tour est sauté.",
      "Tout le monde peut aller partout ; le poste change seulement l’efficacité. Les ailiers sont les plus rapides, les défenseurs taclent de tous les côtés, les meneurs passent par-dessus les joueurs, les attaquants sont les meilleurs finisseurs et le gardien arrête tout tir droit sur lui. Pour tirer, vise l’une des trois cases du but : le but indique à quelle vitesse ta bonne réponse doit tomber, et une réponse trop lente envoie le tir à côté.",
      "Les matchs classés en 1v1 contre d’autres joueurs arrivent bientôt. Aujourd’hui, tu joues dans ton navigateur contre l’ordinateur, sans compte.",
    ],
    el: [
      "Το Ποδοσφαιρικό Σκάκι είναι παιχνίδι τακτικής σε γήπεδο 9 × 11 με επτά παίκτες ανά ομάδα. Διάλεξε έναν από έξι σχηματισμούς, μετακίνησε τους παίκτες στο δικό σου μισό και ρύθμισε πόσα ξέρει ο υπολογιστής και πόσο καλά παίζει. Ένας αγώνας έχει 20 γύρους σε 90 λεπτά.",
      "Σε κάθε γύρο έχεις 30 δευτερόλεπτα να σχεδιάσεις έως τρεις κινήσεις, ενώ ο υπολογιστής σχεδιάζει κρυφά. Μετά απαντάτε και οι δύο στην ίδια ποδοσφαιρική ερώτηση σε 12 δευτερόλεπτα. Σωστή απάντηση: οι κινήσεις σου γίνονται· λάθος: όχι. Αν απαντήσετε και οι δύο σωστά, παίζονται και τα δύο σχέδια και η πιο γρήγορη απάντηση κινείται πρώτη: η πιο γρήγορη πλευρά κάνει και τις τρεις κινήσεις, η πιο αργή μόνο δύο. Λάθος και οι δύο: δεν γίνεται τίποτα. Μια κίνηση που δεν είναι πια δυνατή όταν έρθει η σειρά της παραλείπεται.",
      "Όλοι μπορούν να πάνε παντού· η θέση αλλάζει μόνο το πόσο καλά. Οι εξτρέμ είναι οι πιο γρήγοροι, οι αμυντικοί κάνουν τάκλιν από κάθε πλευρά, οι πλέιμεϊκερ πασάρουν πάνω από παίκτες, οι επιθετικοί είναι οι καλύτεροι εκτελεστές και ο τερματοφύλακας αποκρούει κάθε σουτ κατευθείαν πάνω του. Για σουτ, σημάδεψε ένα από τα τρία τετράγωνα της εστίας: η εστία δείχνει πόσο γρήγορη πρέπει να είναι η σωστή σου απάντηση, και αν αργήσεις το σουτ φεύγει άουτ.",
      "Αγώνες κατάταξης 1v1 με άλλους παίκτες έρχονται σύντομα. Προς το παρόν παίζεις στον browser με τον υπολογιστή, χωρίς λογαριασμό.",
    ],
  } : null;

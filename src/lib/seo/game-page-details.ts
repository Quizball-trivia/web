import type { SeoPageLocale } from "./game-pages";
import { SEASON_3_ENABLED } from "@/lib/config";
import { SEASON3_PAGE_DETAILS } from "./season3-game-pages";

/**
 * The body copy of each published game page (rules, scoring, limits, tips),
 * server-rendered above the practice engine. Keyed by the game-pages.ts slug.
 * A page is only published (public-games.ts `page: true`) once it has a body
 * here in every locale — templated pages with five strings are not indexed.
 */
const LIVE_GAME_PAGE_DETAILS: Record<string, Partial<Record<SeoPageLocale, string[]>>> = {
  ranked: {
    en: [
      "Ranked is Quizball's competitive mode: a live one-against-one football trivia match against a real opponent, played for ranked points (RP). Three categories are drawn from the catalogue; each player bans one, and the match is played in the category that survives. Twelve questions in two halves, with a category re-draw at half-time.",
      "Every question is a possession battle. Both players answer the same question; the faster correct answer wins ground on the pitch. Push the ball to the opponent's goal line to earn a shot, and a shot that beats the keeper is a goal. If the score is level at full time the match goes to penalties: a question decides every kick.",
      "Winning earns RP and moves you up the tiers, from Academy to the top divisions; losing costs RP. New accounts play three placement matches before they get a tier. Your matches, win rate and rank live on the leaderboard, and the weekend competition takes its qualification points from ranked play.",
      "The training match on this page is a guided version of exactly that flow: the same ban phase, the same possession rounds and a penalty shoot-out, against CoachBot, with hints at every step. It awards nothing and is not saved. Ranked itself needs an account.",
    ],
    ka: [
      "რეიტინგული Quizball-ის შეჯიბრებითი რეჟიმია: ლაივ ერთი ერთზე საფეხბურთო ტრივია ნამდვილი მეტოქის წინააღმდეგ, რეიტინგული ქულებისთვის (RP). კატალოგიდან სამი კატეგორია ვარდება; თითოეული მოთამაშე ერთს ბანავს და მატჩი გადარჩენილ კატეგორიაში თამაშდება. თორმეტი კითხვა ორ ტაიმად, შესვენებაზე კატეგორიების ხელახალი გათამაშებით.",
      "ყოველი კითხვა ფლობისთვის ბრძოლაა. ორივე მოთამაშე ერთსა და იმავე კითხვას პასუხობს; უფრო სწრაფი სწორი პასუხი მოედანზე ადგილს იგებს. მიიტანე ბურთი მეტოქის კარის ხაზამდე, რომ დარტყმა მოიპოვო; მეკარისთვის მოგებული დარტყმა გოლია. თუ მატჩი ფრედ დასრულდა, პენალტები იწყება: ყოველ დარტყმას კითხვა წყვეტს.",
      "მოგება RP-ს გაძლევს და ტიერებში გწევს, აკადემიიდან უმაღლეს დივიზიონებამდე; წაგება RP-ს გაკლებს. ახალი ანგარიში ტიერის მიღებამდე სამ საკვალიფიკაციო მატჩს თამაშობს. შენი მატჩები, მოგების პროცენტი და ადგილი ლიდერბორდზე ჩანს, ხოლო შაბათ-კვირის შეჯიბრი საკვალიფიკაციო ქულებს რეიტინგული თამაშიდან იღებს.",
      "ამ გვერდის საწვრთნელი მატჩი ზუსტად ამ პროცესის მინიშნებებიანი ვერსიაა: იგივე ბანის ფაზა, იგივე ფლობის რაუნდები და პენალტების სერია CoachBot-ის წინააღმდეგ. ის არაფერს გაძლევს და არ ინახება. თავად რეიტინგულს ანგარიში სჭირდება.",
    ],
    es: [
      "«¿Quién sabe más de fútbol? 1v1» es el modo competitivo de Quizball: un partido de trivia de fútbol uno contra uno, en vivo, contra un rival real, jugado por puntos de clasificación (RP). Se sortean tres categorías del catálogo; cada jugador veta una y el partido se juega en la que sobrevive. Doce preguntas en dos tiempos, con un nuevo sorteo de categoría en el descanso.",
      "Cada pregunta es una batalla por la posesión. Los dos responden la misma pregunta; la respuesta correcta más rápida gana terreno en el campo. Lleva el balón hasta la línea de gol del rival para ganar un disparo, y un disparo que supera al portero es gol. Si el marcador está igualado al final, el partido se decide en los penaltis: una pregunta decide cada lanzamiento.",
      "Ganar da RP y te sube de nivel, desde Academia hasta las divisiones más altas; perder resta RP. Una cuenta nueva juega tres partidos de colocación antes de recibir un nivel. Tus partidos, tu porcentaje de victorias y tu puesto aparecen en la clasificación, y la competición del fin de semana toma sus puntos de clasificación del modo clasificatorio.",
      "El partido de entrenamiento de esta página es una versión guiada de ese mismo flujo: la misma fase de vetos, las mismas rondas de posesión y una tanda de penaltis contra CoachBot, con pistas en cada paso. No otorga nada y no se guarda. El modo clasificatorio en sí requiere una cuenta.",
    ],
    tr: [
      "1v1 Futbol Bilgi Yarışması, Quizball'un dereceli rekabet modudur: gerçek bir rakibe karşı canlı, bire bir futbol bilgi maçı, dereceli puan (RP) için oynanır. Katalogdan üç kategori çekilir; her oyuncu birini yasaklar ve maç kalan kategoride oynanır. İki devrede on iki soru, devre arasında yeni kategori çekilişiyle.",
      "Her soru bir top hakimiyeti mücadelesidir. İki oyuncu da aynı soruyu cevaplar; daha hızlı doğru cevap sahada yer kazandırır. Topu rakibin kale çizgisine kadar götürerek şut hakkı kazan; kaleciyi geçen şut goldür. Maç sonunda skor eşitse penaltılara gidilir: her vuruşu bir soru belirler.",
      "Kazanmak RP kazandırır ve seni Akademi'den üst liglere doğru yükseltir; kaybetmek RP götürür. Yeni hesaplar bir kademe almadan önce üç yerleştirme maçı oynar. Maçların, kazanma oranın ve sıran liderlik tablosunda görünür; hafta sonu yarışması da katılım puanlarını dereceli maçlardan alır.",
      "Bu sayfadaki antrenman maçı tam olarak bu akışın yönlendirmeli sürümüdür: aynı yasak aşaması, aynı top hakimiyeti turları ve CoachBot'a karşı bir penaltı serisi, her adımda ipuçlarıyla. Hiçbir şey kazandırmaz ve kaydedilmez. Dereceli modun kendisi hesap gerektirir.",
    ],
    ru: [
      "Рейтинговый режим — соревновательный режим Quizball: живой футбольный квиз 1 на 1 с реальным соперником, где на кону рейтинговые очки (RP). Из общего списка случайно выбираются три категории; каждый игрок запрещает одну, а матч проходит в оставшейся. Двенадцать вопросов в двух таймах, а в перерыве категории выбираются заново.",
      "Каждый вопрос — борьба за владение мячом. Оба игрока отвечают на один и тот же вопрос; тот, кто быстрее ответит правильно, продвигается по полю. Доведи мяч до линии ворот соперника, чтобы пробить по воротам. Если мяч пройдёт мимо вратаря, это гол. При ничьей в основное время матч переходит в серию пенальти: каждый удар решает один вопрос.",
      "За победу ты получаешь RP и поднимаешься по дивизионам — от Академии до высших лиг; за поражение теряешь RP. Новые игроки проходят три отборочных матча, прежде чем получить дивизион. Твои матчи, процент побед и место видны в рейтинге, а очки для участия в соревновании выходного дня начисляются за рейтинговые матчи.",
      "Тренировочный матч на этой странице — пошаговая версия того же режима: та же фаза запрета категорий, те же раунды борьбы за владение и серия пенальти против CoachBot, с подсказками на каждом шаге. Наград за него нет, результат не сохраняется. Для рейтингового режима нужен аккаунт.",
    ],
    pt: [
      "Quem sabe mais de futebol? Quiz 1v1 online é o modo competitivo do Quizball: uma partida de perguntas e respostas sobre futebol, ao vivo, contra um adversário real, valendo pontos do ranking (RP). Três categorias são sorteadas do catálogo; cada jogador veta uma, e a partida acontece na categoria que sobra. São doze perguntas em dois tempos, com novo sorteio de categoria no intervalo.",
      "Cada pergunta é uma disputa pela posse de bola. Os dois jogadores respondem à mesma pergunta; quem acerta primeiro avança pelo campo. Leve a bola até a linha do gol adversário para ganhar uma chance de chute; se a bola passar pelo goleiro, é gol. Se o placar terminar empatado no tempo normal, a partida vai para os pênaltis: uma pergunta decide cada cobrança.",
      "Vencer rende RP e faz você subir de divisão, da Academia até as divisões principais; perder custa RP. Contas novas disputam três partidas de classificação antes de receber uma divisão. Suas partidas, seu aproveitamento e sua posição aparecem no ranking, e a competição do fim de semana usa os pontos de classificação conquistados no modo ranqueado.",
      "A partida de treino desta página é uma versão guiada desse mesmo fluxo: a mesma fase de veto, as mesmas rodadas de posse de bola e uma disputa de pênaltis contra o CoachBot, com dicas em cada etapa. Ela não dá recompensas nem é salva. O modo ranqueado exige uma conta.",
    ],
    de: [
      "Ranked ist der kompetitive Modus von Quizball: ein live gespieltes Fußballquiz-Match eins gegen eins gegen einen echten Gegner, bei dem du Ranked-Punkte (RP) sammelst. Aus dem Katalog werden drei Kategorien gezogen; jeder Spieler schließt eine aus, und gespielt wird in der übrig gebliebenen. Zwölf Fragen in zwei Halbzeiten, mit einer neuen Kategorie-Auswahl zur Pause.",
      "Jede Frage ist ein Zweikampf um den Ballbesitz. Beide Spieler beantworten dieselbe Frage; die schnellere richtige Antwort bringt dich auf dem Platz nach vorn. Bring den Ball bis zur Torlinie des Gegners, um zum Schuss zu kommen. Geht der Ball am Torwart vorbei, zählt das als Tor. Steht es nach der regulären Spielzeit unentschieden, folgt das Elfmeterschießen: Über jeden Schuss entscheidet eine Frage.",
      "Ein Sieg bringt RP und führt dich durch die Stufen bis in die höchsten Ligen; bei einer Niederlage verlierst du RP. Neue Spieler spielen zunächst drei Platzierungsspiele, bevor sie einer Stufe zugeordnet werden. Deine Matches, Siegquote und Rang findest du in der Rangliste. Der Wettbewerb am Wochenende bezieht seine Qualifikationspunkte aus Ranked-Spielen.",
      "Das Trainings-Match auf dieser Seite führt dich durch genau diesen Ablauf: dieselbe Ausschlussphase, dieselben Ballbesitz-Runden und ein Elfmeterschießen gegen CoachBot, mit Hinweisen bei jedem Schritt. Es gibt keine Belohnung und wird nicht gespeichert. Für Ranked brauchst du ein Konto.",
    ],
    it: [
      "In Classificata sfidi un altro tifoso in un quiz di calcio in diretta, uno contro uno, con punti classifica (RP) in palio. Si estraggono tre categorie dal catalogo; ciascun giocatore ne esclude una e la partita si gioca nella categoria rimasta. Dodici domande in due tempi, con una nuova estrazione della categoria all’intervallo.",
      "Ogni domanda è una sfida per il possesso palla. Entrambi i giocatori rispondono alla stessa domanda; chi risponde correttamente per primo avanza sul campo. Porta il pallone fino alla linea di porta avversaria per conquistare un tiro: se supera il portiere, è gol. Se il punteggio è in parità al termine dei tempi regolamentari, si va ai rigori: una domanda decide ogni tiro.",
      "Vincendo guadagni RP e sali di livello, dall’Accademia alle divisioni più alte; perdendo, cedi RP. I nuovi account disputano tre partite di piazzamento prima di ricevere un livello. La classifica mostra le tue partite, la percentuale di vittorie e il tuo piazzamento. La competizione del fine settimana assegna i punti di qualificazione in base ai risultati in Classificata.",
      "La partita di allenamento in questa pagina riproduce lo stesso flusso in versione guidata: la stessa fase di esclusione, gli stessi turni di possesso e la stessa serie di rigori. Giochi contro CoachBot e ricevi indizi a ogni passaggio. Non assegna premi e non viene salvata. Per giocare in Classificata serve un account.",
    ],
    fr: [
      "Le Duel classé est le mode compétitif de Quizball : un quiz de foot en direct, en un contre un face à un vrai adversaire, pour des points de classement (RP). Trois catégories sont tirées du catalogue ; chaque joueur en exclut une, puis le match se joue dans la catégorie restante. Douze questions en deux mi-temps, avec un nouveau tirage de catégorie à la pause.",
      "Chaque question est une lutte pour la possession. Les deux joueurs répondent à la même question ; le plus rapide à répondre correctement gagne du terrain. Fais avancer le ballon jusqu’à la ligne de but adverse pour obtenir une frappe ; si le gardien est battu, c’est un but. En cas d’égalité à la fin du temps réglementaire, le match se joue aux tirs au but : une question décide de chaque tir.",
      "Une victoire rapporte des RP et te fait monter dans les divisions, de l’Académie jusqu’aux plus hautes ; une défaite te fait perdre des RP. Les nouveaux comptes disputent 3 matchs de placement avant d’obtenir un rang. Tes matchs, ton taux de victoire et ton rang figurent au classement, et la compétition du week-end attribue ses points de qualification grâce aux parties classées.",
      "La manche d’entraînement de cette page te guide dans ce même déroulement : la phase d’exclusion, les manches de possession et une séance de tirs au but contre CoachBot, avec des indices à chaque étape. Elle ne rapporte rien et n’est pas sauvegardée. Le Duel classé nécessite un compte.",
    ],
    el: [
      "Ο Αγώνας κατάταξης είναι ο ανταγωνιστικός τρόπος παιχνιδιού του Quizball: ένα ζωντανό ποδοσφαιρικό κουίζ ένας εναντίον ενός με πραγματικό αντίπαλο, για βαθμούς κατάταξης (RP). Επιλέγονται τυχαία τρεις κατηγορίες από τον κατάλογο· κάθε παίκτης αποκλείει μία και ο αγώνας παίζεται στην κατηγορία που μένει. Δώδεκα ερωτήσεις σε δύο ημίχρονα, με νέα επιλογή κατηγορίας στην ανάπαυλα.",
      "Κάθε ερώτηση είναι μάχη για την κατοχή. Και οι δύο παίκτες απαντούν στην ίδια ερώτηση· η ταχύτερη σωστή απάντηση κερδίζει έδαφος. Στείλε την μπάλα στη γραμμή της αντίπαλης εστίας για να σου δοθεί σουτ· αν το σουτ νικήσει τον τερματοφύλακα, είναι γκολ. Αν το σκορ είναι ισόπαλο στη λήξη, ο αγώνας κρίνεται στα πέναλτι: μία ερώτηση καθορίζει κάθε εκτέλεση.",
      "Οι νίκες δίνουν RP και σε ανεβάζουν στις κατηγορίες, από την Ακαδημία ως τις κορυφαίες κατηγορίες· οι ήττες αφαιρούν RP. Οι νέοι λογαριασμοί παίζουν τρεις αγώνες κατάταξης πριν αποκτήσουν κατηγορία. Οι αγώνες σου, το ποσοστό νικών και η θέση σου εμφανίζονται στην κατάταξη, ενώ η διοργάνωση του Σαββατοκύριακου δίνει βαθμούς πρόκρισης από τους αγώνες κατάταξης.",
      "Η προπόνηση σε αυτή τη σελίδα σε καθοδηγεί στην ίδια ακριβώς ροή: ίδια φάση αποκλεισμού, ίδιοι γύροι κατοχής και διαδικασία πέναλτι απέναντι στο CoachBot, με βοήθεια σε κάθε βήμα. Δεν απονέμει τίποτα και δεν αποθηκεύεται. Ο Αγώνας κατάταξης απαιτεί λογαριασμό.",
    ],
  },
  "football-tic-tac-toe": {
    en: [
      "Football Tic Tac Toe is played on a three-by-three grid. Each row and each column carries a category: a club, a nation, a league, a trophy or a manager. Every square therefore stands for two categories at once, and you claim it by naming a footballer who fits both, for example a Brazilian who played for Chelsea.",
      "Turns are timed. Type a name, and the game accepts surnames, full names, common nicknames and small typos. If nobody can fill the square you can pass, and a board with no winning line left is a draw. Close matches are settled as a best-of-three series so a lucky board does not decide the day.",
      "The practice round on this page plays against a bot with the same rules. Signed-in players face real opponents in the app, keep their record and earn ranked points; guest practice awards nothing and is not saved.",
    ],
    ka: [
      "საფეხბურთო იქს-ნული სამზე სამ ბადეზე თამაშდება. ყოველ სტრიქონსა და სვეტს თავისი კატეგორია აქვს: კლუბი, ქვეყანა, ლიგა, ტროფეი ან მწვრთნელი. უჯრა ორ კატეგორიას ერთდროულად ნიშნავს და მას იკავებ, თუ დაასახელებ ფეხბურთელს, რომელიც ორივეს ერგება — მაგალითად ბრაზილიელს, რომელიც ჩელსიში თამაშობდა.",
      "სვლები დროზეა. ჩაწერე სახელი — მიიღება გვარი, სრული სახელი, ცნობილი მეტსახელი და მცირე შეცდომები. თუ უჯრას ვერავინ ავსებს, შეგიძლია გამოტოვო; ბადე, სადაც გამარჯვების ხაზი აღარ დარჩა, ფრეა. თანაბარი მატჩები სამიდან საუკეთესო სერიით წყდება.",
      "ამ გვერდის სავარჯიშო რაუნდი ბოტის წინააღმდეგ თამაშდება იმავე წესებით. ავტორიზებული მოთამაშეები აპლიკაციაში ნამდვილ მეტოქეებს ხვდებიან, ინახავენ სტატისტიკას და აგროვებენ რეიტინგულ ქულებს; სტუმრის სავარჯიშო არაფერს არ ითვლის და არ ინახება.",
    ],
    es: [
      "El tres en raya futbolero se juega en una cuadrícula de tres por tres. Cada fila y cada columna tiene una categoría: un club, un país, una liga, un trofeo o un entrenador. Cada casilla representa dos categorías a la vez y la conquistas nombrando a un futbolista que cumpla ambas, por ejemplo un brasileño que jugó en el Chelsea.",
      "Los turnos tienen tiempo. Escribe un nombre: se aceptan apellidos, nombres completos, apodos habituales y erratas pequeñas. Si nadie puede llenar una casilla puedes pasar, y un tablero sin línea ganadora posible es empate. Los partidos igualados se resuelven al mejor de tres.",
      "La ronda de práctica de esta página se juega contra un bot con las mismas reglas. Los jugadores registrados se enfrentan a rivales reales en la app, guardan su historial y ganan puntos de clasificación; la práctica de invitado no otorga nada y no se guarda.",
    ],
    tr: [
      "Futbol XOX (Tic Tac Toe) üçe üç bir ızgarada oynanır. Her satır ve her sütun bir kategori taşır: bir kulüp, bir ülke, bir lig, bir kupa ya da bir teknik direktör. Böylece her kare aynı anda iki kategoriyi temsil eder; kareyi, ikisine de uyan bir futbolcunun adını yazarak alırsın, örneğin Chelsea'de oynamış bir Brezilyalı.",
      "Turlar süreye bağlıdır. Bir isim yaz; oyun soyadları, tam adları, yaygın lakapları ve küçük yazım hatalarını kabul eder. Kareyi kimse dolduramazsa pas geçebilirsin; kazanan bir çizgi kalmayan tahta beraberliktir. Yakın maçlar, şanslı bir tahta günü belirlemesin diye üç maçlık seri olarak oynanır.",
      "Bu sayfadaki alıştırma turu aynı kurallarla bir bota karşı oynanır. Giriş yapmış oyuncular uygulamada gerçek rakiplerle karşılaşır, sicilini korur ve dereceli puan kazanır; misafir alıştırması hiçbir şey kazandırmaz ve kaydedilmez.",
    ],
    ru: [
      "Футбольные крестики-нолики играют на поле три на три. Каждой строке и каждому столбцу соответствует категория: клуб, сборная, лига, трофей или тренер. Значит, каждая клетка сочетает сразу две категории. Чтобы занять её, назови футболиста, который подходит под обе, например бразильца, игравшего за «Челси».",
      "На каждый ход даётся ограниченное время. Введи имя: игра принимает фамилии, полные имена, распространённые прозвища и небольшие опечатки. Если никто не может заполнить клетку, можно пропустить ход. Если на поле больше нельзя собрать выигрышную линию, это ничья. Равные матчи играют до двух побед, чтобы исход не зависел от удачной раскладки.",
      "В тренировочном раунде на этой странице ты играешь против бота по тем же правилам. Игроки, выполнившие вход, встречаются в приложении с реальными соперниками, сохраняют статистику и зарабатывают рейтинговые очки; тренировка в режиме гостя не даёт наград и не сохраняется.",
    ],
    pt: [
      "Jogo da velha de futebol é disputado em uma grade de três por três. Cada linha e cada coluna tem uma categoria: um clube, uma seleção, uma liga, um troféu ou um técnico. Cada casa representa duas categorias ao mesmo tempo, e você a conquista ao dizer o nome de um jogador que se encaixe nas duas, como um brasileiro que jogou no Chelsea.",
      "As jogadas têm tempo limitado. Digite um nome; o jogo aceita sobrenomes, nomes completos, apelidos conhecidos e pequenos erros de digitação. Se ninguém conseguir preencher uma casa, você pode passar; se não houver mais nenhuma linha vencedora possível, dá empate. Partidas equilibradas são decididas em uma série melhor de três, para uma grade de sorte não definir o dia.",
      "A rodada de treino desta página é contra um bot e segue as mesmas regras. No app, jogadores conectados enfrentam adversários reais, mantêm seu histórico e ganham pontos do ranking; o treino como visitante não dá recompensas nem é salvo.",
    ],
    de: [
      "Fußball Tic Tac Toe wird auf einem 3×3-Feld gespielt. Jede Zeile und jede Spalte steht für eine Kategorie: Verein, Nation, Liga, Trophäe oder Trainer. Jedes Feld verbindet also zwei Kategorien. Du bekommst es, indem du einen Spieler nennst, auf den beide zutreffen, zum Beispiel einen Deutschen, der für Chelsea gespielt hat.",
      "Die Züge sind zeitlich begrenzt. Tippe einen Namen ein: Das Spiel akzeptiert Nachnamen, vollständige Namen, gängige Spitznamen und kleine Tippfehler. Wer ein Feld nicht ausfüllen kann, darf passen; gibt es keine mögliche Gewinnlinie mehr, endet die Partie unentschieden. Enge Partien werden als Best-of-three-Serie entschieden, damit nicht ein glückliches Feld den Tag bestimmt.",
      "In der Übungsrunde auf dieser Seite spielst du nach denselben Regeln gegen einen Bot. Angemeldete Spieler treten in der App gegen echte Gegner an, behalten ihren Spielverlauf und sammeln Ranked-Punkte. Als Gast erhältst du für die Übung keine Belohnung; sie wird nicht gespeichert.",
    ],
    it: [
      "Il Tris di calcio si gioca su una griglia di tre caselle per tre. A ogni riga e colonna è associata una categoria: una squadra, una nazionale, un campionato, un trofeo o un allenatore. Ogni casella corrisponde quindi a due categorie e la conquisti indicando un calciatore che soddisfa entrambe, per esempio un brasiliano che ha giocato nel Chelsea.",
      "I turni sono a tempo. Scrivi un nome: il gioco accetta cognomi, nomi completi, soprannomi comuni e piccoli errori di battitura. Se nessuno riesce a completare una casella, puoi passare; se sulla griglia non resta alcuna linea vincente, la partita finisce in pareggio. Le sfide equilibrate si decidono al meglio delle tre partite, così una griglia fortunata non decide la giornata.",
      "La partita di allenamento in questa pagina si gioca contro un bot con le stesse regole. Nell’app, i giocatori che hanno effettuato l’accesso sfidano avversari reali, mantengono il proprio record e guadagnano punti classifica. La partita di prova come ospite non assegna premi e non viene salvata.",
    ],
    fr: [
      "Le Morpion foot se joue sur un plateau de 3 × 3. Chaque ligne et chaque colonne correspond à une catégorie : un club, une sélection, un championnat, un trophée ou un entraîneur. Chaque case associe donc deux catégories. Pour la prendre, cite un joueur qui correspond aux deux, par exemple un Brésilien qui a joué à Chelsea.",
      "Les tours sont chronométrés. Saisis un nom : le jeu accepte les noms de famille, les noms complets, les surnoms courants et les petites fautes de frappe. Si personne ne peut remplir une case, tu peux passer ; s’il ne reste aucune ligne gagnante possible, la partie est nulle. Les matchs serrés se jouent au meilleur des 3 manches, pour qu’un plateau chanceux ne décide pas de la journée.",
      "Sur cette page, la manche d’entraînement se joue contre un bot, avec les mêmes règles. Dans l’app, les joueurs connectés affrontent de vrais adversaires, conservent leur historique et gagnent des points de classement ; l’entraînement en mode invité ne rapporte rien et n’est pas sauvegardé.",
    ],
    el: [
      "Η Ποδοσφαιρική τρίλιζα παίζεται σε ταμπλό 3×3. Κάθε σειρά και κάθε στήλη αντιστοιχεί σε μια κατηγορία: σύλλογος, εθνική ομάδα, πρωτάθλημα, τρόπαιο ή προπονητής. Κάθε τετράγωνο συνδυάζει δύο κατηγορίες και το κατακτάς ονομάζοντας έναν ποδοσφαιριστή που ταιριάζει και στις δύο, για παράδειγμα έναν Βραζιλιάνο που έπαιξε στην Τσέλσι.",
      "Οι γύροι έχουν χρονικό όριο. Γράψε ένα όνομα: το παιχνίδι δέχεται επώνυμα, πλήρη ονόματα, συνηθισμένα παρατσούκλια και μικρά ορθογραφικά λάθη. Αν κανείς δεν μπορεί να συμπληρώσει το τετράγωνο, μπορείς να πας πάσο· αν δεν απομένει νικητήρια γραμμή, η παρτίδα είναι ισόπαλη. Οι αμφίρροποι αγώνες κρίνονται σε σειρά καλύτερου των τριών, ώστε μια τυχερή διάταξη να μη χαλάσει τη μέρα.",
      "Η προπόνηση αυτής της σελίδας παίζεται με bot και τους ίδιους κανόνες. Οι συνδεδεμένοι παίκτες αντιμετωπίζουν πραγματικούς αντιπάλους στην εφαρμογή, κρατούν το ιστορικό τους και κερδίζουν βαθμούς κατάταξης· η προπόνηση ως επισκέπτης δεν απονέμει τίποτα και δεν αποθηκεύεται.",
    ],
  },
  auction: {
    en: [
      "Football Auction is a bidding game for up to four managers. Footballers come up one at a time, hidden behind clues about their career, position and value. Managers bid from a shared starting budget; the highest bid when the hammer falls signs the player, and the clues reveal who you really bought.",
      "The aim is a complete line-up in the chosen formation. Overpay early and you will be outbid for the players you need later; wait too long and the good ones are gone. When every squad is full, teams are rated and the best complete team wins the round.",
      "The practice auction on this page runs against bots with virtual budget and no saved result. In the app, signed-in players bid against real managers, earn coins and climb the auction rank.",
    ],
    ka: [
      "საფეხბურთო აუქციონი ოთხ მენეჯერამდე ვაჭრობის თამაშია. ფეხბურთელები სათითაოდ გამოდიან მინიშნებების უკან — კარიერა, პოზიცია, ღირებულება. მენეჯერები საერთო საწყისი ბიუჯეტიდან ვაჭრობენ; ჩაქუჩის დაცემისას მაქსიმალური ფსონი ფეხბურთელს იძენს და მინიშნებები ამხელს, ვინ იყიდე.",
      "მიზანი არჩეულ სქემაში სრული შემადგენლობაა. ადრე გადაიხადე მეტი — მოგვიანებით საჭირო ფეხბურთელებზე გაგასწრებენ; დიდხანს დაელოდე — კარგები წავლენ. როცა ყველა გუნდი შევსებულია, გუნდები ფასდება და საუკეთესო სრული გუნდი იგებს.",
      "ამ გვერდის სავარჯიშო აუქციონი ბოტების წინააღმდეგ ვირტუალური ბიუჯეტით თამაშდება და შედეგი არ ინახება. აპლიკაციაში ავტორიზებული მოთამაშეები ნამდვილ მენეჯერებთან ვაჭრობენ, აგროვებენ ქოინებს და ადიან აუქციონის რეიტინგში.",
    ],
    es: [
      "La subasta de fútbol es un juego de pujas para hasta cuatro mánagers. Los futbolistas salen uno a uno, ocultos tras pistas sobre su carrera, posición y valor. Los mánagers pujan con un presupuesto inicial común; la puja más alta al caer el martillo ficha al jugador y las pistas revelan a quién compraste.",
      "El objetivo es un once completo en la formación elegida. Si pagas de más al principio te superarán en las pujas por los jugadores que necesitas después; si esperas demasiado, los buenos se habrán ido. Cuando todas las plantillas están completas, se valoran los equipos y gana el mejor equipo completo.",
      "La subasta de práctica de esta página se juega contra bots con presupuesto virtual y sin resultado guardado. En la app, los jugadores registrados pujan contra mánagers reales, ganan monedas y suben en el rango de subasta.",
    ],
    tr: [
      "Futbol Müzayedesi dört menajere kadar oynanan bir açık artırma oyunudur. Futbolcular teker teker, kariyerleri, mevkileri ve değerleri hakkındaki ipuçlarının arkasına gizlenmiş olarak gelir. Menajerler ortak bir başlangıç bütçesinden teklif verir; tokmak indiğinde en yüksek teklif oyuncuyu alır ve ipuçları kimi aldığını ortaya çıkarır.",
      "Amaç, seçilen dizilişte eksiksiz bir kadro kurmaktır. Erken aşamada fazla öde, sonra ihtiyacın olan oyuncularda geride kalırsın; çok bekle, iyiler gider. Her kadro dolduğunda takımlar puanlanır ve en iyi eksiksiz takım turu kazanır.",
      "Bu sayfadaki alıştırma müzayedesi sanal bütçeyle botlara karşı oynanır ve sonuç kaydedilmez. Uygulamada giriş yapmış oyuncular gerçek menajerlere karşı teklif verir, jeton kazanır ve müzayede sıralamasında yükselir.",
    ],
    ru: [
      "Футбольный аукцион — игра для четырёх менеджеров. Футболисты появляются по одному, скрытые за подсказками об их карьере, позиции и стоимости. Менеджеры делают предложения из общего стартового бюджета. Когда молоток опускается, игрок достаётся тому, кто предложил больше всех, а подсказки раскрывают, кого ты приобрёл.",
      "Цель — собрать полный состав под выбранную схему. Переплатишь в начале — позже соперники перебьют твои предложения за нужных игроков; будешь ждать слишком долго — лучших разберут. Когда все составы собраны, команды получают оценки, и раунд выигрывает лучший полный состав.",
      "В тренировочном аукционе на этой странице ты играешь против ботов с виртуальным бюджетом, результат не сохраняется. В приложении игроки, выполнившие вход, соревнуются за футболистов с реальными менеджерами, зарабатывают монеты и поднимаются в рейтинге аукциона.",
    ],
    pt: [
      "Leilão de jogadores é um jogo de lances para até quatro técnicos. Os jogadores de futebol aparecem um por vez, escondidos por dicas sobre carreira, posição e valor. Os técnicos dão lances a partir de um orçamento inicial compartilhado; quando o martelo bate, o maior lance leva o jogador, e as dicas revelam quem você comprou.",
      "O objetivo é montar uma escalação completa na formação escolhida. Se pagar demais no começo, outros técnicos podem levar os jogadores de que você vai precisar depois; se esperar muito, os melhores já terão saído. Quando todos os elencos estiverem completos, os times serão avaliados e o melhor vence a rodada.",
      "O leilão de treino desta página é contra bots, usa um orçamento virtual e não salva o resultado. No app, jogadores conectados dão lances contra técnicos reais, ganham moedas e sobem no ranking do leilão.",
    ],
    de: [
      "Fußball-Auktion ist ein Bietspiel für bis zu vier Trainer. Nacheinander erscheint jeweils ein Spieler, verborgen hinter Hinweisen zu seiner Karriere, Position und seinem Wert. Die Trainer bieten aus einem gemeinsamen Startbudget. Fällt der Hammer, bekommt der Spieler mit dem höchsten Gebot den Zuschlag; die Hinweise zeigen, wen du tatsächlich verpflichtet hast.",
      "Ziel ist eine vollständige Aufstellung in der gewählten Formation. Bietest du früh zu viel, werden dir später die Spieler weggeschnappt, die du brauchst. Wartest du zu lange, sind die guten Spieler weg. Sobald alle Kader voll sind, werden die Mannschaften bewertet und die beste vollständige Mannschaft gewinnt die Runde.",
      "Die Übungsauktion auf dieser Seite läuft gegen Bots, mit virtuellem Budget und ohne gespeichertes Ergebnis. In der App bieten angemeldete Spieler gegen echte Trainer, sammeln Münzen und steigen in der Auktionsrangliste auf.",
    ],
    it: [
      "Asta è un gioco di offerte per un massimo di quattro partecipanti. I calciatori vengono proposti uno alla volta, nascosti da indizi sulla carriera, sul ruolo e sul valore. I partecipanti fanno offerte a partire da un budget condiviso; quando il martelletto cala, chi ha offerto di più si aggiudica il calciatore e gli indizi rivelano chi ha acquistato.",
      "L’obiettivo è completare la formazione titolare nel modulo scelto. Se spendi troppo all’inizio, gli altri ti supereranno per i calciatori che ti servono più avanti; se aspetti troppo, i migliori saranno già stati acquistati. Quando tutte le rose sono al completo, le squadre vengono valutate e vince il turno la migliore formazione completa.",
      "L’asta di allenamento in questa pagina si svolge contro dei bot, con un budget virtuale e senza salvare il risultato. Nell’app, i giocatori che hanno effettuato l’accesso fanno offerte contro partecipanti reali, guadagnano monete e salgono nella classifica dell’Asta.",
    ],
    fr: [
      "Enchères foot est un jeu d’offres pour 4 entraîneurs maximum. Les joueurs apparaissent un par un, cachés derrière des indices sur leur carrière, leur poste et leur valeur. Les entraîneurs font des offres à partir d’un budget commun ; au coup de marteau, le joueur rejoint l’équipe qui a fait l’offre la plus élevée, et les indices révèlent qui tu as recruté.",
      "Avec la formation choisie, ton objectif est de composer un onze complet. Si tu proposes trop tôt un montant élevé, tes adversaires peuvent obtenir les joueurs qu’il te faudra ensuite ; si tu attends trop, les meilleurs seront partis. Quand tous les effectifs sont complets, les équipes sont évaluées et le meilleur onze remporte la manche.",
      "Sur cette page, la partie d’entraînement se déroule contre des bots avec un budget virtuel, sans résultat sauvegardé. Dans l’app, les joueurs connectés font des offres face à de vrais entraîneurs, gagnent des pièces et montent dans le classement des Enchères foot.",
    ],
    el: [
      "Η Δημοπρασία ποδοσφαιριστών είναι παιχνίδι δημοπρασίας για έως τέσσερις προπονητές. Οι ποδοσφαιριστές εμφανίζονται ένας ένας, κρυμμένοι πίσω από στοιχεία για την καριέρα, τη θέση και την αξία τους. Οι προπονητές κάνουν προσφορές από κοινό αρχικό απόθεμα νομισμάτων· η υψηλότερη προσφορά όταν κλείσει η δημοπρασία αποκτά τον παίκτη, και τα στοιχεία αποκαλύπτουν ποιον πήρες.",
      "Στόχος είναι να συμπληρώσεις ενδεκάδα με τον σχηματισμό που διάλεξες. Αν ξοδέψεις πολλά από νωρίς, θα σου λείψουν νομίσματα για τους παίκτες που χρειάζεσαι μετά· αν περιμένεις πολύ, οι καλοί θα έχουν φύγει. Όταν συμπληρωθούν όλα τα ρόστερ, οι ομάδες αξιολογούνται και κερδίζει η καλύτερη πλήρης ομάδα.",
      "Η προπόνηση στη δημοπρασία αυτής της σελίδας γίνεται απέναντι σε bot, με εικονικά νομίσματα και χωρίς αποθηκευμένο αποτέλεσμα. Στην εφαρμογή, οι συνδεδεμένοι παίκτες κάνουν προσφορές απέναντι σε πραγματικούς προπονητές, κερδίζουν νομίσματα και ανεβαίνουν στην κατάταξη της δημοπρασίας.",
    ],
  },
  "money-drop": {
    en: [
      "Money Drop starts you with a virtual bankroll and five football questions. Every question has four possible answers, and you spread your money across the answers you believe in. Money placed on wrong answers drops through the trapdoors; money on the right answer stays with you.",
      "Confidence pays: putting everything on one answer keeps the whole stack if you are right and loses it all if you are wrong. Splitting protects you but shrinks what you keep. Lifelines can remove two wrong answers, reveal a clue or skip a question once each.",
      "Your score is what is left after the fifth drop. The practice round uses a sample question set; the daily game in the app has a fresh set every day, awards coins for what you keep and counts towards your streak.",
    ],
    ka: [
      "Money Drop ვირტუალური ბანკითა და ხუთი საფეხბურთო კითხვით იწყება. ყოველ კითხვას ოთხი შესაძლო პასუხი აქვს და ფულს იმ პასუხებზე ანაწილებ, რომლებსაც ენდობი. არასწორ პასუხებზე დადებული ფული ლუქებში ცვივა; სწორზე დადებული შენ გრჩება.",
      "თავდაჯერებულობა ფასობს: ყველაფერი ერთ პასუხზე — მთელი ბანკი გრჩება, თუ მართალი ხარ, და ყველაფერს კარგავ, თუ ცდები. განაწილება გიცავს, მაგრამ ამცირებს შენარჩუნებულს. დამხმარეები ერთხელ შლიან ორ არასწორ პასუხს, აჩვენებენ მინიშნებას ან გამოტოვებენ კითხვას.",
      "შენი ქულა ის არის, რაც მეხუთე ვარდნის შემდეგ დარჩა. სავარჯიშო რაუნდი სანიმუშო კითხვებს იყენებს; აპლიკაციის ყოველდღიური თამაშს ყოველდღე ახალი ნაკრები აქვს, ქოინებს გაძლევს და სერიაში ითვლება.",
    ],
    es: [
      "Money Drop empieza con un banco virtual y cinco preguntas de fútbol. Cada pregunta tiene cuatro respuestas posibles y repartes tu dinero entre las que crees correctas. El dinero colocado en respuestas erróneas cae por las trampillas; el de la respuesta correcta se queda contigo.",
      "La confianza paga: apostarlo todo a una respuesta conserva todo el montón si aciertas y lo pierde todo si fallas. Repartir te protege pero reduce lo que conservas. Los comodines eliminan dos respuestas erróneas, revelan una pista o saltan una pregunta, una vez cada uno.",
      "Tu puntuación es lo que queda tras la quinta caída. La ronda de práctica usa un set de preguntas de muestra; el juego diario de la app trae un set nuevo cada día, da monedas por lo que conservas y cuenta para tu racha.",
    ],
    tr: [
      "Money Drop sana sanal bir kasa ve beş futbol sorusu verir. Her sorunun dört olası cevabı vardır ve paranı güvendiğin cevaplara dağıtırsın. Yanlış cevaplara konan para kapaklardan aşağı düşer; doğru cevaptaki para sende kalır.",
      "Güven kazandırır: her şeyi tek bir cevaba koymak, haklıysan tüm yığını korur, yanılıyorsan hepsini kaybettirir. Bölmek seni korur ama elinde kalanı küçültür. Can simitleri birer kez iki yanlış cevabı eleyebilir, bir ipucu gösterebilir ya da bir soruyu atlayabilir.",
      "Puanın, beşinci düşüşten sonra elinde kalandır. Alıştırma turu örnek bir soru seti kullanır; uygulamadaki günlük oyunun her gün yeni bir seti vardır, elinde kalan için jeton verir ve serine sayılır.",
    ],
    ru: [
      "В начале Money Drop тебе дают виртуальный запас монет и пять футбольных вопросов. У каждого вопроса четыре варианта ответа, и ты распределяешь монеты между теми, которые считаешь верными. Монеты на неверных ответах проваливаются через люки, а монеты на правильном остаются у тебя.",
      "Уверенность вознаграждается: если поставить весь запас на один ответ, при верном ответе ты сохраняешь всё, а при ошибке теряешь всё. Распределение монет снижает риск, но и оставляет тебе меньше. Каждый спасательный круг можно использовать один раз: убрать два неверных ответа, открыть подсказку или пропустить вопрос.",
      "Твой результат — это то, что осталось после пятого раунда. В тренировке используется примерный набор вопросов; в ежедневной игре приложения каждый день появляется новый набор, за оставшиеся монеты дают награду, а результат учитывается в серии ежедневных игр.",
    ],
    pt: [
      "Moedas nas respostas começa com um saldo virtual e cinco perguntas de futebol. Cada pergunta tem quatro respostas possíveis, e você distribui suas moedas entre as respostas em que acredita. As moedas colocadas nas respostas erradas caem pelas escotilhas; as da resposta certa ficam com você.",
      "Confiança compensa: colocar tudo em uma resposta mantém o saldo inteiro se você acertar e faz você perder tudo se errar. Dividir protege suas moedas, mas reduz o que sobra. Cada ajuda pode eliminar duas respostas erradas, revelar uma dica ou pular uma pergunta, uma vez cada.",
      "Sua pontuação é o que restar depois da quinta queda. A rodada de treino usa um conjunto de perguntas de exemplo; no app, o jogo diário traz perguntas novas todo dia, dá moedas pelo saldo que você manteve e conta para sua sequência.",
    ],
    de: [
      "Münzen verteilen startet mit einem virtuellen Münzguthaben und fünf Fußballfragen. Jede Frage hat vier Antwortmöglichkeiten. Verteile deine Münzen auf die Antworten, die du für richtig hältst. Münzen auf falschen Antworten fallen durch Falltüren; Münzen auf der richtigen Antwort bleiben bei dir.",
      "Legst du alle Münzen auf eine Antwort, behältst du bei richtiger Antwort den ganzen Stapel und verlierst ihn bei einer falschen. Aufteilen schützt einen Teil, aber lässt dir insgesamt weniger. Mit Jokern kannst du je einmal zwei falsche Antworten entfernen, einen Hinweis aufdecken oder eine Frage überspringen.",
      "Deine Punktzahl entspricht dem, was nach dem fünften Durchgang übrig ist. Die Übungsrunde nutzt einen Beispielsatz; in der App gibt es jeden Tag eine neue Tages-Challenge. Dafür erhältst du Münzen für den Betrag, der dir bleibt, und deine Ergebnisse zählen für deine Serie.",
    ],
    it: [
      "Money Drop ti dà un saldo virtuale e cinque domande sul calcio. Ogni domanda ha quattro possibili risposte e tu distribuisci i crediti tra quelle che ritieni corrette. I crediti assegnati alle risposte sbagliate cadono nelle botole; quelli sulla risposta giusta restano a te.",
      "Se metti tutti i crediti su una risposta e indovini, tieni l’intero montepremi; se sbagli, perdi tutto. Dividere i crediti tra più risposte ti protegge, ma riduce quanto puoi tenere. Ogni aiuto si può usare una volta: elimina due risposte sbagliate, rivela un indizio oppure salta una domanda.",
      "Il punteggio finale corrisponde ai crediti che ti restano dopo la quinta domanda. La manche di prova usa un set di domande di esempio; nell’app la sfida giornaliera propone ogni giorno un nuovo set, premia con monete ciò che conservi e contribuisce alla tua serie.",
    ],
    fr: [
      "Dans Répartis tes pièces, tu commences avec un stock virtuel de pièces et 5 questions de foot. Chaque question propose 4 réponses ; répartis tes pièces entre celles que tu crois justes. Les pièces placées sur une mauvaise réponse tombent dans les trappes, tandis que celles de la bonne réponse restent avec toi.",
      "Si tu as confiance en une réponse, tu peux y placer toutes tes pièces : tu gardes tout si tu as raison et tu perds tout si tu te trompes. Les répartir te protège, mais réduit le total conservé. Chaque aide peut une fois éliminer 2 mauvaises réponses, révéler un indice ou passer une question.",
      "Ton score correspond au total restant après la cinquième chute. La manche d’entraînement utilise un exemple de série de questions ; le défi du jour dans l’app propose une nouvelle série chaque jour, te rapporte des pièces pour ce que tu conserves et compte pour ta série.",
    ],
    el: [
      "Το Μοίρασε τα νομίσματα ξεκινά με εικονικά νομίσματα και πέντε ποδοσφαιρικές ερωτήσεις. Κάθε ερώτηση έχει τέσσερις πιθανές απαντήσεις και μοιράζεις τα νομίσματά σου στις απαντήσεις που θεωρείς σωστές. Τα νομίσματα στις λάθος απαντήσεις πέφτουν από τις καταπακτές· της σωστής μένουν σε εσένα.",
      "Η σιγουριά σε βοηθά: αν βάλεις όλα τα νομίσματα σε μία απάντηση, τα κρατάς όλα αν είναι σωστή και τα χάνεις όλα αν είναι λάθος. Το μοίρασμα σε προστατεύει, αλλά μειώνει όσα κρατάς. Κάθε βοήθεια μπορεί μία φορά να αφαιρέσει δύο λάθος απαντήσεις, να αποκαλύψει ένα στοιχείο ή να παραλείψει μια ερώτηση.",
      "Η βαθμολογία σου είναι όσα απομένουν μετά την πέμπτη πτώση. Η προπόνηση χρησιμοποιεί ένα ενδεικτικό σύνολο ερωτήσεων· το καθημερινό παιχνίδι στην εφαρμογή φέρνει νέο σύνολο κάθε μέρα, δίνει νομίσματα για όσα κρατήσεις και μετρά στο σερί σου.",
    ],
  },
  "true-or-false-football": {
    en: [
      "True or False is the fastest daily on Quizball. A football statement appears, from transfer facts to record scorers, and you have a few seconds to decide whether it is true or false. Answer before the timer runs out; a late answer counts as a miss.",
      "Statements are written to sound plausible either way, so the game rewards real knowledge over guessing. Each correct call scores a point and keeps your run alive; the daily set ends after the last statement or your first wrong answer, depending on the round rules shown at the start.",
      "The practice round here uses a fixed sample. In the app, a new statement set arrives every day, correct calls earn coins and your results feed the daily streak.",
    ],
    ka: [
      "„სწორია თუ არა“ Quizball-ის ყველაზე სწრაფი ყოველდღიური თამაშია. ეკრანზე საფეხბურთო განცხადება ჩნდება — ტრანსფერებიდან რეკორდსმენ ბომბარდირებამდე — და რამდენიმე წამში წყვეტ, სწორია თუ არა. უპასუხე დროის ამოწურვამდე; დაგვიანებული პასუხი შეცდომად ითვლება.",
      "განცხადებები ისეა დაწერილი, რომ ორივე მხარეს დამაჯერებლად ჟღერს, ამიტომ თამაში ვარაუდზე მეტად ნამდვილ ცოდნას აჯილდოებს. ყოველი სწორი პასუხი ქულაა და სერიას აგრძელებს.",
      "სავარჯიშო რაუნდი ფიქსირებულ ნიმუშს იყენებს. აპლიკაციაში ყოველდღე ახალი განცხადებები მოდის, სწორი პასუხები ქოინებს იძლევა და შედეგები ყოველდღიურ სერიაში ითვლება.",
    ],
    es: [
      "Verdadero o falso futbolero es el diario más rápido de Quizball. Aparece una afirmación de fútbol, desde traspasos hasta máximos goleadores, y tienes unos segundos para decidir si es verdadera o falsa. Responde antes de que acabe el tiempo; una respuesta tardía cuenta como fallo.",
      "Las afirmaciones están escritas para sonar creíbles en ambos sentidos, así que el juego premia el conocimiento real sobre la suerte. Cada acierto suma un punto y mantiene viva tu racha.",
      "La ronda de práctica usa una muestra fija. En la app llega un set nuevo cada día, los aciertos dan monedas y tus resultados alimentan la racha diaria.",
    ],
    tr: [
      "Doğru mu Yanlış mı, Quizball'daki en hızlı günlük oyundur. Transfer bilgilerinden rekor golcülere kadar bir futbol ifadesi belirir ve doğru mu yanlış mı olduğuna karar vermek için birkaç saniyen vardır. Süre bitmeden cevapla; geç cevap ıska sayılır.",
      "İfadeler her iki yönde de inandırıcı görünecek şekilde yazılır, bu yüzden oyun tahmini değil gerçek bilgiyi ödüllendirir. Her doğru karar bir puan getirir ve serini sürdürür; günlük set, başta gösterilen tur kurallarına göre son ifadeden ya da ilk yanlış cevabından sonra biter.",
      "Buradaki alıştırma turu sabit bir örnek kullanır. Uygulamada her gün yeni bir ifade seti gelir, doğru kararlar jeton kazandırır ve sonuçların günlük serine işlenir.",
    ],
    ru: [
      "«Верно или неверно» — самая быстрая ежедневная игра в Quizball. Появляется утверждение о футболе — от трансферов до рекордов бомбардиров, — и у тебя есть несколько секунд, чтобы решить, верное оно или нет. Ответь до конца отсчёта: опоздание засчитывается как ошибка.",
      "Утверждения составлены так, чтобы в обоих случаях звучать правдоподобно, поэтому игра проверяет знания, а не удачу. Каждый правильный ответ приносит очко и продлевает серию; ежедневный набор заканчивается после последнего утверждения или первой ошибки — это зависит от правил раунда, показанных в начале.",
      "В тренировке здесь используется фиксированный набор примеров. В приложении каждый день появляются новые утверждения, за правильные ответы дают монеты, а результат идёт в зачёт ежедневной серии.",
    ],
    pt: [
      "Verdadeiro ou falso do futebol é o desafio diário mais rápido do Quizball. Aparece uma afirmação sobre futebol, de fatos sobre transferências a artilheiros recordistas, e você tem poucos segundos para decidir se é verdadeira ou falsa. Responda antes do tempo acabar; uma resposta atrasada conta como erro.",
      "As afirmações são escritas para parecer plausíveis nos dois sentidos, então o jogo recompensa conhecimento de verdade, não o chute. Cada resposta certa vale um ponto e mantém sua sequência; o desafio diário termina depois da última afirmação ou do primeiro erro, conforme as regras da rodada exibidas no início.",
      "A rodada de treino usa um exemplo fixo. No app, um novo conjunto de afirmações chega todo dia, respostas certas rendem moedas e seus resultados contam para a sequência diária.",
    ],
    de: [
      "Wahr oder falsch ist Quizballs schnellste Tages-Challenge. Eine Fußballaussage erscheint, von Transferfakten bis zu Torschützenrekorden, und du hast nur wenige Sekunden, um zu entscheiden, ob sie stimmt. Antworte, bevor die Zeit abläuft; eine verspätete Antwort zählt als Fehler.",
      "Die Aussagen sind so formuliert, dass sie in beide Richtungen plausibel klingen. So zählt echtes Wissen mehr als Raten. Jede richtige Antwort bringt einen Punkt und hält deine Serie am Leben. Je nach den zu Beginn angezeigten Rundenregeln endet die Tages-Challenge nach der letzten Aussage oder nach deiner ersten falschen Antwort.",
      "Die Übungsrunde hier nutzt eine feste Beispielsammlung. In der App erscheint jeden Tag eine neue Reihe von Aussagen. Richtige Antworten bringen Münzen, und deine Ergebnisse zählen für die Tages-Serie.",
    ],
    it: [
      "Vero o falso è la sfida giornaliera più rapida di Quizball. Compare un’affermazione sul calcio, dai trasferimenti ai record di gol, e hai pochi secondi per decidere se è vera o falsa. Rispondi prima che scada il tempo: una risposta in ritardo conta come errore.",
      "Le affermazioni sono formulate in modo da sembrare plausibili in entrambi i sensi, quindi il gioco premia la conoscenza del calcio più delle supposizioni. Ogni risposta corretta vale un punto e mantiene viva la tua serie; la sfida giornaliera termina dopo l’ultima affermazione o al primo errore, secondo le regole mostrate all’inizio.",
      "La manche di prova qui usa un set di esempio fisso. Nell’app ogni giorno trovi nuove affermazioni: le risposte corrette fanno guadagnare monete e contribuiscono alla tua serie giornaliera.",
    ],
    fr: [
      "Vrai ou faux est le défi quotidien le plus rapide de Quizball. Une affirmation sur le foot apparaît, sur un transfert ou un meilleur buteur, et tu as quelques secondes pour dire si elle est vraie ou fausse. Réponds avant la fin du chrono ; une réponse trop tardive compte comme une erreur.",
      "Les affirmations sont conçues pour sembler plausibles dans les deux cas : le jeu récompense donc les connaissances plutôt que les suppositions. Chaque bonne réponse rapporte un point et prolonge ta série ; le défi du jour s’arrête après la dernière affirmation ou à ta première erreur, selon les règles affichées au début.",
      "Sur cette page, l’entraînement utilise un exemple fixe. Dans l’app, une nouvelle série d’affirmations arrive chaque jour ; les bonnes réponses rapportent des pièces et alimentent ta série quotidienne.",
    ],
    el: [
      "Το Σωστό ή λάθος είναι το πιο γρήγορο καθημερινό παιχνίδι του Quizball. Εμφανίζεται μια ποδοσφαιρική δήλωση, από στοιχεία μεταγραφών ως ρεκόρ σκόρερ, και έχεις λίγα δευτερόλεπτα για να αποφασίσεις αν είναι σωστή ή λάθος. Απάντησε πριν τελειώσει το χρονόμετρο· η καθυστερημένη απάντηση μετρά ως αστοχία.",
      "Οι δηλώσεις είναι γραμμένες ώστε να ακούγονται εύλογες και με τους δύο τρόπους, γι' αυτό το παιχνίδι επιβραβεύει την πραγματική γνώση και όχι τις εικασίες. Κάθε σωστή απάντηση δίνει έναν βαθμό και συνεχίζει το σερί σου· το καθημερινό σύνολο τελειώνει μετά την τελευταία δήλωση ή την πρώτη λάθος απάντηση, ανάλογα με τους κανόνες του γύρου που εμφανίζονται στην αρχή.",
      "Η προπόνηση εδώ χρησιμοποιεί ένα σταθερό δείγμα. Στην εφαρμογή έρχεται κάθε μέρα νέο σύνολο δηλώσεων, οι σωστές απαντήσεις δίνουν νομίσματα και τα αποτελέσματά σου μετρούν στο καθημερινό σερί.",
    ],
  },
  countdown: {
    en: [
      "Countdown gives you one football list and a ticking clock. The list might be every club Zlatan Ibrahimović played for, or the last ten Ballon d'Or winners. Type as many valid entries as you can before time runs out; each accepted answer is worth a point.",
      "Names are matched generously: surnames, common short forms and small spelling slips are accepted, and an entry you have already given is simply ignored. The round ends when the clock hits zero or the list is complete.",
      "The practice round uses sample lists. The daily version in the app rotates the lists every day, pays coins per answer found and adds to your streak.",
    ],
    ka: [
      "Countdown ერთ საფეხბურთო სიას და მოტიკტიკე საათს გაძლევს. სია შეიძლება იყოს ყველა კლუბი, სადაც ზლატან იბრაჰიმოვიჩი თამაშობდა, ან ბოლო ათი „ოქროს ბურთის“ მფლობელი. ჩაწერე რაც შეიძლება მეტი სწორი ჩანაწერი დროის ამოწურვამდე; ყოველი მიღებული პასუხი ქულაა.",
      "სახელები ლმობიერად მოწმდება: მიიღება გვარები, გავრცელებული შემოკლებები და მცირე შეცდომები; უკვე ნათქვამი პასუხი უბრალოდ იგნორირდება. რაუნდი მთავრდება, როცა საათი ნულს მიაღწევს ან სია შეივსება.",
      "სავარჯიშო რაუნდი სანიმუშო სიებს იყენებს. აპლიკაციის ყოველდღიური ვერსია სიებს ყოველდღე ცვლის, ნაპოვნ პასუხზე ქოინებს იხდის და სერიაში ითვლება.",
    ],
    es: [
      "Contrarreloj futbolera te da una lista futbolera y un reloj en marcha. La lista puede ser todos los clubes en los que jugó Zlatan Ibrahimović o los últimos diez ganadores del Balón de Oro. Escribe tantas entradas válidas como puedas antes de que acabe el tiempo; cada respuesta aceptada vale un punto.",
      "Los nombres se comparan con generosidad: se aceptan apellidos, formas cortas habituales y pequeños errores de escritura, y una entrada repetida simplemente se ignora. La ronda termina cuando el reloj llega a cero o la lista se completa.",
      "La ronda de práctica usa listas de muestra. La versión diaria de la app cambia las listas cada día, paga monedas por respuesta encontrada y suma a tu racha.",
    ],
    tr: [
      "Geri Sayım sana bir futbol listesi ve işleyen bir saat verir. Liste, Zlatan Ibrahimović'in oynadığı tüm kulüpler ya da son on Ballon d'Or kazananı olabilir. Süre bitmeden olabildiğince çok geçerli girdi yaz; kabul edilen her cevap bir puandır.",
      "İsimler esnek eşleştirilir: soyadları, yaygın kısaltmalar ve küçük yazım hataları kabul edilir; daha önce verdiğin bir girdi yalnızca yok sayılır. Tur, saat sıfıra ulaştığında ya da liste tamamlandığında biter.",
      "Alıştırma turu örnek listeler kullanır. Uygulamadaki günlük sürüm listeleri her gün değiştirir, bulunan cevap başına jeton öder ve serine ekler.",
    ],
    ru: [
      "«Обратный отсчёт» даёт тебе футбольный список и тикающие часы. В списке могут быть все клубы, за которые играл Златан Ибрагимович, или последние десять обладателей «Золотого мяча». Введи как можно больше правильных ответов, пока не вышло время: каждый засчитанный ответ приносит очко.",
      "Ответы засчитываются с небольшими послаблениями: подойдут фамилии, распространённые сокращения и небольшие ошибки в написании, а повторный ответ просто не учитывается. Раунд закончится, когда время выйдет или список будет заполнен.",
      "В тренировочном раунде используются примеры списков. В ежедневной версии игры списки меняются каждый день, за каждый найденный ответ дают монеты, а результаты идут в серию.",
    ],
    pt: [
      "Fale jogadores de futebol contra o relógio traz uma lista de futebol e um cronômetro em contagem regressiva. A lista pode pedir todos os clubes em que Zlatan Ibrahimović jogou ou os últimos dez vencedores da Bola de Ouro. Digite o máximo de respostas válidas que conseguir antes do tempo acabar; cada resposta aceita vale um ponto.",
      "Os nomes são reconhecidos com flexibilidade: sobrenomes, formas curtas conhecidas e pequenos erros de digitação são aceitos, e uma resposta que você já deu é simplesmente ignorada. A rodada termina quando o cronômetro chega a zero ou a lista fica completa.",
      "A rodada de treino usa listas de exemplo. No app, a versão diária troca as listas todos os dias, paga moedas por resposta encontrada e soma pontos à sua sequência.",
    ],
    de: [
      "Countdown gibt dir eine Fußballliste und eine tickende Uhr. Auf der Liste stehen zum Beispiel alle Vereine, für die Zlatan Ibrahimović gespielt hat, oder die letzten zehn Gewinner des Ballon d'Or. Trage so viele gültige Antworten wie möglich ein, bevor die Zeit abläuft. Jede akzeptierte Antwort zählt einen Punkt.",
      "Namen werden großzügig erkannt: Nachnamen, gängige Kurzformen und kleine Schreibfehler werden akzeptiert. Eine Antwort, die du schon genannt hast, wird einfach ignoriert. Die Runde endet, wenn die Zeit abläuft oder die Liste vollständig ist.",
      "Die Übungsrunde nutzt Beispiellisten. In der App wechseln die Listen täglich. Für jede gefundene Antwort erhältst du Münzen, und deine Ergebnisse zählen für deine Serie.",
    ],
    it: [
      "Conto alla rovescia ti propone una lista sul calcio e un timer. Potrebbe chiederti tutti i club in cui ha giocato Zlatan Ibrahimović o gli ultimi dieci vincitori del Pallone d’Oro. Scrivi più risposte valide che puoi prima che scada il tempo: ogni risposta accettata vale un punto.",
      "I nomi vengono riconosciuti con una certa flessibilità: accettiamo cognomi, abbreviazioni comuni e piccoli errori di ortografia. Le risposte che hai già dato vengono semplicemente ignorate. La manche termina quando il tempo arriva a zero o quando completi la lista.",
      "La manche di prova usa liste di esempio. Nell’app le liste cambiano ogni giorno: guadagni monete per ogni risposta trovata e contribuisci alla tua serie.",
    ],
    fr: [
      "Dans Cite le plus de joueurs, une liste de foot et un chrono t’attendent. La catégorie peut demander tous les clubs de Zlatan Ibrahimović ou les 10 derniers Ballons d’Or. Saisis autant de noms valides que possible avant la fin du temps ; chaque réponse acceptée rapporte un point.",
      "Le jeu reconnaît les noms avec souplesse : noms de famille, formes courtes habituelles et petites fautes de frappe sont acceptés. Une réponse déjà donnée est simplement ignorée. La manche se termine quand le chrono arrive à zéro ou quand la liste est complète.",
      "Sur cette page, l’entraînement utilise des exemples de listes. Dans l’app, le défi du jour propose de nouvelles listes chaque jour, rapporte des pièces pour chaque réponse trouvée et alimente ta série.",
    ],
    el: [
      "Το Ονόμασε ποδοσφαιριστές σου δίνει μία ποδοσφαιρική λίστα και ένα χρονόμετρο που μετρά αντίστροφα. Η λίστα μπορεί να ζητά όλους τους συλλόγους στους οποίους έπαιξε ο Ζλάταν Ιμπραΐμοβιτς ή τους δέκα τελευταίους νικητές της Χρυσής Μπάλας. Γράψε όσες έγκυρες απαντήσεις μπορείς πριν τελειώσει ο χρόνος· κάθε απάντηση που γίνεται δεκτή αξίζει έναν βαθμό.",
      "Τα ονόματα αντιστοιχίζονται με ευελιξία: γίνονται δεκτά επώνυμα, συνηθισμένες σύντομες μορφές και μικρά ορθογραφικά λάθη, ενώ μια απάντηση που έχεις ήδη δώσει απλώς αγνοείται. Ο γύρος τελειώνει όταν το χρονόμετρο μηδενίσει ή συμπληρωθεί η λίστα.",
      "Η προπόνηση χρησιμοποιεί ενδεικτικές λίστες. Η καθημερινή έκδοση στην εφαρμογή αλλάζει λίστες κάθε μέρα, δίνει νομίσματα για κάθε απάντηση που βρίσκεις και προσθέτει στο σερί σου.",
    ],
  },
  "higher-or-lower": {
    en: [
      "Higher or Lower puts two footballers side by side with one hidden number: goals in a season, transfer fee, caps, age or market value. You see the first player's figure and decide whether the second player's is higher or lower.",
      "A correct call keeps the run going and brings up the next pair; the first wrong call ends the round. Rounds are short and the numbers come from verified records, so the game is about knowing the sport rather than luck.",
      "The practice round uses sample pairs. In the app, the daily set changes every day, rounds cleared earn coins and results count towards your streak.",
    ],
    ka: [
      "„მეტი თუ ნაკლები“ ორ ფეხბურთელს ერთ დამალულ რიცხვთან ერთად გვერდიგვერდ აყენებს: გოლები სეზონში, ტრანსფერის ფასი, ნაკრების მატჩები, ასაკი ან საბაზრო ღირებულება. ხედავ პირველის ციფრს და წყვეტ, მეორისა მეტია თუ ნაკლები.",
      "სწორი პასუხი სერიას აგრძელებს და შემდეგ წყვილს აჩენს; პირველი შეცდომა რაუნდს ამთავრებს. რაუნდები მოკლეა და რიცხვები დადასტურებული ჩანაწერებიდანაა, ამიტომ თამაში იღბალზე მეტად ცოდნაზეა.",
      "სავარჯიშო რაუნდი სანიმუშო წყვილებს იყენებს. აპლიკაციაში ყოველდღიური ნაკრები ყოველდღე იცვლება, გავლილი რაუნდები ქოინებს იძლევა და შედეგები სერიაში ითვლება.",
    ],
    es: [
      "Higher or Lower futbolero enfrenta a dos futbolistas con un número oculto: goles en una temporada, precio de traspaso, internacionalidades, edad o valor de mercado. Ves la cifra del primero y decides si la del segundo es mayor o menor.",
      "Un acierto mantiene la racha y trae la siguiente pareja; el primer fallo termina la ronda. Las rondas son cortas y los números salen de registros verificados, así que el juego va de conocer el deporte, no de suerte.",
      "La ronda de práctica usa parejas de muestra. En la app, el set diario cambia cada día, las rondas superadas dan monedas y los resultados cuentan para tu racha.",
    ],
    tr: [
      "Higher or Lower Futbolcu, iki futbolcuyu gizli bir sayıyla yan yana koyar: bir sezondaki goller, transfer ücreti, millî maç sayısı, yaş ya da piyasa değeri. İlk oyuncunun sayısını görürsün ve ikincininkinin daha yüksek mi yoksa daha düşük mü olduğuna karar verirsin.",
      "Doğru bir karar seriyi sürdürür ve sonraki ikiliyi getirir; ilk yanlış karar turu bitirir. Turlar kısadır ve sayılar doğrulanmış kayıtlardan gelir, bu yüzden oyun şansla değil sporu bilmekle ilgilidir.",
      "Alıştırma turu örnek ikililer kullanır. Uygulamada günlük set her gün değişir, geçilen turlar jeton kazandırır ve sonuçlar serine sayılır.",
    ],
    ru: [
      "В игре «Выше или ниже» рядом появляются два футболиста и одно скрытое число: голы за сезон, сумма трансфера, матчи за сборную, возраст или рыночная стоимость. Ты видишь показатель первого игрока и решаешь, выше или ниже он у второго.",
      "Правильный ответ продолжает серию и открывает следующую пару; первая ошибка завершает раунд. Раунды короткие, а числа взяты из проверенных источников, так что здесь важны знания футбола, а не удача.",
      "В тренировочном раунде используются примеры пар. В приложении ежедневный набор меняется каждый день, за пройденные раунды дают монеты, а результаты идут в серию.",
    ],
    pt: [
      "Higher or Lower do futebol: quem vale mais? coloca dois jogadores lado a lado com um número escondido: gols em uma temporada, valor da transferência, jogos pela seleção, idade ou valor de mercado. Você vê o número do primeiro jogador e decide se o do segundo é maior ou menor.",
      "Uma resposta certa mantém a sequência e mostra a próxima dupla; o primeiro erro encerra a rodada. As rodadas são curtas e os números vêm de registros verificados, então o jogo depende de conhecer o esporte, não de sorte.",
      "A rodada de treino usa duplas de exemplo. No app, o conjunto diário muda todos os dias, rodadas concluídas rendem moedas e os resultados contam para sua sequência.",
    ],
    de: [
      "Higher or Lower stellt dir zwei Spieler mit einer verborgenen Zahl gegenüber: Tore in einer Saison, Ablösesumme, Länderspiele, Alter oder Marktwert. Du siehst die Zahl des ersten Spielers und entscheidest, ob der Wert des zweiten höher oder niedriger ist.",
      "Mit einer richtigen Antwort geht deine Serie weiter und das nächste Paar erscheint. Bei der ersten falschen Antwort endet die Runde. Die Runden sind kurz und die Zahlen stammen aus geprüften Aufzeichnungen. Hier zählt also Fußballwissen statt Glück.",
      "Die Übungsrunde nutzt Beispielpaare. In der App wechselt die Tages-Challenge täglich. Für abgeschlossene Runden erhältst du Münzen, und deine Ergebnisse zählen für deine Serie.",
    ],
    it: [
      "Più o meno mette a confronto due calciatori e nasconde un dato: i gol in una stagione, il costo di un trasferimento, le presenze, l’età o il valore di mercato. Vedi il dato del primo calciatore e decidi se quello del secondo è più alto o più basso.",
      "Se indovini, la serie continua e compare la coppia successiva; al primo errore la manche termina. Le manche sono brevi e i dati provengono da fonti verificate: conta conoscere il calcio, non la fortuna.",
      "La manche di prova usa coppie di esempio. Nell’app il set giornaliero cambia ogni giorno, le manche completate fanno guadagnare monete e i risultati contribuiscono alla tua serie.",
    ],
    fr: [
      "Higher or Lower présente deux joueurs côte à côte et cache un chiffre : buts sur une saison, montant d’un transfert, sélections, âge ou valeur marchande. Tu vois le chiffre du premier joueur et tu dois dire si celui du second est plus élevé ou plus bas.",
      "Une bonne réponse prolonge la série et affiche la paire suivante ; la première erreur termine la manche. Les manches sont courtes et les chiffres proviennent de données vérifiées : il faut connaître le foot, pas compter sur la chance.",
      "La manche d’entraînement utilise des exemples de paires. Dans l’app, le défi du jour change chaque jour ; les manches terminées rapportent des pièces et comptent pour ta série.",
    ],
    el: [
      "Το Higher or Lower βάζει δίπλα δίπλα δύο ποδοσφαιριστές και κρύβει έναν αριθμό: γκολ σε μία σεζόν, ποσό μεταγραφής, συμμετοχές, ηλικία ή αξία. Βλέπεις τον αριθμό του πρώτου παίκτη και αποφασίζεις αν του δεύτερου είναι μεγαλύτερος ή μικρότερος.",
      "Μια σωστή πρόβλεψη συνεχίζει το σερί και φέρνει το επόμενο ζευγάρι· η πρώτη λάθος απάντηση τελειώνει τον γύρο. Οι γύροι είναι σύντομοι και οι αριθμοί προέρχονται από επαληθευμένα στοιχεία, οπότε το παιχνίδι βασίζεται στη γνώση του ποδοσφαίρου και όχι στην τύχη.",
      "Η προπόνηση χρησιμοποιεί ενδεικτικά ζευγάρια. Στην εφαρμογή, το καθημερινό σύνολο αλλάζει κάθε μέρα, οι γύροι που ολοκληρώνεις δίνουν νομίσματα και τα αποτελέσματά σου μετρούν στο σερί.",
    ],
  },
  imposter: {
    en: [
      "Imposter gives you a football question and a list of answers. Some are right; the others are imposters that only look plausible. Your job is to select every correct answer and leave the imposters out before the timer ends.",
      "A round scores only when your selection is exactly right: every correct answer picked and no imposter among them. It is scored when you confirm or when time runs out.",
      "The practice round uses sample groups. In the app the groups change daily, correct rounds earn coins and your results build the daily streak.",
    ],
    ka: [
      "„შემპარავი“ გაძლევს ფეხბურთის კითხვას და პასუხების სიას. ზოგი პასუხი სწორია, დანარჩენები კი შემპარავებია, რომლებიც მხოლოდ დამაჯერებლად გამოიყურება. შენი საქმეა, დროის ამოწურვამდე მონიშნო ყველა სწორი პასუხი და შემპარავები გამოტოვო.",
      "რაუნდი მხოლოდ მაშინ ითვლება, როცა არჩევანი ზუსტია: ყველა სწორი პასუხი და არც ერთი შემპარავი. რაუნდი ფასდება დადასტურებისას ან დროის ამოწურვისას.",
      "სავარჯიშო რაუნდი სანიმუშო ჯგუფებს იყენებს. აპლიკაციაში ჯგუფები ყოველდღე იცვლება, სწორი რაუნდები ქოინებს იძლევა და შედეგები ყოველდღიურ სერიას ქმნის.",
    ],
    es: [
      "Impostor te da una pregunta de fútbol y una lista de respuestas. Algunas son correctas; las demás son impostoras que solo parecen plausibles. Tu tarea es seleccionar todas las respuestas correctas y dejar fuera a las impostoras antes de que acabe el tiempo.",
      "Una ronda solo puntúa si tu selección es exacta: todas las respuestas correctas y ninguna impostora. Se puntúa al confirmar o cuando se agota el tiempo.",
      "La ronda de práctica usa grupos de muestra. En la app los grupos cambian a diario, las rondas correctas dan monedas y tus resultados construyen la racha diaria.",
    ],
    tr: [
      "Sahtekâr sana bir futbol sorusu ve bir cevap listesi verir. Cevapların bazıları doğrudur; diğerleri yalnızca makul görünen sahtekârlardır. Görevin, süre bitmeden tüm doğru cevapları seçmek ve sahtekârları dışarıda bırakmaktır.",
      "Bir tur yalnızca seçimin tam doğruysa puan kazandırır: tüm doğru cevaplar seçili ve aralarında hiç sahtekâr yok. Tur, onayladığında ya da süre bittiğinde puanlanır.",
      "Alıştırma turu örnek gruplar kullanır. Uygulamada gruplar her gün değişir, doğru turlar jeton kazandırır ve sonuçların günlük serini oluşturur.",
    ],
    ru: [
      "«Найди лишнего» даёт тебе футбольный вопрос и список ответов. Часть из них верные, остальные — лишние, которые только кажутся правдоподобными. Выбери все верные ответы и не отмечай лишние, пока не вышло время.",
      "Раунд засчитывается, только если выбор точный: все верные ответы и ни одного лишнего. Результат подводится после подтверждения или когда выйдет время.",
      "В тренировочном раунде используются примеры групп. В приложении группы меняются каждый день, за правильно пройденные раунды дают монеты, а результаты пополняют ежедневную серию.",
    ],
    pt: [
      "Encontre o intruso traz uma pergunta de futebol e uma lista de respostas. Algumas estão certas; as outras são intrusas que só parecem plausíveis. Seu objetivo é selecionar todas as respostas certas e deixar as intrusas de fora antes que o tempo acabe.",
      "A rodada só pontua se a sua seleção estiver exata: todas as respostas certas e nenhuma intrusa. Ela é contabilizada quando você confirma ou quando o tempo acaba.",
      "A rodada de treino usa grupos de exemplo. No app, os grupos mudam todos os dias, rodadas certas rendem moedas e seus resultados aumentam sua sequência diária.",
    ],
    de: [
      "Bei „Wer passt nicht in die Reihe?“ bekommst du eine Fußballfrage und eine Liste von Antworten. Einige stimmen, die anderen klingen nur plausibel. Wähle alle richtigen Antworten aus und lass die falschen weg, bevor die Zeit abläuft.",
      "Einen Punkt gibt es nur für die exakt richtige Auswahl: alle richtigen Antworten und keine falsche. Gewertet wird, wenn du bestätigst oder die Zeit abläuft.",
      "Die Übungsrunde nutzt Beispielgruppen. In der App wechseln die Gruppen täglich. Für richtige Runden erhältst du Münzen, und deine Ergebnisse bauen deine Tages-Serie auf.",
    ],
    it: [
      "L’impostore ti propone una domanda sul calcio e una lista di risposte. Alcune sono giuste; le altre sono impostori che sembrano plausibili. Seleziona tutte le risposte corrette ed escludi gli impostori prima che scada il tempo.",
      "La manche assegna punti solo se la selezione è esatta: devi scegliere tutte le risposte corrette senza includere impostori. Il punteggio viene calcolato quando confermi la selezione o quando scade il tempo.",
      "La manche di prova usa gruppi di esempio. Nell’app i gruppi cambiano ogni giorno, le manche corrette fanno guadagnare monete e i risultati alimentano la tua serie giornaliera.",
    ],
    fr: [
      "Dans Trouve l’intrus, tu dois répondre à une question sur le foot et examiner une liste de réponses. Certaines sont justes ; les autres sont des intrus qui semblent plausibles. Sélectionne toutes les bonnes réponses et laisse les intrus de côté avant la fin du chrono.",
      "Tu marques des points uniquement si ta sélection est exacte : tu as choisi chaque bonne réponse sans inclure d’intrus. Le score est calculé quand tu confirmes ou quand le temps est écoulé.",
      "Sur cette page, l’entraînement utilise des groupes d’exemple. Dans l’app, les groupes changent chaque jour, les manches réussies rapportent des pièces et tes résultats font progresser ta série quotidienne.",
    ],
    el: [
      "Το Ποιος δεν ταιριάζει; σου δίνει μια ποδοσφαιρική ερώτηση και μια λίστα απαντήσεων. Μερικές είναι σωστές· οι υπόλοιπες απλώς μοιάζουν πιθανές. Διάλεξε κάθε σωστή απάντηση και άφησε έξω όσες δεν ταιριάζουν πριν τελειώσει ο χρόνος.",
      "Ο γύρος βαθμολογείται μόνο αν η επιλογή σου είναι ακριβώς σωστή: όλες οι σωστές απαντήσεις επιλεγμένες και καμία απάντηση που δεν ταιριάζει. Η βαθμολογία καταγράφεται όταν επιβεβαιώσεις ή όταν τελειώσει ο χρόνος.",
      "Η προπόνηση χρησιμοποιεί ενδεικτικές ομάδες απαντήσεων. Στην εφαρμογή οι ομάδες αλλάζουν καθημερινά, οι σωστοί γύροι δίνουν νομίσματα και τα αποτελέσματά σου χτίζουν το καθημερινό σερί.",
    ],
  },
  "card-detective": {
    en: [
      "Card Detective hands you a player card with every slot locked: overall rating, position, club, nation, league and the card's edition. Each slot is a clue with its own price in coins. Open the clues you need, then name the player.",
      "You start each card with a budget. Cheap clues tell you little, expensive clues almost give the game away, so the skill is knowing which single reveal will let you guess. Name the player correctly and you keep what you did not spend; run out of budget and the card is lost.",
      "Ten cards make up a day. The practice round on this page uses a sample set of cards; the daily game in the app rotates cards every day, pays coins for what you keep and counts towards your streak.",
    ],
    ka: [
      "„ბარათის დეტექტივი“ ფეხბურთელის ბარათს გაძლევს დახურული უჯრებით: საერთო რეიტინგი, პოზიცია, კლუბი, ქვეყანა, ლიგა და ბარათის გამოშვება. ყოველი უჯრა მინიშნებაა თავისი ფასით ქოინებში. გახსენი საჭირო მინიშნებები და დაასახელე ფეხბურთელი.",
      "ყოველ ბარათს ბიუჯეტით იწყებ. იაფი მინიშნებები ცოტას ამბობს, ძვირი — თითქმის ყველაფერს, ამიტომ ხელოვნება იმის ცოდნაა, რომელი ერთი გახსნა გამოგაცნობინებს. სწორად დაასახელე — დაუხარჯავი გრჩება; ბიუჯეტი დაამთავრე — ბარათი დაკარგულია.",
      "დღეს ათი ბარათი ქმნის. ამ გვერდის სავარჯიშო რაუნდი სანიმუშო ბარათებს იყენებს; აპლიკაციის ყოველდღიური თამაში ბარათებს ყოველდღე ცვლის, შენარჩუნებულ ქოინებს გაძლევს და სერიაში ითვლება.",
    ],
    es: [
      "«Adivina el jugador por su carta» te entrega una carta de jugador con todas las casillas bloqueadas: valoración general, posición, club, país, liga y edición de la carta. Cada casilla es una pista con su precio en monedas. Abre las pistas que necesites y nombra al jugador.",
      "Empiezas cada carta con un presupuesto. Las pistas baratas dicen poco, las caras casi lo regalan, así que la habilidad está en saber qué única revelación te permitirá acertar. Nombra bien al jugador y conservas lo que no gastaste; agota el presupuesto y la carta se pierde.",
      "Diez cartas forman un día. La ronda de práctica de esta página usa un set de cartas de muestra; el juego diario de la app cambia las cartas cada día, paga monedas por lo que conservas y cuenta para tu racha.",
    ],
    tr: [
      "Kart Dedektifi sana her alanı kilitli bir oyuncu kartı verir: genel reyting, mevki, kulüp, ülke, lig ve kartın sürümü. Her alan, jeton cinsinden kendi fiyatı olan bir ipucudur. İhtiyacın olan ipuçlarını aç, sonra oyuncunun adını söyle.",
      "Her karta bir bütçeyle başlarsın. Ucuz ipuçları az şey söyler, pahalı ipuçları neredeyse cevabı verir; beceri, hangi tek açığın tahmin etmeni sağlayacağını bilmektir. Oyuncuyu doğru bilirsen harcamadığını korursun; bütçen biterse kart kaybedilir.",
      "Bir gün on karttan oluşur. Bu sayfadaki alıştırma turu örnek bir kart seti kullanır; uygulamadaki günlük oyun kartları her gün değiştirir, koruduğun için jeton öder ve serine sayılır.",
    ],
    ru: [
      "«Карточный детектив» показывает карточку футболиста, в которой закрыты все данные: общий рейтинг, позиция, клуб, страна, лига и версия карточки. Каждая подсказка стоит определённое количество монет. Открой нужные подсказки и назови игрока.",
      "На каждую карточку тебе дают бюджет. Дешёвые подсказки мало что раскрывают, а дорогие почти выдают ответ. Главное — понять, какую одну подсказку открыть, чтобы угадать. Назовёшь игрока правильно — сохранишь неизрасходованные монеты; бюджет закончится — карточка пропадёт.",
      "Каждый день состоит из десяти карточек. В тренировочном раунде на этой странице используется пример набора карточек; в ежедневной игре приложения карточки меняются каждый день, за сохранённые монеты дают награду, а результаты идут в серию.",
    ],
    pt: [
      "Adivinhe o jogador pela carta mostra uma carta de jogador com todos os campos bloqueados: overall, posição, clube, seleção, liga e edição da carta. Cada campo é uma dica e tem seu próprio custo em moedas. Abra as dicas de que precisa e depois diga o nome do jogador.",
      "Você começa cada carta com um orçamento. Dicas baratas revelam pouco; as caras quase entregam a resposta, então a habilidade está em saber qual revelação permite adivinhar. Acerte o jogador e fique com o que não gastou; se o orçamento acabar, você perde a carta.",
      "Dez cartas formam um dia. A rodada de treino desta página usa um conjunto de exemplo; no app, o jogo diário troca as cartas todo dia, dá moedas pelo saldo que você manteve e conta para sua sequência.",
    ],
    de: [
      "Spielerkarte erraten zeigt dir eine Spielerkarte, auf der alle Felder gesperrt sind: Gesamtwertung, Position, Verein, Nation, Liga und Kartenedition. Jedes Feld verbirgt einen Hinweis, der Münzen kostet. Öffne die Hinweise, die du brauchst, und errate dann den Spieler.",
      "Du startest mit einem Münzbudget für jede Karte. Günstige Hinweise verraten wenig, teure fast alles. Entscheidend ist, den einen Hinweis zu finden, mit dem du den Spieler erraten kannst. Bei richtiger Antwort behältst du deine übrigen Münzen; ist dein Budget aufgebraucht, ist die Karte verloren.",
      "Pro Tag gibt es zehn Karten. Die Übungsrunde auf dieser Seite nutzt Beispielkarten; in der App wechseln die Karten täglich. Was von deinem Münzbudget übrig bleibt, wird dir gutgeschrieben; deine Ergebnisse zählen für deine Serie.",
    ],
    it: [
      "Indovina la carta ti presenta una carta calciatore con tutti i campi bloccati: valutazione generale, ruolo, club, nazionale, campionato ed edizione della carta. Ogni campo è un indizio con un costo in monete. Apri gli indizi che ti servono, poi indovina il calciatore.",
      "Ogni carta parte con un budget. Gli indizi economici dicono poco, quelli costosi quasi svelano la risposta: la sfida è capire quale singolo indizio ti basta per indovinare. Se indovini il calciatore, tieni le monete non spese; se finisci il budget, perdi la carta.",
      "Ogni giornata comprende dieci carte. La manche di prova su questa pagina usa un set di esempio; nell’app le carte cambiano ogni giorno, guadagni monete per quelle che conservi e contribuisci alla tua serie.",
    ],
    fr: [
      "Dans Devine la carte, chaque emplacement d’une carte de joueur est caché : note générale, poste, club, sélection, championnat et édition. Chaque emplacement est un indice qui coûte un certain nombre de pièces. Ouvre les indices dont tu as besoin, puis nomme le joueur.",
      "Tu disposes d’un budget pour chaque carte. Les indices bon marché en révèlent peu ; les plus chers donnent presque la réponse. À toi de savoir quelle révélation unique suffit pour deviner. Si tu nommes correctement le joueur, tu conserves les pièces non dépensées ; si ton budget est épuisé, la carte t’échappe.",
      "Dix cartes composent le défi du jour. Sur cette page, l’entraînement utilise un exemple de série de cartes ; dans l’app, les cartes changent chaque jour, les pièces conservées te rapportent une récompense et comptent pour ta série.",
    ],
    el: [
      "Το Βρες τον παίκτη από την κάρτα σού δείχνει μια κάρτα ποδοσφαιριστή με κλειδωμένα όλα τα πεδία: συνολική βαθμολογία, θέση, σύλλογος, εθνική ομάδα, πρωτάθλημα και έκδοση κάρτας. Κάθε πεδίο είναι στοιχείο με δικό του κόστος σε νομίσματα. Άνοιξε όσα στοιχεία χρειάζεσαι και μετά πες το όνομα του παίκτη.",
      "Ξεκινάς κάθε κάρτα με συγκεκριμένο αριθμό νομισμάτων. Τα φθηνά στοιχεία αποκαλύπτουν λίγα, τα ακριβά σχεδόν αποκαλύπτουν την απάντηση, οπότε χρειάζεται να ξέρεις ποια πληροφορία θα σε βοηθήσει να μαντέψεις. Αν βρεις σωστά τον παίκτη, κρατάς όσα δεν ξόδεψες· αν τελειώσουν τα νομίσματα, χάνεις την κάρτα.",
      "Μια μέρα έχει δέκα κάρτες. Η προπόνηση σε αυτή τη σελίδα χρησιμοποιεί ενδεικτικό σύνολο καρτών· το καθημερινό παιχνίδι στην εφαρμογή αλλάζει τις κάρτες κάθε μέρα, δίνει νομίσματα για όσα κρατήσεις και μετρά στο σερί σου.",
    ],
  },
  "guess-the-goal": {
    en: [
      "Guess the Goal replays a famous goal on a coaching board. Red rings are the attacking team, navy the defenders; you see every pass, run and dribble in order, but no names. Somewhere between the first touch and the finish, the move gives itself away.",
      "Pick the goal from four options: scorer, match and year. After you answer you see the real clip, and a correct answer brings a bonus question about a detail of the move, such as who made the assist.",
      "You get five goals a day. Without an account you play free and keep your collection on this device; signed-in players earn coins and XP the first time they name each goal.",
    ],
    ka: [
      "„გამოიცანი გოლი“ ცნობილ გოლს სამწვრთნელო დაფაზე იმეორებს. წითელი რგოლები შემტევი გუნდია, მუქი ლურჯი — მცველები; ხედავ ყველა პასს, გარღვევას და დრიბლინგს თანმიმდევრობით, მაგრამ სახელების გარეშე. სადღაც პირველ შეხებასა და დარტყმას შორის შეტევა თავად გასცემს თავს.",
      "აირჩიე გოლი ოთხი ვარიანტიდან: ავტორი, მატჩი და წელი. პასუხის შემდეგ ნამდვილ ვიდეოს ნახავ, სწორ პასუხს კი ბონუს კითხვა მოჰყვება შეტევის დეტალზე, მაგალითად, ვინ გაუკეთა საგოლე პასი.",
      "დღეში ხუთი გოლია. ანგარიშის გარეშე უფასოდ თამაშობ და კოლექცია ამ მოწყობილობაზე გრჩება; ანგარიშით ყოველ პირველად გამოცნობილ გოლზე ქოინებს და XP-ს იღებ.",
    ],
    es: [
      "Adivina el gol repite un gol famoso en una pizarra táctica. Los aros rojos son el equipo que ataca y los azul marino, los defensores; ves cada pase, desmarque y regate en orden, pero sin nombres. En algún momento entre el primer toque y el remate, la jugada se delata sola.",
      "Elige el gol entre cuatro opciones: goleador, partido y año. Después de responder ves el clip real, y si aciertas, una pregunta extra te pregunta por un detalle de la jugada, como quién dio la asistencia.",
      "Tienes cinco goles al día. Sin cuenta juegas gratis y tu colección queda en este dispositivo; con tu cuenta ganas monedas y XP la primera vez que aciertas cada gol.",
    ],
    tr: [
      "Golü Tahmin Et, ünlü bir golü taktik tahtasında yeniden oynatır. Kırmızı halkalar hücum eden takım, lacivertler savunmacılardır; her pası, koşuyu ve çalımı sırayla görürsün ama isimler gizlidir. İlk dokunuşla bitiriş arasında bir yerde atak kendini ele verir.",
      "Golü dört seçenek arasından seç: golcü, maç ve yıl. Cevapladıktan sonra gerçek klibi izlersin; doğru cevap ise atağın bir ayrıntısını soran bonus bir soru getirir, örneğin asisti kimin yaptığını.",
      "Günde beş gol var. Hesapsız ücretsiz oynarsın ve koleksiyonun bu cihazda kalır; giriş yapan oyuncular her golü ilk kez bildiklerinde coin ve XP kazanır.",
    ],
    ru: [
      "«Угадай гол» разыгрывает знаменитый гол на тренерской доске. Красные кружки — атакующая команда, синие — защитники; ты видишь каждую передачу, рывок и обводку по порядку, но без имён. Где-то между первым касанием и ударом атака себя выдаёт.",
      "Выбери гол из четырёх вариантов: автор, матч и год. После ответа ты увидишь настоящее видео, а за верный ответ получишь бонусный вопрос о детали атаки, например о том, кто отдал голевую передачу.",
      "В день доступны пять голов. Без аккаунта играешь бесплатно, а коллекция хранится на этом устройстве; после входа за каждый гол, угаданный впервые, начисляются монеты и XP.",
    ],
    pt: [
      "Adivinhe o gol recria um gol famoso em uma prancheta de técnico. Os círculos vermelhos são o time que ataca, e os azul-marinho são os defensores; você vê cada passe, corrida e drible na ordem, mas sem nomes. Entre o primeiro toque e a finalização, a jogada acaba revelando quem está envolvido.",
      "Escolha o gol entre quatro opções: autor, partida e ano. Depois da sua resposta, você vê o vídeo real; se acertar, ganha uma pergunta bônus sobre um detalhe da jogada, como quem deu a assistência.",
      "São cinco gols por dia. Sem uma conta, você joga de graça e mantém sua coleção neste dispositivo; jogadores conectados ganham moedas e XP na primeira vez que identificam cada gol.",
    ],
    de: [
      "Tor erraten zeigt ein berühmtes Tor auf einer Taktiktafel. Rote Kreise markieren die angreifende Mannschaft, dunkelblaue die Verteidiger. Du siehst jeden Pass, Lauf und jedes Dribbling der Reihe nach, aber keine Namen. Irgendwann zwischen der Ballannahme und dem Abschluss gibt der Spielzug das Tor preis.",
      "Wähle das Tor aus vier Möglichkeiten: Torschütze, Match und Jahr. Nach deiner Antwort siehst du den echten Clip. Ist deine Antwort richtig, folgt eine Bonusfrage zu einem Detail des Spielzugs, zum Beispiel dazu, wer die Vorlage gegeben hat.",
      "Pro Tag gibt es fünf Tore. Ohne Konto spielst du kostenlos und behältst deine Sammlung auf diesem Gerät. Angemeldete Spieler erhalten beim ersten Erraten jedes Tors Münzen und XP.",
    ],
    it: [
      "Indovina il gol ricostruisce un gol famoso su una lavagna tattica. I cerchi rossi indicano la squadra che attacca, quelli blu scuro i difensori; vedi ogni passaggio, movimento e dribbling in ordine, ma senza i nomi. Da qualche parte tra il primo tocco e il tiro, l’azione si svela.",
      "Scegli il gol tra quattro opzioni: marcatore, partita e anno. Dopo la risposta vedrai il filmato originale; se indovini, ricevi una domanda bonus su un dettaglio dell’azione, per esempio chi ha fatto l’assist.",
      "Hai cinque gol al giorno. Senza un account giochi gratis e conservi la tua raccolta su questo dispositivo; se accedi, guadagni monete e XP la prima volta che indovini ogni gol.",
    ],
    fr: [
      "Dans Devine le but, un but célèbre est rejoué sur un tableau tactique. Les anneaux rouges représentent l’équipe qui attaque, les bleu marine la défense : tu vois chaque passe, course et dribble dans l’ordre, sans nom. Entre la première touche et la frappe, le mouvement finit par révéler de quel but il s’agit.",
      "Choisis le but parmi 4 options : buteur, match et année. Après ta réponse, tu regardes la vraie séquence ; une bonne réponse débloque une question bonus sur un détail de l’action, par exemple le nom du passeur décisif.",
      "5 buts sont proposés chaque jour. Sans inscription, tu joues gratuitement et gardes ta collection sur cet appareil ; les joueurs connectés gagnent des pièces et de l’XP la première fois qu’ils nomment chaque but.",
    ],
    el: [
      "Το Βρες το γκολ αναπαριστά ένα διάσημο γκολ σε πίνακα προπονητή. Οι κόκκινοι κύκλοι είναι η επιτιθέμενη ομάδα και οι σκούροι μπλε οι αμυντικοί· βλέπεις κάθε πάσα, κίνηση και ντρίμπλα με τη σειρά, αλλά χωρίς ονόματα. Κάπου ανάμεσα στην πρώτη επαφή και στο τελείωμα, η φάση αποκαλύπτεται.",
      "Διάλεξε το γκολ από τέσσερις επιλογές: σκόρερ, αγώνας και χρονιά. Μετά την απάντησή σου βλέπεις το πραγματικό βίντεο, ενώ η σωστή απάντηση φέρνει μια επιπλέον ερώτηση για λεπτομέρεια της φάσης, όπως ποιος έδωσε την ασίστ.",
      "Έχεις πέντε γκολ την ημέρα. Χωρίς λογαριασμό παίζεις δωρεάν και κρατάς τη συλλογή σου σε αυτή τη συσκευή· οι συνδεδεμένοι παίκτες κερδίζουν νομίσματα και XP την πρώτη φορά που αναγνωρίζουν κάθε γκολ.",
    ],
  },
  "football-clues": {
    en: [
      "Football Clues is a guess-the-player game built on a clue ladder. Every day there are ten hidden footballers, and each one comes with ten clues that start vague — the continent they play for, their position, their stronger foot — and end with the details that give them away: a famous final, a transfer, a record.",
      "You decide how many clues you need. A correct surname on the first clue is worth ten points, and every clue you reveal lowers the points in play by one, down to a single point on the tenth. A wrong guess isn't the end: you get one more try, with at most three more clues to fix it.",
      "Ten new players arrive every day at midnight Argentina time. Without an account you play the previous days and see every answer; signed-in players get today's clues, one ranked run on the daily leaderboard and their streak. At the end you get ten coloured squares to share.",
      "You can also play Football Clues 1v1 against a friend online: send them the room link, you both see the same clues at the same time and the first to type the right surname takes the points. Miss, and your rival gets at most three more clues to get it.",
    ],
    ka: [
      "„საფეხბურთო მინიშნებები“ მოთამაშის გამოცნობის თამაშია. ყოველდღე ათი დამალული ფეხბურთელია, თითოეულს ათი მინიშნება ახლავს — ბუნდოვანიდან (კონტინენტი, პოზიცია, ფეხი) ზუსტამდე.",
      "შენ წყვეტ, რამდენი მინიშნება გჭირდება. პირველივე მინიშნებით სწორი გვარი ათ ქულას იძლევა, ყოველი ახალი მინიშნება ერთ ქულას აკლებს. შეცდომის შემდეგ კიდევ ერთი მცდელობა და მაქსიმუმ სამი მინიშნება გრჩება.",
      "ათი ახალი მოთამაშე ყოველდღე შუაღამისას ჩნდება (არგენტინის დროით). ანგარიშის გარეშე წინა დღეებს თამაშობ; ანგარიშით — დღევანდელს, დღის რეიტინგს და სერიას.",
      "საფეხბურთო მინიშნებები შეგიძლია მეგობართან ერთადაც ითამაშო ონლაინ, პირისპირ: გაუგზავნე ოთახის ბმული, ორივე ერთსა და იმავე მინიშნებებს ხედავთ და ვინც პირველი ჩაწერს სწორ გვარს, ქულებს ის იღებს.",
    ],
    es: [
      "Pistas futboleras es un juego de adivinar el jugador con una escalera de pistas. Cada día hay diez futbolistas ocultos y cada uno tiene diez pistas que arrancan vagas —de qué continente es, en qué puesto juega, con qué pierna le pega— y terminan con los datos que lo delatan: una final famosa, un pase, un récord.",
      "Vos decidís cuántas pistas necesitás. Si escribís el apellido correcto con la primera pista ganás diez puntos, y cada pista que revelás baja un punto lo que está en juego, hasta un solo punto con la décima. Errarle no es el final: tenés un intento más y como máximo tres pistas para corregirlo.",
      "Cada día a la medianoche (hora de Argentina) llegan diez jugadores nuevos. Sin cuenta jugás las pistas de los días anteriores y ves todas las respuestas; con tu cuenta jugás las de hoy, entrás al ranking del día y sumás racha. Al final tenés diez cuadraditos de colores para compartir.",
      "También podés jugar Pistas futboleras 1 contra 1 con un amigo online: mandale el link de la sala, ven las mismas pistas al mismo tiempo y el primero que escribe el apellido correcto se lleva los puntos. Si le errás, tu rival tiene como máximo tres pistas más para sacarlo.",
    ],
    tr: [
      "Futbolcu Tahmin Etme Oyunu, ipucu merdiveniyle oynanan bir futbolcu tahmin oyunudur. Her gün on gizli futbolcu var ve her birinin belirsizden kesine giden on ipucu var.",
      "Kaç ipucuna ihtiyacın olduğuna sen karar verirsin. İlk ipucunda doğru soyadı on puan eder, açtığın her ipucu oyundaki puanı bir azaltır. Yanlış tahminden sonra bir hakkın ve en fazla üç ipucun daha olur.",
      "Her gün gece yarısı (Arjantin saati) on yeni oyuncu gelir. Hesapsız önceki günleri oynarsın; hesapla bugünün ipuçlarını, günün sıralamasını ve serini.",
      "Futbolcu Tahmin Etme Oyunu'nu bir arkadaşınla çevrimiçi 1'e 1 de oynayabilirsin: oda linkini gönder, ikiniz aynı ipuçlarını aynı anda görürsünüz ve doğru soyadını ilk yazan puanları alır.",
    ],
    ru: [
      "«Футбольные подсказки» — игра, где нужно угадать футболиста по цепочке подсказок. Каждый день спрятаны десять футболистов, и у каждого есть десять подсказок: сначала расплывчатые — за какой континент он выступает, на какой позиции играет, какая у него сильная нога, — а затем всё более конкретные: знаменитый финал, трансфер, рекорд.",
      "Решай сам, сколько подсказок тебе нужно. Правильная фамилия после первой подсказки приносит десять очков, а каждая открытая подсказка уменьшает возможный результат на одно очко — до одного очка за десятую. Ошибка — ещё не конец: у тебя будет ещё одна попытка и не больше трёх дополнительных подсказок.",
      "Каждый день в полночь по аргентинскому времени появляются десять новых игроков. Без аккаунта можно сыграть в задания прошлых дней и посмотреть все ответы; после входа тебе доступны сегодняшние подсказки, одна рейтинговая попытка в ежедневном рейтинге и серия. В конце получишь десять цветных квадратиков, которыми можно поделиться.",
      "Ещё можно сыграть в «Футбольные подсказки» 1 на 1 с другом онлайн: отправь ему ссылку на комнату, и вы одновременно увидите одни и те же подсказки. Очки получает тот, кто первым введёт правильную фамилию. Если ошибёшься, у соперника будет не больше трёх дополнительных подсказок, чтобы угадать.",
    ],
    pt: [
      "Adivinhe o jogador pelas dicas é um jogo de adivinhação com uma sequência de pistas. Todo dia há dez jogadores escondidos, cada um com dez dicas que começam vagas — o continente em que joga, sua posição, seu pé dominante — e terminam com detalhes que revelam a resposta: uma final famosa, uma transferência, um recorde.",
      "Você decide de quantas dicas precisa. Acertar o sobrenome na primeira dica vale dez pontos, e cada dica revelada reduz em um os pontos em jogo, até chegar a um ponto na décima. Errar não encerra a rodada: você tem mais uma tentativa e pode revelar até três dicas extras para ajudar.",
      "Dez jogadores novos chegam todos os dias à meia-noite, no horário da Argentina. Sem uma conta, você joga os dias anteriores e vê todas as respostas; jogadores conectados recebem as dicas de hoje, uma tentativa ranqueada no ranking diário e acompanham sua sequência. No fim, você recebe dez quadrados coloridos para compartilhar.",
      "Você também pode jogar Adivinhe o jogador pelas dicas no 1v1 contra um amigo online: envie o link da sala, os dois veem as mesmas dicas ao mesmo tempo e quem digitar o sobrenome certo primeiro ganha os pontos. Se errar, seu adversário pode receber até três dicas extras para tentar acertar.",
    ],
    de: [
      "Fußballer erraten ist ein Spieler-Ratespiel mit einer Leiter aus Hinweisen. Jeden Tag gibt es zehn gesuchte Spieler. Zu jedem gehören zehn Hinweise, die zunächst vage sind – etwa der Kontinent, für den er spielt, seine Position oder sein starker Fuß – und dann immer eindeutiger werden: ein berühmtes Finale, ein Wechsel oder ein Rekord.",
      "Du entscheidest, wie viele Hinweise du brauchst. Ein richtiger Nachname nach dem ersten Hinweis bringt zehn Punkte. Jeder weitere aufgedeckte Hinweis verringert die mögliche Punktzahl um eins, bis zum letzten Hinweis mit nur noch einem Punkt. Ein falscher Versuch beendet die Runde nicht: Du bekommst noch einen Versuch und kannst höchstens drei weitere Hinweise aufdecken.",
      "Um Mitternacht in Argentinien kommen jeden Tag zehn neue Spieler dazu. Ohne Konto spielst du die vergangenen Tage und siehst alle Antworten. Angemeldete Spieler bekommen die heutigen Hinweise, einen Ranked-Lauf in der Tages-Rangliste und ihre Serie. Am Ende erhältst du zehn farbige Kästchen zum Teilen.",
      "Du kannst Fußballer erraten online auch 1 gegen 1 mit einem Freund spielen: Schick ihm den Raum-Link. Ihr seht dieselben Hinweise zur selben Zeit. Wer zuerst den richtigen Nachnamen eingibt, bekommt die Punkte. Liegt deine Antwort daneben, erhält dein Gegner höchstens drei weitere Hinweise zum Erraten.",
    ],
    it: [
      "Indovina il calciatore è un gioco basato su una sequenza di indizi. Ogni giorno ci sono dieci calciatori nascosti, ciascuno accompagnato da dieci indizi: si parte da informazioni vaghe — il continente in cui gioca, il ruolo, il piede preferito — e si arriva ai dettagli che lo svelano, come una finale famosa, un trasferimento o un record.",
      "Decidi tu di quanti indizi hai bisogno. Indovinare il cognome con il primo indizio vale dieci punti; ogni indizio che riveli riduce di un punto quelli in palio, fino a un solo punto al decimo. Se sbagli, non è finita: hai un altro tentativo e puoi ricevere al massimo altri tre indizi per arrivare alla risposta.",
      "Ogni giorno a mezzanotte, ora dell’Argentina, arrivano dieci nuovi calciatori. Senza un account puoi giocare le giornate precedenti e vedere tutte le risposte; se accedi, trovi gli indizi di oggi, una manche con classifica giornaliera e la tua serie. Alla fine ottieni dieci caselle colorate da condividere.",
      "Puoi anche sfidare online un amico a Indovina il calciatore 1 contro 1: inviagli il link della stanza, vedrete gli stessi indizi nello stesso momento e chi scrive per primo il cognome corretto si prende i punti. Se sbagli, il tuo avversario riceve al massimo altri tre indizi per indovinare.",
    ],
    fr: [
      "Dans Devine le joueur, une suite d’indices t’aide à retrouver 10 joueurs de foot par jour. Chacun est associé à 10 indices. Les premiers restent vagues — continent, poste, pied fort — puis viennent des détails révélateurs : une finale célèbre, un transfert, un record.",
      "Choisis le nombre d’indices dont tu as besoin. Trouver le nom de famille au premier indice rapporte 10 points ; chaque indice révélé ensuite réduit les points possibles de 1, jusqu’à 1 point au dixième. Une mauvaise réponse ne met pas fin à la manche : tu as un autre essai et peux révéler au maximum 3 indices supplémentaires.",
      "10 nouveaux joueurs arrivent chaque jour à minuit, heure d’Argentine. Sans inscription, tu peux jouer aux jours précédents et voir toutes les réponses ; les joueurs connectés ont accès aux indices du jour, à une manche classée dans le classement quotidien et à leur série. À la fin, tu obtiens 10 cases colorées à partager.",
      "Tu peux aussi jouer à Devine le joueur en duel 1v1 contre un ami en ligne : envoie-lui le lien du salon. Vous voyez les mêmes indices au même moment ; le premier à saisir le bon nom de famille marque les points. En cas d’erreur, ton rival dispose d’au plus 3 indices supplémentaires pour trouver.",
    ],
    el: [
      "Το Βρες τον ποδοσφαιριστή είναι παιχνίδι μαντεψιάς με μια σκάλα στοιχείων. Κάθε μέρα υπάρχουν δέκα κρυφοί ποδοσφαιριστές, και ο καθένας έχει δέκα στοιχεία που αρχίζουν αόριστα — την ήπειρο για την οποία παίζει, τη θέση του, το δυνατό του πόδι — και τελειώνουν με λεπτομέρειες που τον αποκαλύπτουν: έναν διάσημο τελικό, μια μεταγραφή ή ένα ρεκόρ.",
      "Εσύ αποφασίζεις πόσα στοιχεία χρειάζεσαι. Το σωστό επώνυμο με το πρώτο στοιχείο αξίζει δέκα βαθμούς και κάθε στοιχείο που αποκαλύπτεις μειώνει τους διαθέσιμους βαθμούς κατά έναν, μέχρι τον έναν βαθμό στο δέκατο. Μια λάθος μαντεψιά δεν σε σταματά: έχεις άλλη μία προσπάθεια και έως τρία επιπλέον στοιχεία για να διορθώσεις την απάντησή σου.",
      "Δέκα νέοι παίκτες εμφανίζονται κάθε μέρα τα μεσάνυχτα, ώρα Αργεντινής. Χωρίς λογαριασμό παίζεις τις προηγούμενες ημέρες και βλέπεις κάθε απάντηση· οι συνδεδεμένοι παίκτες παίρνουν τα σημερινά στοιχεία, μία προσπάθεια κατάταξης στον ημερήσιο πίνακα και το σερί τους. Στο τέλος παίρνεις δέκα χρωματιστά τετράγωνα για κοινοποίηση.",
      "Μπορείς επίσης να παίξεις το Βρες τον ποδοσφαιριστή 1v1 online με φίλο: στείλε του τον σύνδεσμο του δωματίου, βλέπετε τα ίδια στοιχεία ταυτόχρονα και όποιος γράψει πρώτος το σωστό επώνυμο παίρνει τους βαθμούς. Αν αστοχήσεις, ο αντίπαλός σου έχει έως τρία επιπλέον στοιχεία για να το βρει.",
    ],
  },
  "guess-the-goal-minute": {
    en: [
      "Guess the Minute of the Goal is the game from the streams: a famous goal appears on screen with the match, the final score, the stage and the scorer, and you say the minute it went in. Ten goals a day from World Cup finals and knockout nights, Champions League ties, the Euro and the Copa América.",
      "The exact minute is worth 3 points. Within two minutes you still get 2, within five minutes 1, and anything further scores nothing, so a perfect day is 30 points. Added time counts on to the minute: a goal at 90+3 is minute 93 and a goal at 45+2 is minute 47.",
      "Every minute is checked against two independent match records before a goal is used. Ten new goals arrive every day at midnight Argentina time. Without an account you play the previous days; signed-in players get today's goals, one ranked run on the daily leaderboard and their streak. At the end you get ten coloured squares to share.",
      "You can also play it 1v1 against a friend online, like on the streams: send them the room link and you both see the same goal at the same time. Each of you types a minute without seeing the other's, then both are revealed: the exact minute takes 3 points, otherwise the closer guess takes 1.",
    ],
    ka: [
      "„გამოიცანი გოლის წუთი“ სტრიმების თამაშია: ეკრანზე ცნობილი გოლი ჩნდება მატჩით, საბოლოო ანგარიშით, ეტაპით და ავტორით, შენ კი ასახელებ წუთს, როცა ის გავიდა. დღეში ათი გოლი მსოფლიო ჩემპიონატის ფინალებიდან, ჩემპიონთა ლიგიდან, ევროდან და კოპა ამერიკიდან.",
      "ზუსტი წუთი 3 ქულაა. ორი წუთის სიზუსტით 2 ქულას იღებ, ხუთი წუთის სიზუსტით 1-ს, უფრო შორს კი — არაფერს, ასე რომ, იდეალური დღე 30 ქულაა. დამატებითი დრო წუთს ემატება: 90+3 წუთზე გატანილი გოლი 93-ე წუთია.",
      "ყოველი წუთი ორ დამოუკიდებელ წყაროსთან მოწმდება. ათი ახალი გოლი ყოველდღე შუაღამისას ჩნდება (არგენტინის დროით). ანგარიშის გარეშე წინა დღეებს თამაშობ; ანგარიშით — დღევანდელს, დღის რეიტინგს და სერიას.",
      "შეგიძლია მეგობართან ერთადაც ითამაშო ონლაინ, პირისპირ: გაუგზავნე ოთახის ბმული და ორივე ერთსა და იმავე გოლს ხედავთ. თითოეული წერს წუთს ისე, რომ მეორისას ვერ ხედავს, შემდეგ ორივე პასუხი ჩანს: ზუსტი წუთი 3 ქულაა, თუ არა — უფრო ახლო პასუხი 1 ქულას იღებს.",
    ],
    es: [
      "Adivina el minuto exacto del gol es el juego de los streams: aparece un gol famoso con el partido, el resultado final, la instancia y el goleador, y vos decís en qué minuto entró. ¿En qué minuto? Diez goles por día de finales y eliminatorias del Mundial, cruces de Champions, la Eurocopa y la Copa América.",
      "El minuto exacto vale 3 puntos. Si quedás a dos minutos o menos sumás 2, a cinco o menos 1, y más lejos no suma, así que un día perfecto son 30 puntos. El tiempo añadido se suma al minuto: un gol en el 90+3 es el minuto 93 y uno en el 45+2 es el 47.",
      "Cada minuto se comprueba con dos registros independientes del partido antes de usar el gol. Cada día a la medianoche (hora de Argentina) llegan diez goles nuevos. Sin cuenta jugás los días anteriores; con tu cuenta jugás los de hoy, entrás al ranking del día y sumás racha. Al final tenés diez cuadraditos de colores para compartir.",
      "También podés jugarlo 1 contra 1 con un amigo online, como en los streams: mandale el link de la sala y los dos ven el mismo gol al mismo tiempo. Cada uno escribe su minuto sin ver el del otro y después se revelan los dos: el minuto exacto se lleva 3 puntos y, si no, el que quedó más cerca se lleva 1.",
    ],
    tr: [
      "Gol Dakikası Tahmin Oyunu yayınlardaki oyundur: ekranda maçı, final skoru, turu ve golü atanla birlikte ünlü bir gol belirir ve sen golün kaçıncı dakikada atıldığını söylersin. Her gün Dünya Kupası finallerinden ve eleme gecelerinden, Şampiyonlar Ligi'nden, EURO'dan ve Copa América'dan on gol.",
      "Tam dakika 3 puan eder. En fazla iki dakika farkla 2, en fazla beş dakika farkla 1 puan alırsın, daha uzağı puan getirmez; yani mükemmel bir gün 30 puandır. Uzatma dakikaya eklenir: 90+3'te atılan gol 93. dakikadır.",
      "Her dakika, gol kullanılmadan önce iki bağımsız maç kaydıyla kontrol edilir. Her gün gece yarısı (Arjantin saati) on yeni gol gelir. Hesapsız önceki günleri oynarsın; hesapla bugünün gollerini, günün sıralamasını ve serini.",
      "Bir arkadaşınla çevrimiçi 1'e 1 de oynayabilirsin: oda linkini gönder, ikiniz aynı golü aynı anda görürsünüz. Herkes diğerininkini görmeden dakikasını yazar, sonra ikisi birden açılır: tam dakika 3 puan, değilse en yakın tahmin 1 puan alır.",
    ],
    ru: [
      "Угадай минуту гола — игра со стримов: на экране появляется знаменитый гол, а вместе с ним — матч, итоговый счёт, стадия турнира и автор гола. Тебе нужно назвать минуту, на которой забили. Каждый день — десять голов из финалов и матчей на вылет чемпионата мира, Лиги чемпионов, чемпионата Европы и Кубка Америки.",
      "Точная минута приносит 3 очка. Если ошибёшься не больше чем на две минуты — получишь 2 очка, не больше чем на пять — 1, а за больший промах очков не будет. Идеальный день — это 30 очков. Добавленное время считается дальше: гол на 90+3 — это 93-я минута, а на 45+2 — 47-я.",
      "Перед тем как добавить гол в игру, его минуту проверяют по двум независимым протоколам матча. Каждый день в полночь по аргентинскому времени появляются десять новых голов. Без аккаунта можно играть за прошлые дни; после входа доступны сегодняшние голы, одна рейтинговая попытка в ежедневном рейтинге и серия побед. В конце ты получишь десять цветных квадратиков, которыми можно поделиться.",
      "Ещё можно сыграть онлайн 1 на 1 с другом, как на стримах: отправь ему ссылку на комнату, и вы одновременно увидите один и тот же гол. Каждый вводит минуту, не видя ответа другого, а потом ответы открываются: точный ответ приносит 3 очка, а если никто не угадал — 1 очко получает тот, чей ответ ближе.",
    ],
    pt: [
      "Em que minuto foi o gol? é o jogo das transmissões: aparece na tela um gol famoso com a partida, o placar final, a fase e o autor, e você diz em que minuto aconteceu. São dez gols por dia, de finais de Copa do Mundo e jogos eliminatórios, partidas da Champions League, da Euro e da Copa América.",
      "O minuto exato vale 3 pontos. Se errar por até dois minutos, você ainda ganha 2; por até cinco minutos, ganha 1; além disso, não marca pontos. Assim, um dia perfeito vale 30 pontos. Os acréscimos contam no minuto: um gol aos 90+3 é no minuto 93, e um gol aos 45+2 é no minuto 47.",
      "Cada minuto é conferido em dois registros independentes da partida antes de o gol entrar no jogo. Dez gols novos chegam todos os dias à meia-noite, no horário da Argentina. Sem uma conta, você joga os dias anteriores; jogadores conectados recebem os gols de hoje, uma tentativa ranqueada no ranking diário e acompanham sua sequência. No fim, você recebe dez quadrados coloridos para compartilhar.",
      "Você também pode jogar no 1v1 contra um amigo online, como nas transmissões: envie o link da sala e os dois veem o mesmo gol ao mesmo tempo. Cada um digita um minuto sem ver a resposta do outro; depois, os dois palpites aparecem. O minuto exato vale 3 pontos; se ninguém acertar, o palpite mais próximo vale 1.",
    ],
    de: [
      "In welcher Minute? ist das Spiel aus den Streams: Ein berühmtes Tor erscheint mit Match, Endstand, Spielphase und Torschütze auf dem Bildschirm. Du musst die Spielminute erraten. Jeden Tag gibt es zehn Tore aus WM-Finals und K.-o.-Spielen, Champions-League-Partien, der EM und der Copa América.",
      "Für die genaue Minute gibt es 3 Punkte. Liegt deine Antwort höchstens zwei Minuten daneben, bekommst du 2 Punkte, bei höchstens fünf Minuten 1 Punkt. Weiter daneben gibt es keine Punkte. An einem perfekten Tag sind also 30 Punkte möglich. Die Nachspielzeit zählt mit: Aus 90+3 wird Minute 93, aus 45+2 wird Minute 47.",
      "Jede Minute wird anhand von zwei unabhängigen Match-Berichten geprüft, bevor ein Tor ins Spiel kommt. Um Mitternacht in Argentinien erscheinen täglich zehn neue Tore. Ohne Konto spielst du die vergangenen Tage; angemeldete Spieler sehen die heutigen Tore, haben einen Ranked-Lauf in der Tages-Rangliste und bauen ihre Serie aus. Am Ende erhältst du zehn farbige Kästchen zum Teilen.",
      "Du kannst das Spiel online auch 1 gegen 1 mit einem Freund spielen, wie in den Streams: Schick ihm den Raum-Link. Ihr seht dasselbe Tor zur selben Zeit. Jeder gibt eine Minute ein, ohne die Antwort des anderen zu sehen; anschließend werden beide Antworten aufgedeckt. Für die genaue Minute gibt es 3 Punkte, sonst bekommt die nähere Antwort 1 Punkt.",
    ],
    it: [
      "Indovina il minuto del gol è il gioco che si vede nelle dirette: sullo schermo appare un gol famoso con la partita, il risultato finale, la fase del torneo e il marcatore, e tu devi dire in quale minuto è arrivato. Ogni giorno trovi dieci gol dalle finali dei Mondiali e dalle serate a eliminazione diretta, dalle sfide di Champions League, dagli Europei e dalla Copa América.",
      "Il minuto esatto vale 3 punti. Se ti avvicini entro due minuti ottieni comunque 2 punti, entro cinque minuti 1 punto; oltre, non fai punti. Il massimo in una giornata è quindi 30 punti. Il recupero si somma al minuto: un gol al 90+3 è al minuto 93, uno al 45+2 è al minuto 47.",
      "Prima di usare un gol, ogni minuto viene verificato consultando due archivi indipendenti della partita. Ogni giorno a mezzanotte, ora dell’Argentina, arrivano dieci nuovi gol. Senza un account puoi giocare le giornate precedenti; se accedi, trovi i gol di oggi, una manche con classifica giornaliera e la tua serie. Alla fine ottieni dieci caselle colorate da condividere.",
      "Puoi anche sfidare online un amico 1 contro 1, come nelle dirette: inviagli il link della stanza e vedrete lo stesso gol nello stesso momento. Ognuno inserisce un minuto senza vedere quello dell’altro, poi le risposte vengono mostrate: il minuto esatto vale 3 punti; altrimenti, chi si è avvicinato di più prende 1 punto.",
    ],
    fr: [
      "Dans À quelle minute ?, un but célèbre apparaît avec le match, le score final, la phase et le buteur ; indique la minute à laquelle il a été marqué. Chaque jour, 10 buts sont proposés, issus de finales de Coupe du monde, de soirées à élimination directe, de matchs de Ligue des champions, de l’Euro et de la Copa América.",
      "3 points pour la minute exacte. À 2 minutes près, tu marques encore 2 points ; à 5 minutes près, 1 point ; au-delà, aucun point. Une journée parfaite vaut donc 30 points. Le temps additionnel se compte dans la minute : un but à 90+3 correspond à la 93e minute et un but à 45+2 à la 47e.",
      "Chaque minute est vérifiée dans deux archives de match indépendantes avant qu’un but soit utilisé. 10 nouveaux buts arrivent chaque jour à minuit, heure d’Argentine. Sans inscription, tu peux jouer aux jours précédents ; les joueurs connectés ont accès aux buts du jour, à une manche classée dans le classement quotidien et à leur série. À la fin, tu obtiens 10 cases colorées à partager.",
      "Tu peux aussi jouer en duel 1v1 en ligne contre un ami, comme dans les diffusions : envoie-lui le lien du salon et vous voyez le même but au même moment. Vous saisissez chacun une minute sans voir la réponse de l’autre, puis les deux sont révélées : la minute exacte rapporte 3 points ; sinon, l’estimation la plus proche en rapporte 1.",
    ],
    el: [
      "Στο Σε ποιο λεπτό; εμφανίζεται ένα διάσημο γκολ μαζί με τον αγώνα, το τελικό σκορ, τη φάση και τον σκόρερ, κι εσύ λες σε ποιο λεπτό μπήκε. Δέκα γκολ την ημέρα από τελικούς Μουντιάλ και βραδιές νοκ άουτ Champions League, από το Euro και το Copa América.",
      "Το ακριβές λεπτό αξίζει 3 βαθμούς. Αν πέσεις μέσα σε δύο λεπτά παίρνεις 2, σε πέντε λεπτά 1, ενώ πιο μακριά δεν παίρνεις βαθμούς· έτσι μια τέλεια μέρα αξίζει 30 βαθμούς. Οι καθυστερήσεις προστίθενται στο λεπτό: γκολ στο 90+3 είναι το 93ο λεπτό και γκολ στο 45+2 το 47ο.",
      "Κάθε λεπτό ελέγχεται σε δύο ανεξάρτητα αρχεία αγώνων πριν χρησιμοποιηθεί ένα γκολ. Δέκα νέα γκολ εμφανίζονται κάθε μέρα τα μεσάνυχτα, ώρα Αργεντινής. Χωρίς λογαριασμό παίζεις τις προηγούμενες ημέρες· οι συνδεδεμένοι παίκτες παίρνουν τα σημερινά γκολ, μία προσπάθεια κατάταξης στον ημερήσιο πίνακα και το σερί τους. Στο τέλος παίρνεις δέκα χρωματιστά τετράγωνα για κοινοποίηση.",
      "Μπορείς επίσης να παίξεις 1v1 online με φίλο, στείλε του τον σύνδεσμο του δωματίου και βλέπετε το ίδιο γκολ ταυτόχρονα. Γράφετε από ένα λεπτό χωρίς να βλέπετε την απάντηση του άλλου και μετά αποκαλύπτονται και οι δύο: το ακριβές λεπτό παίρνει 3 βαθμούς, αλλιώς ο πιο κοντινός παίρνει 1.",
    ],
  },
  "played-for-both-clubs": {
    en: [
      "Played for Both is the football game from the videos: two clubs, one question. Who played for both? Every day there are ten pairs, from rivals who rarely share a player to clubs with dozens of names in common.",
      "You get 20 seconds per pair and you only need one footballer. Type the surname, the full name or the name he is known by; accents do not matter and small typos are forgiven. A wrong answer blocks the box for one second. Loans count: if he was a first-team player there, he is a valid answer.",
      "New pairs arrive every day at midnight Argentina time. Without an account you play the previous days and see example answers for every pair; signed-in players get today's ten pairs and one ranked run on the daily leaderboard, where equal scores are split by speed. Today's answers stay hidden until the day is over.",
      "It is even better with friends. Open a room, share the link and up to six of you race on the same pairs: in a 1v1 the first right answer takes the point, and with three or more the first scores 3, the second 2 and everyone else who finds one scores 1. The host picks the league: Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Süper Lig or the biggest clubs mixed.",
    ],
    ka: [
      "„საერთო ფეხბურთელი“ ვიდეოებიდან ნაცნობი თამაშია: ორი კლუბი, ერთი კითხვა. ვინ ითამაშა ორივეში? ყოველდღე ათი წყვილია.",
      "თითო წყვილზე 20 წამი გაქვს და მხოლოდ ერთი ფეხბურთელია საჭირო. დაწერე გვარი, სრული სახელი ან ის სახელი, რომლითაც ცნობილია; მცირე შეცდომები გეპატიება. არასწორი პასუხი ველს ერთი წამით კეტავს. იჯარაც ითვლება.",
      "ახალი წყვილები ყოველდღე შუაღამისას ჩნდება (არგენტინის დროით). ანგარიშის გარეშე წინა დღეებს თამაშობ და ყველა წყვილის სამაგალითო პასუხებს ხედავ; ანგარიშით — დღევანდელ ათ წყვილს და დღის რეიტინგს, სადაც თანაბარ ქულებს სისწრაფე წყვეტს.",
      "მეგობრებთან კიდევ უფრო საინტერესოა. გახსენი ოთახი, გააზიარე ბმული და ექვს მოთამაშემდე ერთსა და იმავე წყვილებზე შეეჯიბრეთ: ერთი ერთზე პირველი სწორი პასუხი იღებს ქულას, სამი ან მეტი მოთამაშისას პირველი 3 ქულას იღებს, მეორე 2-ს, დანარჩენები 1-ს. ლიგას ოთახის მფლობელი ირჩევს.",
    ],
    es: [
      "Jugador en común es el juego de los videos: dos clubes, una pregunta. ¿Quién jugó en los dos? Cada día hay diez pares, desde clásicos que casi no comparten jugadores hasta clubes con decenas de nombres en común.",
      "Tenés 20 segundos por par y alcanza con un solo futbolista. Escribí el apellido, el nombre completo o el apodo; los acentos no importan y se perdonan errores de tipeo. Una respuesta incorrecta bloquea la casilla un segundo. Las cesiones cuentan: si fue jugador del primer equipo, vale.",
      "Los pares nuevos llegan cada día a la medianoche de Argentina. Sin cuenta jugás los días anteriores y ves respuestas de ejemplo de cada par; con tu cuenta jugás los diez pares de hoy y tenés una partida que cuenta para el ranking del día, donde el empate se define por velocidad. Las respuestas de hoy no se muestran hasta que termina el día.",
      "Con amigos es todavía mejor. Abrí una sala, compartí el link y hasta seis juegan los mismos pares: en un 1 contra 1 la primera respuesta correcta se lleva el punto, y con tres o más el primero suma 3, el segundo 2 y los demás que acierten 1. El anfitrión elige la liga: Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Süper Lig o los clubes más grandes mezclados.",
    ],
    tr: [
      "Ortak Futbolcu, videolardan bildiğin oyun: iki kulüp, tek soru. İkisinde de kim oynadı? Her gün on eşleşme var; neredeyse hiç ortak oyuncusu olmayan rakiplerden onlarca ortak ismi olan kulüplere kadar.",
      "Her eşleşme için 20 saniyen var ve tek bir futbolcu yeterli. Soyadını, tam adını ya da bilinen adını yaz; Türkçe karakterler ve aksanlar fark etmez, küçük yazım hataları kabul edilir. Yanlış cevap kutuyu bir saniye kilitler. Kiralık dönemler de sayılır.",
      "Yeni eşleşmeler her gün Arjantin saatiyle gece yarısı gelir. Hesapsız önceki günleri oynar ve her eşleşmenin örnek cevaplarını görürsün; hesapla bugünün on eşleşmesini oynar ve günün sıralamasına girersin. Puanlar eşitse hızlı olan üstte yer alır. Bugünün cevapları gün bitene kadar gösterilmez.",
      "Arkadaşlarla daha da keyifli. Bir oda aç, linki paylaş; altı kişiye kadar aynı eşleşmelerde yarışın: 1'e 1'de ilk doğru cevap puanı alır, üç ya da daha fazla kişide ilk bilen 3, ikinci 2, bulan diğer herkes 1 puan alır. Ligi oda sahibi seçer: Süper Lig, Premier Lig, La Liga, Serie A, Bundesliga, Ligue 1 ya da büyük kulüpler karışık.",
    ],
    ru: [
      "Кто играл за оба клуба — футбольная игра из видео: два клуба, один вопрос. Кто выступал за обе команды? Каждый день — десять пар: от принципиальных соперников, у которых редко бывают общие игроки, до клубов с десятками общих футболистов.",
      "На каждую пару у тебя 20 секунд, и достаточно назвать одного футболиста. Введи фамилию, полное имя или прозвище; акценты не важны, небольшие опечатки прощаются. Неверный ответ блокирует поле на секунду. Аренды тоже считаются: если футболист играл за основную команду, ответ засчитывается.",
      "Новые пары появляются каждый день в полночь по аргентинскому времени. Без аккаунта можно играть за прошлые дни и посмотреть примеры ответов для каждой пары; после входа доступны сегодняшние десять пар и одна рейтинговая попытка в ежедневном рейтинге, где при равном счёте выше тот, кто ответил быстрее. Ответы за сегодня откроются только после окончания дня.",
      "С друзьями ещё интереснее. Создай комнату, поделись ссылкой — и до шести игроков смогут соревноваться на одних и тех же парах. В игре 1 на 1 очко получает тот, кто первым даст правильный ответ. Если игроков трое или больше, первый получает 3 очка, второй — 2, а каждый следующий, кто найдёт ответ, — 1. Хозяин комнаты выбирает лигу: Премьер-лига, Ла Лига, Серия А, Бундеслига, Лига 1, Суперлига или подборка крупнейших клубов.",
    ],
    pt: [
      "Jogador em comum é o jogo de futebol dos vídeos: dois clubes, uma pergunta. Quem jogou pelos dois? Todo dia há dez duplas, desde rivais que raramente tiveram o mesmo jogador até clubes com dezenas de nomes em comum.",
      "Você tem 20 segundos por dupla e só precisa de um jogador. Digite o sobrenome, o nome completo ou como ele é conhecido; acentos não fazem diferença e pequenos erros de digitação são aceitos. Uma resposta errada bloqueia o campo por um segundo. Empréstimos contam: se ele atuou pelo time principal, é uma resposta válida.",
      "Novas duplas chegam todos os dias à meia-noite, no horário da Argentina. Sem uma conta, você joga os dias anteriores e vê exemplos de respostas para cada dupla; jogadores conectados recebem as dez duplas de hoje e uma tentativa ranqueada no ranking diário, onde empates são decididos pela velocidade. As respostas de hoje ficam escondidas até o fim do dia.",
      "Fica ainda melhor com amigos. Abra uma sala, compartilhe o link e até seis pessoas podem disputar as mesmas duplas: no 1v1, a primeira resposta certa ganha o ponto; com três ou mais, a primeira pessoa marca 3, a segunda 2, e cada outra que acertar marca 1. Quem cria a sala escolhe a liga: Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Süper Lig ou uma seleção dos maiores clubes.",
    ],
    de: [
      "Spieler für beide Vereine ist das Fußballspiel aus den Videos: zwei Vereine, eine Frage. Wer hat für beide gespielt? Jeden Tag gibt es zehn Paare – von Rivalen, die sich nur selten Spieler teilen, bis zu Vereinen mit Dutzenden gemeinsamen Spielern.",
      "Pro Paar hast du 20 Sekunden und brauchst nur einen Spieler. Gib den Nachnamen, den vollständigen Namen oder den bekannten Namen ein. Akzente spielen keine Rolle, kleine Tippfehler werden verziehen. Leihspieler zählen: War er dort Spieler der ersten Mannschaft, ist er eine gültige Antwort.",
      "Jeden Tag um Mitternacht in Argentinien kommen neue Paare dazu. Ohne Konto spielst du die vergangenen Tage und siehst Beispielantworten zu jedem Paar. Angemeldete Spieler bekommen die heutigen zehn Paare und einen Ranked-Lauf in der Tages-Rangliste. Bei gleicher Punktzahl entscheidet die Geschwindigkeit. Die heutigen Antworten bleiben bis zum Tagesende verborgen.",
      "Mit Freunden macht es noch mehr Spaß. Öffne einen Raum, teile den Link und lass bis zu sechs Spieler dieselben Paare spielen. Bei 1 gegen 1 bekommt die erste richtige Antwort den Punkt. Bei drei oder mehr Spielern gibt es für die erste richtige Antwort 3 Punkte, für die zweite 2 und für alle übrigen mit richtiger Antwort 1. Der Gastgeber wählt die Liga: Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Süper Lig oder eine Mischung aus den größten Vereinen.",
    ],
    it: [
      "Doppio ex è il gioco di calcio che si vede nei video: due club, una domanda. Chi ha giocato in entrambe le squadre? Ogni giorno trovi dieci coppie, dai rivali che raramente hanno avuto un calciatore in comune ai club che ne hanno condivisi a decine.",
      "Hai 20 secondi per ogni coppia e ti basta un calciatore. Scrivi il cognome, il nome completo o quello con cui è conosciuto; gli accenti non contano e i piccoli errori di battitura vengono accettati. Una risposta errata blocca il campo per un secondo. Contano anche i prestiti: se ha giocato in prima squadra, è una risposta valida.",
      "Ogni giorno a mezzanotte, ora dell’Argentina, arrivano nuove coppie. Senza un account puoi giocare le giornate precedenti e vedere risposte di esempio per ogni coppia; se accedi, trovi le dieci coppie di oggi e una manche con classifica giornaliera, in cui i punteggi pari vengono ordinati in base alla velocità. Le risposte di oggi restano nascoste fino alla fine della giornata.",
      "Con gli amici è ancora più divertente. Apri una stanza, condividi il link e sfidatevi in massimo sei sulle stesse coppie: in una sfida 1 contro 1, chi risponde correttamente per primo prende il punto; in tre o più, il primo ottiene 3 punti, il secondo 2 e gli altri che indovinano 1 punto. Chi ospita la stanza sceglie il campionato: Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Süper Lig oppure i maggiori club mescolati.",
    ],
    fr: [
      "Joueur en commun est le jeu de foot des vidéos : 2 clubs, une question. Quel joueur a joué dans les deux ? Chaque jour, 10 paires sont proposées, des rivaux qui partagent rarement un joueur aux clubs qui en ont des dizaines en commun.",
      "Tu as 20 secondes par paire et un seul joueur à trouver. Saisis son nom de famille, son nom complet ou le nom sous lequel il est connu ; les accents n’ont pas d’importance et les petites fautes de frappe sont tolérées. Une mauvaise réponse bloque la case pendant 1 seconde. Les prêts comptent : s’il a fait partie de l’équipe première, c’est une réponse valable.",
      "De nouvelles paires arrivent chaque jour à minuit, heure d’Argentine. Sans inscription, tu peux jouer aux jours précédents et voir des exemples de réponses pour chaque paire ; les joueurs connectés ont accès aux 10 paires du jour et à une manche classée dans le classement quotidien, où les égalités sont départagées à la vitesse. Les réponses du jour restent cachées jusqu’à la fin de la journée.",
      "Entre amis, ouvre un salon, partage le lien et jouez jusqu’à 6 sur les mêmes paires : en duel 1v1, la première bonne réponse marque le point ; à 3 joueurs ou plus, la première rapporte 3 points, la deuxième 2, et chaque autre joueur qui trouve la réponse en marque 1. L’hôte choisit le championnat : Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Süper Lig ou les plus grands clubs mélangés.",
    ],
    el: [
      "Στο Έπαιξαν και στις δύο έχεις δύο συλλόγους και μία ερώτηση: ποιος έπαιξε και στους δύο; Κάθε μέρα υπάρχουν δέκα ζευγάρια, από αντιπάλους που σπάνια έχουν κοινό παίκτη μέχρι συλλόγους με δεκάδες κοινά ονόματα.",
      "Έχεις 20 δευτερόλεπτα για κάθε ζευγάρι και χρειάζεσαι μόνο έναν ποδοσφαιριστή. Γράψε το επώνυμο, το πλήρες όνομα ή το όνομα με το οποίο είναι γνωστός· οι τόνοι δεν έχουν σημασία και μικρά λάθη στην πληκτρολόγηση συγχωρούνται. Μια λάθος απάντηση κλειδώνει το πλαίσιο για ένα δευτερόλεπτο. Οι δανεικοί μετρούν: αν ήταν παίκτης της πρώτης ομάδας εκεί, η απάντηση είναι σωστή.",
      "Νέα ζευγάρια εμφανίζονται κάθε μέρα τα μεσάνυχτα, ώρα Αργεντινής. Χωρίς λογαριασμό παίζεις τις προηγούμενες ημέρες και βλέπεις ενδεικτικές απαντήσεις για κάθε ζευγάρι· οι συνδεδεμένοι παίκτες παίρνουν τα σημερινά δέκα ζευγάρια και μία προσπάθεια κατάταξης στον ημερήσιο πίνακα, όπου οι ισόβαθμοι χωρίζονται με βάση την ταχύτητα. Οι σημερινές απαντήσεις μένουν κρυφές ως το τέλος της ημέρας.",
      "Με φίλους είναι ακόμα καλύτερο. Άνοιξε ένα δωμάτιο, κοινοποίησε τον σύνδεσμο και έως έξι παίκτες συναγωνιστείτε στα ίδια ζευγάρια: σε 1v1 η πρώτη σωστή απάντηση παίρνει τον βαθμό, ενώ με τρεις ή περισσότερους η πρώτη παίρνει 3, η δεύτερη 2 και οι υπόλοιποι που βρίσκουν απάντηση 1. Ο οικοδεσπότης διαλέγει πρωτάθλημα: Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Süper Lig ή τους μεγαλύτερους συλλόγους μαζί.",
    ],
  },
  "football-tenable": {
    en: [
      "Football Tenable is the top 10 game: one hidden list a day, and your job is to name who is on it. The lists are football's own records: all-time Champions League scorers, Premier League appearances, the biggest transfer fees, World Cup top scorers, managers with the most trophies, the clubs and countries that won the most.",
      "Every right answer climbs into its ranked slot with its figure, so you learn the order as you play. A real footballer who is not on the list costs one of your three lives; a name already on the tower, a name that fits several people or a name we do not know costs nothing. Suggestions appear as you type, from every footballer we know, so they never give the list away.",
      "A new list arrives every day at midnight Argentina time. Without an account you can play the previous days; signed-in players get today's list and the daily leaderboard, ranked by how many of the ten they found and then by lives left. Today's missing answers stay hidden until the day is over.",
      "With friends it becomes a race for the slots. Open a room for 2 to 6 players and take turns on one shared tower: each slot is worth its number, so the tenth is worth ten points; a wrong answer or running out of time costs one of your two lives per list. Three lists, and the highest total wins.",
    ],
    ka: [
      "ფეხბურთის ტოპ 10 ერთი დამალული სიის თამაშია: ყოველდღე ახალი სია და შენი ამოცანაა დაასახელო, ვინ არის მასში. სიები ფეხბურთის რეკორდებია: ჩემპიონთა ლიგის ბომბარდირები, პრემიერ ლიგაში ყველაზე მეტი მატჩი, ყველაზე ძვირი ტრანსფერები, მსოფლიო ჩემპიონატის ბომბარდირები, ყველაზე ტიტულოვანი მწვრთნელები, კლუბები და ქვეყნები.",
      "ყოველი სწორი პასუხი თავის ადგილას ადის თავისი მაჩვენებლით, ასე რომ თამაშისას რიგსაც სწავლობ. ნამდვილი ფეხბურთელი, რომელიც სიაში არ არის, სამიდან ერთ სიცოცხლეს გაკარგვინებს; უკვე გახსნილი, რამდენიმე ადამიანზე მორგებული ან უცნობი სახელი არაფერი ჯდება. მინიშნებები ყველა ცნობილი ფეხბურთელიდან ჩნდება, ასე რომ სიას არ ამხელს.",
      "ახალი სია ყოველდღე შუაღამისას ჩნდება (არგენტინის დროით). ანგარიშის გარეშე წინა დღეებს თამაშობ; ანგარიშით — დღევანდელ სიას და დღის რეიტინგს, სადაც ჯერ ნაპოვნი ადგილები ითვლება, მერე დარჩენილი სიცოცხლეები. დღევანდელი ვერ ნაპოვნი პასუხები დღის დასრულებამდე დამალულია.",
      "მეგობრებთან ეს ადგილებისთვის შეჯიბრია. გახსენი ოთახი 2-დან 6 მოთამაშემდე და რიგრიგობით ითამაშეთ ერთ კოშკზე: ყოველი ადგილი იმდენი ქულა ღირს, რა ნომერიც აქვს; შეცდომა ან დროის ამოწურვა სიაზე ორიდან ერთ სიცოცხლეს გაკარგვინებს. სამი სია და იგებს ყველაზე მეტი ქულის მქონე.",
    ],
    es: [
      "Adivina el Top 10 de fútbol es el juego de la lista oculta: una por día, y tenés que nombrar a los que están. Las listas son los récords del fútbol: goleadores históricos de la Champions, más partidos en la Liga, los fichajes más caros, goleadores de los Mundiales, los técnicos con más títulos, los clubes y las selecciones más ganadoras.",
      "Cada acierto sube a su puesto con su número, así que aprendés el orden mientras jugás. Un futbolista real que no está en la lista te cuesta una de tus tres vidas; un nombre que ya está en la torre, uno que sirve para varias personas o uno que no conocemos no cuesta nada. Las sugerencias salen de todos los futbolistas que conocemos, así que nunca delatan la lista.",
      "Cada día llega una lista nueva a la medianoche de Argentina. Sin cuenta jugás los días anteriores; con tu cuenta, la lista de hoy y el ranking del día, ordenado por cuántos de los diez encontraste y después por las vidas que te quedaron. Las respuestas que faltan de hoy se muestran cuando termina el día.",
      "Con amigos es una carrera por los puestos. Abrí una sala de 2 a 6 jugadores y jueguen por turnos sobre una misma torre: cada puesto vale su número, así que el décimo vale diez puntos; un error o quedarse sin tiempo cuesta una de tus dos vidas por lista. Tres listas y gana el que más suma.",
    ],
    tr: [
      "Futbol Top 10, gizli liste oyunudur: her gün bir liste ve görevin listede kim olduğunu bulmak. Listeler futbolun rekorlarıdır: Şampiyonlar Ligi'nin tüm zamanların golcüleri, Süper Lig'de en çok maça çıkanlar, en pahalı transferler, Dünya Kupası golcüleri, en çok kupa kazanan teknik direktörler, en başarılı kulüpler ve milli takımlar.",
      "Her doğru cevap rakamıyla birlikte kendi sırasına çıkar; oynarken sıralamayı da öğrenirsin. Listede olmayan gerçek bir futbolcu üç canından birine mal olur; zaten kulede olan, birden fazla kişiye uyan ya da tanımadığımız bir isim hiçbir şey götürmez. Öneriler tanıdığımız tüm futbolculardan gelir, yani listeyi asla ele vermez.",
      "Her gün Arjantin saatiyle gece yarısı yeni bir liste gelir. Hesapsız önceki günleri oynarsın; hesapla bugünün listesini ve günün sıralamasını, önce bulduğun isim sayısına sonra kalan canlarına göre. Bugünün bulunamayan cevapları gün bitince gösterilir.",
      "Arkadaşlarla sıralar için bir yarışa dönüşür. 2-6 kişilik bir oda aç ve tek bir kulede sırayla oynayın: her sıra kendi numarası kadar puan, yani onuncu sıra on puan; yanlış cevap ya da süre bitmesi liste başına iki canından birini götürür. Üç liste ve en çok puanı toplayan kazanır.",
    ],
    ru: [
      "«Угадай футбольный топ-10» — игра со скрытым списком: каждый день один список, и твоя задача — назвать тех, кто в нём. Списки — это рекорды футбола: лучшие бомбардиры Лиги чемпионов за всю историю, рекордсмены АПЛ по числу матчей, самые дорогие трансферы, лучшие бомбардиры чемпионатов мира, самые титулованные тренеры, клубы и сборные с наибольшим числом трофеев.",
      "Каждый верный ответ встаёт на своё место в рейтинге вместе со своим показателем, так что порядок запоминается прямо во время игры. Настоящий футболист, которого нет в списке, стоит одной из трёх жизней; имя, которое уже в башне, подходит нескольким людям или нам незнакомо, ничего не стоит. Подсказки при вводе берутся из всех известных нам футболистов, поэтому список они не выдают.",
      "Новый список появляется каждый день в полночь по времени Аргентины. Без аккаунта можно играть в прошлые дни; вошедшие игроки получают сегодняшний список и ежедневный рейтинг — сначала по числу найденных из десяти, затем по оставшимся жизням. Ненайденные сегодняшние ответы скрыты до конца дня.",
      "С друзьями это гонка за места. Открой комнату на 2–6 игроков и ходите по очереди на одной общей башне: каждое место стоит столько очков, какой у него номер, так что десятое приносит десять очков; ошибка или истёкшее время отнимают одну из двух жизней на список. Три списка — побеждает тот, у кого больше всего очков.",
    ],
    pt: [
      "Acerte o top 10 do futebol é o jogo do top 10: uma lista escondida por dia, e seu objetivo é dizer quem está nela. As listas trazem recordes do futebol: artilheiros de todos os tempos da Champions League, jogos pela Premier League, maiores valores de transferência, artilheiros da Copa do Mundo, técnicos com mais títulos e os clubes e países com mais conquistas.",
      "Cada resposta certa sobe para sua posição no ranking e mostra o número, para você descobrir a ordem enquanto joga. Um jogador real que não está na lista custa uma das suas três vidas; um nome que já está na lista, que pode servir para várias pessoas ou que não conhecemos não custa nada. Enquanto você digita, aparecem sugestões de todos os jogadores que conhecemos, sem revelar a lista.",
      "Uma lista nova chega todos os dias à meia-noite, no horário da Argentina. Sem uma conta, você pode jogar os dias anteriores; jogadores conectados recebem a lista de hoje e aparecem no ranking diário, ordenados pelo número de nomes encontrados entre os dez e, depois, pelas vidas restantes. As respostas que faltam ficam escondidas até o fim do dia.",
      "Com amigos, vira uma corrida pelas posições. Abra uma sala para 2 a 6 jogadores e se revezem em uma torre compartilhada: cada posição vale o número correspondente, então a décima vale dez pontos; uma resposta errada ou o tempo esgotado custa uma das duas vidas por lista. São três listas, e vence quem fizer mais pontos.",
    ],
    de: [
      "Top 10 erraten ist das Top-10-Spiel: jeden Tag eine verborgene Liste, auf der du die gesuchten Namen finden musst. Die Listen drehen sich um Fußballrekorde: Torschützen der Champions League aller Zeiten, Einsätze in der Premier League, höchste Ablösesummen, WM-Torschützen, Trainer mit den meisten Titeln sowie die erfolgreichsten Vereine und Länder.",
      "Jede richtige Antwort erscheint mit ihrer Zahl auf dem passenden Rang. So lernst du die Reihenfolge beim Spielen kennen. Ein echter Spieler, der nicht auf der Liste steht, kostet eines deiner drei Leben. Ein Name, der schon auf der Liste steht, auf mehrere Spieler zutrifft oder uns unbekannt ist, kostet nichts. Beim Tippen erscheinen Vorschläge aus allen Spielern, die wir kennen; sie verraten die Liste also nicht.",
      "Jeden Tag um Mitternacht in Argentinien erscheint eine neue Liste. Ohne Konto kannst du die vergangenen Tage spielen; angemeldete Spieler bekommen die heutige Liste und die Tages-Rangliste. Gewertet wird danach, wie viele der zehn Namen du gefunden hast, dann nach den übrigen Leben. Fehlende Antworten des heutigen Tages bleiben verborgen, bis der Tag vorbei ist.",
      "Mit Freunden wird es ein Wettlauf um die Plätze. Öffne einen Raum für 2 bis 6 Spieler und spielt abwechselnd auf derselben Rangliste. Jeder Platz zählt so viele Punkte wie seine Nummer; für den zehnten Platz gibt es also zehn Punkte. Eine falsche Antwort oder abgelaufene Zeit kostet eines deiner zwei Leben pro Liste. Es gibt drei Listen, und die höchste Gesamtpunktzahl gewinnt.",
    ],
    it: [
      "Top 10 del calcio è un gioco sulle prime dieci posizioni: ogni giorno c’è una lista nascosta e tu devi indovinare chi ne fa parte. Le liste raccolgono record del calcio: i migliori marcatori di sempre in Champions League, le presenze in Premier League, i trasferimenti più costosi, i migliori marcatori dei Mondiali, gli allenatori con più trofei e i club e le nazionali più vincenti.",
      "Ogni risposta giusta occupa la posizione corretta in classifica e mostra il relativo dato, così scopri l’ordine mentre giochi. Se nomini un vero calciatore che non è nella lista, perdi una delle tre vite; un nome già sulla classifica, un nome che può indicare più persone o uno che non riconosciamo non costa nulla. Mentre scrivi, compaiono suggerimenti tra tutti i calciatori che conosciamo: non rivelano mai la lista.",
      "Ogni giorno a mezzanotte, ora dell’Argentina, arriva una nuova lista. Senza un account puoi giocare quelle dei giorni precedenti; se accedi, trovi la lista di oggi e la classifica giornaliera, ordinata in base a quanti dei dieci nomi hai trovato e poi alle vite rimaste. Le risposte mancanti di oggi restano nascoste fino alla fine della giornata.",
      "Con gli amici diventa una corsa per conquistare le posizioni. Apri una stanza per 2-6 giocatori e giocate a turno sulla stessa classifica: ogni posizione vale quanto il suo numero, quindi la decima vale dieci punti; una risposta errata o il tempo scaduto ti costa una delle due vite per lista. Si giocano tre liste e vince chi totalizza più punti.",
    ],
    fr: [
      "Dans Devine le top 10, découvre chaque jour une liste cachée et trouve qui y figure. Les listes reposent sur les records du foot : meilleurs buteurs de tous les temps en Ligue des champions, apparitions en Premier League, plus gros transferts, meilleurs buteurs de la Coupe du monde, entraîneurs les plus titrés, clubs et sélections qui ont remporté le plus de titres.",
      "Chaque bonne réponse prend sa place dans le classement, avec le chiffre associé : tu découvres l’ordre en jouant. Un vrai joueur qui ne figure pas dans la liste te coûte l’une de tes 3 vies ; un nom déjà dans le classement, un nom qui peut correspondre à plusieurs joueurs ou un nom inconnu ne coûte rien. Des suggestions apparaissent pendant la saisie parmi tous les joueurs connus du jeu ; elles ne révèlent donc jamais la liste.",
      "Une nouvelle liste arrive chaque jour à minuit, heure d’Argentine. Sans inscription, tu peux jouer aux jours précédents ; les joueurs connectés ont accès à la liste du jour et au classement quotidien, établi selon le nombre de joueurs trouvés parmi les 10, puis le nombre de vies restantes. Les réponses manquantes du jour restent cachées jusqu’à la fin de la journée.",
      "Entre amis, c’est une course aux places : ouvre un salon pour 2 à 6 joueurs et jouez à tour de rôle sur un classement partagé. Chaque place vaut le nombre indiqué : la dixième rapporte 10 points ; une mauvaise réponse ou la fin du chrono coûte l’une de tes 2 vies pour la liste. 3 listes, et le meilleur total l’emporte.",
    ],
    el: [
      "Το Βρες το Top 10 είναι παιχνίδι δεκάδας: κάθε μέρα υπάρχει μία κρυφή λίστα και πρέπει να ονομάσεις όσους περιλαμβάνει. Οι λίστες βασίζονται σε ποδοσφαιρικά ρεκόρ: πρώτοι σκόρερ όλων των εποχών στο Champions League, συμμετοχές στην Premier League, μεγαλύτερα ποσά μεταγραφών, πρώτοι σκόρερ Μουντιάλ, προπονητές με τα περισσότερα τρόπαια και σύλλογοι ή χώρες με τις περισσότερες νίκες.",
      "Κάθε σωστή απάντηση ανεβαίνει στη θέση της στη λίστα μαζί με τον αριθμό της, ώστε να μαθαίνεις τη σειρά παίζοντας. Ένας πραγματικός ποδοσφαιριστής που δεν βρίσκεται στη λίστα κοστίζει μία από τις τρεις ζωές σου· όνομα που υπάρχει ήδη στον πύργο, όνομα που ταιριάζει σε περισσότερους από έναν ή όνομα που δεν γνωρίζουμε δεν κοστίζει τίποτα. Καθώς γράφεις, εμφανίζονται προτάσεις από όλους τους ποδοσφαιριστές που γνωρίζουμε, χωρίς να αποκαλύπτουν τη λίστα.",
      "Κάθε μέρα τα μεσάνυχτα, ώρα Αργεντινής, εμφανίζεται νέα λίστα. Χωρίς λογαριασμό μπορείς να παίξεις τις προηγούμενες ημέρες· οι συνδεδεμένοι παίκτες παίρνουν τη σημερινή λίστα και τον ημερήσιο πίνακα κατάταξης, όπου προηγείται όποιος βρήκε περισσότερα από τα δέκα ονόματα και μετά όποιος έχει περισσότερες ζωές. Οι σημερινές απαντήσεις που λείπουν μένουν κρυφές ως το τέλος της ημέρας.",
      "Με φίλους γίνεται αγώνας για τις θέσεις. Άνοιξε δωμάτιο για 2 έως 6 παίκτες και παίξτε με έναν κοινό πύργο: κάθε θέση αξίζει όσους βαθμούς δείχνει, οπότε η δέκατη αξίζει δέκα· μια λάθος απάντηση ή η λήξη του χρόνου αφαιρεί μία από τις δύο ζωές σου ανά λίστα. Τρεις λίστες, και κερδίζει το μεγαλύτερο σύνολο βαθμών.",
    ],
  },
  "football-name-chain": {
    en: [
      "Football Name Chain is the word chain game played with footballers. Each name has to start with the last letter of the one before, so one answer sets up the next: a chain that ends in a hard letter is a trap you set for yourself.",
      "First name or surname both count, so Anthony Martial answers A and M, and the next letter is the last letter of the name he is known by. Accents are ignored: Özil starts with O. You have 10 seconds per name, a wrong answer costs only the time it took, and no footballer can be used twice in a day's run.",
      "Every day has three chains, each from a different well-known footballer. Your score is every name across the three, and the clock shortens by a second every five names, down to six seconds. New chains arrive at midnight Argentina time; without an account you play the previous days, and signed-in players get today's chains and the daily leaderboard.",
      "With friends it becomes a knockout. Open a room for 2 to 6 players and take turns on one shared chain: run out of time and you are out of the round, the last one standing takes the point, and the first to 3 points wins.",
    ],
    ka: [
      "„ფეხბურთელობანა“ სიტყვების ჯაჭვის თამაშია ფეხბურთელებით. ყოველი სახელი წინა სახელის ბოლო ასოთი უნდა იწყებოდეს, ასე რომ ერთი პასუხი შემდეგს ამზადებს.",
      "ითვლება სახელიც და გვარიც, ხოლო შემდეგი ასო იმ სახელის ბოლო ასოა, რომლითაც ფეხბურთელია ცნობილი. სახელები ლათინური ასოებით იწერება. თითო სახელზე 10 წამი გაქვს, არასწორი პასუხი მხოლოდ დროს გაკარგვინებს და ერთი ფეხბურთელი ორჯერ არ ითვლება.",
      "ყოველდღე სამი ჯაჭვია, თითოეული სხვა ცნობილი ფეხბურთელიდან. შენი ქულა სამივე ჯაჭვის ყველა სახელია, ხოლო დრო ყოველ ხუთ სახელზე ერთი წამით მოკლდება, ექვს წამამდე. ახალი ჯაჭვები შუაღამისას ჩნდება (არგენტინის დროით); ანგარიშის გარეშე წინა დღეებს თამაშობ, ანგარიშით — დღევანდელს და დღის რეიტინგს.",
      "მეგობრებთან ეს გამოვარდნის თამაშია. გახსენი ოთახი 2-დან 6 მოთამაშემდე და რიგრიგობით ითამაშეთ ერთ ჯაჭვზე: ვისაც დრო ამოეწურება, რაუნდიდან ვარდება, ბოლოს დარჩენილი იღებს ქულას, ხოლო პირველი, ვინც 3 ქულას დააგროვებს, იგებს.",
    ],
    es: [
      "Cadena de futbolistas es el juego de las palabras encadenadas, pero con futbolistas. Cada nombre tiene que empezar con la última letra del anterior, así que una respuesta prepara la siguiente: una cadena que termina en una letra difícil es una trampa que te ponés vos mismo.",
      "Vale el nombre o el apellido, así que Anthony Martial sirve para la A y para la M, y la letra siguiente es la última del nombre por el que se lo conoce. Los acentos no cuentan. Tenés 10 segundos por nombre, una respuesta incorrecta solo te cuesta el tiempo que tardaste y ningún futbolista vale dos veces en el día.",
      "Cada día hay tres cadenas, cada una desde un futbolista conocido distinto. Tu puntaje es la suma de todos los nombres de las tres, y el reloj se acorta un segundo cada cinco nombres, hasta seis segundos. Las cadenas nuevas llegan a la medianoche de Argentina; sin cuenta jugás los días anteriores, y con tu cuenta las cadenas de hoy y el ranking del día.",
      "Con amigos es por eliminación. Abrí una sala de 2 a 6 jugadores y jueguen por turnos sobre una misma cadena: al que se le acaba el tiempo queda fuera de la ronda, el último en pie se lleva el punto y gana el primero en llegar a 3.",
    ],
    tr: [
      "Son Harfle Futbolcu, kelime zinciri oyununun futbolcularla oynanan hâli. Her isim bir öncekinin son harfiyle başlamak zorunda; yani verdiğin her cevap bir sonrakini hazırlar. Zor bir harfle biten isim, kendine kurduğun tuzaktır.",
      "İsim de soyisim de sayılır: Anthony Martial hem A hem M için geçerlidir; sıradaki harf ise futbolcunun bilinen adının son harfidir. Harfler aksansız sayılır: Özil O ile başlar. Her isim için 10 saniyen var, yanlış cevap sadece zaman kaybettirir ve aynı futbolcu bir günde iki kez söylenemez.",
      "Her gün üç zincir var; her biri farklı, tanınmış bir futbolcuyla başlar. Puanın üç zincirdeki bütün isimlerin toplamıdır ve süre her beş isimde bir saniye kısalır, altı saniyeye kadar. Yeni zincirler Arjantin saatiyle gece yarısı gelir; hesapsız önceki günleri oynarsın, hesapla bugünün zincirlerini ve günün sıralamasını.",
      "Arkadaşlarla eleme oyununa dönüşür. 2-6 kişilik bir oda aç ve tek bir zincirde sırayla oynayın: süresi biten o turdan elenir, ayakta kalan son oyuncu puanı alır ve 3 puana ilk ulaşan kazanır.",
    ],
    ru: [
      "Футбольная цепочка имён — словесная игра в цепочку с футболистами. Каждое имя должно начинаться на последнюю букву предыдущего, так что каждый ответ задаёт начало следующего. Закончить цепочку на сложную букву — ловушка, которую ты устроил себе сам.",
      "Подойдут и имя, и фамилия: например, Энтони Марсьяль подходит на «Э» и «М», а следующая буква — последняя буква имени, под которым его знают. Буквы й, ь, ъ и ы в конце пропускаются, как в игре в города: после «Пуйоль» нужна «Л». На каждое имя даётся 10 секунд, неверный ответ отнимает только потраченное время, а одного футболиста нельзя назвать дважды за день.",
      "Каждый день доступны три цепочки, каждая начинается с другого известного футболиста. Твой счёт — общее число названных футболистов во всех трёх цепочках. Каждые пять ответов таймер сокращается на секунду, до шести секунд. Новые цепочки появляются в полночь по аргентинскому времени; без аккаунта можно играть за прошлые дни, а после входа доступны сегодняшние цепочки и ежедневный рейтинг.",
      "С друзьями игра превращается в выбывание. Создай комнату на 2–6 игроков и ходите по очереди, продолжая одну общую цепочку: не успел ответить — выбыл из раунда, последний оставшийся получает очко, а победит тот, кто первым наберёт 3 очка.",
    ],
    pt: [
      "Jogo da última letra é um jogo de palavras com jogadores de futebol. Cada nome precisa começar com a última letra do anterior, então uma resposta prepara a próxima: terminar com uma letra difícil é uma armadilha que você cria para si mesmo.",
      "Vale usar o primeiro nome ou o sobrenome, então Anthony Martial serve para A e M; a letra seguinte é a última do nome pelo qual ele é conhecido. Acentos são ignorados: Özil começa com O. Você tem 10 segundos por nome, uma resposta errada custa apenas o tempo que levou, e nenhum jogador pode ser usado duas vezes na sequência do dia.",
      "Todo dia há três sequências, cada uma começando com um jogador conhecido diferente. Sua pontuação é o total de nomes nas três, e o cronômetro perde um segundo a cada cinco nomes, até chegar a seis segundos. Novas sequências chegam à meia-noite, no horário da Argentina; sem uma conta, você joga os dias anteriores, e jogadores conectados recebem as sequências de hoje e aparecem no ranking diário.",
      "Com amigos, vira uma disputa eliminatória. Abra uma sala para 2 a 6 jogadores e se revezem em uma sequência compartilhada: quem ficar sem tempo sai da rodada, a última pessoa restante ganha o ponto e vence o duelo quem chegar primeiro a 3 pontos.",
    ],
    de: [
      "Fußballer-Wortkette ist ein Wortkettenspiel mit Fußballspielern. Jeder Name muss mit dem letzten Buchstaben des vorherigen Namens beginnen. So bereitest du mit jeder Antwort die nächste vor: Eine Kette, die mit einem schwierigen Buchstaben endet, wird zur eigenen Falle.",
      "Vorname oder Nachname zählen beide. Anthony Martial gilt also für A und M; der nächste Buchstabe ist der letzte Buchstabe des Namens, unter dem er bekannt ist. Akzente werden ignoriert: Özil beginnt mit O. Du hast 10 Sekunden pro Name. Eine falsche Antwort kostet nur die Zeit, die du dafür gebraucht hast. Kein Spieler darf innerhalb eines Tageslaufs zweimal vorkommen.",
      "Jeden Tag gibt es drei Ketten, die jeweils mit einem anderen bekannten Spieler beginnen. Deine Punktzahl entspricht der Zahl der Namen in allen drei Ketten. Alle fünf Namen wird die Zeit um eine Sekunde kürzer, bis auf sechs Sekunden. Um Mitternacht in Argentinien kommen neue Ketten dazu. Ohne Konto spielst du die vergangenen Tage; angemeldete Spieler bekommen die heutigen Ketten und die Tages-Rangliste.",
      "Mit Freunden wird daraus ein K.-o.-Spiel. Öffne einen Raum für 2 bis 6 Spieler und spielt abwechselnd an derselben Kette. Läuft deine Zeit ab, scheidest du aus der Runde aus. Wer zuletzt übrig bleibt, erhält den Punkt. Wer zuerst 3 Punkte erreicht, gewinnt.",
    ],
    it: [
      "Catena di calciatori è un gioco di parole con i nomi dei calciatori. Ogni nome deve iniziare con l’ultima lettera di quello precedente, quindi ogni risposta prepara la successiva: se la catena termina con una lettera difficile, sei tu ad esserti messo nei guai.",
      "Puoi usare sia il nome sia il cognome: Anthony Martial vale A e M, e la lettera successiva è l’ultima del nome con cui è conosciuto. Gli accenti non contano: Özil inizia con O. Hai 10 secondi per ogni nome; una risposta sbagliata ti costa solo il tempo impiegato e non puoi usare due volte lo stesso calciatore nella manche giornaliera.",
      "Ogni giorno ci sono tre catene, ciascuna parte da un calciatore famoso diverso. Il tuo punteggio è il totale dei nomi trovati nelle tre catene e il timer si accorcia di un secondo ogni cinque nomi, fino a sei secondi. Le nuove catene arrivano a mezzanotte, ora dell’Argentina. Senza un account puoi giocare le giornate precedenti; se accedi, trovi le catene di oggi e la classifica giornaliera.",
      "Con gli amici diventa un’eliminazione diretta. Apri una stanza per 2-6 giocatori e giocate a turno sulla stessa catena: se finisce il tempo, esci dalla manche; chi resta per ultimo prende il punto e vince chi arriva per primo a 3 punti.",
    ],
    fr: [
      "La dernière lettre est un jeu d’enchaînement de noms de joueurs de foot. Le principe : trouver un joueur de foot commençant par la lettre… donnée par la réponse précédente. Chaque réponse prépare la suivante, et finir sur une lettre difficile peut te piéger.",
      "Le prénom ou le nom de famille compte : Anthony Martial peut donc répondre aux lettres A et M, puis la lettre suivante est la dernière lettre du nom sous lequel le joueur est connu. Les accents sont ignorés : Özil commence par O. Tu as 10 secondes par nom ; une mauvaise réponse ne coûte que le temps écoulé et aucun joueur ne peut être utilisé deux fois dans la même partie du jour.",
      "Chaque jour propose 3 suites, chacune commencée par un joueur de foot connu. Ton score correspond au nombre total de noms trouvés dans les 3 suites ; le chrono raccourcit d’une seconde tous les 5 noms, jusqu’à 6 secondes. De nouvelles suites arrivent à minuit, heure d’Argentine ; sans inscription, tu peux jouer aux jours précédents, et les joueurs connectés ont accès aux suites du jour et au classement quotidien.",
      "Entre amis, joue en élimination : ouvre un salon pour 2 à 6 joueurs et jouez à tour de rôle sur une même suite. Le temps est écoulé ? Tu quittes la manche ; le dernier encore en jeu marque le point, et le premier à 3 points gagne le duel.",
    ],
    el: [
      "Η Αλυσίδα ποδοσφαιριστών είναι παιχνίδι λέξεων με ποδοσφαιριστές. Κάθε όνομα αρχίζει από το τελευταίο γράμμα του προηγούμενου, οπότε κάθε απάντηση προετοιμάζει την επόμενη: αν η αλυσίδα τελειώσει σε δύσκολο γράμμα, έχεις παγιδέψει τον εαυτό σου.",
      "Μετρά τόσο το μικρό όνομα όσο και το επώνυμο, οπότε ο Anthony Martial αντιστοιχεί στα A και M· το επόμενο γράμμα είναι το τελευταίο του ονόματος με το οποίο είναι γνωστός. Οι τόνοι αγνοούνται: το Özil αρχίζει από O. Έχεις 10 δευτερόλεπτα για κάθε όνομα, μια λάθος απάντηση κοστίζει μόνο τον χρόνο που χρειάστηκε και δεν μπορείς να χρησιμοποιήσεις τον ίδιο ποδοσφαιριστή δύο φορές στην ημερήσια προσπάθεια.",
      "Κάθε μέρα έχει τρεις αλυσίδες, καθεμία από διαφορετικό γνωστό ποδοσφαιριστή. Η βαθμολογία σου είναι όλα τα ονόματα και στις τρεις, ενώ το χρονόμετρο μειώνεται κατά ένα δευτερόλεπτο κάθε πέντε ονόματα, μέχρι τα έξι δευτερόλεπτα. Νέες αλυσίδες εμφανίζονται τα μεσάνυχτα, ώρα Αργεντινής· χωρίς λογαριασμό παίζεις τις προηγούμενες ημέρες, ενώ οι συνδεδεμένοι παίκτες παίρνουν τις σημερινές αλυσίδες και τον ημερήσιο πίνακα κατάταξης.",
      "Με φίλους γίνεται νοκ άουτ. Άνοιξε δωμάτιο για 2 έως 6 παίκτες και παίξτε με μία κοινή αλυσίδα: αν τελειώσει ο χρόνος σου, βγαίνεις από τον γύρο· ο τελευταίος που μένει παίρνει τον βαθμό και κερδίζει όποιος φτάσει πρώτος στους 3 βαθμούς.",
    ],
  },
  "football-horserace": {
    en: [
      "Football Horserace is the stat race from the football shorts, made into a game you can play every day. Each player owns a nation and every pick is a question about the real records: does your nation lead this stat or not? The nation that leads it moves, so a wrong pick pushes a rival forward.",
      "The stats come from open records of every international match: World Cup, Euros, Copa América, Africa Cup of Nations, Asian Cup, Gold Cup, World Cup and Euro qualifiers and the Nations League, from the first internationals to today. There are 69 kinds of stat in 10 tournaments, from goals and wins to penalties conceded, own goals and the oldest player, and each one can be looked at all-time or in a recent era. After every pick you see each nation's number and the match behind it.",
      "A new race arrives every day at midnight Argentina time, with nations dealt so the race is even. Without an account you play the previous days; signed-in players get today's race and the daily leaderboard, where a win in fewer picks ranks higher.",
      "With friends it is a real race. Open a room for 2 to 4 players and pick the tournament, or let it be random. You take turns choosing your nations, then every round everyone picks a stat at the same time, in secret. The picks are shown fastest first and each one moves its leader: the first flag across the line wins.",
    ],
    ka: [
      "ფეხბურთის დოღი საფეხბურთო ვიდეოებიდან ცნობილი სტატისტიკის რბოლაა, რომელიც ყოველდღიურ თამაშად იქცა. თითოეულ მოთამაშეს ნაკრები აქვს და ყოველი არჩევანი ნამდვილ მონაცემებზე დასმული კითხვაა: ლიდერობს თუ არა შენი ნაკრები ამ სტატისტიკაში? წინ ლიდერი მიდის, ამიტომ არასწორი არჩევანი მეტოქეს წინ წასწევს.",
      "სტატისტიკა ყველა საერთაშორისო მატჩის ღია მონაცემებიდანაა: მსოფლიო ჩემპიონატი, ევროპის ჩემპიონატი, კოპა ამერიკა, აფრიკის ერთა თასი, აზიის თასი, ოქროს თასი, შესარჩევი ეტაპები და ერთა ლიგა. 10 ტურნირში 69 სახის სტატისტიკაა, გოლებიდან და მოგებებიდან გაშვებულ პენალტებამდე, ავტოგოლებამდე და ყველაზე ასაკოვან მოთამაშემდე. ყოველი არჩევანის შემდეგ ხედავ თითოეული ნაკრების რიცხვს და მის უკან მდგარ მატჩს.",
      "ახალი დოღი ყოველდღე შუაღამისას ჩნდება (არგენტინის დროით), ნაკრებები კი ისეა შერჩეული, რომ დოღი თანაბარი იყოს. ანგარიშის გარეშე წინა დღეებს თამაშობ; ანგარიშით — დღევანდელს და დღის რეიტინგს, სადაც ნაკლები არჩევანით მოგება მაღლა დგას.",
      "მეგობრებთან ეს ნამდვილი რბოლაა. გახსენი ოთახი 2-დან 4 მოთამაშემდე და აირჩიე ტურნირი ან დატოვე შემთხვევითი. ნაკრებებს რიგრიგობით ირჩევთ, შემდეგ ყოველ რაუნდში ყველა ერთდროულად და ფარულად ირჩევს სტატისტიკას. არჩევანები სისწრაფის მიხედვით იხსნება და თითოეული თავის ლიდერს წინ წასწევს: ფინიშზე პირველი დროშა იგებს.",
    ],
    es: [
      "La carrera de caballos futbolera es la carrera de estadísticas de los videos de fútbol, convertida en un juego para todos los días. Cada jugador tiene una selección y cada elección es una pregunta sobre los datos reales: ¿tu selección lidera esta estadística o no? Avanza la que la lidera, así que una mala elección empuja a un rival.",
      "Las estadísticas salen de los registros abiertos de todos los partidos internacionales: Mundial, Eurocopa, Copa América, Copa Africana, Copa Asiática, Copa Oro, Eliminatorias, clasificación a la Eurocopa y la Liga de Naciones, desde los primeros partidos hasta hoy. Hay 69 tipos de estadística en 10 torneos, desde goles y victorias hasta penales en contra, goles en contra y el jugador más veterano, y cada una se puede mirar en toda la historia o en una época reciente. Después de cada elección ves el número de cada selección y el partido que está detrás.",
      "Cada día a la medianoche de Argentina llega una carrera nueva, con selecciones repartidas para que sea pareja. Sin cuenta jugás los días anteriores; con tu cuenta jugás la de hoy y entrás al ranking del día, donde ganar con menos elecciones te deja más arriba.",
      "Con amigos es una carrera de verdad. Abrí una sala de 2 a 4 jugadores y elegí el torneo, o dejalo al azar. Se turnan para elegir sus selecciones y después, en cada ronda, todos eligen una estadística al mismo tiempo y en secreto. Las elecciones se muestran de la más rápida a la más lenta y cada una hace avanzar a su líder: gana la primera bandera que cruza la meta.",
    ],
    tr: [
      "Futbol At Yarışı, futbol videolarındaki istatistik yarışının her gün oynanabilen oyun hâli. Her oyuncunun bir milli takımı var ve her seçim gerçek verilerle ilgili bir soru: Takımın bu istatistikte önde mi, değil mi? Önde olan takım ilerler; yani yanlış seçim bir rakibi öne iter.",
      "İstatistikler tüm milli maçların açık kayıtlarından gelir: Dünya Kupası, Avrupa Şampiyonası, Copa America, Afrika Uluslar Kupası, Asya Kupası, Altın Kupa, Dünya Kupası ve Avrupa Şampiyonası elemeleri ve Uluslar Ligi; ilk milli maçlardan bugüne. 10 turnuvada 69 çeşit istatistik var: gollerden ve galibiyetlerden verilen penaltılara, kendi kalesine atılan gollere ve en yaşlı oyuncuya kadar. Her seçimden sonra her takımın sayısını ve arkasındaki maçı görürsün.",
      "Her gün Arjantin saatiyle gece yarısı yeni bir yarış gelir; takımlar yarış dengeli olsun diye dağıtılır. Hesapsız önceki günleri oynarsın; hesapla bugünün yarışını oynar ve günün sıralamasına girersin. Daha az seçimle kazanan üstte yer alır.",
      "Arkadaşlarla gerçek bir yarışa dönüşür. 2-4 kişilik bir oda aç ve turnuvayı seç ya da rastgele bırak. Takımlarınızı sırayla seçersiniz; sonra her turda herkes aynı anda ve gizlice bir istatistik seçer. Seçimler en hızlıdan başlayarak açılır ve her biri kendi liderini ilerletir: çizgiyi ilk geçen bayrak kazanır.",
    ],
    ru: [
      "Футбольные скачки — это гонка статистики из футбольных роликов, превращённая в игру на каждый день. У каждого игрока своя сборная, и каждый выбор — вопрос о реальных цифрах: лидирует твоя сборная по этой статистике или нет? Вперёд идёт лидер, так что неверный выбор подталкивает соперника.",
      "Статистика взята из открытых данных обо всех матчах сборных: чемпионат мира, Евро, Кубок Америки, Кубок африканских наций, Кубок Азии, Золотой кубок, отборочные турниры ЧМ и Евро и Лига наций, от первых международных матчей до сегодняшнего дня. В 10 турнирах 69 видов статистики, от голов и побед до назначенных в свои ворота пенальти, автоголов и самого возрастного игрока, и каждую можно смотреть за всю историю или за недавнюю эпоху. После каждого выбора ты видишь число каждой сборной и матч, который за ним стоит.",
      "Новая гонка появляется каждый день в полночь по аргентинскому времени, а сборные подбираются так, чтобы гонка была равной. Без аккаунта можно играть за прошлые дни; после входа доступны сегодняшняя гонка и ежедневный рейтинг, где победа за меньшее число ходов ставит выше.",
      "С друзьями это настоящая гонка. Создай комнату на 2–4 игроков и выбери турнир или оставь случайный. Вы по очереди выбираете сборные, а затем в каждом раунде все одновременно и втайне выбирают статистику. Выборы открываются от самого быстрого, и каждый двигает вперёд своего лидера: побеждает первый флаг на финише.",
    ],
    pt: [
      "Corrida das Seleções transforma em jogo diário a corrida de estatísticas dos vídeos curtos de futebol. Cada jogador representa uma seleção, e cada escolha pergunta sobre recordes reais: sua seleção lidera esta estatística ou não? A seleção que lidera avança, então uma escolha errada empurra uma rival para a frente.",
      "As estatísticas vêm de registros abertos de partidas internacionais: Copa do Mundo, Euro, Copa América, Copa Africana de Nações, Copa da Ásia, Copa Ouro, eliminatórias da Copa do Mundo e da Euro e Liga das Nações, desde os primeiros jogos entre seleções até hoje. Há 69 tipos de estatística em 10 torneios, de gols e vitórias a pênaltis sofridos, gols contra e jogador mais velho; cada uma pode ser consultada em todos os tempos ou em uma época recente. Depois de cada escolha, você vê o número de cada seleção e a partida correspondente.",
      "Uma corrida nova chega todos os dias à meia-noite, no horário da Argentina, com as seleções distribuídas para deixar a disputa equilibrada. Sem uma conta, você joga os dias anteriores; jogadores conectados recebem a corrida de hoje e aparecem no ranking diário, onde uma vitória com menos escolhas fica à frente.",
      "Com amigos, é uma corrida de verdade. Abra uma sala para 2 a 4 jogadores e escolha o torneio ou deixe que ele seja sorteado. Vocês escolhem suas seleções em turnos e, depois, todo mundo escolhe uma estatística em segredo ao mesmo tempo a cada rodada. As escolhas aparecem primeiro para quem respondeu mais rápido, e cada uma movimenta a seleção líder: a primeira a cruzar a linha vence.",
    ],
    de: [
      "Nationen-Rennen ist das Statistikrennen aus den Fußball-Shorts, jetzt als tägliches Spiel. Jeder Spieler übernimmt eine Nation, und jede Auswahl bezieht sich auf echte Rekorde: Führt deine Nation diese Statistik an oder nicht? Die Nation mit dem Spitzenwert rückt vor; bei einer falschen Auswahl kommt ein Konkurrent voran.",
      "Die Statistiken stammen aus offenen Aufzeichnungen zu allen Länderspielen: WM, EM, Copa América, Afrika-Cup, Asien-Cup, Gold Cup, WM- und EM-Qualifikation sowie Nations League, von den ersten Länderspielen bis heute. Es gibt 69 Statistikarten in 10 Wettbewerben, von Toren und Siegen bis zu verursachten Elfmetern, Eigentoren und dem ältesten Spieler. Jede Statistik lässt sich für alle Zeiten oder einen jüngeren Zeitraum ansehen. Nach jeder Auswahl siehst du die Zahl jeder Nation und das dazugehörige Match.",
      "Jeden Tag um Mitternacht in Argentinien beginnt ein neues Rennen. Die Nationen werden so verteilt, dass es ausgeglichen ist. Ohne Konto spielst du die vergangenen Tage; angemeldete Spieler bekommen das heutige Rennen und die Tages-Rangliste. Ein Sieg mit weniger Auswahlen steht weiter oben.",
      "Mit Freunden wird es zum echten Rennen. Öffne einen Raum für 2 bis 4 Spieler und wähle den Wettbewerb oder lass ihn zufällig bestimmen. Ihr wählt abwechselnd eure Nationen. In jeder Runde wählt dann jeder gleichzeitig und geheim eine Statistik aus. Die Antworten werden der Reihe nach gezeigt, und jede bringt die führende Nation voran. Die erste Flagge im Ziel gewinnt.",
    ],
    it: [
      "Corsa tra nazionali è la sfida sui dati statistici dei video brevi sul calcio, trasformata in un gioco giornaliero. Ogni giocatore controlla una nazionale e ogni scelta riguarda i record reali: la tua nazionale è in testa in questa statistica oppure no? Si muove la nazionale in testa, quindi una scelta sbagliata fa avanzare un’avversaria.",
      "Le statistiche provengono dagli archivi pubblici di tutte le partite internazionali: Mondiali, Europei, Copa América, Coppa d’Africa, Coppa d’Asia, Gold Cup, qualificazioni ai Mondiali e agli Europei e Nations League, dai primi incontri internazionali a oggi. Ci sono 69 tipi di statistiche in 10 tornei: dai gol e dalle vittorie ai rigori concessi, agli autogol e al calciatore più anziano. Puoi consultare ciascuna statistica di sempre o limitarti a un periodo recente. Dopo ogni scelta vedi il dato di ogni nazionale e la partita a cui si riferisce.",
      "Ogni giorno a mezzanotte, ora dell’Argentina, parte una nuova corsa con le nazionali distribuite in modo da rendere la sfida equilibrata. Senza un account puoi giocare le giornate precedenti; se accedi, trovi la corsa di oggi e la classifica giornaliera, in cui una vittoria ottenuta con meno scelte vale una posizione più alta.",
      "Con gli amici è una vera corsa. Apri una stanza per 2-4 giocatori e scegli il torneo, oppure lascia che venga estratto a caso. A turno scegliete le vostre nazionali, poi a ogni turno tutti selezionano contemporaneamente e in segreto una statistica. Le scelte vengono mostrate in ordine di velocità e ciascuna fa avanzare la nazionale in testa: vince la prima bandiera che taglia il traguardo.",
    ],
    fr: [
      "Course des nations reprend la course de statistiques des vidéos de foot dans un jeu quotidien. Chaque joueur représente une nation et chaque choix porte sur les vrais records : ta nation est-elle en tête de cette statistique ? La nation en tête avance ; une mauvaise réponse fait donc avancer un rival.",
      "Les statistiques viennent des archives ouvertes de chaque match international : Coupe du monde, Euro, Copa América, Coupe d’Afrique des nations, Coupe d’Asie, Gold Cup, qualifications pour la Coupe du monde et l’Euro, et Ligue des nations, des premiers matchs internationaux à aujourd’hui. 69 types de stats dans 10 compétitions, des buts et victoires aux penalties concédés, buts contre son camp et joueur le plus âgé ; chacune peut être consultée sur toute la période ou sur une période récente. Après chaque choix, tu vois les chiffres de chaque nation et le match correspondant.",
      "Une nouvelle course arrive chaque jour à minuit, heure d’Argentine ; les nations sont attribuées pour équilibrer la course. Sans inscription, tu peux jouer aux jours précédents ; les joueurs connectés ont accès à la course du jour et au classement quotidien, où une victoire obtenue en moins de choix est mieux classée.",
      "Entre amis, affronte de vrais joueurs. Ouvre un salon pour 2 à 4 personnes et choisis la compétition, ou laisse le choix au hasard. Vous choisissez vos nations à tour de rôle, puis à chaque manche, tout le monde choisit une statistique en même temps et en secret. Les choix sont révélés du plus rapide au plus lent et chacun fait avancer sa nation : le premier drapeau à franchir la ligne gagne.",
    ],
    el: [
      "Η Κούρσα εθνικών είναι παιχνίδι στατιστικών ποδοσφαίρου για να παίζεται κάθε μέρα. Κάθε παίκτης έχει μια εθνική ομάδα και κάθε επιλογή αφορά πραγματικά στοιχεία: προηγείται ή όχι η δική σου εθνική σε αυτό το στατιστικό; Προχωρά η εθνική που προηγείται, οπότε μια λάθος επιλογή σπρώχνει αντίπαλο μπροστά.",
      "Τα στατιστικά προέρχονται από ανοιχτά αρχεία όλων των διεθνών αγώνων: Μουντιάλ, Euro, Copa América, Africa Cup of Nations, Asian Cup, Gold Cup, προκριματικά Μουντιάλ και Euro και Nations League, από τους πρώτους διεθνείς αγώνες ως σήμερα. Υπάρχουν 69 είδη στατιστικών σε 10 διοργανώσεις, από γκολ και νίκες ως πέναλτι που καταλογίστηκαν, αυτογκόλ και τον μεγαλύτερο σε ηλικία παίκτη· καθένα εξετάζεται συνολικά ή σε πρόσφατη περίοδο. Μετά από κάθε επιλογή βλέπεις τον αριθμό κάθε εθνικής και τον αγώνα που τον τεκμηριώνει.",
      "Κάθε μέρα τα μεσάνυχτα, ώρα Αργεντινής, εμφανίζεται νέα κούρσα και οι εθνικές μοιράζονται ώστε ο αγώνας να είναι ισορροπημένος. Χωρίς λογαριασμό παίζεις τις προηγούμενες ημέρες· οι συνδεδεμένοι παίκτες παίρνουν τη σημερινή κούρσα και τον ημερήσιο πίνακα κατάταξης, όπου ψηλότερα βρίσκεται όποιος κερδίζει με λιγότερες επιλογές.",
      "Με φίλους γίνεται πραγματικός αγώνας. Άνοιξε δωμάτιο για 2 έως 4 παίκτες και διάλεξε διοργάνωση ή άφησέ την να επιλεγεί τυχαία. Παίζετε με τη σειρά διαλέγοντας εθνικές και μετά, σε κάθε γύρο, επιλέγετε όλοι ταυτόχρονα και κρυφά ένα στατιστικό. Οι επιλογές εμφανίζονται με τη σειρά ταχύτητας και καθεμία κινεί την εθνική που προηγείται: κερδίζει η πρώτη σημαία που περνά τη γραμμή τερματισμού.",
    ],
  },
  "football-codenames": {
    en: [
      "Football Codenames is the classic word-and-team party game, played with football picture cards. One player, the Scout, knows which cards belong to which team and gives a single football clue with a number. The others guess which cards the clue points to, and every wrong flip helps the rival or ends the turn.",
      "The 20 cards are football pictures: caricatures of legends, famous stadiums and football memes. A clue can be anything from football: a player, a club, a manager, a stadium, a national team or a famous moment, like “Mourinho · 2” or “Hand of God · 1”. One card on every board is the Own Goal, and flipping it ends the game.",
      "A new board arrives every day at midnight Argentina time, the same for everyone. The bot Scout gives three clues; find your 8 cards before they run out. A wrong card ends that clue, the Own Goal ends the run. Without an account you play the previous days; signed-in players get today's board and the daily leaderboard, where more cards found ranks higher. Share your board when you finish.",
      "With friends it is a team game. Open a room for 2 to 8 players and split into two teams, Home and Away. Each player picks a side as Scout, who sees which card is whose, or as a guesser; a team without a Scout gets the bot Scout. Scouts type any football clue and a number, their team flips the cards, and the first team to find all its cards wins, unless someone flips the Own Goal first. No coins or RP are at stake.",
      "There are two boards. Pictures is the daily: 20 football drawings. Words is 25 words that each have a football meaning and an everyday one, like CROSS or BENCH, and the Scout links them with one clue. Word boards are practice: a new one every time, as many as you like. In a room the host picks the board and can set a turn timer of 60 seconds, 90 seconds or 2 minutes; when the game ends, everyone sees which cards each clue was meant for.",
    ],
    ka: [
      "ფეხბურთის Codenames ცნობილი გუნდური სიტყვების თამაშია, რომელიც საფეხბურთო სურათიანი ბარათებით თამაშდება. ერთმა მოთამაშემ, სკაუტმა, იცის, რომელი ბარათი რომელ გუნდს ეკუთვნის, და ასახელებს ერთ საფეხბურთო მინიშნებას რიცხვთან ერთად. დანარჩენები ცდილობენ გამოიცნონ, რომელ ბარათებზე მიანიშნებს ის, ყოველი არასწორი ბარათი კი მეტოქეს ეხმარება ან სვლას ამთავრებს.",
      "20 ბარათი საფეხბურთო სურათებია: ლეგენდების კარიკატურები, ცნობილი სტადიონები და საფეხბურთო მემები. მინიშნება შეიძლება იყოს ნებისმიერი რამ ფეხბურთიდან: მოთამაშე, კლუბი, მწვრთნელი, სტადიონი, ნაკრები ან ცნობილი მომენტი, მაგალითად „მოურინიო · 2“ ან „ღმერთის ხელი · 1“. ყოველ დაფაზე ერთი ბარათი ავტოგოლია და მისი გადაბრუნება თამაშს ამთავრებს.",
      "ახალი დაფა ყოველდღე შუაღამისას ჩნდება (არგენტინის დროით), ყველასთვის ერთი და იგივე. ბოტი სკაუტი სამ მინიშნებას იძლევა; იპოვე შენი 8 ბარათი, სანამ ისინი ამოიწურება. არასწორი ბარათი ამ მინიშნებას ამთავრებს, ავტოგოლი კი თამაშს. ანგარიშის გარეშე წინა დღეებს თამაშობ; ანგარიშით — დღევანდელ დაფას და დღის რეიტინგს, სადაც მეტი ნაპოვნი ბარათი მაღლა დგას. დასრულების შემდეგ გააზიარე შენი დაფა.",
      "მეგობრებთან ეს გუნდური თამაშია. გახსენი ოთახი 2-დან 8 მოთამაშემდე და გაიყავით ორ გუნდად, მასპინძლად და სტუმრად. თითოეული ირჩევს მხარეს სკაუტად, რომელიც ხედავს, რომელი ბარათი ვისია, ან გამომცნობად; გუნდს სკაუტის გარეშე ბოტი სკაუტი ეხმარება. სკაუტები წერენ ნებისმიერ საფეხბურთო მინიშნებას და რიცხვს, გუნდი ბარათებს აბრუნებს და იგებს გუნდი, რომელიც პირველი იპოვის ყველა თავის ბარათს, თუ მანამდე ვინმე ავტოგოლს არ გადააბრუნებს. მონეტები და RP არ თამაშდება.",
      "დაფა ორნაირია. სურათები დღის დაფაა: 20 საფეხბურთო ნახატი. სიტყვები 25 სიტყვაა, რომელთაგან თითოეულს ფეხბურთშიც აქვს მნიშვნელობა და ყოველდღიურ ცხოვრებაშიც, მაგალითად „კარი“ ან „ძელი“; სკაუტი მათ ერთი მინიშნებით აკავშირებს. სიტყვების დაფები სავარჯიშოა: ყოველ ჯერზე ახალი, რამდენიც გინდა. ოთახში მასპინძელი ირჩევს დაფას და შეუძლია სვლის დრო დააყენოს — 60 წამი, 90 წამი ან 2 წუთი; თამაშის ბოლოს ყველა ხედავს, რომელ ბარათებს გულისხმობდა თითო მინიშნება.",
    ],
    es: [
      "El Codenames futbolero es el clásico juego de palabras por equipos, jugado con cartas de fútbol con dibujos. Un jugador, el Ojeador, sabe qué carta es de qué equipo y da una sola pista futbolera con un número. Los demás adivinan a qué cartas apunta, y cada carta equivocada ayuda al rival o corta el turno.",
      "Las 20 cartas son dibujos de fútbol: caricaturas de leyendas, estadios famosos y memes futboleros. La pista puede ser cualquier cosa del fútbol: un jugador, un club, un técnico, un estadio, una selección o un momento famoso, como “Mourinho · 2” o “Mano de Dios · 1”. En cada tablero una carta es el Autogol, y darla vuelta termina la partida.",
      "Cada día a la medianoche de Argentina llega un tablero nuevo, el mismo para todos. El Ojeador bot da tres pistas; encontrá tus 8 cartas antes de que se acaben. Una carta equivocada termina esa pista y el Autogol termina la partida. Sin cuenta jugás los días anteriores; con tu cuenta jugás el de hoy y entrás al ranking del día, donde más cartas encontradas te dejan más arriba. Al terminar, compartí tu tablero.",
      "Con amigos es un juego por equipos. Abrí una sala de 2 a 8 jugadores y repártanse en dos equipos, Local y Visitante. Cada uno elige lado como Ojeador, que ve de quién es cada carta, o como adivinador; un equipo sin Ojeador juega con el Ojeador bot. Los Ojeadores escriben cualquier pista futbolera y un número, su equipo da vuelta las cartas y gana el primer equipo que encuentra todas las suyas, salvo que alguien dé vuelta el Autogol antes. No hay monedas ni RP en juego.",
      "Hay dos tableros. Imágenes es el del día: 20 dibujos de fútbol. Palabras son 25 palabras con un sentido futbolero y otro de todos los días, como BANCO o PALO, y el Ojeador las une con una sola pista. Los tableros de Palabras son de práctica: uno nuevo cada vez, todos los que quieras. En una sala el anfitrión elige el tablero y puede poner un tiempo por turno de 60 segundos, 90 segundos o 2 minutos; al terminar la partida, todos ven a qué cartas apuntaba cada pista.",
    ],
    tr: [
      "Futbol Codenames, takımlarla oynanan klasik kelime oyununun futbol resimli kartlarla oynanan hâli. Bir oyuncu, Gözlemci, hangi kartın hangi takıma ait olduğunu bilir ve bir sayıyla birlikte tek bir futbol ipucu verir. Diğerleri ipucunun hangi kartları işaret ettiğini tahmin eder; her yanlış kart rakibe yarar ya da turu bitirir.",
      "20 kart futbol resimleridir: efsanelerin karikatürleri, ünlü stadyumlar ve futbol capsleri. İpucu futboldan herhangi bir şey olabilir: bir oyuncu, bir kulüp, bir teknik direktör, bir stadyum, bir milli takım ya da ünlü bir an; örneğin “Mourinho · 2” ya da “Tanrı'nın Eli · 1”. Her tahtada bir kart Kendi Kalesine Gol'dür ve onu açmak oyunu bitirir.",
      "Her gün Arjantin saatiyle gece yarısı herkes için aynı yeni bir tahta gelir. Bot Gözlemci üç ipucu verir; ipuçları bitmeden 8 kartını bul. Yanlış kart o ipucunu, Kendi Kalesine Gol ise oyunu bitirir. Hesapsız önceki günleri oynarsın; hesapla bugünün tahtasını oynar ve günün sıralamasına girersin. Daha çok kart bulan üstte yer alır. Bitirince tahtanı paylaş.",
      "Arkadaşlarla bir takım oyununa dönüşür. 2-8 kişilik bir oda aç ve Ev sahibi ile Deplasman olarak iki takıma ayrılın. Herkes bir tarafta Gözlemci (hangi kartın kime ait olduğunu görür) ya da tahminci olur; Gözlemcisi olmayan takıma bot Gözlemci gelir. Gözlemciler herhangi bir futbol ipucu ve bir sayı yazar, takım kartları açar ve tüm kartlarını ilk bulan takım kazanır; tabii önce biri Kendi Kalesine Gol'ü açmazsa. Jeton ya da RP söz konusu değildir.",
      "İki tahta var. Resimler günün tahtasıdır: 20 futbol çizimi. Kelimeler ise hem futbolda hem günlük hayatta anlamı olan 25 kelimedir, örneğin KALE ya da TAÇ; Gözlemci bunları tek bir ipucuyla bağlar. Kelime tahtaları antrenman içindir: her seferinde yenisi, istediğin kadar. Odada tahtayı oda sahibi seçer ve 60 saniye, 90 saniye ya da 2 dakikalık tur süresi koyabilir; oyun bitince herkes her ipucunun hangi kartları kastettiğini görür.",
    ],
    ru: [
      "Кодовые имена: футбол — классическая командная игра в слова, только с футбольными карточками-картинками. Один игрок, Скаут, знает, какая карточка какой команде принадлежит, и даёт одну футбольную подсказку с числом. Остальные угадывают, на какие карточки она указывает, а каждая неверная карточка помогает сопернику или заканчивает ход.",
      "20 карточек — это футбольные картинки: карикатуры на легенд, знаменитые стадионы и футбольные мемы. Подсказкой может быть что угодно из футбола: игрок, клуб, тренер, стадион, сборная или знаменитый момент, например «Моуринью · 2» или «Рука Бога · 1». На каждом поле одна карточка — Автогол, и если её открыть, игра заканчивается.",
      "Новое поле появляется каждый день в полночь по аргентинскому времени, одинаковое для всех. Бот-Скаут даёт три подсказки; найди свои 8 карточек, пока они не закончились. Неверная карточка заканчивает подсказку, Автогол — всю игру. Без аккаунта можно играть за прошлые дни; после входа доступны сегодняшнее поле и ежедневный рейтинг, где выше тот, кто нашёл больше карточек. В конце поделись своим полем.",
      "С друзьями это командная игра. Создай комнату на 2–8 игроков и разделитесь на две команды: Хозяева и Гости. Каждый выбирает сторону и роль: Скаут, который видит, где чья карточка, или угадывающий; если в команде нет Скаута, подсказки даёт бот. Скауты пишут любую футбольную подсказку и число, команда открывает карточки, и побеждает команда, первой нашедшая все свои, если раньше никто не откроет Автогол. Монеты и RP на кону не стоят.",
      "Полей два. Картинки — это поле дня: 20 футбольных рисунков. Слова — это 25 слов, у каждого из которых есть футбольное и обычное значение, например «ШТАНГА» или «БАНКА»; Скаут связывает их одной подсказкой. Поля со словами — тренировочные: каждый раз новое, сколько угодно. В комнате хозяин выбирает поле и может поставить время на ход: 60 секунд, 90 секунд или 2 минуты; в конце игры все видят, какие карточки имела в виду каждая подсказка.",
    ],
    pt: [
      "Codenames de futebol é o clássico jogo de palavras e equipes, com cartas ilustradas de futebol. Uma pessoa, a pessoa técnica, sabe quais cartas pertencem a cada time e dá uma dica de futebol com uma palavra e um número. As outras tentam adivinhar quais cartas a dica indica; cada carta errada ajuda o time rival ou encerra a vez.",
      "As 20 cartas trazem imagens de futebol: caricaturas de lendas, estádios famosos e memes do esporte. A dica pode ser qualquer coisa ligada ao futebol: um jogador, clube, técnico, estádio, seleção ou momento famoso, como Mourinho · 2 ou Mão de Deus · 1. Toda grade tem uma carta de gol contra; se alguém a virar, o jogo acaba.",
      "Uma grade nova chega todos os dias à meia-noite, no horário da Argentina, igual para todo mundo. O Scout bot dá três dicas; encontre suas 8 cartas antes que elas acabem. Uma carta errada encerra aquela dica, e o gol contra encerra a partida. Sem uma conta, você joga os dias anteriores; jogadores conectados recebem a grade de hoje e aparecem no ranking diário, ordenados pelo número de cartas encontradas. Compartilhe sua grade quando terminar.",
      "Com amigos, é um jogo em equipe. Abra uma sala para 2 a 8 pessoas e divida o grupo em dois times, Casa e Fora. Cada pessoa escolhe um lado como Scout, que vê de quem é cada carta, ou como quem adivinha; um time sem Scout recebe o Scout bot. Os Scouts digitam qualquer dica de futebol e um número, o time vira as cartas, e vence o primeiro a encontrar todas as suas — a menos que alguém vire o gol contra antes. Não há moedas nem RP em jogo.",
      "Há dois tabuleiros. Imagens é o do dia: 20 desenhos de futebol. Palavras são 25 palavras com um sentido no futebol e outro do dia a dia, como BANCO ou TRAVE, e o Olheiro liga essas palavras com uma só dica. Os tabuleiros de Palavras são de treino: um novo a cada vez, quantos você quiser. Numa sala, o anfitrião escolhe o tabuleiro e pode definir um tempo por vez de 60 segundos, 90 segundos ou 2 minutos; no fim da partida, todos veem a quais cartas cada dica se referia.",
    ],
    de: [
      "Fußball-Codenames ist das klassische Wort- und Teamspiel für Partys, gespielt mit Fußball-Bildkarten. Ein Spieler, der Scout, weiß, welche Karten zu welchem Team gehören, und gibt einen einzigen Fußball-Hinweis mit einer Zahl. Die anderen erraten, auf welche Karten der Hinweis zeigt. Jeder falsche Zug hilft dem gegnerischen Team oder beendet den Zug.",
      "Die 20 Karten zeigen Fußballmotive: Karikaturen von Legenden, berühmte Stadien und Fußball-Memes. Ein Hinweis kann alles aus dem Fußball sein: ein Spieler, Verein, Trainer, ein Stadion, eine Nationalmannschaft oder ein berühmter Moment, zum Beispiel „Mourinho · 2“ oder „Hand of God · 1“. Auf jedem Spielfeld gibt es eine Eigentor-Karte. Wird sie aufgedeckt, endet das Spiel.",
      "Jeden Tag um Mitternacht in Argentinien erscheint für alle dasselbe Spielfeld. Der Bot-Scout gibt drei Hinweise. Finde deine 8 Karten, bevor die Hinweise aufgebraucht sind. Eine falsche Karte beendet den Zug, die Eigentor-Karte den Lauf. Ohne Konto spielst du die vergangenen Tage; angemeldete Spieler bekommen das heutige Spielfeld und die Tages-Rangliste, in der mehr gefundene Karten weiter oben stehen. Teile dein Spielfeld nach dem Spiel.",
      "Mit Freunden wird daraus ein Teamspiel. Öffne einen Raum für 2 bis 8 Spieler und teile euch in zwei Teams auf: Heim und Auswärts. Jeder Spieler wählt eine Seite und übernimmt die Rolle als Scout, der die Zuordnung der Karten sieht, oder als Rater. Ein Team ohne Scout bekommt einen Bot-Scout. Scouts geben einen beliebigen Fußball-Hinweis mit einer Zahl ein. Das Team deckt Karten auf. Das erste Team, das alle eigenen Karten findet, gewinnt – außer jemand deckt zuerst die Eigentor-Karte auf. Münzen und RP spielen hier keine Rolle.",
      "Es gibt zwei Spielfelder. Bilder ist die Tages-Challenge mit 20 Fußballzeichnungen. Wörter enthält 25 Begriffe, die sowohl im Fußball als auch im Alltag eine Bedeutung haben, etwa FLANKE oder BANK. Der Scout verbindet sie mit einem einzigen Hinweis. Wörter-Spielfelder sind zum Üben: jedes Mal ein neues, so oft du willst. Im Raum wählt der Gastgeber das Spielfeld und stellt die Zugzeit auf 60 oder 90 Sekunden oder 2 Minuten. Am Ende sehen alle, welche Karten zu den einzelnen Hinweisen gehörten.",
    ],
    it: [
      "Nome in codice: calcio è il classico gioco di parole e squadre, con carte illustrate a tema calcistico. Un giocatore, l’Osservatore, sa a quale squadra appartengono le carte e dà un solo indizio calcistico con un numero. Gli altri indovinano a quali carte si riferisce; ogni carta sbagliata aiuta gli avversari o fa terminare il turno.",
      "Le 20 carte raffigurano caricature di leggende, stadi famosi e meme sul calcio. Un indizio può riguardare qualsiasi cosa legata al calcio: un calciatore, un club, un allenatore, uno stadio, una nazionale o un momento famoso, come “Mourinho · 2” o “Mano di Dio · 1”. Su ogni tabellone c’è una carta Autogol: se la giri, la partita finisce.",
      "Ogni giorno a mezzanotte, ora dell’Argentina, arriva un nuovo tabellone, uguale per tutti. L’Osservatore automatico dà tre indizi: trova le tue 8 carte prima che finiscano. Una carta sbagliata conclude l’indizio; la carta Autogol termina la manche. Senza un account puoi giocare le giornate precedenti; se accedi, trovi il tabellone di oggi e la classifica giornaliera, in cui sali di posizione trovando più carte. Condividi il tabellone quando hai finito.",
      "Con gli amici si gioca a squadre. Apri una stanza per 2-8 giocatori e dividetevi in due squadre, Casa e Trasferta. Ogni giocatore sceglie se fare l’Osservatore, che vede a chi appartiene ogni carta, o indovinare; se una squadra non ha un Osservatore, ne riceve uno automatico. Gli Osservatori scrivono un indizio calcistico e un numero, le squadre girano le carte e vince la prima che trova tutte le sue, a meno che qualcuno non giri prima la carta Autogol. Non ci sono monete o RP in palio.",
      "Ci sono due tipi di tabellone. Immagini è la sfida giornaliera: 20 illustrazioni calcistiche. Parole è un tabellone di 25 parole che hanno un significato calcistico e uno comune, come CROSS o BENCH; l’Osservatore le collega con un indizio. I tabelloni di parole sono per allenarsi: ne trovi uno nuovo ogni volta e puoi giocarne quanti vuoi. In una stanza chi ospita sceglie il tabellone e può impostare il timer per turno a 60 secondi, 90 secondi o 2 minuti. Alla fine della partita tutti vedono a quali carte si riferiva ogni indizio.",
    ],
    fr: [
      "Codenames foot est le jeu de société classique d’association de mots et d’équipes, avec des cartes illustrées sur le foot. Un joueur, l’Éclaireur, sait à quelle équipe appartient chaque carte et donne un seul indice de foot accompagné d’un nombre. Les autres essaient de deviner les cartes correspondantes ; chaque erreur aide l’équipe adverse ou met fin au tour.",
      "La partie se joue avec 20 cartes illustrées : caricatures de légendes, stades célèbres et mèmes du foot. Un indice peut porter sur n’importe quel aspect du foot : un joueur, un club, un entraîneur, un stade, une sélection ou un moment célèbre, comme « Mourinho · 2 » ou « Hand of God · 1 ». Chaque plateau contient une carte But contre son camp ; la retourner met fin à la partie.",
      "Un nouveau plateau est disponible chaque jour à minuit, heure d’Argentine, identique pour tout le monde. L’Éclaireur bot donne 3 indices : trouve tes 8 cartes avant la fin de ses indices. Une mauvaise carte met fin à l’indice ; la carte But contre son camp termine la partie. Sans inscription, tu peux jouer aux jours précédents ; les joueurs connectés ont accès au plateau du jour et au classement quotidien, où le nombre de cartes trouvées fait la différence. Partage ton plateau à la fin.",
      "Entre amis, répartissez-vous en deux équipes, Domicile et Extérieur. Ouvre un salon pour 2 à 8 joueurs. Chacun choisit un camp et devient Éclaireur, qui voit l’équipe de chaque carte, ou devineur ; l’équipe sans Éclaireur reçoit l’aide du bot. L’Éclaireur saisit un indice de foot et un nombre, son équipe retourne les cartes, et la première équipe à trouver toutes les siennes gagne, sauf si quelqu’un retourne d’abord la carte But contre son camp. Aucune pièce ni aucun RP ne sont en jeu.",
      "Il y a deux plateaux. Images est le défi du jour : 20 dessins de foot. Mots en contient 25 qui ont un sens dans le foot et un sens courant, comme CROSS ou BENCH ; l’Éclaireur les relie à l’aide d’un seul indice. Les plateaux Mots servent à s’entraîner : un nouveau à chaque partie, sans limite. Dans un salon, l’hôte choisit le plateau et peut régler le chrono à 60 secondes, 90 secondes ou 2 minutes ; à la fin, chacun voit à quelles cartes se rapportait chaque indice.",
    ],
    el: [
      "Το Codenames ποδοσφαίρου είναι το κλασικό ομαδικό παιχνίδι λέξεων με κάρτες ποδοσφαιρικών εικόνων. Ένας παίκτης, ο Ανιχνευτής, ξέρει ποιες κάρτες ανήκουν σε κάθε ομάδα και δίνει ένα ποδοσφαιρικό στοιχείο μαζί με έναν αριθμό. Οι υπόλοιποι μαντεύουν ποιες κάρτες δείχνει το στοιχείο, και κάθε λάθος επιλογή βοηθά την αντίπαλη ομάδα ή τελειώνει τη σειρά.",
      "Οι 20 κάρτες έχουν ποδοσφαιρικές εικόνες: καρικατούρες θρύλων, γνωστά γήπεδα και ποδοσφαιρικά memes. Το στοιχείο μπορεί να αφορά οτιδήποτε στο ποδόσφαιρο: παίκτη, σύλλογο, προπονητή, γήπεδο, εθνική ομάδα ή διάσημη στιγμή, όπως «Mourinho · 2» ή «Hand of God · 1». Σε κάθε ταμπλό υπάρχει μια κάρτα Αυτογκόλ και αν την επιλέξεις τελειώνει το παιχνίδι.",
      "Κάθε μέρα τα μεσάνυχτα, ώρα Αργεντινής, εμφανίζεται το ίδιο νέο ταμπλό για όλους. Ο Ανιχνευτής bot δίνει τρία στοιχεία· βρες τις 8 κάρτες σου πριν τελειώσουν. Μια λάθος κάρτα τελειώνει το στοιχείο και το Αυτογκόλ τελειώνει την προσπάθεια. Χωρίς λογαριασμό παίζεις τα προηγούμενα ταμπλό· οι συνδεδεμένοι παίκτες παίρνουν το σημερινό και τον ημερήσιο πίνακα κατάταξης, όπου ψηλότερα βρίσκεται όποιος βρήκε περισσότερες κάρτες. Κοινοποίησε το ταμπλό σου όταν τελειώσεις.",
      "Με φίλους παίζεται ομαδικά. Άνοιξε δωμάτιο για 2 έως 8 παίκτες και χωριστείτε σε δύο ομάδες, Εντός και Εκτός. Κάθε παίκτης διαλέγει πλευρά ως Ανιχνευτής, που βλέπει σε ποιον ανήκει κάθε κάρτα, ή ως παίκτης που μαντεύει· αν μια ομάδα δεν έχει Ανιχνευτή, αναλαμβάνει το bot. Οι Ανιχνευτές γράφουν όποιο ποδοσφαιρικό στοιχείο θέλουν μαζί με έναν αριθμό, οι ομάδες γυρίζουν κάρτες και κερδίζει η πρώτη που θα βρει όλες τις δικές της, εκτός αν κάποιος γυρίσει πρώτος το Αυτογκόλ. Δεν χρησιμοποιούνται νομίσματα ή RP.",
      "Υπάρχουν δύο ταμπλό. Οι Εικόνες είναι το καθημερινό: 20 ποδοσφαιρικά σχέδια. Οι Λέξεις έχουν 25 λέξεις με μία ποδοσφαιρική και μία καθημερινή σημασία, όπως CROSS ή BENCH, και ο Ανιχνευτής τις συνδέει με ένα στοιχείο. Τα ταμπλό λέξεων είναι για προπόνηση: νέο κάθε φορά, όσες φορές θέλεις. Σε δωμάτιο ο οικοδεσπότης διαλέγει ταμπλό και χρονόμετρο σειράς 60 ή 90 δευτερολέπτων ή 2 λεπτών· όταν τελειώσει το παιχνίδι, όλοι βλέπουν ποιες κάρτες έδειχνε κάθε στοιχείο.",
    ],
  },
  "football-odd-one-out": {
    en: [
      "Football Odd One Out is a spot-the-fake game about footballers. Every card shows one player, a claim about his career and five options. Four of the options are true and one is fake, and your job is to find the fake one.",
      "The claim changes from card to card: played for ALL these clubs, played in the league of ALL these countries, played at ALL these World Cups, wore ALL these shirt numbers, won ALL these competitions. Tap the option you think is fake, then confirm it. You have 30 seconds per card, and a right answer scores +1.",
      "A new set of 10 cards arrives every day at midnight Argentina time, the same for everyone. Two jokers help once a day each: Remove 2 greys out two true options, and Double or nothing makes the card worth +2 if you are right and −1 if you are wrong. Without an account you play the previous days; signed-in players get today's cards and the daily leaderboard. When you finish, share your grid of hits and misses.",
      "With friends it is a race to the fake. Open a room for 2 to 6 players and everyone gets the same card at the same moment, with 20 seconds to answer. Right is +1, you get the same two jokers once per match, and nobody sees your joker until the card is revealed.",
    ],
    ka: [
      "ყალბი ფაქტი თამაშია, სადაც ფეხბურთელებზე ყალბი ფაქტი უნდა იპოვო. ყოველ ბარათზე ერთი მოთამაშე, მისი კარიერის შესახებ მტკიცება და ხუთი ვარიანტია. ოთხი სწორია, ერთი ყალბი, შენი ამოცანა კი ყალბის პოვნაა.",
      "მტკიცება ბარათიდან ბარათზე იცვლება: ითამაშა ყველა ამ კლუბში, ითამაშა ყველა ამ ქვეყნის ლიგაში, ითამაშა ყველა ამ მსოფლიო ჩემპიონატზე, ატარა ყველა ეს ნომერი, მოიგო ყველა ეს ტურნირი. შეეხე ვარიანტს, რომელიც ყალბი გგონია, და დაადასტურე. ბარათზე 30 წამი გაქვს, სწორი პასუხი +1-ს გაძლევს.",
      "ყოველდღე შუაღამისას (არგენტინის დროით) 10 ბარათისგან შემდგარი ახალი კომპლექტი ჩნდება, ყველასთვის ერთი და იგივე. ორი ჯოკერი დღეში თითოჯერ გეხმარება: „2-ის მოშორება“ ამუქებს ორ სწორ ვარიანტს, „ორმაგი ან არაფერი“ კი ბარათს სწორ პასუხზე +2-ად, შეცდომაზე −1-ად აქცევს. ანგარიშის გარეშე წინა დღეებს თამაშობ; ანგარიშით — დღევანდელ ბარათებს და დღის რეიტინგს. დასრულების შემდეგ გააზიარე შენი მოგებებისა და შეცდომების ბადე.",
      "მეგობრებთან ეს ყალბის პოვნის რბოლაა. გახსენი ოთახი 2-დან 6 მოთამაშემდე: ყველა ერთსა და იმავე ბარათს ერთდროულად იღებს და პასუხისთვის 20 წამი აქვს. სწორი პასუხი +1-ია, იგივე ორი ჯოკერი მატჩში თითოჯერ გამოიყენება და შენს ჯოკერს არავინ ხედავს, სანამ ბარათი არ გაიხსნება.",
    ],
    es: [
      "Dato falso futbolero es un juego de encontrar el engaño sobre futbolistas. Cada carta muestra un jugador, una afirmación sobre su carrera y cinco opciones. Cuatro son verdaderas y una es falsa: tu trabajo es encontrar la falsa.",
      "La afirmación cambia de carta en carta: jugó en TODOS estos clubes, jugó en la liga de TODOS estos países, jugó TODOS estos Mundiales, usó TODOS estos dorsales, ganó TODAS estas competiciones. Tocá la opción que creés que es falsa y confirmala. Tenés 30 segundos por carta y acertar suma +1.",
      "Cada día a la medianoche de Argentina llega un juego nuevo de 10 cartas, el mismo para todos. Dos comodines ayudan una vez al día cada uno: Descartar 2 tacha dos opciones verdaderas y Doble o nada hace que la carta valga +2 si acertás y −1 si fallás. Sin cuenta jugás los días anteriores; con tu cuenta jugás las cartas de hoy y entrás al ranking del día. Al terminar, compartí tu grilla de aciertos y errores.",
      "Con amigos es una carrera por el dato falso. Abrí una sala de 2 a 6 jugadores y todos reciben la misma carta al mismo tiempo, con 20 segundos para responder. Acertar suma +1, tenés los mismos dos comodines una vez por partida y nadie ve tu comodín hasta que se revela la carta.",
    ],
    tr: [
      "Hangisi Yanlış?, futbolcular üzerine yanlış bilgiyi bulma oyunu. Her kart bir oyuncuyu, kariyeriyle ilgili bir iddiayı ve beş seçeneği gösterir. Seçeneklerin dördü doğru, biri yanlıştır; işin yanlış olanı bulmak.",
      "İddia karttan karta değişir: bu kulüplerin hepsinde oynadı, bu ülkelerin hepsinin liginde oynadı, bu Dünya Kupalarının hepsinde oynadı, bu forma numaralarının hepsini giydi, bu kupaların hepsini kazandı. Yanlış olduğunu düşündüğün seçeneğe dokun ve onayla. Kart başına 30 saniyen var, doğru cevap +1 puan getirir.",
      "Her gün Arjantin saatiyle gece yarısı herkes için aynı 10 kartlık yeni bir set gelir. İki joker, her biri günde bir kez yardım eder: 2 Şık Sil iki doğru seçeneği soluklaştırır, Ya Hep Ya Hiç ise kartı doğru bilirsen +2, yanlış bilirsen −1 yapar. Hesapsız önceki günleri oynarsın; hesapla bugünün kartlarını oynar ve günün sıralamasına girersin. Bitirince doğru ve yanlışlarından oluşan ızgaranı paylaş.",
      "Arkadaşlarla yanlışı bulma yarışına dönüşür. 2-6 kişilik bir oda aç; herkes aynı kartı aynı anda alır ve cevap için 20 saniyesi vardır. Doğru bilmek +1 puan, aynı iki joker maç başına bir kez kullanılır ve kart açılana kadar kimse jokerini göremez.",
    ],
    ru: [
      "Ложный факт — игра, в которой нужно найти неправду о футболисте. На каждой карточке один игрок, утверждение о его карьере и пять вариантов. Четыре верных, один ложный, и твоя задача — найти ложный.",
      "Утверждение меняется от карточки к карточке: играл во ВСЕХ этих клубах, играл в чемпионатах ВСЕХ этих стран, играл на ВСЕХ этих чемпионатах мира, носил ВСЕ эти номера, выигрывал ВСЕ эти турниры. Нажми на вариант, который считаешь ложным, и подтверди. На карточку даётся 30 секунд, верный ответ приносит +1.",
      "Каждый день в полночь по аргентинскому времени появляется новый набор из 10 карточек, одинаковый для всех. Две подсказки помогают по одному разу в день: «Убрать 2» затемняет два верных варианта, а «Всё или ничего» делает карточку стоящей +2, если угадал, и −1, если ошибся. Без аккаунта можно играть за прошлые дни; после входа доступны сегодняшние карточки и ежедневный рейтинг. В конце поделись сеткой своих попаданий и промахов.",
      "С друзьями это гонка за ложным фактом. Создай комнату на 2–6 игроков: все получают одну и ту же карточку одновременно, на ответ дают 20 секунд. Верный ответ — +1, те же две подсказки можно использовать по одному разу за матч, а выбранную подсказку никто не видит, пока карточка не раскрыта.",
    ],
    pt: [
      "Qual é a mentira? é um jogo de futebol para encontrar a informação falsa. Cada carta mostra um jogador, uma afirmação sobre a carreira dele e cinco opções. Quatro opções são verdadeiras e uma é falsa; seu objetivo é encontrá-la.",
      "A afirmação muda a cada carta: jogou por TODOS estes clubes, jogou na liga de TODOS estes países, participou de TODAS estas Copas do Mundo, usou TODOS estes números de camisa, ganhou TODAS estas competições. Toque na opção que parece falsa e confirme. Você tem 30 segundos por carta, e uma resposta certa vale +1.",
      "Um novo conjunto de 10 cartas chega todos os dias à meia-noite, no horário da Argentina, igual para todo mundo. Dois curingas podem ser usados uma vez por dia cada: Remover 2 apaga duas opções verdadeiras, e Tudo ou nada faz a carta valer +2 se você acertar e −1 se errar. Sem uma conta, você joga os dias anteriores; jogadores conectados recebem as cartas de hoje e aparecem no ranking diário. Quando terminar, compartilhe sua grade de acertos e erros.",
      "Com amigos, é uma corrida para encontrar a mentira. Abra uma sala para 2 a 6 jogadores e todo mundo recebe a mesma carta ao mesmo tempo, com 20 segundos para responder. Acertar vale +1; você recebe os mesmos dois curingas uma vez por partida, e ninguém vê seu curinga até a carta ser revelada.",
    ],
    de: [
      "Welche Aussage ist falsch? ist ein Finde-den-Falschen-Spiel über Fußballspieler. Jede Karte zeigt einen Spieler, eine Aussage über seine Karriere und fünf Möglichkeiten. Vier davon stimmen, eine ist falsch. Finde die falsche Antwort.",
      "Die Aussage wechselt von Karte zu Karte: spielte für ALLE diese Vereine, in der Liga ALLER dieser Länder, bei ALLEN diesen Weltmeisterschaften, trug ALLE diese Rückennummern oder gewann ALLE diese Wettbewerbe. Tippe auf die Antwort, die du für falsch hältst, und bestätige sie. Du hast pro Karte 30 Sekunden. Eine richtige Antwort bringt +1 Punkt.",
      "Jeden Tag um Mitternacht in Argentinien erscheint für alle dasselbe Set aus 10 Karten. Zwei Joker helfen dir jeweils einmal am Tag: „2 entfernen“ blendet zwei richtige Antworten aus, und „Doppelt oder nichts“ bringt bei richtiger Antwort +2 und bei falscher −1. Ohne Konto spielst du die vergangenen Tage; angemeldete Spieler bekommen die heutigen Karten und die Tages-Rangliste. Teile nach dem Spiel dein Raster mit richtigen und falschen Antworten.",
      "Mit Freunden wird es ein Wettlauf um die falsche Antwort. Öffne einen Raum für 2 bis 6 Spieler. Alle bekommen dieselbe Karte zur selben Zeit und haben 20 Sekunden zum Antworten. Eine richtige Antwort bringt +1 Punkt. Dieselben zwei Joker stehen dir einmal pro Match zur Verfügung. Niemand sieht deinen Joker, bis die Karte aufgedeckt wird.",
    ],
    it: [
      "In Trova l’intruso devi individuare la risposta falsa tra quelle sui calciatori. Ogni carta mostra un calciatore, un’affermazione sulla sua carriera e cinque opzioni. Quattro sono vere e una è falsa: il tuo compito è trovare quella falsa.",
      "L’affermazione cambia da carta a carta: ha giocato in TUTTI questi club, ha giocato nei campionati di TUTTI questi paesi, ha partecipato a TUTTI questi Mondiali, ha indossato TUTTI questi numeri di maglia, ha vinto TUTTE queste competizioni. Tocca l’opzione che pensi sia falsa, poi conferma. Hai 30 secondi per carta e ogni risposta corretta vale +1.",
      "Ogni giorno a mezzanotte, ora dell’Argentina, arriva un nuovo set di 10 carte, uguale per tutti. Hai a disposizione due aiuti, utilizzabili una volta al giorno ciascuno: Elimina 2 rende grigie due opzioni vere; Raddoppia o niente porta il valore della carta a +2 se indovini e a −1 se sbagli. Senza un account puoi giocare le giornate precedenti; se accedi, trovi le carte di oggi e la classifica giornaliera. Alla fine, condividi la griglia delle risposte giuste e sbagliate.",
      "Con gli amici è una corsa a chi trova la risposta falsa. Apri una stanza per 2-6 giocatori e riceverete tutti la stessa carta nello stesso momento, con 20 secondi per rispondere. Una risposta corretta vale +1; hai a disposizione gli stessi due aiuti, una volta per partita, e nessuno vede il tuo aiuto finché la carta non viene rivelata.",
    ],
    fr: [
      "Trouve le faux est un jeu de détection inspiré de « 2 vérités, 1 mensonge » : chaque carte présente un joueur, une affirmation sur sa carrière et 5 choix. Quatre choix sont vrais et un est inventé ; repère l’option fausse.",
      "Selon la carte, l’affirmation porte sur les clubs où un joueur a joué, les championnats des pays où il a joué, les Coupes du monde auxquelles il a participé, les numéros qu’il a portés ou les compétitions qu’il a remportées. Sélectionne l’option que tu crois inventée, puis confirme. Tu as 30 secondes par carte ; chaque bonne réponse vaut +1.",
      "Un nouveau lot de 10 cartes arrive chaque jour à minuit, heure d’Argentine, identique pour tout le monde. Deux aides sont utilisables une fois par jour chacune : la première grise 2 options vraies ; la seconde vaut +2 si tu as raison et −1 si tu te trompes. Sans inscription, tu peux jouer aux jours précédents ; les joueurs connectés ont accès aux cartes du jour et au classement quotidien. À la fin, partage le plateau de tes bonnes et mauvaises réponses.",
      "Entre amis, le but est de repérer l’option fausse : ouvre un salon pour 2 à 6 joueurs. Tout le monde reçoit la même carte au même moment et dispose de 20 secondes pour répondre. Une bonne réponse vaut +1. Les deux aides sont utilisables une fois chacune par match et restent invisibles aux autres jusqu’à la révélation de la carte.",
    ],
    el: [
      "Το Ποιο είναι το ψέμα; είναι παιχνίδι εντοπισμού του ψεύτικου για ποδοσφαιριστές. Κάθε κάρτα δείχνει έναν παίκτη, έναν ισχυρισμό για την καριέρα του και πέντε επιλογές. Τέσσερις επιλογές είναι σωστές και μία ψεύτικη· πρέπει να βρεις την ψεύτικη.",
      "Ο ισχυρισμός αλλάζει σε κάθε κάρτα: έχει παίξει σε ΟΛΟΥΣ αυτούς τους συλλόγους, σε πρωτάθλημα ΟΛΩΝ αυτών των χωρών, σε ΟΛΑ αυτά τα Μουντιάλ, με ΟΛΟΥΣ αυτούς τους αριθμούς φανέλας ή έχει κερδίσει ΟΛΕΣ αυτές τις διοργανώσεις. Πάτησε την επιλογή που θεωρείς ψεύτικη και επιβεβαίωσέ την. Έχεις 30 δευτερόλεπτα ανά κάρτα και κάθε σωστή απάντηση δίνει +1.",
      "Ένα νέο σύνολο 10 καρτών εμφανίζεται κάθε μέρα τα μεσάνυχτα, ίδιο για όλους. Έχεις δύο βοήθειες, καθεμία μία φορά την ημέρα: η «Αφαίρεσε 2» γκριζάρει δύο σωστές επιλογές, ενώ η «Διπλή βαθμολογία» κάνει την κάρτα να αξίζει +2 αν απαντήσεις σωστά και −1 αν κάνεις λάθος. Χωρίς λογαριασμό παίζεις τις προηγούμενες ημέρες· οι συνδεδεμένοι παίκτες παίρνουν τις σημερινές κάρτες και τον ημερήσιο πίνακα κατάταξης. Όταν τελειώσεις, κοινοποίησε το πλέγμα με τις σωστές και τις λάθος απαντήσεις σου.",
      "Με φίλους γίνεται αγώνας για το ψεύτικο. Άνοιξε δωμάτιο για 2 έως 6 παίκτες και όλοι παίρνετε την ίδια κάρτα ταυτόχρονα, με 20 δευτερόλεπτα για να απαντήσετε. Η σωστή απάντηση δίνει +1, έχεις τις ίδιες δύο βοήθειες μία φορά ανά αγώνα και κανείς δεν βλέπει τη βοήθεια που χρησιμοποίησες πριν αποκαλυφθεί η κάρτα.",
    ],
  },
  "football-connections": {
    en: [
      "Football Connections is a grouping game about footballers. Every board shows 16 players hiding four groups of four, and each group shares one link. Your job is to find all four groups before you run out of mistakes.",
      "Pick four players and press Submit. If they share a link, the group locks in. A wrong guess costs a mistake, and if three of your four are right you are told “One away…”. Four mistakes end the board, while a four you already tried costs nothing. Watch for traps: some players seem to fit more than one group.",
      "A new board arrives every day, the same for everyone. Without an account you play the previous boards; signed-in players get today's board and the daily leaderboard, ranked by groups found, then fewest mistakes, then time. When you finish, share your grid. Any past board can be replayed.",
      "With a friend it is a 1v1 over five boards. You take turns, and each turn is one try: a hit or a miss. When three groups are out, the player on turn names the last link from four options for a point. Nothing is at stake: no coins and no RP.",
    ],
    ka: [
      "ფეხბურთული კავშირები ფეხბურთელების დაჯგუფების თამაშია. ყოველ დაფაზე 16 მოთამაშეა, რომლებიც ოთხ ჯგუფს მალავენ ოთხ-ოთხი მოთამაშით, და ყოველ ჯგუფს ერთი საერთო კავშირი აქვს. შენი ამოცანაა, სანამ შეცდომები არ გამოგელევა, ოთხივე ჯგუფი იპოვო.",
      "აირჩიე ოთხი მოთამაშე და დააჭირე „გაგზავნას“. თუ მათ საერთო კავშირი აქვთ, ჯგუფი ფიქსირდება. არასწორი ვარიანტი შეცდომაა, ხოლო თუ შენი ოთხიდან სამი სწორია, დაინახავ „ერთი აკლია!“. ოთხი შეცდომა დაფას ამთავრებს, უკვე ნაცადი ოთხეულის გამეორება კი არაფერი ღირს. ფრთხილად ხაფანგებთან: ზოგი მოთამაშე თითქოს რამდენიმე ჯგუფში ჯდება.",
      "ყოველდღე ახალი დაფა ჩნდება, ყველასთვის ერთი და იგივე. ანგარიშის გარეშე წინა დაფებს თამაშობ; ანგარიშით — დღევანდელ დაფას და დღის რეიტინგს, სადაც ჯერ ნაპოვნი ჯგუფები ითვლება, მერე ყველაზე ცოტა შეცდომა, მერე დრო. დასრულების შემდეგ გააზიარე შენი ბადე. ნებისმიერი წინა დაფის ხელახლა თამაში შეიძლება.",
      "მეგობართან ეს 1-1-ია ხუთ დაფაზე. რიგრიგობით თამაშობთ და ყოველ სვლაზე ერთი მცდელობაა: მოხვედრა ან აცდენა. როცა სამი ჯგუფი უკვე გახსნილია, ვისაც სვლა აქვს, ბოლო კავშირს ოთხი ვარიანტიდან ასახელებს და სწორ პასუხზე ქულას იღებს. სასწორზე არაფერი დევს: არც ქოინები, არც RP.",
    ],
    es: [
      "Conexiones futboleras es un juego de agrupar futbolistas. Cada tablero muestra 16 jugadores que esconden cuatro grupos de cuatro, y cada grupo comparte una conexión. Tu trabajo es encontrar los cuatro grupos antes de quedarte sin errores.",
      "Elegí cuatro jugadores y tocá Enviar. Si comparten una conexión, el grupo queda fijo. Un intento fallido cuenta como un error, y si tres de tus cuatro son correctos te avisa «¡Te faltó uno!». Con cuatro errores se termina el tablero, y repetir un cuarteto que ya probaste no cuesta nada. Ojo con las trampas: hay jugadores que parecen entrar en más de un grupo.",
      "Cada día llega un tablero nuevo, el mismo para todos. Sin cuenta jugás los tableros anteriores; con tu cuenta jugás el tablero de hoy y entrás al ranking del día, que ordena por grupos encontrados, después por menos errores y después por tiempo. Al terminar, compartí tu grilla. Cualquier tablero anterior se puede rejugar.",
      "Con un amigo es un 1v1 en cinco tableros. Juegan por turnos y cada turno es un intento: acierto o fallo. Cuando ya salieron tres grupos, a quien le toca elige la última conexión entre cuatro opciones y gana un punto si acierta. No hay nada en juego: ni monedas ni RP.",
    ],
    tr: [
      "Futbol Connections, futbolcuları gruplama oyunudur. Her tahta, dörderli dört grubu saklayan 16 oyuncuyu gösterir ve her grubun ortak bir bağlantısı vardır. Görevin, hataların bitmeden dört grubu da bulmak.",
      "Dört oyuncu seç ve Gönder'e bas. Ortak bir bağlantıları varsa grup yerine kilitlenir. Yanlış bir deneme hata sayılır; dördünün üçü doğruysa “Bir eksik!” uyarısını alırsın. Dört hata tahtayı bitirir, daha önce denediğin bir dörtlü ise hata sayılmaz. Tuzaklara dikkat: bazı oyuncular birden fazla gruba uyuyor gibi görünür.",
      "Her gün herkes için aynı yeni bir tahta gelir. Hesapsız önceki tahtaları oynarsın; hesapla bugünün tahtasını oynar ve günün sıralamasına girersin. Sıralama önce bulunan gruplara, sonra en az hataya, sonra süreye göre yapılır. Bitirince ızgaranı paylaş. Geçmiş tahtaların hepsi tekrar oynanabilir.",
      "Bir arkadaşınla beş tahtalık bir 1v1 olur. Sırayla oynarsınız ve her tur tek bir denemedir: ya tutar ya tutmaz. Üç grup çıktığında sırası gelen oyuncu son bağlantıyı dört seçenek arasından seçer ve doğruysa bir puan alır. Riske giren bir şey yok: ne coin ne de RP.",
    ],
    ru: [
      "Футбольные связи — игра на группировку футболистов. На каждом поле 16 игроков, которые скрывают четыре группы по четыре, и у каждой группы есть своя связь. Твоя задача — найти все четыре группы, пока не закончились ошибки.",
      "Выбери четырёх игроков и нажми «Отправить». Если у них есть общая связь, группа закрепляется. Неверная попытка — это ошибка, а если правильны три из четырёх, ты увидишь «Почти! Одного не хватает». Четыре ошибки заканчивают поле, а уже пробованная четвёрка ничего не стоит. Остерегайся ловушек: некоторые игроки, кажется, подходят сразу к нескольким группам.",
      "Каждый день появляется новое поле, одинаковое для всех. Без аккаунта можно играть за прошлые дни; после входа доступны сегодняшнее поле и ежедневный рейтинг: сначала считаются найденные группы, затем меньшее число ошибок, затем время. В конце поделись сеткой. Любое прошлое поле можно переиграть.",
      "С другом это игра 1 на 1 на пяти полях. Вы ходите по очереди, и на ходу даётся одна попытка: попал или нет. Когда открыты три группы, игрок, чей ход, выбирает последнюю связь из четырёх вариантов и получает за это очко. На кону ничего нет: ни монет, ни RP.",
    ],
    pt: [
      "Conexões do futebol é um jogo de agrupar jogadores. Cada tabuleiro mostra 16 jogadores que escondem quatro grupos de quatro, e cada grupo tem uma conexão em comum. Seu objetivo é encontrar os quatro grupos antes de acabarem os erros.",
      "Escolha quatro jogadores e toque em Enviar. Se eles tiverem uma conexão em comum, o grupo fica travado. Uma tentativa errada conta como um erro, e se três dos seus quatro estiverem certos aparece “Faltou um!”. Quatro erros encerram o tabuleiro, e repetir um quarteto que você já tentou não custa nada. Cuidado com as armadilhas: alguns jogadores parecem servir para mais de um grupo.",
      "Um novo tabuleiro chega todos os dias, igual para todo mundo. Sem uma conta, você joga os tabuleiros anteriores; jogadores conectados recebem o tabuleiro de hoje e entram no ranking diário, que considera primeiro os grupos encontrados, depois os erros e depois o tempo. Quando terminar, compartilhe sua grade. Qualquer tabuleiro anterior pode ser jogado de novo.",
      "Com um amigo, é um 1v1 em cinco tabuleiros. Vocês se alternam, e cada vez é uma tentativa: acertando ou errando. Quando três grupos já saíram, quem está na vez escolhe a última conexão entre quatro opções e ganha um ponto se acertar. Não há nada em jogo: nem moedas nem RP.",
    ],
    de: [
      "Fußball Connections ist ein Gruppierungsspiel über Fußballer. Jedes Brett zeigt 16 Spieler, die vier Gruppen mit je vier Spielern verstecken, und jede Gruppe hat eine gemeinsame Verbindung. Finde alle vier Gruppen, bevor deine Fehler aufgebraucht sind.",
      "Wähle vier Spieler und tippe auf Abschicken. Haben sie eine gemeinsame Verbindung, rastet die Gruppe ein. Ein falscher Versuch kostet einen Fehler, und stimmen drei von vier, erscheint „Einer fehlt!“. Vier Fehler beenden das Brett, ein Vierer, den du schon versucht hast, kostet nichts. Vorsicht vor Fallen: Manche Spieler scheinen in mehr als eine Gruppe zu passen.",
      "Jeden Tag erscheint für alle dasselbe neue Brett. Ohne Konto spielst du die früheren Bretter; angemeldete Spieler bekommen das heutige Brett und die Tages-Rangliste, die zuerst die gefundenen Gruppen zählt, dann die wenigsten Fehler, dann die Zeit. Teile nach dem Spiel dein Raster. Jedes frühere Brett kannst du noch einmal spielen.",
      "Mit einem Freund wird es ein 1-gegen-1 über fünf Bretter. Ihr seid abwechselnd dran, und jeder Zug ist ein Versuch: Treffer oder Fehlschlag. Sind drei Gruppen gefunden, nennt der Spieler am Zug die letzte Verbindung aus vier Optionen und bekommt dafür einen Punkt. Es steht nichts auf dem Spiel: weder Münzen noch RP.",
    ],
    it: [
      "Connessioni di calcio è un gioco di raggruppamento sui calciatori. Ogni tabellone mostra 16 calciatori, divisi in quattro gruppi nascosti da quattro, ciascuno con un legame in comune. Trova tutti e quattro i gruppi prima di esaurire gli errori consentiti.",
      "Seleziona quattro calciatori e premi Invia. Se hanno un legame in comune, il gruppo viene confermato. Una scelta sbagliata costa un errore; se tre dei quattro calciatori sono corretti, vedrai “Te ne manca uno…”. Quattro errori terminano il tabellone, mentre riprovare un gruppo già tentato non costa nulla. Fai attenzione alle trappole: alcuni calciatori sembrano appartenere a più gruppi.",
      "Ogni giorno arriva un nuovo tabellone, uguale per tutti. Senza un account puoi giocare quelli dei giorni precedenti; se accedi, trovi il tabellone di oggi e la classifica giornaliera, ordinata in base ai gruppi trovati, poi agli errori commessi e infine al tempo. Quando hai finito, condividi la griglia. Puoi rigiocare qualsiasi tabellone passato.",
      "Con un amico è una sfida 1 contro 1 su cinque tabelloni. Giocate a turno e ogni turno è un tentativo: giusto o sbagliato. Quando restano tre gruppi, chi è di turno deve scegliere l’ultimo legame tra quattro opzioni per conquistare un punto. Non ci sono monete o RP in palio.",
    ],
    fr: [
      "Connections foot est un jeu de groupes de joueurs. Chaque plateau présente 16 joueurs répartis en 4 groupes cachés de 4, liés par un point commun. Trouve le point commun de chacun et complète les 4 groupes avant d’épuiser tes erreurs.",
      "Choisis 4 joueurs et appuie sur Valider. S’ils ont un point commun, le groupe est révélé. Une erreur te coûte une tentative ; si 3 de tes 4 choix sont corrects, le jeu indique « À un près… ». Quatre erreurs mettent fin au plateau ; un groupe déjà tenté ne coûte rien. Attention aux pièges : certains joueurs semblent appartenir à plusieurs groupes.",
      "Un nouveau plateau arrive chaque jour, identique pour tout le monde. Sans inscription, tu peux jouer aux précédents ; les joueurs connectés ont accès au plateau du jour et au classement quotidien, selon les groupes trouvés, puis le moins d’erreurs, puis le temps. À la fin, partage ton plateau. Tu peux rejouer n’importe quel plateau passé.",
      "Entre amis, affronte un autre joueur sur 5 plateaux. Vous jouez chacun votre tour et disposez d’un essai par tour : trouver un groupe ou non. Quand il ne reste que 3 groupes à trouver, le joueur dont c’est le tour nomme le dernier point commun parmi 4 options pour marquer un point. Rien à remporter : ni pièces ni RP.",
    ],
    el: [
      "Το Connections ποδοσφαίρου είναι παιχνίδι ομαδοποίησης ποδοσφαιριστών. Κάθε ταμπλό δείχνει 16 παίκτες που κρύβουν τέσσερις ομάδες των τεσσάρων, με ένα κοινό στοιχείο σε κάθε ομάδα. Βρες και τις τέσσερις πριν τελειώσουν οι προσπάθειές σου.",
      "Διάλεξε τέσσερις παίκτες και πάτησε Υποβολή. Αν έχουν κοινό στοιχείο, η ομάδα κλειδώνει. Η λάθος επιλογή κοστίζει μία προσπάθεια· αν τρεις από τους τέσσερις είναι σωστοί, θα δεις «Μία ακόμα…». Τέσσερις λάθος προσπάθειες τελειώνουν το ταμπλό, ενώ μια τετράδα που δοκίμασες ήδη δεν κοστίζει τίποτα. Πρόσεχε τις παγίδες: κάποιοι παίκτες μοιάζουν να ταιριάζουν σε περισσότερες από μία ομάδες.",
      "Κάθε μέρα εμφανίζεται νέο ταμπλό, ίδιο για όλους. Χωρίς λογαριασμό παίζεις τα προηγούμενα· οι συνδεδεμένοι παίκτες παίρνουν το σημερινό και τον ημερήσιο πίνακα κατάταξης, με σειρά τις ομάδες που βρήκαν, μετά τις λιγότερες λάθος προσπάθειες και τέλος τον χρόνο. Όταν τελειώσεις, κοινοποίησε το πλέγμα σου. Μπορείς να ξαναπαίξεις οποιοδήποτε παλιό ταμπλό.",
      "Με φίλο είναι 1v1 σε πέντε ταμπλό. Παίζετε εναλλάξ και κάθε σειρά είναι μία προσπάθεια: σωστή ή λάθος. Όταν έχουν βρεθεί τρεις ομάδες, ο παίκτης της σειράς διαλέγει τον τελευταίο κοινό σύνδεσμο από τέσσερις επιλογές και παίρνει έναν βαθμό. Δεν διακυβεύεται τίποτα: ούτε νομίσματα ούτε RP.",
    ],
  },
  "football-darts-501": {
    en: [
      "Football Darts 501 is darts played with footballers. You start on 501, and every dart is a footballer from the category of the day: his number in that category, such as appearances or goals, comes off your score. Name the players, watch the total fall and try to finish in as few darts as you can.",
      "You check out by landing anywhere from 0 down to −10, so you do not have to hit zero exactly. A number over 180 scores nothing, and going below −10 is a bust: the dart is used and your score stays where it was. A name that is not in the category also uses a dart without scoring. A name you already threw, one we cannot find, or one that fits more than one player costs nothing, so you just go again. A solo leg has 10 darts.",
      "There is one leg a day, with the same category for everyone. Without an account you play past days; signed-in players get today's game and the daily leaderboard, which ranks fewer darts first, then closer to 0. If you do not check out, the game tells you how many players could have from your final score, and their names appear when the day closes. Share your row of darts when you finish.",
      "With friends it is a room for 2 to 6 players. You take turns, each on your own 501, with a turn clock. After a checkout the round is finished and the player closest to 0 wins the leg; if nobody checks out, the lowest score takes it. Each player has 10 darts a leg, and the match is best of 3 legs. Over 180, past −10, a wrong name or time running out scores nothing.",
    ],
    ka: [
      "საფეხბურთო დარტსი 501 დარტსის თამაშია ფეხბურთელებით. იწყებ 501-დან და ყოველი ისარი დღის კატეგორიის ფეხბურთელია: ამ კატეგორიაში მისი რიცხვი, მაგალითად მატჩები ან გოლები, შენს ქულას აკლდება. დაასახელე მოთამაშეები, უყურე როგორ მცირდება ჯამი და სცადე რაც შეიძლება ცოტა ისრით დაასრულო.",
      "დასრულება 0-დან −10-მდე ნებისმიერ ქულაზე შეგიძლია, ამიტომ ზუსტად ნულზე დგომა აუცილებელი არ არის. 180-ზე მეტი რიცხვი ქულას არ გაძლევს, −10-ზე ქვემოთ ჩასვლა კი ბასტია: ისარი იხარჯება, ქულა იმავე ადგილას რჩება. კატეგორიაში არარსებული სახელიც ხარჯავს ისარს ქულის გარეშე. უკვე გაგზავნილი სახელი, სახელი, რომელიც ვერ ვიპოვეთ, ან რომელიც ერთზე მეტ მოთამაშეს ერგება, არაფერი ღირს და უბრალოდ ისევ ისვრი. სოლო ლეგში 10 ისარია.",
      "ლეგი დღეში ერთია, კატეგორია ყველასთვის ერთი და იგივეა. ანგარიშის გარეშე წინა დღეებს თამაშობ; ანგარიშით — დღევანდელ თამაშს და დღის რეიტინგს, სადაც ჯერ ნაკლები ისარი ითვლება, მერე 0-თან სიახლოვე. თუ ვერ დაასრულე, თამაში გეტყვის, შენი საბოლოო ქულიდან რამდენ მოთამაშეს შეეძლო დასრულება; მათი სახელები დღის დახურვისას გამოჩნდება. დასრულების შემდეგ გააზიარე შენი ისრების რიგი.",
      "მეგობრებთან ერთად ოთახია 2-დან 6 მოთამაშემდე. რიგრიგობით ისვრით, თითოეული საკუთარ 501-ზე, და ყოველ სვლას საათი აქვს. დასრულების შემდეგ რაუნდი სრულდება და ლეგს იგებს ის, ვინც 0-თან ყველაზე ახლოსაა; თუ არავინ დაასრულა, ყველაზე დაბალი ქულა იღებს. თითოეულ მოთამაშეს ლეგზე 10 ისარი აქვს და მატჩი 3 ლეგიდან საუკეთესოა. 180-ზე მეტი, −10-ზე ქვემოთ, არასწორი სახელი ან დროის ამოწურვა ქულას არ იძლევა.",
    ],
    es: [
      "Dardos futboleros 501 es un juego de dardos con futbolistas. Empezás en 501 y cada dardo es un futbolista de la categoría del día: su número en esa categoría, por ejemplo partidos o goles, se resta de tu puntaje. Nombrá jugadores, mirá cómo baja el total y tratá de cerrar con la menor cantidad de dardos posible.",
      "Cerrás si quedás entre 0 y −10, así que no hace falta clavar el cero exacto. Un número de más de 180 no suma, y si te pasás de −10 el dardo se gasta y tu puntaje queda como estaba. Un nombre que no está en la categoría también gasta un dardo sin sumar. Un nombre que ya tiraste, uno que no encontramos o uno que encaja con más de un jugador no cuesta nada: volvés a tirar. Una partida individual tiene 10 dardos.",
      "Hay una partida por día, con la misma categoría para todos. Sin cuenta jugás los días anteriores; con tu cuenta jugás el juego de hoy y entrás al ranking del día, que ordena primero por menos dardos y después por cercanía a 0. Si no cerrás, el juego te dice cuántos jugadores habrían cerrado desde tu puntaje final, y sus nombres aparecen cuando termina el día. Al terminar, compartí tu fila de dardos.",
      "Con amigos es una sala de 2 a 6 jugadores. Tiran por turnos, cada uno sobre su propio 501, con un reloj por turno. Después de un cierre se termina la ronda y gana la manga quien está más cerca de 0; si nadie cierra, se la lleva el puntaje más bajo. Cada jugador tiene 10 dardos por manga y el partido es al mejor de 3 mangas. Más de 180, pasarte de −10, un nombre que no vale o quedarte sin tiempo no suma.",
    ],
    tr: [
      "Futbol Dart Oyunu 501, futbolcularla oynanan bir dart oyunudur. 501'den başlarsın ve her ok, günün kategorisinden bir futbolcudur: o kategorideki sayısı, örneğin maç ya da gol, puanından düşer. Futbolcuları söyle, toplamın düşmesini izle ve olabildiğince az okla bitirmeye çalış.",
      "0 ile −10 arasında bir yere inersen bitirirsin, yani tam sıfıra denk gelmen gerekmez. 180'in üstündeki sayı puan getirmez, −10'un altına inmek ise bust'tır: ok harcanır, puanın olduğu yerde kalır. Kategoride olmayan bir isim de puan getirmeden bir ok harcar. Daha önce attığın, bulamadığımız ya da birden fazla oyuncuya uyan bir isim hiçbir şeye mal olmaz; tekrar atarsın. Tek kişilik bir leg 10 oktur.",
      "Günde bir leg vardır ve kategori herkes için aynıdır. Hesapsız önceki günleri oynarsın; hesapla bugünün oyununu oynar ve günün sıralamasına girersin. Sıralama önce daha az oka, sonra 0'a yakınlığa göre yapılır. Bitiremezsen oyun, son puanından kaç oyuncunun bitirebileceğini söyler; isimler gün kapanınca görünür. Bitirince ok sıranı paylaş.",
      "Arkadaşlarınla 2 ile 6 oyunculu bir oda kurarsın. Sırayla, herkes kendi 501'ine atar ve her tur için bir süre vardır. Biri bitirince tur tamamlanır ve 0'a en yakın olan leg'i alır; kimse bitiremezse en düşük puan alır. Her oyuncunun leg başına 10 oku vardır ve maç 3 leg'in en iyisidir. 180 üstü, −10 altı, geçersiz isim ya da süre dolması puan getirmez.",
    ],
    ru: [
      "Футбольный дартс 501 — это дартс с футболистами. Ты начинаешь с 501, и каждый дротик — футболист из категории дня: его число в этой категории, например матчи или голы, вычитается из твоих очков. Называй игроков, смотри, как тает сумма, и старайся закрыть как можно меньшим числом дротиков.",
      "Закрыть можно в любой точке от 0 до −10, так что точно в ноль попадать не обязательно. Число больше 180 не даёт очков, а уход ниже −10 — перебор: дротик потрачен, очки остаются прежними. Имя, которого нет в категории, тоже тратит дротик без очков. Уже названное имя, имя, которое мы не нашли, или подходящее сразу нескольким игрокам ничего не стоит: просто бросаешь снова. В одиночном леге 10 дротиков.",
      "Лег в день, и категория у всех одна. Без аккаунта можно играть за прошлые дни; после входа доступны сегодняшняя игра и ежедневный рейтинг, где сначала считается меньшее число дротиков, затем близость к 0. Если закрыть не удалось, игра подскажет, сколько игроков могли бы закрыть с твоего итогового счёта, а их имена появятся, когда день закроется. В конце поделись своим рядом дротиков.",
      "С друзьями это комната на 2–6 игроков. Бросаете по очереди, каждый на своём 501, и на ход есть таймер. После закрытия круг доигрывается, и лег берёт тот, кто ближе к 0; если никто не закрыл, его забирает наименьший остаток. У каждого по 10 дротиков на лег, матч идёт до 2 побед из 3. Больше 180, ниже −10, неверное имя или вышедшее время очков не дают.",
    ],
    pt: [
      "Dardos de futebol 501 é um jogo de dardos com jogadores de futebol. Você começa no 501, e cada dardo é um jogador da categoria do dia: o número dele nessa categoria, como jogos ou gols, sai da sua pontuação. Cite jogadores, veja o total cair e tente fechar com o menor número de dardos possível.",
      "Você fecha ao parar entre 0 e −10, então não precisa acertar o zero exato. Um número acima de 180 não pontua, e passar de −10 é estouro: o dardo é gasto e a pontuação fica onde estava. Um nome que não está na categoria também gasta um dardo sem pontuar. Um nome que você já lançou, um que não encontramos ou um que serve para mais de um jogador não custa nada: você joga de novo. Uma partida individual tem 10 dardos.",
      "Há uma partida por dia, com a mesma categoria para todos. Sem uma conta, você joga os dias anteriores; jogadores conectados recebem o jogo de hoje e entram no ranking diário, que considera primeiro menos dardos e depois a proximidade de 0. Se você não fechar, o jogo diz quantos jogadores teriam fechado a partir da sua pontuação final, e os nomes aparecem quando o dia acaba. Ao terminar, compartilhe sua fileira de dardos.",
      "Com amigos, é uma sala de 2 a 6 jogadores. Cada um joga na sua vez, no seu próprio 501, com um relógio por jogada. Depois de um fechamento, a rodada termina e leva o leg quem estiver mais perto de 0; se ninguém fechar, vence a menor pontuação. Cada jogador tem 10 dardos por leg, e a partida é melhor de 3 legs. Mais de 180, passar de −10, nome inválido ou tempo esgotado não pontuam.",
    ],
    de: [
      "Fußball-Darts 501 ist Darts mit Fußballern. Du startest bei 501, und jeder Pfeil ist ein Spieler aus der Kategorie des Tages: seine Zahl in dieser Kategorie, etwa Spiele oder Tore, wird von deinem Punktestand abgezogen. Nenne Spieler, sieh zu, wie die Summe sinkt, und versuche, mit möglichst wenigen Pfeilen auszuchecken.",
      "Ausgecheckt hast du, sobald du zwischen 0 und −10 landest, du musst die Null also nicht genau treffen. Eine Zahl über 180 zählt nichts, und unter −10 zu rutschen ist ein Bust: Der Pfeil ist verbraucht, dein Punktestand bleibt. Auch ein Name, der nicht in der Kategorie ist, verbraucht einen Pfeil, ohne zu zählen. Ein Name, den du schon geworfen hast, einer, den wir nicht finden, oder einer, der auf mehrere Spieler passt, kostet nichts: Du wirfst einfach noch einmal. Ein Einzel-Leg hat 10 Pfeile.",
      "Es gibt ein Leg pro Tag, mit derselben Kategorie für alle. Ohne Konto spielst du frühere Tage; angemeldete Spieler bekommen das heutige Spiel und die Tages-Rangliste, die zuerst die wenigsten Pfeile zählt, dann die Nähe zu 0. Checkst du nicht aus, sagt dir das Spiel, wie viele Spieler von deinem Endstand aus ausgecheckt hätten; ihre Namen erscheinen, wenn der Tag endet. Teile am Ende deine Pfeilreihe.",
      "Mit Freunden gibt es einen Raum für 2 bis 6 Spieler. Ihr werft abwechselnd, jeder auf seine eigenen 501, mit einer Uhr pro Zug. Nach einem Checkout wird die Runde zu Ende gespielt, und wer am nächsten an 0 ist, gewinnt das Leg; checkt niemand aus, bekommt es der niedrigste Punktestand. Jeder Spieler hat 10 Pfeile pro Leg, gespielt wird Best of 3. Über 180, unter −10, ein falscher Name oder abgelaufene Zeit zählen nichts.",
    ],
    it: [
      "Darts di calcio 501 è una partita a freccette con i calciatori. Parti da 501 e ogni freccetta corrisponde a un calciatore della categoria del giorno: il suo dato in quella categoria, come le presenze o i gol, viene sottratto dal tuo punteggio. Indovina i calciatori, guarda il totale scendere e prova a chiudere la partita con il minor numero di freccette possibile.",
      "Puoi chiudere la leg arrivando a un punteggio compreso tra 0 e −10: non devi centrare esattamente lo zero. Un numero superiore a 180 non fa punti e scendere sotto −10 è un fuori limite: consumi la freccetta, ma il punteggio resta quello di prima. Anche un nome che non appartiene alla categoria consuma una freccetta senza fare punti. Se il nome è già stato usato, non riusciamo a trovarlo o può indicare più calciatori, non costa nulla e puoi riprovare. Una leg in solitaria prevede 10 freccette.",
      "C’è una leg al giorno, con la stessa categoria per tutti. Senza un account puoi giocare le giornate passate; se accedi, trovi la partita di oggi e la classifica giornaliera, ordinata prima in base al minor numero di freccette e poi al punteggio più vicino a 0. Se non chiudi la partita, il gioco ti dice quanti calciatori avrebbero potuto corrispondere al tuo punteggio finale; i loro nomi appariranno alla chiusura della giornata. Quando hai finito, condividi la tua serie di freccette.",
      "La stanza è per 2-6 giocatori. Giocate a turno, ognuno con il proprio punteggio di 501 e un timer per il turno. Dopo una chiusura la manche termina e vince la leg chi ha il punteggio più vicino a 0; se nessuno chiude, vince chi ha il punteggio più basso. Ogni giocatore ha 10 freccette per leg e la partita è al meglio delle 3 leg. Un punteggio sopra 180, sotto −10, un nome errato o il tempo scaduto non fanno punti.",
    ],
    fr: [
      "Fléchettes foot 501 se joue avec des joueurs de foot. Tu commences à 501 ; à chaque fléchette, cite un joueur de la catégorie du jour. Sa valeur dans cette catégorie, par exemple ses apparitions ou ses buts, est déduite de ton score. Trouve des joueurs, fais baisser le total et essaie de terminer en un minimum de fléchettes.",
      "Tu termines la manche en atteignant un score de 0 à −10 : pas besoin de finir exactement à zéro. Une valeur supérieure à 180 ne rapporte rien ; si tu descends sous −10, ton tour est annulé : la fléchette est utilisée et ton score reste inchangé. Un joueur absent de la catégorie utilise aussi une fléchette sans rapporter de points. Un nom déjà cité, introuvable ou qui correspond à plusieurs joueurs ne consomme pas de fléchette : tu peux réessayer. Une manche en solo comporte 10 fléchettes.",
      "Une manche est proposée chaque jour, avec la même catégorie pour tout le monde. Sans inscription, tu peux jouer aux jours précédents ; les joueurs connectés ont accès au défi du jour et au classement quotidien, où les scores sont classés en donnant la priorité au moins de fléchettes, puis au score le plus proche de 0. Si tu ne termines pas, le jeu t’indique combien de joueurs auraient pu correspondre à ton score final ; leurs noms apparaissent à la clôture de la journée. À la fin, partage ton parcours de fléchettes.",
      "Entre amis, crée un salon pour 2 à 6 joueurs. Vous jouez à tour de rôle, chacun avec son propre total de 501 points et un chrono par tour. Dès qu’un joueur termine, la manche s’achève et celui dont le score est le plus proche de 0 la remporte ; si personne ne termine, le score le plus bas l’emporte. Chaque joueur a 10 fléchettes par manche et le match se joue au meilleur des 3 manches. Une valeur supérieure à 180, un score inférieur à −10, un nom incorrect ou la fin du chrono ne rapporte rien.",
    ],
    el: [
      "Τα Ποδοσφαιρικά βελάκια 501 παίζονται με ποδοσφαιριστές. Ξεκινάς από το 501 και κάθε βελάκι είναι ένας παίκτης από την κατηγορία της ημέρας: ο αριθμός του σε αυτή την κατηγορία, όπως συμμετοχές ή γκολ, αφαιρείται από τη βαθμολογία σου. Βρες παίκτες, δες το σύνολο να πέφτει και προσπάθησε να τελειώσεις με όσο το δυνατόν λιγότερα βελάκια.",
      "Κερδίζεις όταν φτάσεις από το 0 ως το −10, οπότε δεν χρειάζεται να πετύχεις ακριβώς το μηδέν. Αριθμός πάνω από 180 δεν δίνει βαθμούς, ενώ κάτω από −10 σημαίνει άκυρη βολή: χάνεις το βελάκι και η βαθμολογία σου μένει ίδια. Όνομα που δεν ανήκει στην κατηγορία επίσης καταναλώνει βελάκι χωρίς βαθμούς. Αν έχεις ήδη ρίξει αυτό το όνομα, δεν μπορούμε να το βρούμε ή ταιριάζει σε περισσότερους από έναν παίκτες, δεν κοστίζει τίποτα και συνεχίζεις. Η ατομική προσπάθεια έχει 10 βελάκια.",
      "Υπάρχει ένας γύρος την ημέρα, με την ίδια κατηγορία για όλους. Χωρίς λογαριασμό παίζεις τις προηγούμενες ημέρες· οι συνδεδεμένοι παίκτες παίρνουν το σημερινό παιχνίδι και τον ημερήσιο πίνακα κατάταξης, όπου προηγούνται όσοι χρειάστηκαν λιγότερα βελάκια και μετά όσοι έμειναν πιο κοντά στο 0. Αν δεν κερδίσεις, το παιχνίδι δείχνει πόσοι παίκτες θα μπορούσαν να βρεθούν από την τελική βαθμολογία σου και τα ονόματά τους εμφανίζονται όταν κλείσει η ημέρα. Κοινοποίησε τη σειρά των βελών σου όταν τελειώσεις.",
      "Με φίλους παίζετε σε δωμάτιο για 2 έως 6 παίκτες. Παίζετε εναλλάξ, ο καθένας με το δικό του 501 και χρονόμετρο σειράς. Μετά από νίκη τελειώνει ο γύρος και κερδίζει όποιος είναι πιο κοντά στο 0· αν δεν κερδίσει κανείς, παίρνει τον γύρο όποιος έχει τη χαμηλότερη βαθμολογία. Κάθε παίκτης έχει 10 βελάκια ανά γύρο και ο αγώνας είναι καλύτερος των 3 γύρων. Πάνω από 180, κάτω από −10, λάθος όνομα ή λήξη χρόνου δεν δίνουν βαθμούς.",
    ],
  },
  "football-draft-game": {
    en: [
      "Football Draft is a squad-building game played with real football history. Each turn you spin a real club and season and sign one of its players, and you repeat that until you have a full XI of 11. Then your team plays a simulated league season, and the table tells you how well you built it.",
      "You play with a transfer budget: you buy your XI with €300M. Better players cost more, so a lower-rated bargain can be the smart buy, and a 50-rated academy kid is always free. Spend it all on stars and the rest of your XI pays for it.",
      "A new daily draft arrives every day, with the same draws for everyone and one leaderboard. Without an account you play past days; signed-in players get today's draft and the leaderboard. After you have played today you can open any team on the leaderboard and play your XI against it. In free play you choose your league (Premier League, LaLiga, Serie A, Bundesliga or Ligue 1), era and formation.",
      "With friends there are two ways to play. Challenge a friend on the same draws and compare what you each built, or open a live room of 2 to 6, where a player taken is gone for everyone else. Team against team is decided over two legs, home and away. Football Draft is free to play in your browser, with no download.",
    ],
    ka: [
      "ფეხბურთის დრაფტი გუნდის აწყობის თამაშია ფეხბურთის ნამდვილი ისტორიით. ყოველ სვლაზე ატრიალებ ნამდვილ კლუბსა და სეზონს და იყვან მის ერთ ფეხბურთელს, სანამ 11-კაციანი გუნდი არ შეივსება. შემდეგ შენი გუნდი ლიგის სიმულირებულ სეზონს თამაშობს და ცხრილი გაჩვენებს, რამდენად კარგად ააწყვე ის.",
      "თამაშობ სატრანსფერო ბიუჯეტით: შენს 11-ს €300M-ით ყიდულობ. უკეთესი ფეხბურთელები უფრო ძვირია, ამიტომ დაბალი რეიტინგის იაფი ვარიანტი შეიძლება ჭკვიანური შენაძენი იყოს, 50 რეიტინგის აკადემიელი კი ყოველთვის უფასოა. თუ ყველაფერს ვარსკვლავებზე დახარჯავ, დანარჩენი პოზიციებისთვის თანხა აღარ დაგრჩება.",
      "ყოველდღე ახალი დრაფტია, ყველასთვის ერთი და იგივე დატრიალებებით და ერთი საერთო რეიტინგით. ანგარიშის გარეშე წინა დღეებს თამაშობ; ანგარიშში შესვლის შემდეგ დღევანდელ დრაფტსაც ითამაშებ და რეიტინგშიც მოხვდები. დღევანდელის თამაშის შემდეგ შეგიძლია რეიტინგის ნებისმიერი გუნდი გახსნა და მის წინააღმდეგ შენი 11-ით ითამაშო. თავისუფალ თამაშში შენ ირჩევ ლიგას (Premier League, LaLiga, Serie A, Bundesliga ან Ligue 1), ეპოქას და სქემას.",
      "მეგობრებთან თამაშის ორი გზა არსებობს. გამოიწვიე მეგობარი იმავე დატრიალებებზე და შეადარეთ თქვენი გუნდები, ან გახსენი ცოცხალი ოთახი 2-დან 6 მოთამაშემდე, სადაც აყვანილი ფეხბურთელი სხვისთვის აღარ არის ხელმისაწვდომი. გუნდებს შორის გამარჯვებული ორი მატჩის ჯამით ვლინდება, შინ და გასვლაზე. თამაში უფასოა, ბრაუზერში მუშაობს და ჩამოტვირთვა არ სჭირდება.",
    ],
    es: [
      "Draft futbolero es un juego de armar plantel con la historia real del fútbol. En cada turno girás un club y una temporada reales y fichás a uno de sus jugadores, hasta completar tu once. Después tu equipo juega una temporada de liga simulada y la tabla te dice qué tan bien lo armaste.",
      "Jugás con presupuesto de fichajes: comprás tu once con 300 milioni di euro. Los mejores jugadores cuestan más, así que una ganga con menos valoración puede ser la compra inteligente, y un juvenil de 50 siempre es gratis. Si gastás todo en estrellas, el resto del once lo paga.",
      "Cada día hay un draft nuevo, con los mismos giros para todos y un ranking. Sin cuenta jugás los días anteriores; con tu cuenta jugás el draft de hoy y entrás al ranking. Cuando ya jugaste el de hoy, podés abrir cualquier equipo del ranking y jugar tu once contra él. En juego libre elegís la liga (Premier League, LaLiga, Serie A, Bundesliga o Ligue 1), la época y la formación.",
      "Con amigos hay dos formas de jugar. Desafiá a un amigo con los mismos giros y comparen lo que armó cada uno, o abrí una sala en vivo de 2 a 6 jugadores, donde un futbolista elegido ya no está disponible para los demás. Los cruces de equipo contra equipo se definen a dos partidos, ida y vuelta. Es gratis, se juega en el navegador y no hay nada que descargar.",
    ],
    tr: [
      "Futbol Draftı, gerçek futbol tarihiyle oynanan bir kadro kurma oyunudur. Her turda gerçek bir kulüp ve sezon çevirir, o kadrodan bir oyuncu alırsın; bunu ilk 11'in tamamlanana kadar sürdürürsün. Sonra takımın simüle edilen bir lig sezonu oynar ve puan durumu kadroyu ne kadar iyi kurduğunu gösterir.",
      "Transfer bütçesiyle oynarsın: ilk 11'ini €300M ile alırsın. İyi oyuncular daha pahalıdır, bu yüzden reytingi düşük bir kelepir akıllıca bir alım olabilir; 50 reytingli altyapı oyuncusu ise her zaman ücretsizdir. Hepsini yıldızlara harcarsan ilk 11'in kalanı bedelini öder.",
      "Her gün yeni bir draft gelir; çevirmeler herkes için aynıdır ve tek bir sıralama vardır. Hesapsız önceki günleri oynarsın; hesapla bugünün draftını oynar ve sıralamaya girersin. Bugünkünü oynadıktan sonra sıralamadaki herhangi bir takımı açıp ilk 11'inle ona karşı oynayabilirsin. Serbest oyunda ligi (Premier League, LaLiga, Serie A, Bundesliga veya Ligue 1), dönemi ve dizilişi sen seçersin.",
      "Arkadaşlarınla iki şekilde oynayabilirsin. Bir arkadaşına aynı çevirmelerde meydan oku ve kurduğunuz takımları karşılaştırın ya da 2 ile 6 oyunculu canlı bir oda aç; orada alınan oyuncu başkasına kalmaz. Takım takıma eşleşmeler iç saha ve deplasman olmak üzere iki maçta belirlenir. Oyun ücretsizdir, tarayıcıda oynanır ve indirme gerektirmez.",
    ],
    ru: [
      "Футбольный драфт: игра о сборке состава на реальной футбольной истории. На каждом ходу ты крутишь реальный клуб и сезон и берёшь одного из его игроков, пока не соберёшь полный состав из 11. Затем твоя команда играет симулированный сезон в лиге, а таблица показывает, насколько удачно ты её собрал.",
      "Ты играешь с трансферным бюджетом: покупаешь состав на €300 млн. Лучшие игроки стоят дороже, поэтому недорогой игрок с рейтингом пониже может оказаться умной покупкой, а воспитанник академии с рейтингом 50 всегда бесплатен. Потратишь всё на звёзд, и за это заплатит остальной состав.",
      "Каждый день выходит новый драфт: прокруты одинаковы для всех, а рейтинг общий. Без аккаунта ты играешь за прошлые дни, а с аккаунтом доступны сегодняшний драфт и рейтинг. Сыграв сегодняшний драфт, можно открыть любую команду из рейтинга и сыграть против неё своим составом. В свободной игре ты выбираешь лигу (Premier League, LaLiga, Serie A, Bundesliga или Ligue 1), эпоху и схему.",
      "С друзьями можно играть двумя способами. Брось другу вызов на тех же прокрутах и сравните, кто что собрал, или открой живую комнату на 2–6 игроков, где взятый игрок уже никому не достанется. Противостояния команд решаются в двух матчах, дома и в гостях. Игра бесплатная, работает в браузере, скачивать ничего не нужно.",
    ],
    pt: [
      "Draft de futebol é um jogo de montar elenco com a história real do futebol. A cada rodada você gira um clube e uma temporada reais e contrata um dos jogadores, até fechar um time completo de 11. Depois, seu time joga uma temporada simulada da liga, e a tabela mostra se você montou bem.",
      "Você joga com orçamento de transferências: compra seu time com €300M. Jogadores melhores custam mais, então uma pechincha com nota menor pode ser a compra certa, e um garoto da base com nota 50 é sempre de graça. Gaste tudo em estrelas e o resto do time paga a conta.",
      "Todo dia tem um draft novo, com os mesmos giros para todos e um ranking. Sem conta, você joga os dias anteriores; com uma conta, joga o draft de hoje e entra no ranking. Depois de jogar o de hoje, você pode abrir qualquer time do ranking e jogar com o seu contra ele. No jogo livre, você escolhe a liga (Premier League, LaLiga, Serie A, Bundesliga ou Ligue 1), a época e a formação.",
      "Com amigos, há dois jeitos de jogar. Desafie um amigo nos mesmos giros e comparem os times, ou abra uma sala ao vivo de 2 a 6 jogadores, onde um jogador escolhido não fica disponível para mais ninguém. Time contra time se decide em dois jogos, ida e volta. É grátis, roda no navegador e não precisa baixar nada.",
    ],
    de: [
      "Fußball-Draft ist ein Spiel, in dem du aus echter Fußballgeschichte einen Kader baust. In jedem Zug drehst du einen echten Verein und eine Saison und verpflichtest einen seiner Spieler, bis deine Elf komplett ist. Dann spielt dein Team eine simulierte Ligasaison, und die Tabelle zeigt dir, wie gut du gebaut hast.",
      "Du spielst mit einem Transferbudget: Du kaufst deine Elf für 300 Mio. €. Bessere Spieler kosten mehr, ein Schnäppchen mit niedrigerer Wertung kann also der kluge Kauf sein, und ein Jugendspieler mit Wertung 50 ist immer gratis. Gibst du alles für Stars aus, zahlt der Rest deiner Elf dafür.",
      "Jeden Tag gibt es einen neuen Draft, mit denselben Drehs für alle und einer Rangliste. Ohne Konto spielst du frühere Tage; angemeldete Spieler bekommen den heutigen Draft und die Rangliste. Hast du heute gespielt, kannst du jedes Team der Rangliste öffnen und mit deiner Elf dagegen antreten. Im freien Spiel wählst du Liga (Premier League, LaLiga, Serie A, Bundesliga oder Ligue 1), Ära und Formation.",
      "Mit Freunden gibt es zwei Wege. Fordere einen Freund mit denselben Drehs heraus und vergleicht, was jeder gebaut hat, oder öffne einen Live-Raum für 2 bis 6 Spieler, in dem ein vergebener Spieler für alle anderen weg ist. Team gegen Team wird in Hin- und Rückspiel entschieden. Das Spiel ist kostenlos, läuft im Browser und braucht keinen Download.",
    ],
    it: [
      "Draft di calcio è un gioco di costruzione della rosa basato sulla storia reale del calcio. A ogni turno estrai un club e una stagione reali e ingaggi uno dei suoi calciatori; ripeti finché non hai una formazione titolare completa di 11. Poi la tua squadra disputa una stagione simulata e la classifica mostra quanto bene hai costruito la rosa.",
      "Hai un budget di mercato: acquista la tua formazione titolare con 300 milioni di euro. I calciatori più forti costano di più, quindi un affare con una valutazione più bassa può essere la scelta migliore; un giovane del vivaio valutato 50 è sempre gratis. Se spendi tutto per le stelle, il resto della formazione ne risente.",
      "Ogni giorno trovi un nuovo draft, con gli stessi sorteggi per tutti e un’unica classifica. Senza un account puoi giocare le giornate passate; se accedi, trovi il draft di oggi e la classifica. Dopo aver giocato quello di oggi, puoi aprire qualsiasi squadra in classifica e sfidarla con la tua formazione titolare. Nella partita libera scegli il campionato — Premier League, LaLiga, Serie A, Bundesliga o Ligue 1 — l’epoca e il modulo.",
      "Con gli amici ci sono due modi per giocare. Sfida un amico con gli stessi sorteggi e confronta le squadre che avete costruito, oppure apri una stanza in tempo reale per 2-6 giocatori, in cui un calciatore scelto non è più disponibile per gli altri. La sfida tra squadre si decide su due partite, andata e ritorno. Draft di calcio è gratis nel browser, senza bisogno di scaricare nulla.",
    ],
    fr: [
      "Draft foot est un jeu de construction d’effectif avec la vraie histoire du foot. À chaque tour, tu fais tourner un vrai club et une saison et tu recrutes l’un de ses joueurs, jusqu’à former un onze complet. Ton équipe joue ensuite une saison de championnat simulée, et le classement te dit si tu l’as bien construite.",
      "Tu joues avec un budget transferts : tu achètes ton onze avec 300 M€. Les meilleurs joueurs coûtent plus cher, donc une bonne affaire moins bien notée peut être le bon achat, et un jeune du centre de formation noté 50 est toujours gratuit. Dépense tout pour des stars et le reste de ton onze en paie le prix.",
      "Chaque jour, un nouveau draft arrive, avec les mêmes tirages pour tout le monde et un classement. Sans compte, tu joues aux jours précédents ; avec un compte, tu accèdes au draft du jour et au classement. Une fois le draft du jour joué, tu peux ouvrir n’importe quelle équipe du classement et l’affronter avec ton onze. En mode libre, tu choisis le championnat (Premier League, LaLiga, Serie A, Bundesliga ou Ligue 1), l’époque et la formation.",
      "Entre amis, il y a deux façons de jouer. Défie un ami sur les mêmes tirages et comparez vos équipes, ou ouvre un salon en direct de 2 à 6 joueurs, où un joueur pris n’est plus disponible pour les autres. Équipe contre équipe se joue sur deux matchs, aller et retour. Le jeu est gratuit, se joue dans le navigateur et ne demande aucun téléchargement.",
    ],
    el: [
      "Το Football Draft είναι παιχνίδι δημιουργίας ρόστερ με πραγματική ποδοσφαιρική ιστορία. Σε κάθε σειρά η κλήρωση δείχνει έναν πραγματικό σύλλογο και σεζόν και αποκτάς έναν από τους παίκτες του· συνεχίζεις ώσπου να έχεις ενδεκάδα 11 παικτών. Έπειτα η ομάδα σου παίζει μια προσομοιωμένη σεζόν πρωταθλήματος και η βαθμολογία δείχνει πόσο καλά τη συγκρότησες.",
      "Παίζεις με μεταγραφικό προϋπολογισμό: φτιάχνεις ενδεκάδα με 300 εκατ. €. Οι καλύτεροι παίκτες κοστίζουν περισσότερα, οπότε ένας παίκτης με χαμηλότερη βαθμολογία και καλή τιμή μπορεί να είναι έξυπνη επιλογή, ενώ ένας παίκτης ακαδημίας με βαθμολογία 50 είναι πάντα δωρεάν. Αν τα ξοδέψεις όλα σε σταρ, το πληρώνει η υπόλοιπη ενδεκάδα.",
      "Κάθε μέρα εμφανίζεται νέο καθημερινό draft, με τις ίδιες κληρώσεις για όλους και κοινό πίνακα κατάταξης. Χωρίς λογαριασμό παίζεις προηγούμενες ημέρες· οι συνδεδεμένοι παίκτες παίρνουν το σημερινό draft και τον πίνακα κατάταξης. Αφού παίξεις το σημερινό, μπορείς να ανοίξεις οποιαδήποτε ομάδα στον πίνακα και να παίξεις την ενδεκάδα σου απέναντί της. Στο ελεύθερο παιχνίδι διαλέγεις πρωτάθλημα (Premier League, La Liga, Serie A, Bundesliga ή Ligue 1), εποχή και σχηματισμό.",
      "Με φίλους υπάρχουν δύο τρόποι παιχνιδιού. Προκάλεσε έναν φίλο με τις ίδιες κληρώσεις και συγκρίνετε τις ομάδες που φτιάξατε ή άνοιξε ζωντανό δωμάτιο για 2 έως 6 παίκτες, όπου όποιος επιλεγεί δεν είναι διαθέσιμος στους υπόλοιπους. Οι ομάδες αναμετρώνται σε δύο αγώνες, εντός και εκτός έδρας. Το Football Draft παίζεται δωρεάν στον browser, χωρίς λήψη.",
    ],
  },
  "last-answer-standing": {
    en: [
      "Last Answer Standing is a list game. Every day there are five football categories, and each one is a closed list: a World Cup squad, every Copa Libertadores champion, a club's top scorers. You name answers one after another and every correct answer is worth a point.",
      "The clock is the twist. Your first answer gets 20 seconds, and every answer you name shortens the next clock, down to 6 seconds. Three misses in a row or a clock that runs out ends the category. Name the entire list and you earn a +5 bonus on top of the points.",
      "New categories arrive every day at midnight Argentina time. Without an account you play the previous days and see every answer; signed-in players get today's categories, one ranked run on the daily leaderboard and their streak. At the end you get five coloured squares to share: yellow for a whole list, green for half or more, blue for some and black for none.",
      "You can also play Last Answer Standing 1v1 against a friend online, like on the streams: send them the room link and take turns naming answers from the same list. Whoever is left standing wins the category, and the first to win 3 categories wins the duel.",
    ],
    ka: [
      "„ბოლომდე დარჩენილი“ სიების თამაშია. ყოველდღე ხუთი საფეხბურთო კატეგორიაა და თითოეული დახურული სიაა: მსოფლიო ჩემპიონატის შემადგენლობა, ლიბერტადორესის ყველა ჩემპიონი, კლუბის ბომბარდირები. ასახელებ პასუხებს სათითაოდ და ყოველი სწორი პასუხი ერთი ქულაა.",
      "საათი აძნელებს თამაშს. პირველ პასუხზე 20 წამი გაქვს, ყოველი დასახელებული პასუხი შემდეგ საათს ამოკლებს — 6 წამამდე. სამი შეცდომა ზედიზედ ან ამოწურული დრო კატეგორიას ამთავრებს. მთელი სიის დასახელება ქულებს +5 ბონუსს უმატებს.",
      "ახალი კატეგორიები ყოველდღე შუაღამისას ჩნდება (არგენტინის დროით). ანგარიშის გარეშე წინა დღეებს თამაშობ და ყველა პასუხს ხედავ; ანგარიშით — დღევანდელს, დღის რეიტინგს და სერიას. ბოლოს ხუთი ფერადი კვადრატი გეძლევა გასაზიარებლად: ყვითელი — სრული სია, მწვანე — ნახევარი ან მეტი, ლურჯი — რამდენიმე, შავი — არცერთი.",
      "„ბოლომდე დარჩენილი“ მეგობართან ერთადაც ითამაშება ონლაინ, პირისპირ, როგორც სტრიმებზე: გაუგზავნე ოთახის ბმული და რიგრიგობით დაასახელეთ პასუხები ერთი და იმავე სიიდან. ვინც ბოლომდე დარჩება, კატეგორიას იგებს, ხოლო პირველი, ვინც 3 კატეგორიას მოიგებს, დუელს იგებს.",
    ],
    es: [
      "Último en pie futbolero es un juego de listas. Cada día hay cinco categorías futboleras y cada una es una lista cerrada: un plantel mundialista, todos los campeones de la Copa Libertadores, los goleadores de un club. Nombrás respuestas una tras otra y cada acierto vale un punto.",
      "El reloj es lo que lo hace difícil. Para la primera respuesta tenés 20 segundos y cada respuesta que nombrás acorta el reloj siguiente, hasta 6 segundos. Tres errores seguidos o un reloj que llega a cero terminan la categoría. Si nombrás la lista entera, te llevás +5 de bonus sobre los puntos.",
      "Cada día a la medianoche (hora de Argentina) llegan categorías nuevas. Sin cuenta jugás los días anteriores y ves todas las respuestas; con tu cuenta jugás las de hoy, entrás al ranking del día y sumás racha. Al final tenés cinco cuadraditos de colores para compartir: amarillo por una lista completa, verde por la mitad o más, azul por algunas y negro por ninguna.",
      "También podés jugar Último en pie futbolero 1 contra 1 con un amigo online, como en los streams: mandale el link de la sala y se turnan para nombrar respuestas de la misma lista. El que queda en pie gana la categoría y el primero en ganar 3 categorías se lleva el duelo.",
    ],
    tr: [
      "Futbolcu Sayma Oyunu bir liste oyunudur. Her gün beş futbol kategorisi vardır ve her biri kapalı bir listedir: bir Dünya Kupası kadrosu, Copa Libertadores'in tüm şampiyonları, bir kulübün en çok gol atanları. Cevapları art arda sayarsın ve her doğru cevap bir puandır.",
      "Zorluk saatten gelir. İlk cevap için 20 saniyen var ve saydığın her cevap bir sonraki süreyi kısaltır, 6 saniyeye kadar. Üst üste üç yanlış ya da biten süre kategoriyi bitirir. Listenin tamamını sayarsan puanlara +5 bonus eklenir.",
      "Her gün gece yarısı (Arjantin saati) yeni kategoriler gelir. Hesapsız önceki günleri oynar ve tüm cevapları görürsün; hesabınla bugünün kategorilerini oynar, günün sıralamasına girer ve serini sürdürürsün. Sonunda paylaşmak için beş renkli kare alırsın: sarı tam liste, yeşil yarısı ya da fazlası, mavi birkaçı, siyah hiçbiri.",
      "Futbolcu Sayma Oyunu bir arkadaşla çevrimiçi 1'e 1 de oynanır, tıpkı yayınlardaki gibi: oda linkini gönder ve aynı listeden sırayla cevap sayın. Ayakta kalan kategoriyi kazanır, 3 kategoriyi ilk kazanan düelloyu alır.",
    ],
    ru: [
      "«Последний ответ» — игра на перечисление. Каждый день тебя ждут пять футбольных категорий, и в каждой — закрытый список: состав сборной на чемпионате мира, все победители Кубка Либертадорес или лучшие бомбардиры клуба. Называй ответы по очереди — за каждый правильный получишь очко.",
      "Всё решают секунды. На первый ответ даётся 20 секунд, а с каждым ответом времени на следующий становится меньше — вплоть до 6 секунд. Три ошибки подряд или истёкшее время завершают категорию. Назовёшь весь список — получишь ещё 5 очков.",
      "Новые категории появляются каждый день в полночь по времени Аргентины. Без аккаунта можно сыграть в категории прошлых дней и посмотреть все ответы. После входа доступны категории на сегодня, одна рейтинговая попытка в дневном рейтинге и серия. В конце ты получишь пять цветных квадратиков для публикации: жёлтый за полный список, зелёный — за половину или больше, синий — за несколько ответов, чёрный — если не назвал ни одного.",
      "Ещё можно сыграть в «Последний ответ» 1 на 1 с другом онлайн, как на стримах: отправь ему ссылку на комнату и называйте ответы из одного списка по очереди. Кто продержится дольше, выиграет категорию, а первый, кто выиграет 3 категории, победит в дуэли.",
    ],
    pt: [
      "Quem lembra mais? é um jogo de listas. Todo dia há cinco categorias de futebol, cada uma com uma lista fechada: uma convocação para a Copa do Mundo, todos os campeões da Copa Libertadores ou os maiores artilheiros de um clube. Diga as respostas uma a uma; cada resposta certa vale um ponto.",
      "A diferença está no cronômetro. Você tem 20 segundos para a primeira resposta, e cada nome que disser reduz o tempo da próxima, até chegar a 6 segundos. Três erros seguidos ou o fim do tempo encerra a categoria. Se completar a lista, você ganha um bônus de +5 além dos pontos.",
      "Novas categorias chegam todos os dias à meia-noite, no horário da Argentina. Sem uma conta, você joga os dias anteriores e vê todas as respostas; jogadores conectados recebem as categorias de hoje, uma tentativa ranqueada no ranking diário e acompanham sua sequência. No fim, você recebe cinco quadrados coloridos para compartilhar: amarelo para uma lista completa, verde para metade ou mais, azul para algumas respostas e preto para nenhuma.",
      "Você também pode jogar Quem lembra mais? no 1v1 contra um amigo online, como nas transmissões: envie o link da sala e se revezem nas respostas da mesma lista. Quem continuar na rodada vence a categoria, e ganha o duelo quem vencer primeiro 3 categorias.",
    ],
    de: [
      "Nenne alle! ist ein Listenspiel. Jeden Tag gibt es fünf Fußballkategorien mit einer festgelegten Liste: etwa einen WM-Kader, alle Sieger der Copa Libertadores oder die besten Torschützen eines Vereins. Nenne die Antworten nacheinander. Jede richtige Antwort zählt einen Punkt.",
      "Die Uhr macht den Unterschied. Für deine erste Antwort hast du 20 Sekunden. Mit jeder Antwort, die du nennst, wird die nächste Frist kürzer – bis auf 6 Sekunden. Drei Fehler in Folge oder eine abgelaufene Zeit beenden die Kategorie. Nennst du die ganze Liste, erhältst du zusätzlich zu deinen Punkten einen Bonus von +5.",
      "Jeden Tag um Mitternacht in Argentinien kommen neue Kategorien dazu. Ohne Konto spielst du die vergangenen Tage und siehst alle Antworten; angemeldete Spieler bekommen die heutigen Kategorien, einen Ranked-Lauf in der Tages-Rangliste und ihre Serie. Am Ende erhältst du fünf farbige Kästchen zum Teilen: Gelb für eine vollständige Liste, Grün für mindestens die Hälfte, Blau für einige Antworten und Schwarz für keine.",
      "Du kannst Nenne alle! online auch 1 gegen 1 mit einem Freund spielen, wie in den Streams: Schick ihm den Raum-Link und nennt abwechselnd Antworten aus derselben Liste. Wer in der Kategorie zuletzt übrig bleibt, gewinnt sie. Wer zuerst 3 Kategorien gewinnt, entscheidet das Duell für sich.",
    ],
    it: [
      "L’ultimo a rispondere è un gioco di liste. Ogni giorno ci sono cinque categorie sul calcio, ciascuna con una lista chiusa: una rosa dei Mondiali, tutti i vincitori della Copa Libertadores, i migliori marcatori di un club. Scrivi le risposte una dopo l’altra e ogni risposta corretta vale un punto.",
      "Il colpo di scena è il timer. Hai 20 secondi per la prima risposta; ogni risposta che nomini accorcia il tempo per la successiva, fino a 6 secondi. Tre errori di fila o lo scadere del tempo chiudono la categoria. Nomina l’intera lista e ottieni un bonus di +5 punti, oltre al punteggio.",
      "Ogni giorno a mezzanotte, ora argentina, arrivano nuove categorie. Senza un account giochi con quelle dei giorni precedenti e vedi tutte le risposte; con l’accesso trovi le categorie di oggi, una partita valida per la classifica giornaliera e la tua serie. Alla fine ottieni cinque quadratini colorati da condividere: giallo se completi la lista, verde se indovini almeno la metà, blu per alcune risposte e nero se non ne indovini nessuna.",
      "Puoi anche sfidare un amico online 1v1 a L’ultimo a restare in gioco, come nelle dirette: mandagli il link della stanza e, a turno, nominate le risposte della stessa lista. Chi resta in gioco vince la categoria; chi vince per primo 3 categorie si aggiudica il duello.",
    ],
    fr: [
      "Cite-les tous ! est un jeu de listes. Chaque jour, 5 catégories de foot sont proposées ; chacune repose sur une liste fermée : un effectif de Coupe du monde, tous les vainqueurs de la Copa Libertadores, les meilleurs buteurs d’un club. Cite les réponses les unes après les autres : chacune rapporte un point.",
      "Le chrono change tout. Tu disposes de 20 secondes pour la première réponse, puis chaque réponse réduit le temps du tour suivant, jusqu’à 6 secondes. Trois erreurs consécutives ou la fin du chrono terminent la catégorie. Cite toute la liste pour obtenir un bonus de +5 en plus des points.",
      "De nouvelles catégories arrivent chaque jour à minuit, heure d’Argentine. Sans inscription, tu peux jouer aux jours précédents et voir toutes les réponses ; les joueurs connectés ont accès aux catégories du jour, à une manche classée dans le classement quotidien et à leur série. À la fin, tu obtiens 5 cases colorées à partager : jaune si la liste est complète, vert à partir de la moitié, bleu pour quelques réponses et noir pour aucune.",
      "Tu peux aussi jouer à Cite-les tous ! en duel 1v1 en ligne contre un ami, comme dans les diffusions : envoie-lui le lien du salon et nommez à tour de rôle des réponses de la même liste. Le dernier joueur qui ne s’est pas trompé remporte la catégorie ; le premier à en remporter 3 gagne le duel.",
    ],
    el: [
      "Το Βρες τους όλους! είναι παιχνίδι λιστών. Κάθε μέρα υπάρχουν πέντε ποδοσφαιρικές κατηγορίες και καθεμία έχει κλειστή λίστα: μια αποστολή Μουντιάλ, κάθε νικητή Copa Libertadores ή τους πρώτους σκόρερ ενός συλλόγου. Ονόμαζε απαντήσεις τη μία μετά την άλλη· κάθε σωστή απάντηση αξίζει έναν βαθμό.",
      "Η ανατροπή είναι το χρονόμετρο. Η πρώτη απάντησή σου έχει 20 δευτερόλεπτα και κάθε απάντηση που βρίσκεις μειώνει τον επόμενο χρόνο, μέχρι τα 6 δευτερόλεπτα. Τρεις συνεχόμενες αστοχίες ή η λήξη του χρόνου τελειώνουν την κατηγορία. Αν βρεις ολόκληρη τη λίστα, παίρνεις μπόνους +5 επιπλέον βαθμούς.",
      "Νέες κατηγορίες εμφανίζονται κάθε μέρα τα μεσάνυχτα, ώρα Αργεντινής. Χωρίς λογαριασμό παίζεις τις προηγούμενες ημέρες και βλέπεις όλες τις απαντήσεις· οι συνδεδεμένοι παίκτες παίρνουν τις σημερινές κατηγορίες, μία προσπάθεια κατάταξης στον ημερήσιο πίνακα και το σερί τους. Στο τέλος παίρνεις πέντε χρωματιστά τετράγωνα για κοινοποίηση: κίτρινο για ολόκληρη λίστα, πράσινο για τη μισή ή περισσότερη, μπλε για μερικές και μαύρο για καμία.",
      "Μπορείς επίσης να παίξεις το Βρες τους όλους! 1v1 online με φίλο, στείλε του τον σύνδεσμο του δωματίου και πείτε εναλλάξ απαντήσεις από την ίδια λίστα. Κερδίζει την κατηγορία όποιος μείνει τελευταίος και τη μονομαχία όποιος κερδίσει πρώτος 3 κατηγορίες.",
    ],
  },
  "football-minesweeper": {
    en: [
      "Football Minesweeper turns a football quiz into a minesweeper board made of players. Every round has one clue and sixteen portrait cards. Twelve players fit the clue and four are mines. The clues range from a club's season and the matchday squad of a famous final to where a player was born or which World Cup he scored in.",
      "Each correct tap adds a point to the round's pot. Stepping on a mine ends the round and wipes that pot, so the real decision is when to bank. Finding all twelve is a perfect round worth fifteen points. A full day is twenty rounds that get harder as you go, for a maximum of three hundred points.",
      "A new board arrives every day at midnight Argentina time. Without an account you play the previous day's board and see every answer after each round; signed-in players get today's board, one ranked run on the daily leaderboard and their streak. At the end you get a grid of twenty coloured squares to share with friends.",
      "Football Minesweeper can also be played 1v1 against a friend online, like on the streams: you take turns picking players, and whoever hits an impostor hands the round's points to the rival. Find all 12 and you both score.",
    ],
    ka: [
      "„საფეხბურთო მაღაროები“ საფეხბურთო ვიქტორინას მოთამაშეებისგან შემდგარ მაღაროების დაფად აქცევს. ყოველ რაუნდში ერთი პირობა და თექვსმეტი ბარათია. თორმეტი მოთამაშე პირობას შეესაბამება, ოთხი მაღაროა.",
      "ყოველი სწორი არჩევანი რაუნდის ბანკს ერთ ქულას უმატებს. მაღარო რაუნდს ამთავრებს და ბანკს აქრობს, ამიტომ მთავარი გადაწყვეტილებაა, როდის შეინახო. თორმეტივეს პოვნა თხუთმეტ ქულას იძლევა. დღეში ოცი რაუნდია, მაქსიმუმ სამასი ქულა.",
      "ახალი დაფა ყოველდღე შუაღამისას ჩნდება (არგენტინის დროით). ანგარიშის გარეშე წინა დღის დაფას თამაშობ და ყოველი რაუნდის შემდეგ პასუხებს ხედავ; ანგარიშით — დღევანდელ დაფას, დღის რეიტინგს და სერიას. ბოლოს ოცი ფერადი კვადრატი გეძლევა გასაზიარებლად.",
      "საფეხბურთო მაღაროები მეგობართან ერთადაც ითამაშება ონლაინ, პირისპირ: რიგრიგობით ირჩევთ მოთამაშეებს და ვინც მატყუარას აირჩევს, რაუნდის ქულებს მეტოქეს აძლევს.",
    ],
    es: [
      "El buscaminas futbolero convierte un quiz de fútbol en un tablero de minas hecho de jugadores. Cada ronda tiene una consigna y dieciséis cartas con cara y nombre. Doce futbolistas la cumplen y cuatro son minas. Las consignas van desde la temporada de un club y la planilla de una final famosa hasta dónde nació un jugador o en qué Mundial hizo un gol.",
      "Cada acierto suma un punto al pozo de la ronda. Pisar una mina termina la ronda y borra ese pozo, así que la decisión de verdad es cuándo plantarse. Encontrar a los doce es una ronda perfecta que vale quince puntos. Un día completo son veinte rondas que se ponen cada vez más difíciles, con un máximo de trescientos puntos.",
      "Cada día a la medianoche de Argentina llega un tablero nuevo. Sin cuenta jugás el tablero del día anterior y ves todas las respuestas al terminar cada ronda; con tu cuenta jugás el de hoy, entrás al ranking del día y sumás racha. Al final te llevás una grilla de veinte cuadraditos de colores para compartir con tus amigos.",
      "El buscaminas futbolero también se juega 1 contra 1 con un amigo online, como en los streams: eligen jugadores por turnos y el que toca un impostor le regala los puntos de la ronda al rival. Si encuentran a los 12, suman los dos.",
    ],
    tr: [
      "Futbol Mayın Tarlası, futbol bilgi yarışmasını oyunculardan oluşan bir mayın tarlasına çevirir. Her turda bir ipucu ve on altı oyuncu kartı vardır. On iki oyuncu ipucuna uyar, dördü mayındır.",
      "Her doğru seçim turun kasasına bir puan ekler. Mayına basmak turu bitirir ve kasayı siler; asıl karar ne zaman kasaya alacağındır. On ikisinin hepsini bulmak on beş puanlık mükemmel bir turdur. Bir gün yirmi turdur ve en fazla üç yüz puan kazanılır.",
      "Her gün Arjantin saatiyle gece yarısı yeni bir tahta gelir. Hesapsız bir önceki günün tahtasını oynar, her turdan sonra tüm cevapları görürsün; hesabınla bugünün tahtasını oynar, günün sıralamasına girer ve serini sürdürürsün. Sonunda arkadaşlarınla paylaşmak için yirmi renkli kareden oluşan bir tablo alırsın.",
      "Futbol Mayın Tarlası bir arkadaşla çevrimiçi 1'e 1 de oynanır: sırayla oyuncu seçersiniz ve sahtekâra basan, turun puanlarını rakibine verir. 12'sini de bulursanız ikiniz de puan alırsınız.",
    ],
    ru: [
      "Футбольный сапёр превращает футбольную викторину в поле с игроками вместо мин. В каждом раунде есть подсказка и шестнадцать карточек с портретами. Подсказке соответствуют двенадцать игроков, а четыре карточки — мины. Подсказки бывают о сезоне клуба, составе на знаменитый финал, месте рождения игрока или чемпионате мира, где он забил гол.",
      "Каждый правильный выбор добавляет очко в копилку раунда. Наступишь на мину — раунд закончится, а очки в копилке сгорят. Поэтому главное — решить, когда забрать их. Найдёшь всех двенадцать — получишь 15 очков за идеальный раунд. За день можно сыграть двадцать раундов: сложность растёт, а максимум — 300 очков.",
      "Каждый день в полночь по времени Аргентины появляется новое поле. Без аккаунта можно сыграть на поле за прошлый день и посмотреть все ответы после каждого раунда. После входа доступны сегодняшнее поле, одна рейтинговая попытка в дневном рейтинге и серия. В конце ты получишь сетку из двадцати цветных квадратиков, которой можно поделиться с друзьями.",
      "В футбольного сапёра можно сыграть и 1 на 1 с другом онлайн, как на стримах: вы по очереди выбираете игроков, а если кто-то попадётся на самозванца, очки за раунд достанутся сопернику. Найдёте всех 12 — очки получат оба.",
    ],
    pt: [
      "Campo minado de futebol transforma um quiz sobre futebol em um tabuleiro de campo minado com jogadores. Cada rodada tem uma dica e dezesseis cartas com retratos. Doze jogadores combinam com a dica e quatro são minas. As dicas vão da temporada de um clube e da escalação de uma final famosa ao local de nascimento de um jogador ou à Copa do Mundo em que marcou gol.",
      "Cada toque certo acrescenta um ponto ao saldo da rodada. Se cair em uma mina, a rodada termina e você perde esse saldo; a decisão é saber quando guardar os pontos. Encontrar os doze jogadores é uma rodada perfeita que vale quinze pontos. Um dia completo tem vinte rodadas que ficam mais difíceis, para um máximo de trezentos pontos.",
      "Um tabuleiro novo chega todos os dias à meia-noite, no horário da Argentina. Sem uma conta, você joga o tabuleiro do dia anterior e vê todas as respostas depois de cada rodada; jogadores conectados recebem o tabuleiro de hoje, uma tentativa ranqueada no ranking diário e acompanham sua sequência. No fim, você recebe uma grade de vinte quadrados coloridos para compartilhar com amigos.",
      "Campo minado de futebol também pode ser jogado no 1v1 contra um amigo online, como nas transmissões: vocês se revezam escolhendo jogadores, e quem tocar em uma mina entrega os pontos da rodada ao adversário. Encontrem os 12 jogadores e os dois pontuam.",
    ],
    de: [
      "Fußball-Minesweeper verwandelt ein Fußballquiz in ein Minensuchfeld aus Spielern. Jede Runde hat einen Hinweis und sechzehn Porträtkarten. Zwölf Spieler passen zum Hinweis, vier sind Minen. Die Hinweise reichen von der Saison eines Vereins und dem Spieltagskader eines berühmten Finales bis zum Geburtsort eines Spielers oder der Weltmeisterschaft, bei der er getroffen hat.",
      "Jeder richtige Zug bringt einen Punkt zum Rundenergebnis. Eine Mine beendet die Runde und löscht alle Punkte dieser Runde. Du entscheidest also, wann du die Punkte sicherst. Alle zwölf Spieler zu finden ist eine perfekte Runde und bringt fünfzehn Punkte. Ein kompletter Tag umfasst zwanzig Runden, die zunehmend schwieriger werden, mit höchstens dreihundert Punkten.",
      "Jeden Tag erscheint um Mitternacht in Argentinien ein neues Spielfeld. Ohne Konto spielst du das Spielfeld vom Vortag und siehst nach jeder Runde alle Antworten; angemeldete Spieler bekommen das heutige Spielfeld, einen Ranked-Lauf in der Tages-Rangliste und ihre Serie. Am Ende erhältst du ein Raster aus zwanzig farbigen Kästchen zum Teilen mit Freunden.",
      "Fußball-Minesweeper kannst du online auch 1 gegen 1 mit einem Freund spielen, wie in den Streams: Ihr wählt abwechselnd Spieler aus. Wer einen Außenseiter erwischt, gibt die Rundepunkte an den Gegner ab. Findet ihr alle 12, erhalten beide Punkte.",
    ],
    it: [
      "Campo minato trasforma un quiz di calcio in una griglia di calciatori. Ogni turno presenta un indizio e sedici schede con i ritratti: dodici calciatori corrispondono all’indizio e quattro sono mine. Gli indizi spaziano dalla stagione di una squadra alla formazione titolare di una finale famosa, fino al luogo di nascita di un calciatore o al Mondiale in cui ha segnato.",
      "Ogni tocco corretto aggiunge un punto al montepremi del turno. Se trovi una mina, il turno finisce e perdi quei punti: la vera scelta è quando incassare. Trovare tutti e dodici i calciatori vale 15 punti. Una giornata completa comprende venti turni, sempre più difficili, per un massimo di trecento punti.",
      "Ogni giorno a mezzanotte, ora argentina, arriva una nuova griglia. Senza un account giochi con quella del giorno precedente e vedi tutte le risposte al termine di ogni turno; con l’accesso trovi la griglia di oggi, una partita valida per la classifica giornaliera e la tua serie. Alla fine ottieni una griglia di venti quadratini colorati da condividere con gli amici.",
      "Puoi giocare a Campo minato anche 1v1 online contro un amico, come nelle dirette: scegliete i calciatori a turno e chi trova un impostore cede i punti del turno all’avversario. Se trovate tutti e 12, fate punti entrambi.",
    ],
    fr: [
      "Démineur foot transforme un quiz foot en plateau de cartes avec des joueurs. Chaque manche propose un indice et 16 cartes portrait : 12 joueurs correspondent à l’indice et 4 sont des mines. Les indices portent sur la saison d’un club, l’effectif d’une finale célèbre, le lieu de naissance d’un joueur ou la Coupe du monde où il a marqué.",
      "Chaque bonne carte ajoute un point au total de la manche. Si tu choisis une mine, la manche s’arrête et tu perds ce total : il faut donc décider quand le conserver. Trouver les 12 joueurs est une manche parfaite, qui vaut 15 points. Une journée complète comporte 20 manches de difficulté croissante, pour un maximum de 300 points.",
      "Un nouveau plateau arrive chaque jour à minuit, heure d’Argentine. Sans inscription, tu peux jouer au plateau du jour précédent et voir toutes les réponses après chaque manche ; les joueurs connectés ont accès au plateau du jour, à une manche classée dans le classement quotidien et à leur série. À la fin, tu obtiens 20 cases colorées à partager avec tes amis.",
      "Démineur foot se joue aussi en duel 1v1 contre un ami en ligne : vous choisissez les joueurs à tour de rôle, et si tu tombes sur une mine, ton rival récupère les points de la manche. Trouver les 12 joueurs rapporte des points aux deux.",
    ],
    el: [
      "Ο Ποδοσφαιρικός ναρκαλιευτής μετατρέπει ένα ποδοσφαιρικό κουίζ σε ταμπλό ναρκαλιευτή με παίκτες. Κάθε γύρος έχει ένα στοιχείο και δεκαέξι κάρτες με πορτρέτα. Δώδεκα παίκτες ταιριάζουν στο στοιχείο και τέσσερις είναι νάρκες. Τα στοιχεία μπορεί να αφορούν τη σεζόν ενός συλλόγου, την ενδεκάδα ενός διάσημου τελικού, τον τόπο γέννησης ενός παίκτη ή το Μουντιάλ στο οποίο σκόραρε.",
      "Κάθε σωστό πάτημα προσθέτει έναν βαθμό στο σύνολο του γύρου. Αν πατήσεις νάρκη, ο γύρος τελειώνει και χάνεις το σύνολο, οπότε το ζητούμενο είναι πότε θα κλειδώσεις τα νομίσματά σου. Αν βρεις και τους δώδεκα, έχεις τέλειο γύρο που αξίζει δεκαπέντε βαθμούς. Η πλήρης μέρα έχει είκοσι γύρους, που δυσκολεύουν σταδιακά, για μέγιστο σύνολο τριακοσίων βαθμών.",
      "Κάθε μέρα τα μεσάνυχτα, ώρα Αργεντινής, εμφανίζεται νέο ταμπλό. Χωρίς λογαριασμό παίζεις το ταμπλό της προηγούμενης ημέρας και βλέπεις όλες τις απαντήσεις μετά από κάθε γύρο· οι συνδεδεμένοι παίκτες παίρνουν το σημερινό ταμπλό, μία προσπάθεια κατάταξης στον ημερήσιο πίνακα και το σερί τους. Στο τέλος παίρνεις πλέγμα με είκοσι χρωματιστά τετράγωνα για κοινοποίηση σε φίλους.",
      "Ο Ποδοσφαιρικός ναρκαλιευτής παίζεται επίσης 1v1 online με φίλο, διαλέγετε παίκτες εναλλάξ και όποιος βρει έναν παρείσακτο δίνει τους βαθμούς του γύρου στον αντίπαλο. Αν βρείτε και τους 12, παίρνετε και οι δύο βαθμούς.",
    ],
  },
  "trivia-mines": {
    en: [
      "Trivia Mines is a football minesweeper. Twenty-five tiles hide four defenders. You choose a stake, open tiles one at a time and every safe tile multiplies the pot by the fair odds of that pick. Hit a defender and the stake is gone; cash out before that and the pot is yours.",
      "You can scout up to three times per round: answer a football question correctly and one hidden defender is flagged. Scouting lowers the risk of the next picks, and the multipliers shrink with it, so the return stays the same whichever way you play. The house keeps three percent at cash-out.",
      "On this page you play with practice points that cannot be withdrawn or converted. In the app, signed-in players stake real coins from their wallet, with stakes between five and five hundred and a capped pot.",
    ],
    ka: [
      "„ტრივია-მაღაროები“ საფეხბურთო მაღაროების მძებნელია. 25 უჯრაში ოთხი მცველი იმალება. ირჩევ ფსონს, ხსნი უჯრებს სათითაოდ და ყოველი უსაფრთხო უჯრა ბანკს იმ სვლის სამართლიანი შანსით ამრავლებს. მცველს დაეჯახე — ფსონი წავიდა; მანამდე აიღე ბანკი — შენია.",
      "რაუნდში სამჯერ შეგიძლია დაზვერვა: სწორად უპასუხე საფეხბურთო კითხვას და ერთი დამალული მცველი მოინიშნება. დაზვერვა შემდეგი სვლების რისკს ამცირებს და მასთან ერთად მულტიპლიკატორებსაც, ამიტომ დაბრუნება ერთი და იგივე რჩება, როგორც არ უნდა ითამაშო. სახლი ბანკის აღებისას სამ პროცენტს იტოვებს.",
      "ამ გვერდზე სავარჯიშო ქულებით თამაშობ, რომელთა გამოტანა ან გადაცვლა შეუძლებელია. აპლიკაციაში ავტორიზებული მოთამაშეები საფულის ნამდვილ ქოინებს დებენ, ხუთიდან ხუთასამდე, შეზღუდული ბანკით.",
    ],
    es: [
      "Minas de trivia es un juego de casillas con preguntas de fútbol. Veinticinco casillas esconden cuatro defensas. Eliges una apuesta, abres casillas de una en una y cada casilla segura multiplica el bote por la probabilidad justa de esa elección. Si tocas un defensa la apuesta se pierde; retira antes y el bote es tuyo.",
      "Puedes explorar hasta tres veces por ronda: responde bien una pregunta de fútbol y se marca un defensa oculto. Explorar reduce el riesgo de las siguientes elecciones y los multiplicadores bajan con él, así que el retorno es el mismo juegues como juegues. La casa se queda el tres por ciento al retirar.",
      "En esta página juegas con puntos de práctica que no se pueden retirar ni convertir. En la app, los jugadores registrados apuestan monedas reales de su cartera, entre cinco y quinientas, con un bote limitado.",
    ],
    tr: [
      "Trivia Mines bir futbol mayın tarlasıdır. Yirmi beş karo dört defans oyuncusunu gizler. Bir bahis seçersin, karoları teker teker açarsın ve her güvenli karo potu o seçimin adil oranıyla çarpar. Bir defans oyuncusuna denk gelirsen bahis gider; ondan önce parayı çekersen pot senindir.",
      "Her turda üç kez keşif yapabilirsin: bir futbol sorusunu doğru cevapla, gizli bir defans oyuncusu işaretlenir. Keşif sonraki seçimlerin riskini düşürür ve çarpanlar da onunla küçülür, böylece nasıl oynarsan oyna beklenen getiri aynı kalır. Para çekişte kasa yüzde üç alır.",
      "Bu sayfada çekilemeyen ve dönüştürülemeyen alıştırma puanlarıyla oynarsın. Uygulamada giriş yapmış oyuncular cüzdanlarından gerçek jeton yatırır; bahisler beş ile beş yüz arasındadır ve potun üst sınırı vardır.",
    ],
    ru: [
      "«Мины-викторина» — футбольный сапёр. Под двадцатью пятью плитками спрятаны четыре защитника. Выбери количество очков, открывай плитки по одной: каждая безопасная плитка умножает общий счёт по честному коэффициенту для этого выбора. Попадёшь на защитника — очки пропадут; успеешь забрать их раньше — они твои.",
      "За раунд можно до трёх раз провести разведку: правильно ответь на футбольный вопрос, и один скрытый защитник будет отмечен. Разведка снижает риск следующих выборов, а коэффициенты уменьшаются вместе с ним, так что ожидаемый результат не зависит от того, как ты играешь. При получении очков игра удерживает три процента.",
      "На этой странице ты играешь тренировочными очками, которые нельзя вывести или обменять. В приложении игроки после входа используют реальные монеты из кошелька. Количество монет — от пяти до пятисот, а у общего счёта есть верхний предел.",
    ],
    pt: [
      "Minas de perguntas é um campo minado de futebol. Vinte e cinco casas escondem quatro defensores. Você escolhe uma quantidade de moedas, abre as casas uma a uma e cada casa segura multiplica o saldo pelas probabilidades justas daquela escolha. Se encontrar um defensor, perde as moedas; se retirar antes, fica com o saldo.",
      "Você pode fazer até três buscas por rodada: acerte uma pergunta de futebol para marcar um defensor escondido. A busca reduz o risco das próximas escolhas, e os multiplicadores diminuem junto, então o retorno continua igual seja qual for sua estratégia. A casa fica com três por cento quando você retira o saldo.",
      "Nesta página, você joga com pontos de treino que não podem ser sacados nem convertidos. No app, jogadores conectados usam moedas reais da carteira, com valores entre cinco e quinhentas moedas e um limite máximo para o saldo.",
    ],
    de: [
      "Quiz-Minenfeld ist ein Fußball-Minesweeper. Hinter 25 Feldern verbergen sich vier Verteidiger. Wähle eine Münzmenge und decke die Felder einzeln auf. Jedes sichere Feld vergrößert den Münzvorrat mit seinem Multiplikator. Triffst du einen Verteidiger, sind die Münzen weg. Sicherst du den Vorrat vorher, bleiben sie dir.",
      "Du kannst pro Runde bis zu dreimal scouten: Beantworte eine Fußballfrage richtig, und ein versteckter Verteidiger wird markiert. So ist die Auswahl der nächsten Felder einfacher; zugleich sinken die Multiplikatoren. Damit bleibt der Gegenwert unabhängig davon gleich, wie du spielst. Beim Sichern behält das Spiel drei Prozent ein.",
      "Auf dieser Seite spielst du mit Übungspunkten, die du weder abheben noch umtauschen kannst. In der App spielen angemeldete Spieler mit echten Münzen aus ihrem Guthaben. Pro Runde sind fünf bis fünfhundert Münzen möglich; der Münzvorrat ist begrenzt.",
    ],
    it: [
      "Quiz trappola è un gioco di calcio a caselle. Sotto venticinque caselle si nascondono quattro difensori. Scegli una puntata, scopri le caselle una alla volta e ogni casella sicura moltiplica il montepremi secondo la quota equa di quella scelta. Se trovi un difensore, perdi la puntata; se incassi prima, il montepremi è tuo.",
      "Puoi fare ricognizione fino a tre volte per turno: rispondi correttamente a una domanda di calcio e viene segnalato un difensore nascosto. Così riduci il rischio delle scelte successive, ma anche i moltiplicatori: il rendimento resta uguale, qualunque strategia tu scelga. Il banco trattiene il 3% al momento dell’incasso.",
      "Su questa pagina giochi con punti di prova senza valore in denaro. Nell’app, chi ha effettuato l’accesso usa monete di gioco dal proprio portafoglio: le puntate vanno da cinque a cinquecento monete e il montepremi ha un limite massimo.",
    ],
    fr: [
      "Terrain miné est un quiz foot sur un plateau de 25 cases où se cachent 4 défenseurs. Choisis le nombre de pièces à placer, ouvre les cases une à une ; chaque case sans défenseur multiplie le total selon un barème équitable. Si tu touches un défenseur, tu perds les pièces placées ; sécurise tes pièces avant pour conserver le total.",
      "Tu peux utiliser jusqu’à 3 indices par manche : réponds correctement à une question de foot pour signaler un défenseur caché. Cela réduit le risque des choix suivants ; le barème diminue aussi, afin de garder le même total possible quel que soit ton parcours. 3 % sont déduits quand tu sécurises tes pièces.",
      "Sur cette page, tu joues avec des points d’entraînement non récupérables et non convertibles. Dans l’app, les joueurs connectés placent entre 5 et 500 pièces depuis leur portefeuille, avec un total plafonné.",
    ],
    el: [
      "Το Ναρκοπέδιο ερωτήσεων είναι ποδοσφαιρικός ναρκαλιευτής. Είκοσι πέντε πλακίδια κρύβουν τέσσερις αμυντικούς. Διαλέγεις πόσα νομίσματα θα βάλεις, ανοίγεις πλακίδια ένα ένα και κάθε ασφαλές πλακίδιο πολλαπλασιάζει το σύνολο σύμφωνα με την επιλογή σου. Αν βρεις αμυντικό, χάνεις όσα έβαλες· κλείδωσε τα νομίσματα πριν από αυτό για να κρατήσεις το σύνολο.",
      "Μπορείς να κάνεις έως τρεις ανιχνεύσεις ανά γύρο: απάντησε σωστά σε ποδοσφαιρική ερώτηση και αποκαλύπτεται ένας κρυμμένος αμυντικός. Η ανίχνευση μειώνει τον κίνδυνο στις επόμενες επιλογές και μειώνει αντίστοιχα τους πολλαπλασιαστές, ώστε το αποτέλεσμα να μένει ίδιο όποιον τρόπο κι αν παίξεις. Το παιχνίδι κρατά τρία τοις εκατό όταν κλειδώνεις τα νομίσματα.",
      "Σε αυτή τη σελίδα παίζεις μόνο με δοκιμαστικούς πόντους, που δεν μεταφέρονται ούτε μετατρέπονται. Στην εφαρμογή, οι συνδεδεμένοι παίκτες βάζουν νομίσματα από το πορτοφόλι τους, από 5 έως 500, με ανώτατο όριο στο σύνολο.",
    ],
  },
  "football-logic": {
    en: [
      "Football Logic is a picture riddle. Two images appear side by side, a club crest next to a landmark, a flag beside an object, an emoji pair, and together they hint at one footballer, one transfer or one famous moment. Read the pair, type the answer, and the next riddle appears.",
      "Riddles come in three flavours: a transfer told through two crests, a career that only one player fits, and pure wordplay where the pictures sound out a name. Surnames and small typos are accepted; a wrong guess shows the answer so you learn the trick before the next one.",
      "The practice round uses a fixed set of riddles. In the app, five new riddles arrive every day, each correct answer earns coins and the day counts towards your streak.",
    ],
    ka: [
      "„საფეხბურთო ლოგიკა“ სურათებიანი თავსატეხია. ორი სურათი გვერდიგვერდ ჩნდება — კლუბის ემბლემა და ღირსშესანიშნაობა, დროშა და საგანი, ემოჯის წყვილი — და ერთად ერთ ფეხბურთელს, ტრანსფერს ან ცნობილ მომენტს მიანიშნებს. წაიკითხე წყვილი, ჩაწერე პასუხი და შემდეგი თავსატეხი გამოჩნდება.",
      "თავსატეხები სამგვარია: ტრანსფერი ორი ემბლემით, კარიერა, რომელსაც მხოლოდ ერთი ფეხბურთელი ერგება, და სიტყვათა თამაში, სადაც სურათები სახელს „ჟღერენ“. გვარი და მცირე შეცდომები მიიღება; არასწორი პასუხი სწორს აჩვენებს, რომ შემდეგისთვის ხერხი ისწავლო.",
      "სავარჯიშო რაუნდი ფიქსირებულ თავსატეხებს იყენებს. აპლიკაციაში ყოველდღე ხუთი ახალი თავსატეხი მოდის, ყოველი სწორი პასუხი ქოინებს იძლევა და დღე სერიაში ითვლება.",
    ],
    es: [
      "Cada reto de Acertijos de fútbol es un acertijo visual. Aparecen dos imágenes juntas, un escudo junto a un monumento, una bandera junto a un objeto, un par de emojis, y entre las dos apuntan a un futbolista, un traspaso o un momento famoso. Lee el par, escribe la respuesta y llega el siguiente acertijo.",
      "Hay tres tipos: un traspaso contado con dos escudos, una carrera que solo encaja con un jugador, y puro juego de palabras donde las imágenes suenan como un nombre. Se aceptan apellidos y erratas pequeñas; un fallo muestra la respuesta para que aprendas el truco antes del siguiente.",
      "La ronda de práctica usa un set fijo de acertijos. En la app llegan cinco nuevos cada día, cada acierto da monedas y el día cuenta para tu racha.",
    ],
    tr: [
      "Futbol Bilmeceleri'nde her soru resimli bir bilmecedir. Yan yana iki görsel belirir: bir kulüp arması yanında bir simge yapı, bir bayrak yanında bir nesne, bir emoji çifti; birlikte tek bir futbolcuya, tek bir transfere ya da tek bir ünlü ana işaret ederler. İkiliyi oku, cevabı yaz ve sonraki bilmece gelsin.",
      "Bilmeceler üç çeşittir: iki armayla anlatılan bir transfer, yalnızca tek bir oyuncuya uyan bir kariyer ve resimlerin bir ismi seslendirdiği saf kelime oyunu. Soyadları ve küçük yazım hataları kabul edilir; yanlış bir tahmin cevabı gösterir, böylece sonrakinden önce hileyi öğrenirsin.",
      "Alıştırma turu sabit bir bilmece seti kullanır. Uygulamada her gün beş yeni bilmece gelir, her doğru cevap jeton kazandırır ve gün serine sayılır.",
    ],
    ru: [
      "«Футбольная логика» — это загадки по картинкам. Рядом появляются два изображения: эмблема клуба и достопримечательность, флаг и предмет или пара эмодзи. Вместе они намекают на футболиста, трансфер или знаменитый момент. Разгадай пару, введи ответ — и появится следующая загадка.",
      "Загадки бывают трёх видов: трансфер, зашифрованный двумя эмблемами; карьера, которая подходит только одному игроку; и игра слов, в которой картинки подсказывают звучание имени. Подойдут фамилии и небольшие опечатки. Если ошибёшься, увидишь ответ и разберёшься в загадке перед следующей.",
      "В тренировке используется постоянный набор загадок. В приложении каждый день появляются пять новых: за каждый правильный ответ начисляются монеты, а день засчитывается в серию.",
    ],
    pt: [
      "Charadas de futebol é um desafio de imagens. Duas imagens aparecem lado a lado — um escudo de clube e um ponto turístico, uma bandeira e um objeto, ou um par de emojis — e juntas dão uma pista sobre um jogador, uma transferência ou um momento famoso. Interprete as imagens, digite a resposta e a próxima charada aparece.",
      "Há três tipos de charada: uma transferência indicada por dois escudos, uma carreira que só combina com um jogador e um jogo de palavras em que as imagens formam um nome. Sobrenomes e pequenos erros de digitação são aceitos; se errar, a resposta aparece para você entender o truque antes da próxima.",
      "A rodada de treino usa um conjunto fixo de charadas. No app, cinco charadas novas chegam todos os dias, cada resposta certa rende moedas e o dia conta para sua sequência.",
    ],
    de: [
      "Bilderrätsel ist ein Bilderrätsel. Zwei Bilder erscheinen nebeneinander: ein Vereinswappen neben einem Wahrzeichen, eine Flagge neben einem Gegenstand oder ein Emoji-Paar. Zusammen deuten sie auf einen Spieler, einen Wechsel oder einen berühmten Moment hin. Lies die Bilder, gib deine Antwort ein und schon erscheint das nächste Rätsel.",
      "Es gibt drei Arten von Rätseln: einen Wechsel, der durch zwei Wappen dargestellt wird; eine Karriere, auf die nur ein Spieler passt; und Wortspiele, bei denen die Bilder einen Namen ergeben. Nachnamen und kleine Tippfehler werden akzeptiert. Bei einer falschen Antwort siehst du die Lösung und kannst den Kniff vor dem nächsten Rätsel lernen.",
      "Die Übungsrunde nutzt eine feste Rätselsammlung. In der App erscheinen jeden Tag fünf neue Rätsel. Jede richtige Antwort bringt Münzen, und der Tag zählt für deine Serie.",
    ],
    it: [
      "Logica calcistica è un indovinello per immagini. Due immagini appaiono affiancate: lo stemma di una squadra accanto a un monumento, una bandiera accanto a un oggetto o una coppia di emoji. Insieme suggeriscono un calciatore, un trasferimento o un momento famoso. Osserva la coppia, scrivi la risposta e passa all’indovinello successivo.",
      "Gli indovinelli sono di tre tipi: un trasferimento raccontato con due stemmi, una carriera che corrisponde a un solo calciatore e un gioco di parole in cui le immagini suggeriscono un nome. Accettiamo cognomi e piccoli errori di battitura; se sbagli, ti mostriamo la risposta e puoi scoprire il trucco prima di proseguire.",
      "Il turno di prova usa una serie fissa di indovinelli. Nell’app arrivano cinque nuovi indovinelli ogni giorno: ogni risposta corretta ti fa guadagnare monete e contribuisce alla tua serie.",
    ],
    fr: [
      "Rébus foot est une devinette en images. Deux images apparaissent côte à côte — un écusson à côté d’un lieu célèbre, un drapeau à côté d’un objet, une paire d’émojis — et suggèrent ensemble un joueur, un transfert ou un moment célèbre du foot. Observe-les, saisis ta réponse, puis découvre la devinette suivante.",
      "Les devinettes ont 3 formes : un transfert évoqué par deux écussons, un parcours qui ne correspond qu’à un joueur, ou un jeu de mots dont les images font entendre un nom. Les noms de famille et les petites fautes de frappe sont acceptés ; en cas de mauvaise réponse, la réponse est affichée pour que tu comprennes l’astuce avant la suivante.",
      "Sur cette page, l’entraînement utilise un ensemble fixe de devinettes. Dans l’app, 5 nouvelles devinettes arrivent chaque jour ; chaque bonne réponse rapporte des pièces et le jour compte pour ta série.",
    ],
    el: [
      "Οι Ποδοσφαιρικοί γρίφοι είναι γρίφοι με εικόνες. Εμφανίζονται δύο εικόνες δίπλα δίπλα: ένα έμβλημα συλλόγου δίπλα σε ένα αξιοθέατο, μια σημαία δίπλα σε ένα αντικείμενο ή ένα ζευγάρι emoji. Μαζί δείχνουν έναν ποδοσφαιριστή, μια μεταγραφή ή μια διάσημη στιγμή. Δες το ζευγάρι, γράψε την απάντηση και εμφανίζεται ο επόμενος γρίφος.",
      "Υπάρχουν τρία είδη γρίφων: μεταγραφή που δείχνουν δύο εμβλήματα, καριέρα που ταιριάζει μόνο σε έναν παίκτη και λογοπαίγνιο όπου οι εικόνες ακούγονται σαν όνομα. Γίνονται δεκτά επώνυμα και μικρά ορθογραφικά λάθη· μια λάθος μαντεψιά αποκαλύπτει την απάντηση, ώστε να μάθεις το κόλπο πριν από τον επόμενο γρίφο.",
      "Η προπόνηση χρησιμοποιεί ένα σταθερό σύνολο γρίφων. Στην εφαρμογή εμφανίζονται κάθε μέρα πέντε νέοι γρίφοι, κάθε σωστή απάντηση δίνει νομίσματα και η μέρα μετρά στο σερί σου.",
    ],
  },
  "missing-xi": {
    en: [
      "Missing XI shows a famous starting line-up as eleven shirts on the pitch, in the real formation, with every name hidden. The match is named, for example a Champions League final, and your job is to name the player who started in each position. Tap a shirt, type the name, move on.",
      "Every line-up is verified against the official match record, so the formation and the eleven starters are exactly right. Names are matched generously in English and Georgian spellings. You can skip a shirt you cannot recall; skipping reveals the face and the name so the squad still reads complete at the end.",
      "Three line-ups make a day. The practice round uses sample squads; the daily game in the app rotates squads every day, pays coins per shirt named and counts towards your streak.",
    ],
    ka: [
      "„დაკარგული XI“ ცნობილ შემადგენლობას თერთმეტი მაისურით აჩვენებს მოედანზე, ნამდვილი სქემით, დამალული სახელებით. მატჩი დასახელებულია — მაგალითად ჩემპიონთა ლიგის ფინალი — და შენი საქმეა თითოეულ პოზიციაზე დამწყები ფეხბურთელის დასახელება. დააჭირე მაისურს, ჩაწერე სახელი, გააგრძელე.",
      "ყოველი შემადგენლობა ოფიციალურ მატჩის ჩანაწერთანაა შედარებული, ამიტომ სქემა და თერთმეტი დამწყები ზუსტია. სახელები ლმობიერად მოწმდება ინგლისურ და ქართულ მართლწერაში. მაისური, რომელიც არ გახსოვს, შეგიძლია გამოტოვო; გამოტოვება სახესა და სახელს ამხელს, რომ ბოლოს შემადგენლობა სრული იყოს.",
      "დღეს სამი შემადგენლობა ქმნის. სავარჯიშო რაუნდი სანიმუშო გუნდებს იყენებს; აპლიკაციის ყოველდღიური თამაში შემადგენლობებს ყოველდღე ცვლის, დასახელებულ მაისურზე ქოინებს იხდის და სერიაში ითვლება.",
    ],
    es: [
      "Adivina el 11 muestra una alineación famosa como once camisetas sobre el campo, en la formación real, con todos los nombres ocultos. El partido está identificado, por ejemplo una final de Champions, y tu tarea es nombrar al jugador que salió de inicio en cada posición. Toca una camiseta, escribe el nombre y sigue.",
      "Cada alineación está verificada con el acta oficial del partido, así que la formación y los once titulares son exactos. Los nombres se comparan con generosidad. Puedes saltar una camiseta que no recuerdes; saltarla revela la cara y el nombre para que el once quede completo al final.",
      "Tres alineaciones forman un día. La ronda de práctica usa equipos de muestra; el juego diario de la app cambia las alineaciones cada día, paga monedas por camiseta acertada y cuenta para tu racha.",
    ],
    tr: [
      "İlk 11 Tahmin Etme ünlü bir ilk on biri sahada on bir forma olarak, gerçek dizilişte ve her isim gizli şekilde gösterir. Maç adlandırılmıştır, örneğin bir Şampiyonlar Ligi finali; görevin her mevkide maça başlayan oyuncunun adını söylemektir. Bir formaya dokun, ismi yaz, devam et.",
      "Her ilk on bir resmî maç kaydına göre doğrulanır, bu yüzden diziliş ve on bir oyuncu tam olarak doğrudur. İsimler İngilizce ve Gürcüce yazımlarıyla esnek eşleştirilir. Hatırlayamadığın bir formayı atlayabilirsin; atlamak yüzü ve ismi açar, böylece kadro sonunda yine eksiksiz görünür.",
      "Bir gün üç ilk on birden oluşur. Alıştırma turu örnek kadrolar kullanır; uygulamadaki günlük oyun kadroları her gün değiştirir, bilinen forma başına jeton öder ve serine sayılır.",
    ],
    ru: [
      "«Угадай стартовый состав» показывает знаменитую основу из одиннадцати футболок на поле в настоящей расстановке — имена игроков скрыты. Матч известен заранее, например финал Лиги чемпионов. Тебе нужно назвать игрока на каждой позиции. Нажми на футболку, введи имя и переходи дальше.",
      "Каждый состав сверяется с официальным протоколом матча, поэтому расстановка и все одиннадцать игроков точны. Принимаются разные варианты написания имён латиницей, кириллицей и по-грузински. Не помнишь, кто играл в этой футболке? Пропусти её — откроются лицо и имя, и к концу перед тобой будет полный состав.",
      "За день нужно угадать три состава. В тренировочном раунде — примеры составов, а составы в ежедневной игре в приложении меняются каждый день. За каждого угаданного игрока дают монеты, а игра учитывается в твоей серии.",
    ],
    pt: [
      "Adivinhe a escalação mostra uma escalação famosa como onze camisas em campo, na formação real, com todos os nomes escondidos. A partida é informada, como uma final da Champions League, e seu objetivo é dizer o nome de quem começou jogando em cada posição. Toque em uma camisa, digite o nome e siga.",
      "Cada escalação é conferida com o registro oficial da partida, então a formação e os onze titulares estão corretos. Os nomes são reconhecidos com flexibilidade nas grafias em inglês e georgiano. Você pode pular uma camisa de que não se lembra; ao pular, o rosto e o nome aparecem para o elenco ficar completo no fim.",
      "Três escalações formam um dia. A rodada de treino usa elencos de exemplo; no app, o jogo diário troca as escalações todos os dias, dá moedas por cada camisa identificada e conta para sua sequência.",
    ],
    de: [
      "Aufstellung erraten zeigt eine berühmte Startelf mit elf Trikots auf dem Platz, in der echten Formation und ohne sichtbare Namen. Das Match wird genannt, zum Beispiel ein Champions-League-Finale. Deine Aufgabe ist, den Spieler auf jeder Position zu nennen. Tippe auf ein Trikot, gib den Namen ein und mach weiter.",
      "Jede Aufstellung wird anhand des offiziellen Match-Berichts geprüft. Formation und elf Startspieler stimmen also genau. Namen werden in englischer und georgischer Schreibweise großzügig erkannt. Ein Trikot, an dessen Spieler du dich nicht erinnerst, kannst du überspringen. Dabei werden Gesicht und Name aufgedeckt, damit die Aufstellung am Ende vollständig ist.",
      "Drei Aufstellungen ergeben einen Tag. Die Übungsrunde nutzt Beispielkader; in der App wechseln die Kader täglich. Für jedes benannte Trikot erhältst du Münzen, und deine Ergebnisse zählen für deine Serie.",
    ],
    it: [
      "Missing 11 – Indovina la formazione mostra una formazione titolare famosa con undici maglie in campo, disposte nel modulo reale e senza i nomi. La partita è indicata, per esempio una finale di Champions League, e tu devi indovinare chi è partito titolare in ogni posizione. Tocca una maglia, scrivi il nome e continua.",
      "Ogni formazione è verificata sui referti ufficiali della partita, quindi il modulo e gli undici titolari sono esatti. I nomi sono accettati con flessibilità nelle grafie inglesi e georgiane. Se non ricordi un calciatore, puoi saltare la maglia: vedrai il volto e il nome, così alla fine la formazione sarà completa.",
      "Ogni giornata comprende tre formazioni. Il turno di prova usa formazioni d’esempio; nell’app le formazioni del gioco giornaliero cambiano ogni giorno, guadagni monete per ogni maglia indovinata e fai avanzare la tua serie.",
    ],
    fr: [
      "Devine le 11 présente une composition de départ célèbre sous la forme de 11 maillots sur le terrain, dans la formation réelle, tous les noms cachés. Le match est indiqué, par exemple une finale de Ligue des champions, et à toi de nommer le joueur titulaire à chaque poste. Appuie sur un maillot, saisis un nom et passe au suivant.",
      "Chaque composition est vérifiée avec le compte rendu officiel du match : la formation et les 11 titulaires sont exacts. Le jeu reconnaît les noms dans leur orthographe anglaise et géorgienne. Si un maillot ne te revient pas, passe : le visage et le nom apparaissent pour que l’onze soit complet à la fin.",
      "Trois compositions sont proposées par jour. L’entraînement utilise des exemples d’effectifs ; dans l’app, les compositions changent chaque jour, chaque maillot identifié rapporte des pièces et compte pour ta série.",
    ],
    el: [
      "Το Ποιος λείπει από την ενδεκάδα; δείχνει μια διάσημη αρχική ενδεκάδα με έντεκα φανέλες στο γήπεδο, στον πραγματικό σχηματισμό, με όλα τα ονόματα κρυμμένα. Αναφέρεται ο αγώνας, για παράδειγμα ένας τελικός Champions League, και πρέπει να ονομάσεις τον παίκτη που ξεκίνησε σε κάθε θέση. Πάτησε μια φανέλα, γράψε το όνομα και συνέχισε.",
      "Κάθε ενδεκάδα ελέγχεται με βάση το επίσημο αρχείο του αγώνα, ώστε ο σχηματισμός και οι έντεκα βασικοί να είναι ακριβείς. Τα ονόματα αντιστοιχίζονται με ευελιξία στις αγγλικές και γεωργιανές γραφές. Μπορείς να προσπεράσεις μια φανέλα που δεν θυμάσαι· το προσπέρασμα αποκαλύπτει το πρόσωπο και το όνομα, ώστε στο τέλος να συμπληρώνεται η ενδεκάδα.",
      "Τρεις ενδεκάδες αποτελούν τη μέρα. Η προπόνηση χρησιμοποιεί ενδεικτικές ομάδες· το καθημερινό παιχνίδι στην εφαρμογή αλλάζει τις ομάδες κάθε μέρα, δίνει νομίσματα για κάθε φανέλα που αναγνωρίζεις και μετρά στο σερί σου.",
    ],
  },
  "pass-chain": {
    en: [
      "Pass Chain gives you two footballers who never played together and asks you to connect them. Type a player who shared a club, a manager or a dressing room with the current end of the chain; if the link is real, the chain grows by one and the new player becomes the end. Reach the target and the puzzle is solved.",
      "Every link is checked against a verified career graph, so a guess only counts when the two players genuinely overlapped. Fewer links score more: every puzzle has a known shortest route, and beating or matching it is the goal. If you are stuck, reveal the shortest chain and move on.",
      "Two puzzles make a day, one warm-up and one that needs a less obvious bridge. The practice round uses sample puzzles; the daily game in the app rotates puzzles every day, pays coins per solve and counts towards your streak.",
    ],
    ka: [
      "„პასების ჯაჭვი“ ორ ფეხბურთელს გაძლევს, რომლებიც ერთად არასოდეს უთამაშიათ, და მათ დაკავშირებას გთხოვს. ჩაწერე ფეხბურთელი, რომელსაც ჯაჭვის ბოლო წევრთან საერთო კლუბი, მწვრთნელი ან გასახდელი ჰქონდა; თუ კავშირი ნამდვილია, ჯაჭვი ერთით იზრდება და ახალი ფეხბურთელი ბოლო ხდება. მიაღწიე სამიზნეს — თავსატეხი ამოხსნილია.",
      "ყოველი რგოლი დადასტურებულ კარიერულ გრაფთან მოწმდება, ამიტომ ვარაუდი მხოლოდ მაშინ ითვლება, როცა ორი ფეხბურთელი მართლა იკვეთებოდა. ნაკლები რგოლი — მეტი ქულა: ყოველ თავსატეხს ცნობილი უმოკლესი გზა აქვს. თუ გაიჭედე, გახსენი უმოკლესი ჯაჭვი და გააგრძელე.",
      "დღეს ორი თავსატეხი ქმნის — გასახურებელი და ისეთი, რომელსაც ნაკლებად აშკარა ხიდი სჭირდება. სავარჯიშო რაუნდი სანიმუშო თავსატეხებს იყენებს; აპლიკაციის ყოველდღიური თამაში თავსატეხებს ყოველდღე ცვლის, ამოხსნაზე ქოინებს იხდის და სერიაში ითვლება.",
    ],
    es: [
      "Conectando jugadores te da dos futbolistas que nunca jugaron juntos y te pide conectarlos. Escribe un jugador que compartió club, entrenador o vestuario con el extremo actual de la cadena; si el vínculo es real, la cadena crece en uno y el nuevo jugador pasa a ser el extremo. Llega al objetivo y el puzle está resuelto.",
      "Cada eslabón se comprueba contra un grafo de carreras verificado, así que una respuesta solo cuenta si los dos jugadores coincidieron de verdad. Menos eslabones, más puntos: cada puzle tiene una ruta más corta conocida y el objetivo es igualarla o mejorarla. Si te atascas, revela la cadena más corta y sigue.",
      "Dos puzles forman un día, uno de calentamiento y otro que necesita un puente menos evidente. La ronda de práctica usa puzles de muestra; el juego diario de la app los cambia cada día, paga monedas por solución y cuenta para tu racha.",
    ],
    tr: [
      "Futbolcu Bağlantı Zinciri sana hiç birlikte oynamamış iki futbolcu verir ve onları bağlamanı ister. Zincirin şu anki ucuyla bir kulübü, bir teknik direktörü ya da bir soyunma odasını paylaşmış bir oyuncu yaz; bağlantı gerçekse zincir bir halka uzar ve yeni oyuncu uç olur. Hedefe ulaştığında bulmaca çözülmüştür.",
      "Her halka doğrulanmış bir kariyer grafiğine göre kontrol edilir, bu yüzden bir tahmin yalnızca iki oyuncu gerçekten aynı dönemde bulunmuşsa sayılır. Daha az halka daha çok puan getirir: her bulmacanın bilinen bir en kısa yolu vardır ve onu yakalamak ya da geçmek hedeftir. Takılırsan en kısa zinciri açıp devam et.",
      "Bir gün iki bulmacadan oluşur: bir ısınma ve daha az belirgin bir köprü gerektiren bir tane. Alıştırma turu örnek bulmacalar kullanır; uygulamadaki günlük oyun bulmacaları her gün değiştirir, çözüm başına jeton öder ve serine sayılır.",
    ],
    ru: [
      "«Цепочка игроков» предлагает двух футболистов, которые никогда не играли вместе, и просит связать их. Назови игрока, который пересекался с последним звеном цепочки в одном клубе, работал с тем же тренером или делил с ним раздевалку. Если связь подтверждается, цепочка вырастет на одно звено, а новый игрок станет её концом. Дойди до цели — и головоломка решена.",
      "Каждое звено сверяется с проверенной базой футбольных карьер: ответ засчитывается, только если игроки действительно пересекались. Чем короче цепочка, тем выше счёт: для каждой головоломки известен самый короткий путь, и твоя цель — найти его или сделать ещё короче. Застрял? Открой кратчайшую цепочку и двигайся дальше.",
      "За день — две головоломки: разминочная и та, где придётся найти менее очевидную связь. В тренировочном раунде — примеры головоломок, а в ежедневной игре в приложении они меняются каждый день. За каждое решение дают монеты, а игра учитывается в твоей серии.",
    ],
    pt: [
      "Conectando jogadores apresenta dois jogadores de futebol que nunca atuaram juntos e pede que você faça uma conexão entre eles. Digite um jogador que tenha dividido clube, técnico ou vestiário com a pessoa que está no fim da sequência; se a ligação for real, a sequência cresce e o novo jogador passa a ser o último. Alcance o objetivo para resolver o desafio.",
      "Cada ligação é conferida em um mapa de carreiras verificado, então uma resposta só conta quando os dois jogadores realmente se cruzaram. Menos ligações valem mais: cada desafio tem um caminho mínimo conhecido, e o objetivo é igualá-lo ou superá-lo. Se travar, revele a sequência mais curta e continue.",
      "Dois desafios formam um dia: um de aquecimento e outro que exige uma conexão menos óbvia. A rodada de treino usa desafios de exemplo; no app, o jogo diário troca os desafios todos os dias, paga moedas por solução e conta para sua sequência.",
    ],
    de: [
      "Fußballer verbinden gibt dir zwei Spieler, die nie zusammenspielten, und fordert dich auf, sie zu verbinden. Nenne einen Spieler, der mit dem aktuellen Ende der Kette einen Verein, Trainer oder eine Kabine teilte. Stimmt die Verbindung, wächst die Kette um eins und der neue Spieler wird zum Ende. Erreiche das Ziel und löse das Rätsel.",
      "Jede Verbindung wird mit einem geprüften Karriere-Netz abgeglichen. Eine Antwort zählt also nur, wenn sich die Karrieren der beiden Spieler wirklich überschnitten. Weniger Verbindungen bringen mehr Punkte. Für jedes Rätsel ist der kürzeste Weg bekannt. Ihn zu erreichen oder zu unterbieten ist das Ziel. Wenn du nicht weiterkommst, lass dir die kürzeste Kette zeigen und mach weiter.",
      "Jeden Tag gibt es zwei Rätsel: ein Aufwärmspiel und eines mit einer weniger offensichtlichen Verbindung. Die Übungsrunde nutzt Beispielrätsel; in der App wechseln die Rätsel täglich. Für jedes gelöste Rätsel erhältst du Münzen, und deine Ergebnisse zählen für deine Serie.",
    ],
    it: [
      "Catena di calciatori ti propone due calciatori che non hanno mai giocato insieme e ti chiede di collegarli. Scrivi il nome di un calciatore che ha condiviso una squadra, un allenatore o lo spogliatoio con l’ultimo anello della catena. Se il collegamento è valido, la catena si allunga di un anello e il nuovo calciatore diventa l’ultimo. Raggiungi l’obiettivo per risolvere il rompicapo.",
      "Ogni collegamento viene verificato su una rete di carriere documentate: la risposta vale solo se le carriere dei due calciatori si sono davvero incrociate. Meno collegamenti usi, più punti fai: ogni rompicapo ha un percorso minimo noto, e il tuo obiettivo è eguagliarlo o batterlo. Se ti blocchi, mostra la catena più breve e vai avanti.",
      "Ogni giornata propone due rompicapi: uno di riscaldamento e uno che richiede un collegamento meno ovvio. Il turno di prova usa rompicapi d’esempio; nell’app quelli del gioco giornaliero cambiano ogni giorno, guadagni monete per ogni soluzione e fai avanzare la tua serie.",
    ],
    fr: [
      "Dans Relie les joueurs, tu dois connecter deux joueurs de foot qui n’ont jamais joué ensemble. Cite un joueur qui a partagé un club, un entraîneur ou un vestiaire avec le dernier de la suite ; si le lien est réel, la suite s’allonge d’un nom et ce joueur devient le nouveau point de départ. Atteins la cible pour résoudre l’énigme.",
      "Chaque lien est vérifié à partir d’un parcours de carrière documenté : les deux joueurs doivent avoir été réellement liés. Moins tu utilises de relais, meilleur est ton score : chaque énigme a un parcours le plus court connu, à égaler ou battre. Si tu bloques, révèle le parcours le plus court et passe à la suite.",
      "Chaque jour, 2 énigmes sont proposées : une pour s’échauffer et une où le lien est moins évident. L’entraînement utilise des énigmes d’exemple ; dans l’app, elles changent chaque jour, chaque énigme résolue rapporte des pièces et compte pour ta série.",
    ],
    el: [
      "Το Σύνδεσε τους παίκτες σού δίνει δύο ποδοσφαιριστές που δεν έπαιξαν ποτέ μαζί και σου ζητά να τους συνδέσεις. Γράψε έναν παίκτη που είχε κοινό σύλλογο, προπονητή ή αποδυτήρια με τον τελευταίο της αλυσίδας· αν η σύνδεση ισχύει, η αλυσίδα μεγαλώνει κατά έναν και ο νέος παίκτης γίνεται το άκρο της. Φτάσε στον στόχο για να λύσεις τον γρίφο.",
      "Κάθε σύνδεση ελέγχεται με επαληθευμένο γράφημα καριέρας, οπότε η απάντηση μετρά μόνο όταν οι δύο παίκτες συνέπεσαν πραγματικά. Λιγότερες συνδέσεις δίνουν καλύτερη βαθμολογία: κάθε γρίφος έχει γνωστή συντομότερη διαδρομή και στόχος είναι να την ισοφαρίσεις ή να τη συντομεύσεις. Αν κολλήσεις, εμφάνισε τη συντομότερη αλυσίδα και συνέχισε.",
      "Δύο γρίφοι αποτελούν τη μέρα: ένας για ζέσταμα κι ένας που χρειάζεται λιγότερο προφανή σύνδεση. Η προπόνηση χρησιμοποιεί ενδεικτικούς γρίφους· το καθημερινό παιχνίδι στην εφαρμογή αλλάζει γρίφους κάθε μέρα, δίνει νομίσματα για κάθε λύση και μετρά στο σερί σου.",
    ],
  },
  "stat-sniper": {
    en: [
      "Closest Wins is a football numbers game. Each question names a real figure: a transfer fee, a player's peak market value, his league goals in a season, his games for a club, his height or the crowd at a big European night. You give a number, and the closer it is to the truth, the better.",
      "Solo, it is a daily: ten questions, a slider across a plausible range, and points by proximity (the exact value scores 100, a quarter of the range away scores nothing), with the day's accuracy leaderboard. With friends, 2 to 6 players type their guesses at the same time and the closest takes the round: in a 1v1 the closest scores, with three or more there is a podium, and an exact answer earns a bonus.",
      "It is the same idea as the price-is-right and \"closest wins\" tie-breaker of a pub quiz, built on football: guess the transfer fee, guess the market value, guess the attendance. Every number comes from a traceable dataset, and the friend rooms use their own question pool, so nobody can learn the answers from the daily.",
    ],
    ka: [
      "„სტატ სნაიპერი“ ფეხბურთის რიცხვების ქვიზია. ყოველი კითხვა ნამდვილ რიცხვს ეხება: ტრანსფერის ფასს, ფეხბურთელის პიკურ საბაზრო ღირებულებას, გოლებს სეზონში, მატჩებს კლუბში, სიმაღლეს ან დამსწრეთა რაოდენობას დიდ ევროპულ მატჩზე. ასახელებ რიცხვს — რაც უფრო ახლოსაა სიმართლესთან, მით უკეთესი.",
      "მარტო ეს ყოველდღიური გამოწვევაა: ათი კითხვა, სლაიდერი სავარაუდო დიაპაზონზე და ქულა სიახლოვით (ზუსტი მნიშვნელობა 100 ქულაა, დიაპაზონის მეოთხედით დაშორება — ნული) და დღის ლიდერბორდი. მეგობრებთან 2–6 მოთამაშე ერთდროულად წერს თავის რიცხვს და რაუნდს ყველაზე ახლოს მოხვედრილი იგებს: 1-ზე-1 თამაშში ქულას ყველაზე ახლოს მყოფი იღებს, სამიდან — პოდიუმია, ზუსტი პასუხი კი ბონუსს იძლევა.",
      "ყოველი რიცხვი მონაცემთა ბაზამდე მიდის, ხოლო მეგობრების ოთახებს საკუთარი კითხვების ნაკრები აქვს, ამიტომ ყოველდღიური თამაშიდან პასუხებს ვერავინ ისწავლის.",
    ],
    es: [
      "Aproximado futbolero es un juego de cifras del fútbol. Cada pregunta nombra un número real: el precio de un fichaje, el valor de mercado máximo de un jugador, sus goles en liga en una temporada, sus partidos en un club, su altura o el público de una gran noche europea. Das una cifra, y cuanto más se acerque a la real, mejor.",
      "Solo es un reto diario: diez preguntas, un deslizador sobre un rango plausible y puntos por proximidad (el valor exacto vale 100, a un cuarto del rango no suma), con la clasificación de precisión del día. Con amigos, de 2 a 6 jugadores escriben su cifra a la vez y gana la ronda el que más se acerca: en un 1 contra 1 suma el más cercano, con tres o más hay podio, y el pleno da bonus.",
      "Es el mismo espíritu del precio justo y del clásico \"quién se acerca más gana\", con fútbol: adivina el precio del jugador, su valor de mercado o el público de un partido. Cada dato es trazable a su conjunto de datos, y las salas con amigos usan su propio banco de preguntas, así que nadie puede aprenderse las respuestas del reto diario.",
    ],
    tr: [
      "En Yakın Tahmin, bir futbol sayıları oyunudur. Her soru gerçek bir sayıyı sorar: bir bonservis bedeli, bir oyuncunun en yüksek piyasa değeri, bir sezondaki lig golleri, bir kulüpteki maç sayısı, boyu ya da büyük bir Avrupa gecesindeki seyirci sayısı. Bir sayı söylersin; gerçeğe ne kadar yakınsa o kadar iyi.",
      "Tek başına bir günlük oyundur: on soru, makul bir aralıkta bir kaydırıcı ve yakınlığa göre puan (tam değer 100 puan, aralığın dörtte biri kadar uzak tahmin sıfır) ve günün isabet liderlik tablosu. Arkadaşlarla 2–6 oyuncu tahminini aynı anda yazar ve turu en yakın tahmin eden kazanır: 1v1'de en yakın olan puan alır, üç ve daha fazla oyuncuda kürsü vardır, tam isabet bonus kazandırır.",
      "Her sayı izlenebilir bir veri setinden gelir ve arkadaş odaları kendi soru havuzunu kullanır; böylece kimse cevapları günlük oyundan ezberleyemez.",
    ],
    ru: [
      "«Кто ближе?» — футбольная игра на знание цифр. В каждом вопросе нужно назвать реальное число: стоимость трансфера, пиковую рыночную стоимость футболиста, его голы в лиге за сезон, матчи за клуб, рост или число зрителей на большом европейском матче. Назови число — чем ближе к правильному ответу, тем лучше.",
      "В одиночной игре — ежедневное испытание из десяти вопросов: для каждого есть шкала с правдоподобным диапазоном, а очки начисляются за точность (точный ответ даёт 100 очков, промах на четверть диапазона — ноль). В конце дня покажут рейтинг точности. В игре с друзьями от 2 до 6 игроков одновременно вводят свои ответы, и раунд выигрывает тот, кто оказался ближе всех: в игре 1 на 1 очки получает тот, кто ближе, а при трёх и более игроках есть пьедестал. За точный ответ — бонус.",
      "Это футбольная версия викторинного раунда «кто ближе — тот и выиграл»: угадывай стоимость трансфера, рыночную стоимость или число зрителей на матче. Каждое число взято из проверяемого набора данных, а в комнатах с друзьями используется свой пул вопросов, так что ответы из ежедневного испытания не помогут.",
    ],
    pt: [
      "Quem chega mais perto? é um jogo de números do futebol. Cada pergunta pede um dado real: o valor de uma transferência, o pico do valor de mercado de um jogador, os gols dele no campeonato em uma temporada, partidas por um clube, sua altura ou o público de uma grande noite europeia. Você dá um número; quanto mais perto do real, melhor.",
      "No modo individual, é um desafio diário: dez perguntas, um controle deslizante em uma faixa plausível e pontos pela proximidade. O valor exato vale 100 pontos; se ficar a um quarto da faixa de distância, não marca nada. Há também o ranking diário de precisão. Com amigos, de 2 a 6 jogadores digitam seus palpites ao mesmo tempo, e o mais próximo vence a rodada: no 1v1, quem chega mais perto pontua; com três ou mais, há um pódio, e acertar o valor exato rende bônus.",
      "A ideia é a mesma do preço justo e do desempate de quiz em que vence quem chega mais perto, aplicada ao futebol: adivinhe o valor da transferência, o valor de mercado ou o público de uma partida. Cada número vem de uma base de dados rastreável, e as salas com amigos usam seu próprio conjunto de perguntas, então ninguém consegue decorar as respostas do desafio diário.",
    ],
    de: [
      "Schätzfragen ist ein Fußball-Zahlenspiel. In jeder Frage geht es um einen echten Wert: eine Ablösesumme, den höchsten Marktwert eines Spielers, seine Ligatore in einer Saison, seine Spiele für einen Verein, seine Körpergröße oder die Zuschauerzahl bei einem großen Europapokalabend. Gib eine Zahl ein. Je näher sie am echten Wert liegt, desto besser.",
      "Allein spielst du die Tages-Challenge: zehn Fragen, ein Schieberegler mit einem plausiblen Wertebereich und Punkte je nach Nähe. Der genaue Wert bringt 100 Punkte; ab einem Viertel des Bereichs Abstand gibt es keine Punkte. Dazu kommt die Rangliste für die Tagesgenauigkeit. Mit Freunden geben 2 bis 6 Spieler gleichzeitig ihre Schätzung ab. Die nächste Antwort gewinnt die Runde: Bei 1 gegen 1 zählt die nähere Schätzung. Ab drei Spielern gibt es ein Podium, und eine genaue Antwort bringt einen Bonus.",
      "Das Prinzip kennst du vielleicht aus „The Price Is Right“ und der Stichfrage „Wer liegt am nächsten?“ im Kneipenquiz: Wie hoch war die Ablöse, wie hoch der Marktwert, wie viele Zuschauer waren da? Jede Zahl stammt aus einem nachvollziehbaren Datensatz. In Freundesräumen gibt es einen eigenen Fragenpool, damit niemand die Antworten aus der Tages-Challenge kennt.",
    ],
    it: [
      "Vince chi si avvicina di più è un gioco di numeri sul calcio. Ogni domanda riguarda un dato reale: il costo di un trasferimento, il valore di mercato massimo di un calciatore, i suoi gol in campionato in una stagione, le sue presenze in una squadra, la sua altezza o il pubblico presente in una grande serata europea. Tu dai un numero: più si avvicina a quello vero, meglio è.",
      "In solitaria è una sfida giornaliera: dieci domande, un cursore che copre un intervallo plausibile e punti assegnati in base a quanto ti avvicini. Il valore esatto vale 100 punti; se ti discosti di un quarto dell’intervallo, non fai punti. C’è anche una classifica giornaliera basata sulla precisione. Con gli amici, da 2 a 6 giocatori inseriscono la propria risposta contemporaneamente e chi si avvicina di più vince il turno: in una sfida 1v1 fa punti chi è più vicino; con almeno tre giocatori c’è un podio e la risposta esatta vale un bonus.",
      "L’idea è quella del gioco del prezzo giusto e dello spareggio «chi si avvicina di più» dei quiz al pub, applicata al calcio: indovina il costo del trasferimento, il valore di mercato o il numero di spettatori. Ogni numero proviene da un archivio consultabile e le stanze con gli amici usano domande diverse, così nessuno può imparare le risposte da quelle giornaliere.",
    ],
    fr: [
      "Au plus proche te fait deviner des chiffres du foot. Chaque question porte sur une vraie statistique : montant d’un transfert, valeur marchande maximale d’un joueur, buts inscrits en championnat sur une saison, matchs disputés pour un club, taille ou affluence d’une grande soirée européenne. Donne un chiffre : plus tu es proche, meilleur est ton résultat.",
      "En solo, le défi du jour comprend 10 questions, un curseur sur une fourchette plausible et un score basé sur la proximité : la valeur exacte rapporte 100 points ; à un quart de la fourchette, tu n’en marques aucun. Un classement quotidien mesure la précision. Entre amis, de 2 à 6 joueurs saisissent leurs réponses en même temps et le plus proche gagne la manche : en duel 1v1, il marque ; à 3 joueurs ou plus, un podium départage les joueurs ; une réponse exacte rapporte un bonus.",
      "Le principe rappelle la question subsidiaire d’un quiz : estime le montant d’un transfert, une valeur marchande ou une affluence. Chaque chiffre provient d’une source vérifiable. Les salons entre amis ont leur propre série de questions pour que personne ne puisse connaître les réponses grâce au défi du jour.",
    ],
    el: [
      "Το Ποιος πλησιάζει περισσότερο; είναι ποδοσφαιρικό παιχνίδι αριθμών. Κάθε ερώτηση δίνει ένα πραγματικό στοιχείο: ποσό μεταγραφής, υψηλότερη αξία παίκτη, γκολ πρωταθλήματος σε μία σεζόν, συμμετοχές σε σύλλογο, ύψος ή προσέλευση σε μεγάλο ευρωπαϊκό αγώνα. Δώσε έναν αριθμό· όσο πιο κοντά είναι στην αλήθεια, τόσο καλύτερα.",
      "Μόνος σου παίζεις καθημερινό παιχνίδι: δέκα ερωτήσεις, μια μπάρα επιλογής σε εύλογο εύρος και βαθμοί ανάλογα με την εγγύτητα — η ακριβής τιμή δίνει 100, ενώ απόσταση ίση με το ένα τέταρτο του εύρους δεν δίνει βαθμούς — μαζί με ημερήσιο πίνακα ακρίβειας. Με φίλους, 2 έως 6 παίκτες γράφετε ταυτόχρονα τις απαντήσεις σας και ο κοντινότερος κερδίζει τον γύρο: σε 1v1 βαθμολογείται ο πιο κοντινός, με τρεις ή περισσότερους υπάρχει βάθρο, ενώ η ακριβής απάντηση δίνει μπόνους.",
      "Είναι η ίδια ιδέα με το παιχνίδι εκτίμησης τιμής και την ερώτηση «ποιος πλησιάζει περισσότερο» σε ισοπαλία ενός κουίζ παμπ, με θέμα το ποδόσφαιρο: βρες το ποσό μεταγραφής, την αξία παίκτη ή την προσέλευση. Κάθε αριθμός προέρχεται από σύνολο δεδομένων που μπορείς να ελέγξεις και τα δωμάτια φίλων χρησιμοποιούν δική τους δεξαμενή ερωτήσεων, ώστε να μη μαθαίνεις τις απαντήσεις από το καθημερινό παιχνίδι.",
    ],
  },
  "free-kicks": {
    en: [
      "Free Kicks is a coin game with a goal wall. You stake coins, and each attack starts with a football question. A correct answer opens another section of the goal and asks the next question; a wrong answer or a timeout locks answering, so you have to shoot with whatever is open.",
      "When you shoot, you pick a zone; the keeper dives for one of the open zones and the pot pays out according to how many were open, so more correct answers mean a safer shot but a smaller multiplier. Miss and the stake is gone; score and you can cash out or take another attack with the pot on the line.",
      "On this page you play with practice points that cannot be withdrawn. In the app, signed-in players stake real coins from their wallet, with the same fair odds and the house margin shown on every state.",
    ],
    ka: [
      "„თავისუფალი დარტყმები“ ქოინების თამაშია კარის კედლით. დებ ფსონს და ყოველი შეტევა საფეხბურთო კითხვით იწყება. სწორი პასუხი კარის კიდევ ერთ მონაკვეთს ხსნის და შემდეგ კითხვას სვამს; შეცდომა ან დროის ამოწურვა პასუხებს ბლოკავს და უნდა დაარტყა იმით, რაც გახსნილია.",
      "დარტყმისას ზონას ირჩევ; მეკარე ერთ-ერთ გახსნილ ზონაში ვარდება და ბანკი გახსნილი ზონების რაოდენობის მიხედვით იხდის — მეტი სწორი პასუხი უფრო უსაფრთხო დარტყმასა და მეტ მულტიპლიკატორს ნიშნავს. ააცილე — ფსონი წავიდა; გაიტანე — აიღე ბანკი ან სცადე შემდეგი შეტევა.",
      "ამ გვერდზე სავარჯიშო ქულებით თამაშობ, რომელთა გამოტანა შეუძლებელია. აპლიკაციაში ავტორიზებული მოთამაშეები საფულის ნამდვილ ქოინებს დებენ, იმავე სამართლიანი შანსებით და ყოველ მდგომარეობაზე ნაჩვენები სახლის მარჟით.",
    ],
    es: [
      "Tiros libres es un juego con monedas y una barrera en la portería. Apuestas monedas y cada ataque empieza con una pregunta de fútbol. Un acierto abre otra sección de la portería y lanza la siguiente pregunta; un fallo o el tiempo agotado bloquea las respuestas y tienes que tirar con lo que esté abierto.",
      "Al tirar eliges una zona; el portero se lanza a una de las zonas abiertas y el bote paga según cuántas había abiertas, así que más aciertos significan un tiro más seguro y un multiplicador mayor. Falla y la apuesta se pierde; marca y puedes retirar o jugar otro ataque con el bote en juego.",
      "En esta página juegas con puntos de práctica que no se pueden retirar. En la app, los jugadores registrados apuestan monedas reales de su cartera, con las mismas probabilidades justas y el margen de la casa visible en cada estado.",
    ],
    tr: [
      "Serbest Vuruşlar, kale duvarlı bir jeton oyunudur. Jeton yatırırsın ve her hücum bir futbol sorusuyla başlar. Doğru cevap kalenin bir bölümünü daha açar ve sonraki soruyu sorar; yanlış cevap ya da süre aşımı cevaplamayı kilitler, böylece açık ne varsa onunla şut çekmen gerekir.",
      "Şut çektiğinde bir bölge seçersin; kaleci açık bölgelerden birine uzanır ve pot kaç bölgenin açık olduğuna göre öder; yani daha çok doğru cevap daha güvenli bir şut ve daha büyük bir çarpan demektir. Kaçırırsan bahis gider; gol atarsan parayı çekebilir ya da potu ortaya koyarak yeni bir hücum yapabilirsin.",
      "Bu sayfada çekilemeyen alıştırma puanlarıyla oynarsın. Uygulamada giriş yapmış oyuncular cüzdanlarından gerçek jeton yatırır; aynı adil oranlar ve her durumda gösterilen kasa payı geçerlidir.",
    ],
    ru: [
      "«Штрафные» — игра на монеты с воротами, разделёнными на зоны. Ты выбираешь, сколько монет потратить на атаку, а каждый удар начинается с футбольного вопроса. Правильный ответ открывает ещё одну зону ворот и задаёт следующий вопрос. После неправильного ответа или окончания времени отвечать больше нельзя, и бить придётся по тем зонам, которые успели открыться.",
      "Перед ударом выбери зону. Вратарь прыгает в одну из открытых зон, а награда зависит от того, сколько зон было открыто: чем больше правильных ответов, тем безопаснее удар и выше множитель. Промах — монеты за атаку пропадают. Забьёшь — можешь забрать выигрыш или пойти в новую атаку и поставить его под угрозу.",
      "На этой странице ты играешь только на тренировочные очки, которые нельзя вывести. В приложении игроки после входа используют монеты из своего кошелька; шансы остаются такими же прозрачными, а доля игры показана на каждом этапе.",
    ],
    pt: [
      "Cobrança de falta é um jogo de moedas com uma barreira no gol. Você usa moedas e cada ataque começa com uma pergunta de futebol. Uma resposta certa abre mais uma parte do gol e traz a próxima pergunta; uma resposta errada ou o fim do tempo bloqueia novas respostas, então você precisa chutar com as partes que estiverem abertas.",
      "Na hora de chutar, você escolhe uma área; o goleiro salta para uma das áreas abertas e o saldo é pago de acordo com quantas estavam abertas. Assim, mais respostas certas deixam o chute mais seguro e aumentam o multiplicador. Se errar o gol, perde as moedas; se marcar, pode retirar o saldo ou partir para outro ataque com ele em jogo.",
      "Nesta página, você joga com pontos de treino que não podem ser sacados. No app, jogadores conectados usam moedas reais da carteira, com as mesmas probabilidades justas e a margem da casa visível em cada estado.",
    ],
    de: [
      "Freistoß-Spiel ist ein Münzspiel mit einer Torwand. Du wählst eine Münzmenge, und jeder Angriff beginnt mit einer Fußballfrage. Bei richtiger Antwort wird ein weiterer Teil des Tors freigeschaltet und die nächste Frage gestellt. Bei einer falschen Antwort oder abgelaufener Zeit kannst du nicht mehr antworten und musst mit den offenen Zonen schießen.",
      "Beim Schuss wählst du eine Zone. Der Torwart springt in eine der offenen Zonen. Der Münzvorrat vervielfacht sich je nachdem, wie viele Zonen offen waren. Je mehr richtige Antworten, desto mehr Zonen sind offen: Der Schuss wird sicherer, der Multiplikator aber kleiner. Triffst du nicht, sind die Münzen weg. Bei einem Tor kannst du die Münzen sichern oder für einen weiteren Angriff verwenden.",
      "Auf dieser Seite spielst du nur mit Übungspunkten, die nicht abgehoben werden können. In der App spielen angemeldete Spieler mit echten Münzen aus ihrem Guthaben. Die Regeln und Quizballs Anteil werden in jeder Spielphase angezeigt.",
    ],
    it: [
      "Calci di punizione è un gioco con monete e una porta divisa in zone. Scommetti monete e ogni attacco inizia con una domanda di calcio. Se rispondi correttamente, si apre un’altra zona della porta e arriva una nuova domanda; se sbagli o finisce il tempo, non puoi più rispondere e devi tirare con le zone rimaste aperte.",
      "Quando tiri, scegli una zona; il portiere si tuffa verso una delle zone aperte e la vincita dipende da quante zone erano aperte. Più risposte corrette rendono il tiro più sicuro, ma riducono il moltiplicatore. Se sbagli, perdi la puntata; se segni, puoi incassare o tentare un altro attacco mettendo in gioco il montepremi.",
      "Su questa pagina giochi solo con punti di prova, che non puoi prelevare. Nell’app, chi ha effettuato l’accesso usa monete di gioco dal proprio portafoglio: le stesse quote e il margine del banco sono mostrati in ogni fase.",
    ],
    fr: [
      "Dans Coups francs, tu joues avec des pièces et une cible devant le but. Tu places tes pièces, puis chaque attaque commence par une question de foot. Une bonne réponse ouvre une nouvelle zone du but et affiche la question suivante ; une erreur ou la fin du chrono bloque les réponses, et tu dois tirer depuis les zones ouvertes.",
      "Pour tirer, choisis une zone ; le gardien plonge vers l’une des zones ouvertes et le total dépend de leur nombre. Ainsi, plus tu réponds juste, plus le tir est sûr, mais le coefficient diminue. Si tu rates, tu perds les pièces placées ; si tu marques, tu peux les sécuriser ou tenter une autre attaque avec ces pièces toujours placées.",
      "Sur cette page, tu joues avec des points d’entraînement non récupérables. Dans l’app, les joueurs connectés placent des pièces de leur portefeuille ; les mêmes probabilités équitables et la commission du jeu sont affichées à chaque étape.",
    ],
    el: [
      "Οι Εκτελέσεις φάουλ είναι παιχνίδι με νομίσματα και τέρμα-στόχο. Βάζεις νομίσματα και κάθε επίθεση αρχίζει με μια ποδοσφαιρική ερώτηση. Η σωστή απάντηση ανοίγει άλλο ένα τμήμα της εστίας και φέρνει την επόμενη ερώτηση· η λάθος απάντηση ή η λήξη του χρόνου σταματά τις απαντήσεις, οπότε σουτάρεις με όσα τμήματα είναι ανοιχτά.",
      "Όταν σουτάρεις, διάλεξε ζώνη· ο τερματοφύλακας πέφτει σε μία από τις ανοιχτές ζώνες και τα νομίσματα που παίρνεις εξαρτώνται από το πόσες ήταν ανοιχτές. Περισσότερες σωστές απαντήσεις κάνουν το σουτ ασφαλέστερο, αλλά μειώνουν τον πολλαπλασιαστή. Αν αστοχήσεις, χάνεις όσα έβαλες· αν σκοράρεις, μπορείς να κλειδώσεις τα νομίσματα ή να συνεχίσεις με άλλη επίθεση, διατηρώντας το σύνολο σε αναμονή.",
      "Σε αυτή τη σελίδα παίζεις μόνο με δοκιμαστικούς πόντους, που δεν μεταφέρονται. Στην εφαρμογή, οι συνδεδεμένοι παίκτες βάζουν νομίσματα από το πορτοφόλι τους, ενώ οι ίδιοι υπολογισμοί και το περιθώριο του παιχνιδιού εμφανίζονται σε κάθε κατάσταση.",
    ],
  },
  "road-to-goal": {
    en: [
      "Road to Goal is a ladder of eleven zones from your own box to the opponent's goal. You choose a fixed stake, then answer one football question per zone under a fifteen-second clock. Each correct answer moves you up a zone and raises the multiplier; the questions get harder the closer you get to goal.",
      "After every zone you decide: cash out what the ladder is worth so far, or continue to the next question with the whole pot at risk. One wrong answer or timeout ends the run and the stake is lost. Clearing all eleven zones pays the top of the ladder.",
      "On this page you play with practice points only. In the app, signed-in players stake real coins at fixed amounts, the question order is committed before the run starts, and the round proof can be verified afterwards.",
    ],
    ka: [
      "„გზა კარამდე“ თერთმეტი ზონის კიბეა შენი მოედნის ნახევრიდან მოწინააღმდეგის კარამდე. ირჩევ ფიქსირებულ ფსონს და ყოველ ზონაზე ერთ საფეხბურთო კითხვას პასუხობ თხუთმეტწამიან დროში. ყოველი სწორი პასუხი ერთი ზონით წინ გწევს და მულტიპლიკატორს ზრდის; კარისკენ კითხვები რთულდება.",
      "ყოველი ზონის შემდეგ წყვეტ: აიღე, რაც კიბემ აქამდე მოგცა, ან გააგრძელე შემდეგი კითხვისკენ მთელი ბანკის რისკით. ერთი შეცდომა ან დროის ამოწურვა სერიას ამთავრებს და ფსონი იკარგება. თერთმეტივე ზონის გავლა კიბის მაქსიმუმს იხდის.",
      "ამ გვერდზე მხოლოდ სავარჯიშო ქულებით თამაშობ. აპლიკაციაში ავტორიზებული მოთამაშეები ფიქსირებული ოდენობით ნამდვილ ქოინებს დებენ, კითხვების რიგი სერიის დაწყებამდე ფიქსირდება და რაუნდის მტკიცებულების გადამოწმება მოგვიანებით შეიძლება.",
    ],
    es: [
      "Camino al gol es una escalera de once zonas desde tu área hasta la portería rival. Eliges una apuesta fija y respondes una pregunta de fútbol por zona con quince segundos de reloj. Cada acierto te sube una zona y aumenta el multiplicador; las preguntas se endurecen cuanto más cerca estás del gol.",
      "Tras cada zona decides: retirar lo que vale la escalera hasta ahora o seguir a la siguiente pregunta con todo el bote en juego. Un fallo o el tiempo agotado termina la racha y la apuesta se pierde. Superar las once zonas paga el tope de la escalera.",
      "En esta página juegas solo con puntos de práctica. En la app, los jugadores registrados apuestan monedas reales en cantidades fijas, el orden de las preguntas se fija antes de empezar y la prueba de la ronda puede verificarse después.",
    ],
    tr: [
      "Gole Giden Yol, kendi ceza sahandan rakip kaleye on bir bölgelik bir merdivendir. Sabit bir bahis seçersin, sonra on beş saniyelik süre altında bölge başına bir futbol sorusu cevaplarsın. Her doğru cevap seni bir bölge yukarı taşır ve çarpanı yükseltir; kaleye yaklaştıkça sorular zorlaşır.",
      "Her bölgeden sonra karar verirsin: merdivenin o ana kadarki değerini çek ya da tüm potu riske atarak sonraki soruya devam et. Bir yanlış cevap ya da süre aşımı koşuyu bitirir ve bahis kaybedilir. On bir bölgenin tamamını geçmek merdivenin tepesini öder.",
      "Bu sayfada yalnızca alıştırma puanlarıyla oynarsın. Uygulamada giriş yapmış oyuncular sabit tutarlarda gerçek jeton yatırır, soru sırası koşu başlamadan önce sabitlenir ve tur kanıtı sonradan doğrulanabilir.",
    ],
    ru: [
      "«Путь к голу» — это лестница из одиннадцати зон от своей штрафной до ворот соперника. Выбери фиксированное количество монет для игры, а затем отвечай на футбольный вопрос в каждой зоне за пятнадцать секунд. Каждый правильный ответ поднимает тебя на зону выше и увеличивает множитель. Чем ближе к воротам, тем сложнее вопросы.",
      "После каждой зоны решай, что делать дальше: забрать текущую награду или перейти к следующему вопросу, рискуя всеми накопленными монетами. Ошибка или окончание времени завершает игру, и монеты за вход пропадают. Пройди все одиннадцать зон — получишь максимальную награду.",
      "На этой странице ты играешь только на тренировочные очки. В приложении игроки после входа играют на фиксированное количество монет; порядок вопросов зафиксирован до начала игры, а подтверждение раунда можно проверить после неё.",
    ],
    pt: [
      "Rumo ao gol é uma escada de onze zonas, da sua área até o gol adversário. Você escolhe um valor fixo em moedas e responde a uma pergunta de futebol em cada zona, com quinze segundos no relógio. Cada resposta certa avança você uma zona e aumenta o multiplicador; as perguntas ficam mais difíceis quanto mais perto você chega do gol.",
      "Depois de cada zona, você decide: retirar o valor acumulado na escada ou continuar para a próxima pergunta com todo o saldo em jogo. Uma resposta errada ou o fim do tempo encerra a sequência e você perde as moedas usadas para entrar. Complete as onze zonas e receba o prêmio máximo da escada.",
      "Nesta página, você joga apenas com pontos de treino. No app, jogadores conectados usam moedas reais em valores fixos; a ordem das perguntas é definida antes do início da sequência, e depois é possível verificar o comprovante da rodada.",
    ],
    de: [
      "Weg zum Tor ist eine Leiter mit elf Zonen vom eigenen Strafraum bis zum gegnerischen Tor. Du wählst eine feste Münzmenge und beantwortest in jeder Zone innerhalb von fünfzehn Sekunden eine Fußballfrage. Mit jeder richtigen Antwort kommst du eine Zone weiter und der Multiplikator steigt. Je näher du dem Tor kommst, desto schwieriger werden die Fragen.",
      "Nach jeder Zone entscheidest du: Sichere die Münzen, die du bis dahin auf der Leiter gesammelt hast, oder beantworte die nächste Frage und spiele mit dem ganzen Münzvorrat weiter. Eine falsche Antwort oder abgelaufene Zeit beendet den Lauf und die Münzen sind weg. Schaffst du alle elf Zonen, erhältst du den höchsten Wert der Leiter.",
      "Auf dieser Seite spielst du nur mit Übungspunkten. In der App spielen angemeldete Spieler mit festen Münzmengen. Die Reihenfolge der Fragen steht fest, bevor der Lauf beginnt, und der Nachweis der Runde lässt sich anschließend prüfen.",
    ],
    it: [
      "In Verso il gol attraversi undici zone che va dalla tua area alla porta avversaria. Scegli una puntata fissa, poi rispondi a una domanda di calcio per ogni zona, con quindici secondi a disposizione. Ogni risposta corretta ti fa avanzare di una zona e aumenta il moltiplicatore; le domande diventano più difficili man mano che ti avvicini alla porta.",
      "Dopo ogni zona scegli se incassare il valore raggiunto sulla scala o continuare con la domanda successiva, rischiando l’intero montepremi. Una risposta sbagliata o lo scadere del tempo chiudono la partita e perdi la puntata. Supera tutte e undici le zone per ottenere la vincita massima.",
      "Su questa pagina giochi solo con punti di prova. Nell’app, chi ha effettuato l’accesso usa monete di gioco con importi fissi; l’ordine delle domande viene stabilito prima dell’inizio e la prova del turno può essere verificata in seguito.",
    ],
    fr: [
      "Dans Direction le but, avance de ta surface jusqu’au but adverse en traversant 11 zones. Place un nombre fixe de pièces, puis réponds à une question de foot par zone, avec 15 secondes au chrono. Chaque bonne réponse te fait avancer d’une zone et augmente le coefficient ; les questions deviennent plus difficiles à l’approche du but.",
      "Après chaque zone, décide : sécurise les pièces accumulées ou continue avec les pièces placées vers la question suivante. Une mauvaise réponse ou la fin du chrono met fin au parcours et tu perds les pièces placées. Atteins les 11 zones pour obtenir la récompense maximale.",
      "Sur cette page, tu joues uniquement avec des points d’entraînement. Dans l’app, les joueurs connectés placent des montants fixes en pièces ; l’ordre des questions est établi avant le début et la preuve de la manche peut être vérifiée ensuite.",
    ],
    el: [
      "Ο Δρόμος για το γκολ είναι μια σκάλα με έντεκα ζώνες, από τη δική σου περιοχή ως την αντίπαλη εστία. Διαλέγεις σταθερό αριθμό νομισμάτων και απαντάς μία ποδοσφαιρική ερώτηση σε κάθε ζώνη, με χρονόμετρο δεκαπέντε δευτερολέπτων. Κάθε σωστή απάντηση σε προχωρά μία ζώνη και αυξάνει τον πολλαπλασιαστή· οι ερωτήσεις δυσκολεύουν όσο πλησιάζεις στο γκολ.",
      "Μετά από κάθε ζώνη αποφασίζεις: κλείδωσε όσα νομίσματα έχεις συγκεντρώσει ή συνέχισε στην επόμενη ερώτηση με όλο το σύνολο να εξαρτάται από την απάντησή σου. Μια λάθος απάντηση ή η λήξη του χρόνου τελειώνει την προσπάθεια και χάνεις όσα έβαλες. Αν περάσεις και τις έντεκα ζώνες, παίρνεις το μέγιστο της σκάλας.",
      "Σε αυτή τη σελίδα παίζεις μόνο με δοκιμαστικούς πόντους. Στην εφαρμογή, οι συνδεδεμένοι παίκτες βάζουν νομίσματα σε σταθερά ποσά, η σειρά των ερωτήσεων ορίζεται πριν ξεκινήσει η προσπάθεια και η απόδειξη του γύρου μπορεί να επαληθευτεί μετά.",
    ],
  },
  "squad-spin": {
    en: [
      "Squad Spin is a run of spins. Each spin lands three reels on a club, a position and a nation, and you have fifteen seconds to name a footballer who fits all three, for example a Brazilian forward who played for Chelsea. Four- and five-reel runs add a league, a manager or a trophy and pay more per spin.",
      "A correct answer multiplies the pot; you then choose to cash out or spin again before the next reels are shown, so you never get to peek first. A wrong answer or a timeout ends the run and the stake is lost. Every combo has at least one verified answer, and names are accepted in English and Georgian spellings with typo tolerance.",
      "On this page you play with practice points only. In the app, signed-in players stake real coins, the multipliers come from measured accuracy per difficulty tier, and runs are capped at ten spins and forty times the stake.",
    ],
    ka: [
      "Squad Spin ტრიალების სერიაა. ყოველი ტრიალი სამ ბორბალს კლუბზე, პოზიციასა და ქვეყანაზე აჩერებს და გაქვს თხუთმეტი წამი, რომ დაასახელო ფეხბურთელი, რომელიც სამივეს ერგება — მაგალითად ბრაზილიელი თავდამსხმელი, რომელიც ჩელსიში თამაშობდა. ოთხ- და ხუთბორბლიანი სერიები ლიგას, მწვრთნელს ან ტროფეის ამატებს და ტრიალზე მეტს იხდის.",
      "სწორი პასუხი ბანკს ამრავლებს; შემდეგ ირჩევ — აიღო ბანკი თუ დაატრიალო ისევ — სანამ შემდეგ ბორბლებს დაინახავ, ასე რომ წინასწარ ვერ იჭვრიტები. შეცდომა ან დროის ამოწურვა სერიას ამთავრებს და ფსონი იკარგება. ყოველ კომბინაციას სულ მცირე ერთი დადასტურებული პასუხი აქვს; სახელები ინგლისურად და ქართულად, შეცდომების ტოლერანტობით მიიღება.",
      "ამ გვერდზე მხოლოდ სავარჯიშო ქულებით თამაშობ. აპლიკაციაში ავტორიზებული მოთამაშეები ნამდვილ ქოინებს დებენ, მულტიპლიკატორები სირთულის დონეების გაზომილი სიზუსტიდან მოდის და სერია ათ ტრიალსა და ფსონის ორმოცმაგზე ჩერდება.",
    ],
    es: [
      "Ruleta futbolera es una racha de giros. Cada giro deja tres carretes en un club, una posición y un país, y tienes quince segundos para nombrar un futbolista que encaje en los tres, por ejemplo un delantero brasileño que jugó en el Chelsea. Las rachas de cuatro y cinco carretes añaden liga, entrenador o trofeo y pagan más por giro.",
      "Un acierto multiplica el bote; después eliges retirar o girar de nuevo antes de ver los siguientes carretes, así que nunca puedes mirar primero. Un fallo o el tiempo agotado termina la racha y la apuesta se pierde. Cada combinación tiene al menos una respuesta verificada y los nombres se aceptan con tolerancia a erratas.",
      "En esta página juegas solo con puntos de práctica. En la app, los jugadores registrados apuestan monedas reales, los multiplicadores salen de la precisión medida por nivel de dificultad y las rachas se limitan a diez giros y cuarenta veces la apuesta.",
    ],
    tr: [
      "Futbol Çarkı bir dizi çevirmedir. Her çevirme üç makarayı bir kulüp, bir mevki ve bir ülkeye oturtur ve üçüne de uyan bir futbolcunun adını söylemek için on beş saniyen vardır, örneğin Chelsea'de oynamış Brezilyalı bir forvet. Dört ve beş makaralı koşular bir lig, bir teknik direktör ya da bir kupa ekler ve çevirme başına daha çok öder.",
      "Doğru cevap potu çarpar; sonra, sonraki makaralar gösterilmeden önce parayı çekmeyi ya da yeniden çevirmeyi seçersin, yani asla önceden bakamazsın. Yanlış cevap ya da süre aşımı koşuyu bitirir ve bahis kaybedilir. Her kombinasyonun en az bir doğrulanmış cevabı vardır; isimler yazım hatası toleransıyla İngilizce ve Gürcüce yazımlarıyla kabul edilir.",
      "Bu sayfada yalnızca alıştırma puanlarıyla oynarsın. Uygulamada giriş yapmış oyuncular gerçek jeton yatırır, çarpanlar zorluk seviyesi başına ölçülen isabetten gelir ve koşular on çevirme ve bahsin kırk katıyla sınırlıdır.",
    ],
    ru: [
      "Футбольный спин — это серия вращений. Каждый раз три барабана показывают клуб, позицию и страну, а у тебя есть пятнадцать секунд, чтобы назвать футболиста, которому подходят все три условия. Например, бразильского нападающего, который играл за «Челси». В сериях с четырьмя и пятью барабанами добавляется лига, тренер или трофей, а за каждый спин начисляется больше.",
      "Правильный ответ увеличивает сумму, а затем ты выбираешь: забрать её или крутить снова, пока не показаны следующие барабаны. Подсмотреть заранее не получится. Ошибка или истечение времени завершают серию, а монеты сгорают. Для каждой комбинации есть как минимум один проверенный ответ; имена принимаются в английском и грузинском написании, ошибки в написании тоже допустимы.",
      "На этой странице ты играешь только на тренировочные очки. В приложении игроки, выполнившие вход, используют настоящие монеты, множители рассчитываются по измеренной точности для каждого уровня сложности, а серия ограничена десятью вращениями и суммой, не превышающей монеты за участие более чем в сорок раз.",
    ],
    pt: [
      "Roleta de futebol é uma sequência de giros. Cada giro para três rolos em um clube, uma posição e uma seleção, e você tem quinze segundos para dizer o nome de um jogador que combine com os três, como um atacante brasileiro que jogou no Chelsea. Sequências com quatro ou cinco rolos acrescentam uma liga, um técnico ou um troféu e pagam mais por giro.",
      "Uma resposta certa multiplica o saldo; depois, você escolhe retirar ou girar de novo antes de ver os próximos rolos, então não dá para espiar antes. Uma resposta errada ou o fim do tempo encerra a sequência e você perde as moedas usadas para entrar. Toda combinação tem pelo menos uma resposta verificada, e os nomes são aceitos nas grafias em inglês e georgiano, com tolerância a erros de digitação.",
      "Nesta página, você joga apenas com pontos de treino. No app, jogadores conectados usam moedas reais, os multiplicadores vêm da precisão medida em cada nível de dificuldade, e as sequências têm limite de dez giros e quarenta vezes o valor usado para entrar.",
    ],
    de: [
      "Fußball-Glücksrad besteht aus mehreren Drehungen. Bei jeder Drehung landen drei Walzen auf einem Verein, einer Position und einer Nation. Du hast fünfzehn Sekunden, um einen Spieler zu nennen, auf den alles zutrifft, zum Beispiel einen deutschen Stürmer, der für Chelsea gespielt hat. Läufe mit vier oder fünf Walzen ergänzen eine Liga, einen Trainer oder eine Trophäe und bringen mehr Münzen pro Drehung.",
      "Eine richtige Antwort vervielfacht den Münzvorrat. Danach entscheidest du, ob du die Münzen sicherst oder noch einmal drehst. Die nächsten Walzen werden erst anschließend gezeigt, du kannst also nicht vorher nachsehen. Eine falsche Antwort oder abgelaufene Zeit beendet den Lauf, und die Münzen sind weg. Für jede Kombination gibt es mindestens eine geprüfte Antwort. Namen werden mit englischer und georgischer Schreibweise sowie kleinen Tippfehlern erkannt.",
      "Auf dieser Seite spielst du nur mit Übungspunkten. In der App spielen angemeldete Spieler mit echten Münzen. Die Multiplikatoren beruhen auf der gemessenen Trefferquote der jeweiligen Schwierigkeitsstufe. Ein Lauf ist auf zehn Drehungen und das Vierzigfache der gewählten Münzmenge begrenzt.",
    ],
    it: [
      "Ruota della rosa è una serie di giri. A ogni giro, tre rulli mostrano una squadra, un ruolo e una nazionalità; hai quindici secondi per nominare un calciatore che corrisponda a tutti e tre, per esempio un attaccante brasiliano che ha giocato nel Chelsea. Le serie con quattro o cinque rulli aggiungono un campionato, un allenatore o un trofeo e pagano di più a ogni giro.",
      "Una risposta corretta moltiplica il montepremi. Poi scegli se incassare o fare un altro giro, prima che vengano mostrati i rulli successivi: non puoi sbirciare in anticipo. Una risposta sbagliata o lo scadere del tempo chiudono la partita e perdi la puntata. Ogni combinazione ha almeno una risposta verificata; accettiamo i nomi nelle grafie inglesi e georgiane e tolleriamo gli errori di battitura.",
      "Su questa pagina giochi solo con punti di prova. Nell’app, chi ha effettuato l’accesso usa monete di gioco; i moltiplicatori si basano sulla precisione misurata per ogni livello di difficoltà e ogni partita è limitata a dieci giri e a quaranta volte la puntata.",
    ],
    fr: [
      "La roue du foot se joue sur une suite de tours. À chacun, la roue indique un club, un poste et un pays ; tu as 15 secondes pour citer un joueur correspondant aux 3, par exemple un attaquant brésilien qui a joué à Chelsea. Les parcours avec 4 ou 5 critères ajoutent un championnat, un entraîneur ou un trophée et rapportent plus de pièces par tour.",
      "Une bonne réponse multiplie le total ; choisis ensuite de sécuriser tes pièces ou de continuer avant que les prochains critères apparaissent : tu ne peux pas les voir à l’avance. Une erreur ou la fin du chrono met fin au parcours et te fait perdre les pièces placées. Chaque combinaison possède au moins une réponse vérifiée ; les noms sont reconnus en anglais et en géorgien, avec une tolérance aux fautes de frappe.",
      "Sur cette page, tu joues uniquement avec des points d’entraînement. Dans l’app, les joueurs connectés placent des pièces ; les coefficients dépendent de la précision mesurée à chaque niveau de difficulté, et chaque parcours est limité à 10 tours et à 40 fois le nombre de pièces placées.",
    ],
    el: [
      "Ο Ποδοσφαιρικός τροχός είναι μια σειρά από περιστροφές. Σε κάθε περιστροφή εμφανίζονται τρεις επιλογές: σύλλογος, θέση και εθνική ομάδα, και έχεις δεκαπέντε δευτερόλεπτα για να ονομάσεις ποδοσφαιριστή που ταιριάζει και στα τρία, για παράδειγμα έναν Βραζιλιάνο επιθετικό που έπαιξε στην Τσέλσι. Οι γύροι με τέσσερις ή πέντε επιλογές προσθέτουν πρωτάθλημα, προπονητή ή τρόπαιο και δίνουν περισσότερα ανά γύρο.",
      "Μια σωστή απάντηση πολλαπλασιάζει τα νομίσματα· μετά διαλέγεις αν θα κλειδώσεις όσα έχεις ή θα συνεχίσεις πριν εμφανιστούν οι επόμενες επιλογές, ώστε να μην μπορείς να τις δεις νωρίτερα. Μια λάθος απάντηση ή η λήξη του χρόνου τελειώνει την προσπάθεια και χάνεις όσα έβαλες. Κάθε συνδυασμός έχει τουλάχιστον μία επαληθευμένη απάντηση, και τα ονόματα γίνονται δεκτά στα αγγλικά και τα γεωργιανά με ανοχή σε ορθογραφικά λάθη.",
      "Σε αυτή τη σελίδα παίζεις μόνο με δοκιμαστικούς πόντους. Στην εφαρμογή, οι συνδεδεμένοι παίκτες βάζουν νομίσματα, οι πολλαπλασιαστές βασίζονται στην καταγεγραμμένη ακρίβεια κάθε επιπέδου δυσκολίας και οι προσπάθειες έχουν όριο δέκα περιστροφών και σαράντα φορές τον αρχικό αριθμό νομισμάτων.",
    ],
  },
};

/** Season 3 page bodies join only with the flag on (see SEASON3_GAME_PAGES). */
export const GAME_PAGE_DETAILS: Record<string, Partial<Record<SeoPageLocale, string[]>>> = SEASON_3_ENABLED
  ? { ...LIVE_GAME_PAGE_DETAILS, ...SEASON3_PAGE_DETAILS }
  : LIVE_GAME_PAGE_DETAILS;

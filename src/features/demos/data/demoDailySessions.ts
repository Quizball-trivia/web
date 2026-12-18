import { normalizeAnswer } from "@/lib/answerMatching";
import { arabicDemoAliases, arabicDemoName } from "./arabicDemoNames";
import { missingXiMatches } from "@/features/game-mode-lab/data/missingXi";
import { CHAIN_PLAYERS, CHAIN_PUZZLES, findChainPlayer, getPlayer, shareClub, solve } from "@/features/mini-games/data/passChain";
import type { PassChainLinkResult, PassChainPlayer } from "@/lib/domain/dailyChallenge";
import { getSniperRounds } from "@/features/mini-games/data/statSniper";
import type {
  CardDetectiveSession,
  DailyChallengeSession,
  DailyChallengeType,
  FootballLogicSession,
  MoneyDropSession,
} from "@/lib/domain/dailyChallenge";
import type { Locale } from "@/lib/i18n/messages";
import { getI18nText } from "@/lib/utils/i18n";
import { getPoolSessions } from "./demoPoolSessions";
import type { FifaCardsSession } from "@/lib/domain/dailyChallenge";
import { FIFA_CARDS, PLAYABLE_EDITIONS } from "@/features/mini-games/data/guessFifaCard";
import { DEMO_QUESTIONS } from "./demoQuestions";

type L = Locale;
/** The labels here sit on real demo content, which stays out of French: fr reads English. */
type LabelLocale = Exclude<L, "fr" | "el">;

const EXTRA = {
  "Money Drop": {
    "es": "Money Drop",
    "pt": "Money Drop",
    "de": "Münzen verteilen",
    "tr": "Money Drop",
    "it": "Money Drop",
    "id": "Money Drop",
    "ar": "تحدي المليون"
  },
  "Answer correctly to protect your money": {
    "es": "Responde bien para proteger tu dinero",
    "pt": "Responda corretamente para proteger seu dinheiro",
    "de": "Antworte richtig, um dein Guthaben zu schützen",
    "tr": "Paranı korumak için doğru cevapla",
    "it": "Rispondi correttamente per salvare le tue monete",
    "id": "Jawab dengan benar untuk melindungi uangmu",
    "ar": "أجب إجابة صحيحة لتحافظ على أموالك"
  },
  "Football Logic": {
    "es": "Acertijos de fútbol",
    "pt": "Lógica do futebol",
    "de": "Bilderrätsel",
    "tr": "Futbol Bilmeceleri",
    "it": "Rebus di calcio",
    "id": "Teka-Teki Sepak Bola",
    "ar": "ألغاز كرة القدم"
  },
  "Decode the player from the two pictures": {
    "es": "Descifra al jugador a partir de las dos imágenes",
    "pt": "Descubra o jogador pelas duas imagens",
    "de": "Errate den Spieler anhand der beiden Bilder",
    "tr": "İki resimden oyuncuyu çöz",
    "it": "Scopri chi è il calciatore dalle due immagini",
    "id": "Tebak pemain dari dua gambar ini",
    "ar": "اكتشف اللاعب من الصورتين"
  },
  "Transfers": {
    "es": "Traspasos",
    "pt": "Transferências",
    "de": "Transfers",
    "tr": "Transferler",
    "it": "Trasferimenti",
    "id": "Transfer",
    "ar": "الانتقالات"
  },
  "Which player connects these two clubs with a world-record €222M transfer?": {
    "es": "¿Qué jugador une a estos dos clubes con un traspaso récord mundial de 222 M€?",
    "pt": "Qual jogador liga esses dois clubes com uma transferência recorde mundial de €222M?",
    "de": "Welcher Spieler verbindet diese beiden Vereine mit einem Weltrekordtransfer über 222 Mio. €?",
    "tr": "Hangi oyuncu bu iki kulübü 222 M€'luk dünya rekoru transferle birbirine bağlar?",
    "it": "Quale calciatore collega questi due club con un trasferimento da record mondiale di 222 milioni di euro?",
    "id": "Pemain mana yang menghubungkan kedua klub ini lewat transfer pemecah rekor dunia senilai €222M?",
    "ar": "من اللاعب الذي انتقل بين هذين الناديين في صفقة قياسية عالميًا بلغت €222M؟"
  },
  "Neymar": {
    "es": "Neymar",
    "pt": "Neymar",
    "de": "Neymar",
    "tr": "Neymar",
    "it": "Neymar",
    "id": "Neymar",
    "ar": "نيمار"
  },
  "Neymar moved from Barcelona to PSG for €222M in 2017 — still the world record.": {
    "es": "Neymar pasó del Barcelona al PSG por 222 M€ en 2017: sigue siendo el récord mundial.",
    "pt": "Neymar foi do Barcelona para o PSG por €222M em 2017 — ainda é o recorde mundial.",
    "de": "Neymar wechselte 2017 für 222 Mio. € von Barcelona zu PSG – bis heute Weltrekord.",
    "tr": "Neymar 2017'de 222 M€'ya Barcelona'dan PSG'ye geçti — hâlâ dünya rekoru.",
    "it": "Neymar passò dal Barcellona al PSG per 222 milioni di euro nel 2017: è ancora il record mondiale.",
    "id": "Neymar pindah dari Barcelona ke PSG dengan biaya €222M pada 2017 — masih menjadi rekor dunia.",
    "ar": "انتقل نيمار من برشلونة إلى باريس سان جيرمان مقابل €222M عام 2017، ولا تزال الصفقة الرقم القياسي العالمي."
  },
  "Which striker famously moved between these two rivals on a free transfer in 2014?": {
    "es": "¿Qué delantero pasó entre estos dos rivales con un traspaso libre en 2014?",
    "pt": "Qual atacante ficou conhecido por se transferir entre esses dois rivais sem custos em 2014?",
    "de": "Welcher Stürmer wechselte 2014 ablösefrei zwischen diesen beiden Rivalen?",
    "tr": "Hangi forvet 2014'te bu iki rakip arasında bedelsiz transferle geçti?",
    "it": "Quale attaccante passò in modo clamoroso da una di queste rivali all’altra a parametro zero nel 2014?",
    "id": "Penyerang mana yang terkenal pindah dari satu klub rival ke klub rival lainnya dengan status bebas transfer pada 2014?",
    "ar": "أي مهاجم انتقل بين هذين الغريمين في صفقة انتقال حر عام 2014؟"
  },
  "Robert Lewandowski": {
    "es": "Robert Lewandowski",
    "pt": "Robert Lewandowski",
    "de": "Robert Lewandowski",
    "tr": "Robert Lewandowski",
    "it": "Robert Lewandowski",
    "id": "Robert Lewandowski",
    "ar": "روبرت ليفاندوفسكي"
  },
  "Lewandowski left Dortmund for Bayern on a free in 2014 and became a Bundesliga legend.": {
    "es": "Lewandowski dejó el Dortmund por el Bayern gratis en 2014 y se convirtió en leyenda de la Bundesliga.",
    "pt": "Lewandowski deixou o Dortmund e foi para o Bayern sem custos em 2014, tornando-se uma lenda da Bundesliga.",
    "de": "Lewandowski wechselte 2014 ablösefrei von Dortmund zum FC Bayern und wurde zur Bundesliga-Legende.",
    "tr": "Lewandowski 2014'te Dortmund'dan Bayern'e bedelsiz geçti ve bir Bundesliga efsanesi oldu.",
    "it": "Lewandowski lasciò il Dortmund per il Bayern Monaco a parametro zero nel 2014 e diventò una leggenda della Bundesliga.",
    "id": "Lewandowski meninggalkan Dortmund ke Bayern dengan status bebas transfer pada 2014 dan menjadi legenda Bundesliga.",
    "ar": "غادر ليفاندوفسكي دورتموند إلى بايرن مجانًا عام 2014، وأصبح أسطورة في الدوري الألماني."
  },
  "Which winger made a then-world-record move between these clubs in 2013?": {
    "es": "¿Qué extremo protagonizó en 2013 un traspaso entonces récord mundial entre estos clubes?",
    "pt": "Qual ponta fez uma transferência recorde mundial entre esses clubes em 2013?",
    "de": "Welcher Flügelspieler wechselte 2013 mit einem damaligen Weltrekordtransfer zwischen diesen Vereinen?",
    "tr": "Hangi kanat oyuncusu 2013'te bu kulüpler arasında o dönemin dünya rekoru transferini yaptı?",
    "it": "Quale ala passò da un club all’altro nel 2013 per una cifra all’epoca da record mondiale?",
    "id": "Winger mana yang mencatat transfer yang saat itu memecahkan rekor dunia antara kedua klub ini pada 2013?",
    "ar": "أي جناح أتم انتقالًا قياسيًا عالميًا آنذاك بين هذين الناديين عام 2013؟"
  },
  "Gareth Bale": {
    "es": "Gareth Bale",
    "pt": "Gareth Bale",
    "de": "Gareth Bale",
    "tr": "Gareth Bale",
    "it": "Gareth Bale",
    "id": "Gareth Bale",
    "ar": "غاريث بيل"
  },
  "Bale joined Real Madrid from Tottenham for ~€100M in 2013 — a world record at the time.": {
    "es": "Bale fichó por el Real Madrid desde el Tottenham por unos 100 M€ en 2013, récord mundial entonces.",
    "pt": "Bale foi do Tottenham para o Real Madrid por ~€100M em 2013 — recorde mundial na época.",
    "de": "Bale wechselte 2013 für rund 100 Mio. € von Tottenham zu Real Madrid – damals Weltrekord.",
    "tr": "Bale 2013'te Tottenham'dan ~100 M€'ya Real Madrid'e katıldı — o dönemde dünya rekoru.",
    "it": "Bale arrivò al Real Madrid dal Tottenham per circa 100 milioni di euro nel 2013: all’epoca era un record mondiale.",
    "id": "Bale bergabung dengan Real Madrid dari Tottenham dengan biaya sekitar €100M pada 2013 — rekor dunia saat itu.",
    "ar": "انضم بيل إلى ريال مدريد قادمًا من توتنهام مقابل نحو €100M عام 2013، في صفقة كانت قياسية عالميًا آنذاك."
  },
  "Which superstar moved between these clubs for a then-record £80M in 2009?": {
    "es": "¿Qué estrella pasó entre estos clubes por 80 M£, récord entonces, en 2009?",
    "pt": "Qual craque se transferiu entre esses clubes por um recorde de £80M em 2009?",
    "de": "Welcher Star wechselte 2009 für damals rekordverdächtige 80 Mio. £ zwischen diesen Vereinen?",
    "tr": "Hangi süperstar 2009'da bu kulüpler arasında o dönemin rekoru 80 M£'a geçti?",
    "it": "Quale fuoriclasse passò da un club all’altro per la cifra allora record di 80 milioni di sterline nel 2009?",
    "id": "Bintang mana yang pindah antara kedua klub ini dengan biaya £80M, rekor saat itu, pada 2009?",
    "ar": "أي نجم انتقل بين هذين الناديين مقابل مبلغ قياسي آنذاك بلغ £80M عام 2009؟"
  },
  "Cristiano Ronaldo": {
    "es": "Cristiano Ronaldo",
    "pt": "Cristiano Ronaldo",
    "de": "Cristiano Ronaldo",
    "tr": "Cristiano Ronaldo",
    "it": "Cristiano Ronaldo",
    "id": "Cristiano Ronaldo",
    "ar": "كريستيانو رونالدو"
  },
  "Cristiano Ronaldo's 2009 move from United to Real Madrid was the world record for four years.": {
    "es": "El traspaso de Cristiano Ronaldo del United al Real Madrid en 2009 fue récord mundial durante cuatro años.",
    "pt": "A transferência de Cristiano Ronaldo do United para o Real Madrid em 2009 foi recorde mundial por quatro anos.",
    "de": "Cristiano Ronaldos Wechsel 2009 von United zu Real Madrid war vier Jahre lang Weltrekord.",
    "tr": "Cristiano Ronaldo'nun 2009'da United'dan Real Madrid'e geçişi dört yıl boyunca dünya rekoruydu.",
    "it": "Il trasferimento di Cristiano Ronaldo dallo United al Real Madrid nel 2009 rimase il record mondiale per quattro anni.",
    "id": "Transfer Cristiano Ronaldo dari United ke Real Madrid pada 2009 menjadi rekor dunia selama empat tahun.",
    "ar": "كان انتقال كريستيانو رونالدو من يونايتد إلى ريال مدريد عام 2009 قياسيًا عالميًا لمدة أربعة أعوام."
  },
  "Which striker left this London club for Barcelona in 2007?": {
    "es": "¿Qué delantero dejó este club londinense por el Barcelona en 2007?",
    "pt": "Qual atacante saiu deste clube de Londres para o Barcelona em 2007?",
    "de": "Welcher Stürmer wechselte 2007 von diesem Londoner Verein zum FC Barcelona?",
    "tr": "Hangi forvet 2007'de bu Londra kulübünden Barcelona'ya gitti?",
    "it": "Quale attaccante lasciò questo club londinese per il Barcellona nel 2007?",
    "id": "Penyerang mana yang meninggalkan klub London ini untuk bergabung dengan Barcelona pada 2007?",
    "ar": "أي مهاجم غادر هذا النادي اللندني إلى برشلونة عام 2007؟"
  },
  "Thierry Henry": {
    "es": "Thierry Henry",
    "pt": "Thierry Henry",
    "de": "Thierry Henry",
    "tr": "Thierry Henry",
    "it": "Thierry Henry",
    "id": "Thierry Henry",
    "ar": "تييري هنري"
  },
  "Arsenal's all-time top scorer joined Barcelona in 2007 and won the treble there in 2009.": {
    "es": "El máximo goleador histórico del Arsenal fichó por el Barcelona en 2007 y ganó el triplete en 2009.",
    "pt": "O maior artilheiro da história do Arsenal foi para o Barcelona em 2007 e conquistou a tríplice coroa em 2009.",
    "de": "Arsenals Rekordtorschütze wechselte 2007 zum FC Barcelona und gewann dort 2009 das Triple.",
    "tr": "Arsenal'in tüm zamanların en golcü oyuncusu 2007'de Barcelona'ya katıldı ve 2009'da üçlemeyi kazandı.",
    "it": "Il miglior marcatore di sempre dell’Arsenal arrivò al Barcellona nel 2007 e vinse lì il triplete nel 2009.",
    "id": "Pencetak gol terbanyak sepanjang masa Arsenal bergabung dengan Barcelona pada 2007 dan meraih treble di sana pada 2009.",
    "ar": "انضم الهداف التاريخي لأرسنال إلى برشلونة عام 2007، وفاز معه بالثلاثية عام 2009."
  },
  "Which Georgian star moved between these clubs in January 2025?": {
    "es": "¿Qué estrella georgiana pasó entre estos clubes en enero de 2025?",
    "pt": "Qual craque georgiano se transferiu entre esses clubes em janeiro de 2025?",
    "de": "Welcher georgische Star wechselte im Januar 2025 zwischen diesen Vereinen?",
    "tr": "Hangi Gürcü yıldız Ocak 2025'te bu kulüpler arasında geçti?",
    "it": "Quale stella georgiana passò da uno di questi club all’altro nel gennaio 2025?",
    "id": "Bintang Georgia mana yang pindah antara kedua klub ini pada Januari 2025?",
    "ar": "أي نجم جورجي انتقل بين هذين الناديين في يناير 2025؟"
  },
  "Khvicha Kvaratskhelia": {
    "es": "Khvicha Kvaratskhelia",
    "pt": "Khvicha Kvaratskhelia",
    "de": "Khvicha Kvaratskhelia",
    "tr": "Khvicha Kvaratskhelia",
    "it": "Khvicha Kvaratskhelia",
    "id": "Khvicha Kvaratskhelia",
    "ar": "خفيتشا كفاراتسخيليا"
  },
  "Kvaradona swapped Naples for Paris in January 2025 and won the Champions League that spring.": {
    "es": "Kvaradona cambió Nápoles por París en enero de 2025 y ganó la Champions esa primavera.",
    "pt": "Kvaradona trocou Nápoles por Paris em janeiro de 2025 e conquistou a Champions League naquela primavera.",
    "de": "Kvaradona wechselte im Januar 2025 von Neapel nach Paris und gewann im selben Frühjahr die Champions League.",
    "tr": "Kvaradona Ocak 2025'te Napoli'yi Paris'le değiştirdi ve o bahar Şampiyonlar Ligi'ni kazandı.",
    "it": "Kvaradona lasciò Napoli per Parigi nel gennaio 2025 e vinse la Champions League quella primavera.",
    "id": "Kvaradona meninggalkan Napoli menuju Paris pada Januari 2025 dan menjuarai Liga Champions pada musim semi tahun itu.",
    "ar": "استبدل كفاراونا نابولي بباريس في يناير 2025، وفاز بدوري أبطال أوروبا في الربيع نفسه."
  },
  "Which midfielder returned between these clubs for a record £89M in 2016?": {
    "es": "¿Qué centrocampista regresó entre estos clubes por 89 M£, récord, en 2016?",
    "pt": "Qual meia voltou a se transferir entre esses clubes por um recorde de £89M em 2016?",
    "de": "Welcher Mittelfeldspieler wechselte 2016 für die Rekordablöse von 89 Mio. £ zwischen diesen Vereinen zurück?",
    "tr": "Hangi orta saha 2016'da bu kulüpler arasında rekor 89 M£'a geri döndü?",
    "it": "Quale centrocampista tornò in uno di questi club nel 2016 per la cifra record di 89 milioni di sterline?",
    "id": "Gelandang mana yang kembali ke salah satu dari kedua klub ini dengan biaya £89M, rekor saat itu, pada 2016?",
    "ar": "أي لاعب وسط عاد بين هذين الناديين مقابل رقم قياسي بلغ £89M عام 2016؟"
  },
  "Paul Pogba": {
    "es": "Paul Pogba",
    "pt": "Paul Pogba",
    "de": "Paul Pogba",
    "tr": "Paul Pogba",
    "it": "Paul Pogba",
    "id": "Paul Pogba",
    "ar": "بول بوغبا"
  },
  "Pogba left United for free in 2012 and returned from Juventus for a then-world-record £89M.": {
    "es": "Pogba dejó el United gratis en 2012 y volvió desde la Juventus por 89 M£, récord mundial entonces.",
    "pt": "Pogba saiu do United sem custos em 2012 e voltou da Juventus por £89M, então recorde mundial.",
    "de": "Pogba verließ United 2012 ablösefrei und kehrte für damals weltrekordverdächtige 89 Mio. £ von Juventus zurück.",
    "tr": "Pogba 2012'de United'dan bedelsiz ayrıldı ve Juventus'tan o dönemin dünya rekoru 89 M£'a döndü.",
    "it": "Pogba lasciò lo United a parametro zero nel 2012 e tornò dalla Juventus per una cifra allora da record mondiale di 89 milioni di sterline.",
    "id": "Pogba meninggalkan United dengan status bebas transfer pada 2012, lalu kembali dari Juventus dengan biaya £89M, rekor dunia saat itu.",
    "ar": "غادر بوغبا يونايتد مجانًا عام 2012، ثم عاد من يوفنتوس مقابل رقم قياسي عالمي آنذاك بلغ £89M."
  },
  "Which Brazilian striker moved between these clubs in 2002 after winning the World Cup?": {
    "es": "¿Qué delantero brasileño pasó entre estos clubes en 2002 tras ganar el Mundial?",
    "pt": "Qual atacante brasileiro se transferiu entre esses clubes em 2002 depois de ganhar a Copa do Mundo?",
    "de": "Welcher brasilianische Stürmer wechselte 2002 nach dem WM-Sieg zwischen diesen Vereinen?",
    "tr": "Hangi Brezilyalı forvet 2002'de Dünya Kupası'nı kazandıktan sonra bu kulüpler arasında geçti?",
    "it": "Quale attaccante brasiliano passò da uno di questi club all’altro nel 2002 dopo aver vinto i Mondiali?",
    "id": "Penyerang Brasil mana yang pindah di antara klub-klub ini pada 2002 setelah menjuarai Piala Dunia?",
    "ar": "أي مهاجم برازيلي انتقل بين هذين الناديين عام 2002 بعد فوزه بكأس العالم؟"
  },
  "Ronaldo Nazário": {
    "es": "Ronaldo Nazário",
    "pt": "Ronaldo Nazário",
    "de": "Ronaldo Nazário",
    "tr": "Ronaldo Nazário",
    "it": "Ronaldo Nazário",
    "id": "Ronaldo Nazário",
    "ar": "رونالدو نازاريو"
  },
  "Fresh off his 2002 World Cup heroics, O Fenômeno joined the Galácticos from Inter.": {
    "es": "Recién coronado en el Mundial 2002, O Fenômeno llegó a los Galácticos desde el Inter.",
    "pt": "Depois de brilhar na Copa do Mundo de 2002, O Fenômeno saiu da Inter para integrar os Galácticos.",
    "de": "Nach seinem WM-Triumph 2002 wechselte O Fenômeno von Inter zu den Galácticos.",
    "tr": "2002 Dünya Kupası kahramanlığının ardından O Fenômeno Inter'den Galácticos'a katıldı.",
    "it": "Fresco delle imprese ai Mondiali del 2002, O Fenômeno si unì ai Galácticos arrivando dall’Inter.",
    "id": "Usai tampil gemilang di Piala Dunia 2002, O Fenômeno bergabung dengan Galácticos dari Inter.",
    "ar": "بعد تألقه اللافت في كأس العالم 2002، انضم أُ فينومينو إلى غالاكتيكوس قادمًا من إنتر."
  },
  "Which French forward moved between these clubs in 2017 for €180M?": {
    "es": "¿Qué delantero francés pasó entre estos clubes en 2017 por 180 M€?",
    "pt": "Qual atacante francês se transferiu entre esses clubes por €180M em 2017?",
    "de": "Welcher französische Stürmer wechselte 2017 für 180 Mio. € zwischen diesen Vereinen?",
    "tr": "Hangi Fransız forvet 2017'de 180 M€'ya bu kulüpler arasında geçti?",
    "it": "Quale attaccante francese passò da uno di questi club all’altro nel 2017 per 180 milioni di euro?",
    "id": "Penyerang Prancis mana yang pindah antara kedua klub ini pada 2017 dengan biaya €180M?",
    "ar": "أي مهاجم فرنسي انتقل بين هذين الناديين عام 2017 مقابل €180M؟"
  },
  "Kylian Mbappé": {
    "es": "Kylian Mbappé",
    "pt": "Kylian Mbappé",
    "de": "Kylian Mbappé",
    "tr": "Kylian Mbappé",
    "it": "Kylian Mbappé",
    "id": "Kylian Mbappé",
    "ar": "كيليان مبابي"
  },
  "The teenage Mbappé left Monaco for PSG in the second-biggest transfer of all time.": {
    "es": "El adolescente Mbappé dejó el Mónaco por el PSG en el segundo traspaso más caro de la historia.",
    "pt": "Ainda adolescente, Mbappé saiu do Monaco para o PSG na segunda transferência mais cara da história.",
    "de": "Der damals noch jugendliche Mbappé wechselte für die zweitteuerste Ablöse aller Zeiten von Monaco zu PSG.",
    "tr": "Genç Mbappé, tüm zamanların en pahalı ikinci transferiyle Monaco'dan PSG'ye geçti.",
    "it": "Il giovanissimo Mbappé lasciò il Monaco per il PSG nel secondo trasferimento più costoso di sempre.",
    "id": "Mbappé yang masih remaja meninggalkan Monaco ke PSG dalam transfer terbesar kedua sepanjang masa.",
    "ar": "غادر مبابي الشاب موناكو إلى باريس سان جيرمان في ثاني أغلى صفقة انتقال على الإطلاق."
  },
  "Which defender rose through this club's academy and later captained the other?": {
    "es": "¿Qué defensa salió de la cantera de este club y después fue capitán del otro?",
    "pt": "Qual zagueiro foi formado na base deste clube e depois foi capitão do outro?",
    "de": "Welcher Verteidiger kam aus der Jugend dieses Vereins und wurde später Kapitän des anderen?",
    "tr": "Hangi savunmacı bu kulübün akademisinden yetişti ve daha sonra diğerinin kaptanı oldu?",
    "it": "Quale difensore è cresciuto nel settore giovanile di questo club e in seguito è diventato capitano dell’altro?",
    "id": "Bek mana yang meniti karier lewat akademi klub ini, lalu menjadi kapten klub lainnya?",
    "ar": "أي مدافع تدرج في أكاديمية هذا النادي، ثم حمل شارة قيادة النادي الآخر؟"
  },
  "Sergio Ramos": {
    "es": "Sergio Ramos",
    "pt": "Sergio Ramos",
    "de": "Sergio Ramos",
    "tr": "Sergio Ramos",
    "it": "Sergio Ramos",
    "id": "Sergio Ramos",
    "ar": "سيرخيو راموس"
  },
  "Ramos left Sevilla for Real Madrid at 19 and captained them to four Champions League titles.": {
    "es": "Ramos dejó el Sevilla por el Real Madrid a los 19 y lo capitaneó a cuatro Champions.",
    "pt": "Aos 19 anos, Ramos saiu do Sevilla para o Real Madrid e, como capitão, conquistou quatro títulos da Champions League.",
    "de": "Ramos wechselte mit 19 vom FC Sevilla zu Real Madrid und führte das Team als Kapitän zu vier Champions-League-Titeln.",
    "tr": "Ramos 19 yaşında Sevilla'dan Real Madrid'e geçti ve kaptan olarak dört Şampiyonlar Ligi kazandı.",
    "it": "Ramos lasciò il Siviglia per il Real Madrid a 19 anni e da capitano lo guidò a quattro titoli di Champions League.",
    "id": "Ramos meninggalkan Sevilla untuk bergabung dengan Real Madrid saat berusia 19 tahun dan membawa klub itu meraih empat gelar Liga Champions.",
    "ar": "غادر راموس إشبيلية إلى ريال مدريد بعمر 19 عامًا، وقاده إلى أربعة ألقاب في دوري أبطال أوروبا."
  },
  "Missing XI": {
    "es": "Adivina el 11",
    "pt": "Escalação Misteriosa",
    "de": "Aufstellung erraten",
    "tr": "İlk 11 Tahmin Etme",
    "it": "Missing 11",
    "id": "Missing 11",
    "ar": "التشكيلة الناقصة"
  },
  "Tap a shirt and name the player who started there.": {
    "es": "Toca una camiseta y nombra al jugador que fue titular ahí.",
    "pt": "Toque em uma camisa e diga qual jogador foi titular naquela posição.",
    "de": "Tippe auf ein Trikot und nenne den Spieler, der dort in der Startelf stand.",
    "tr": "Bir formaya dokun ve orada ilk 11'de başlayan oyuncuyu söyle.",
    "it": "Tocca una maglia e indovina chi era titolare in quel ruolo.",
    "id": "Ketuk kostum dan sebutkan pemain yang menjadi pemain inti di posisi itu.",
    "ar": "اضغط على قميص واذكر اسم اللاعب الذي بدأ في ذلك المركز."
  },
  "Closest Wins": {
    "es": "Aproximado futbolero",
    "pt": "Mais Perto Vence",
    "de": "Schätzfragen",
    "tr": "En Yakın Tahmin",
    "it": "Vince chi si avvicina di più",
    "id": "Tebakan Terdekat",
    "ar": "الأقرب يفوز"
  },
  "Slide to your best guess.": {
    "es": "Desliza hasta tu mejor estimación.",
    "pt": "Deslize até o seu melhor palpite.",
    "de": "Stell den Regler auf deine beste Schätzung.",
    "tr": "En iyi tahminine kaydır.",
    "it": "Regola il cursore per dare la tua stima migliore.",
    "id": "Geser untuk menentukan tebakan terbaikmu.",
    "ar": "حرّك المؤشر إلى أفضل تخمين لديك."
  },
  "Pass Chain": {
    "es": "Conectando jugadores",
    "pt": "Passe em Cadeia",
    "de": "Fußballer verbinden",
    "tr": "Futbolcu Bağlantı Zinciri",
    "it": "Catena di passaggi",
    "id": "Rantai Operan",
    "ar": "سلسلة التمريرات"
  },
  "Link two players through shared clubs.": {
    "es": "Conecta a dos jugadores a través de clubes en común.",
    "pt": "Ligue dois jogadores por clubes em comum.",
    "de": "Verbinde zwei Spieler über gemeinsame Vereine.",
    "tr": "İki oyuncuyu ortak kulüpler üzerinden bağla.",
    "it": "Collega due calciatori attraverso i club in comune.",
    "id": "Hubungkan dua pemain lewat klub yang pernah mereka bela bersama.",
    "ar": "اربط بين لاعبين عبر الأندية المشتركة."
  },
  "FIFA Cards": {
    "es": "Cartas FIFA",
    "pt": "Cartas FIFA",
    "de": "Goldkarte erraten",
    "tr": "FIFA Kartları",
    "it": "Carte FIFA",
    "id": "Kartu FIFA",
    "ar": "بطاقات فيفا"
  },
  "Card Detective": {
    "es": "Adivina el jugador por su carta",
    "pt": "Detetive das Cartas",
    "de": "Spielerkarte erraten",
    "tr": "Kart Dedektifi",
    "it": "Indovina la carta",
    "id": "Tebak Kartu",
    "ar": "خمن البطاقة"
  },
  "A gold card, stats only — name the player.": {
    "es": "Una carta dorada, solo estadísticas: nombra al jugador.",
    "pt": "Uma carta dourada, só com estatísticas: adivinhe o jogador.",
    "de": "Nur Werte auf einer Goldkarte – errate den Spieler.",
    "tr": "Altın bir kart, sadece istatistikler — oyuncuyu söyle.",
    "it": "Una carta oro, solo statistiche: indovina il calciatore.",
    "id": "Kartu emas, hanya statistik — tebak nama pemainnya.",
    "ar": "بطاقة ذهبية وإحصاءات فقط — اذكر اسم اللاعب."
  },
  "Everything hidden, a 100-point hint budget per card — name the player using the least information.": {
    "es": "Todo oculto y 100 puntos de pistas por carta: nombra al jugador con la menor información posible.",
    "pt": "Tudo escondido, 100 pontos para dicas em cada carta: descubra o jogador usando o mínimo de informações.",
    "de": "Alles verborgen, 100 Hinweispunkte pro Karte: nenne den Spieler mit so wenigen Informationen wie möglich.",
    "tr": "Her şey gizli, her kartta 100 puanlık ipucu bütçesi — en az bilgiyle oyuncuyu söyle.",
    "it": "Hai 100 punti da spendere in indizi per ogni carta coperta. Indovina il calciatore usando meno indizi possibile.",
    "id": "Semuanya tersembunyi, anggaran petunjuk 100 poin per kartu — tebak nama pemain dengan informasi sesedikit mungkin.",
    "ar": "كل شيء مخفي، مع ميزانية تلميحات قدرها 100 نقطة لكل بطاقة — خمن اللاعب بأقل قدر من المعلومات."
  }
} as const satisfies Record<string, { es: string; pt: string; de: string; tr: string; it: string; id: string; ar: string }>;
/** Display labels that the mini-game data keeps in English only. */
const MATCH_LABELS: Record<string, Record<LabelLocale, string>> = {
  "vs Manchester United — 2011 Champions League Final": { en: "vs Manchester United — 2011 Champions League Final", ka: "მანჩესტერ იუნაიტედთან — 2011 ჩემპიონთა ლიგის ფინალი", es: "vs Manchester United — Final de la Champions 2011", tr: "Manchester United'a karşı — 2011 Şampiyonlar Ligi Finali", ru: "против «Манчестер Юнайтед» — финал Лиги чемпионов 2011 года", pt: "vs Manchester United — Final da Champions League de 2011", de: "gegen Manchester United — Champions-League-Finale 2011", it: "Finale di Champions League 2011", id: "Final Liga Champions 2011", ar: "ضد مانشستر يونايتد — نهائي دوري أبطال أوروبا 2011" },
  "vs Juventus — 2017 Champions League Final": { en: "vs Juventus — 2017 Champions League Final", ka: "იუვენტუსთან — 2017 ჩემპიონთა ლიგის ფინალი", es: "vs Juventus — Final de la Champions 2017", tr: "Juventus'a karşı — 2017 Şampiyonlar Ligi Finali", ru: "против «Ювентуса» — финал Лиги чемпионов 2017 года", pt: "vs Juventus — Final da Champions League de 2017", de: "gegen Juventus — Champions-League-Finale 2017", it: "Finale di Champions League 2017", id: "Final Liga Champions 2017", ar: "ضد يوفنتوس — نهائي دوري أبطال أوروبا 2017" },
  "vs France — 2022 World Cup Final": { en: "vs France — 2022 World Cup Final", ka: "საფრანგეთთან — 2022 მსოფლიო ჩემპიონატის ფინალი", es: "vs Francia — Final del Mundial 2022", tr: "Fransa'ya karşı — 2022 Dünya Kupası Finali", ru: "против Франции — финал чемпионата мира 2022 года", pt: "vs França — Final da Copa do Mundo de 2022", de: "gegen Frankreich — WM-Finale 2022", it: "Finale dei Mondiali 2022", id: "Final Piala Dunia 2022", ar: "ضد فرنسا — نهائي كأس العالم 2022" },
};
export const LEAGUE_LABELS: Record<string, Record<LabelLocale, string>> = {
  "Liga Portugal": { en: "Liga Portugal", ka: "პორტუგალიის ლიგა", es: "Liga Portugal", tr: "Portekiz Ligi", ru: "Лига Португалии", pt: "Liga Portugal", de: "Liga Portugal", it: "Liga Portugal", id: "Liga Portugal", ar: "الدوري البرتغالي" },
  "Portuguese Liga ZON SAGRES": { en: "Portuguese Liga ZON SAGRES", ka: "პორტუგალიის ლიგა", es: "Liga portuguesa", tr: "Portekiz Ligi", ru: "Португальская лига ZON SAGRES", pt: "Liga Portuguesa ZON SAGRES", de: "Portugiesische Liga ZON SAGRES", it: "Liga portoghese ZON SAGRES", id: "Liga Portugal ZON SAGRES", ar: "الدوري البرتغالي ZON SAGRES" },
  "Ligue 1 McDonald's": { en: "Ligue 1 McDonald's", ka: "ლიგა 1", es: "Ligue 1", tr: "Ligue 1", ru: "Лига 1 McDonald's", pt: "Ligue 1 McDonald's", de: "Ligue 1 McDonald's", it: "Ligue 1 McDonald's", id: "Ligue 1 McDonald's", ar: "الدوري الفرنسي McDonald's" },
  "Major League Soccer": { en: "Major League Soccer", ka: "MLS", es: "MLS", tr: "MLS", ru: "Главная футбольная лига США", pt: "Major League Soccer", de: "Major League Soccer", it: "Major League Soccer", id: "Major League Soccer", ar: "الدوري الأمريكي لكرة القدم" },
  "USA Major League Soccer": { en: "USA Major League Soccer", ka: "MLS", es: "MLS", tr: "MLS", ru: "Главная футбольная лига США", pt: "Major League Soccer dos EUA", de: "Major League Soccer der USA", it: "Major League Soccer USA", id: "Major League Soccer Amerika Serikat", ar: "الدوري الأمريكي لكرة القدم" },
  "Pro League": { en: "Pro League", ka: "პრო ლიგა", es: "Pro League", tr: "Pro Lig", ru: "Про-лига", pt: "Liga Profissional", de: "Pro League", it: "Pro League", id: "Pro League", ar: "الدوري المحترف" },
  "ROSHN Saudi League": { en: "ROSHN Saudi League", ka: "საუდის პრო ლიგა", es: "Liga Profesional Saudí", tr: "Suudi Pro Ligi", ru: "Саудовская лига ROSHN", pt: "Liga Saudita ROSHN", de: "ROSHN Saudi League", it: "ROSHN Saudi League", id: "Liga Arab Saudi ROSHN", ar: "دوري روشن السعودي" },
  "Russian Premier League": { en: "Russian Premier League", ka: "რუსეთის პრემიერ ლიგა", es: "Liga Premier rusa", tr: "Rusya Premier Ligi", ru: "Российская Премьер-лига", pt: "Premier League Russa", de: "Russische Premier League", it: "Premier League russa", id: "Liga Primer Rusia", ar: "الدوري الروسي الممتاز" },
  "Serie A Enilive": { en: "Serie A Enilive", ka: "სერია A", es: "Serie A", tr: "Serie A", ru: "Серия А Enilive", pt: "Serie A Enilive", de: "Serie A Enilive", it: "Serie A Enilive", id: "Serie A Enilive", ar: "الدوري الإيطالي Enilive" },
  "Spain Primera Division": { en: "Spain Primera Division", ka: "ლა ლიგა", es: "LaLiga", tr: "La Liga", ru: "Первый дивизион Испании", pt: "LaLiga", de: "Spanische Primera División", it: "Primera División spagnola", id: "Divisi Primera Spanyol", ar: "دوري الدرجة الأولى الإسباني" },
  "Turkish Süper Lig": { en: "Turkish Süper Lig", ka: "თურქეთის სუპერ ლიგა", es: "Süper Lig turca", tr: "Türkiye Süper Ligi", ru: "Турецкая Суперлига", pt: "Süper Lig Turca", de: "Türkische Süper Lig", it: "Süper Lig turca", id: "Süper Lig Turki", ar: "الدوري التركي الممتاز" },
  "Premier League": { en: "Premier League", ka: "პრემიერ ლიგა", es: "Premier League", tr: "Premier Lig", ru: "Премьер-лига", pt: "Premier League", de: "Premier League", it: "Premier League", id: "Liga Inggris", ar: "الدوري الإنجليزي الممتاز" },
  "Serie A": { en: "Serie A", ka: "სერია A", es: "Serie A", tr: "Serie A", ru: "Серия А", pt: "Serie A", de: "Serie A", it: "Serie A", id: "Serie A", ar: "الدوري الإيطالي" },
  "Ligue 1": { en: "Ligue 1", ka: "ლიგა 1", es: "Ligue 1", tr: "Ligue 1", ru: "Лига 1", pt: "Ligue 1", de: "Ligue 1", it: "Ligue 1", id: "Ligue 1", ar: "الدوري الفرنسي" },
  "LaLiga": { en: "LaLiga", ka: "ლა ლიგა", es: "LaLiga", tr: "LaLiga", ru: "Ла Лига", pt: "LaLiga", de: "LaLiga", it: "LaLiga", id: "LaLiga", ar: "الدوري الإسباني" },
  "Eredivisie": { en: "Eredivisie", ka: "ერედივიზიე", es: "Eredivisie", tr: "Eredivisie", ru: "Эредивизи", pt: "Eredivisie", de: "Eredivisie", it: "Eredivisie", id: "Eredivisie", ar: "الدوري الهولندي الممتاز" },
  "Primeira Liga": { en: "Primeira Liga", ka: "პრიმეირა ლიგა", es: "Primeira Liga", tr: "Primeira Liga", ru: "Примейра-лига", pt: "Primeira Liga", de: "Primeira Liga", it: "Primeira Liga", id: "Primeira Liga", ar: "الدوري البرتغالي الممتاز" },
  "Süper Lig": { en: "Süper Lig", ka: "სუპერ ლიგა", es: "Süper Lig", tr: "Süper Lig", ru: "Суперлига", pt: "Süper Lig", de: "Süper Lig", it: "Süper Lig", id: "Süper Lig", ar: "الدوري التركي الممتاز" },
  "Saudi Pro League": { en: "Saudi Pro League", ka: "საუდის პრო ლიგა", es: "Liga Profesional Saudí", tr: "Suudi Pro Ligi", ru: "Саудовская Про-лига", pt: "Liga Profissional Saudita", de: "Saudi Pro League", it: "Saudi Pro League", id: "Liga Pro Arab Saudi", ar: "الدوري السعودي للمحترفين" },
  "MLS": { en: "MLS", ka: "MLS", es: "MLS", tr: "MLS", ru: "MLS", pt: "MLS", de: "MLS", it: "MLS", id: "MLS", ar: "الدوري الأمريكي لكرة القدم" },
  "English Premier League": { en: "English Premier League", ka: "ინგლისის პრემიერ ლიგა", es: "Premier League inglesa", tr: "İngiltere Premier Ligi", ru: "Английская Премьер-лига", pt: "Premier League Inglesa", de: "Englische Premier League", it: "Premier League inglese", id: "Liga Primer Inggris", ar: "الدوري الإنجليزي الممتاز" },
  "Italian Serie A": { en: "Italian Serie A", ka: "იტალიის სერია A", es: "Serie A italiana", tr: "İtalya Serie A", ru: "Итальянская Серия А", pt: "Serie A Italiana", de: "Italienische Serie A", it: "Serie A italiana", id: "Serie A Italia", ar: "الدوري الإيطالي الدرجة الأولى" },
  "German 1. Bundesliga": { en: "German 1. Bundesliga", ka: "გერმანიის ბუნდესლიგა", es: "Bundesliga alemana", tr: "Almanya Bundesliga", ru: "Немецкая Бундеслига", pt: "Bundesliga Alemã", de: "1. Bundesliga", it: "1. Bundesliga tedesca", id: "Bundesliga 1 Jerman", ar: "الدوري الألماني الدرجة الأولى" },
  "Bundesliga": { en: "Bundesliga", ka: "ბუნდესლიგა", es: "Bundesliga", tr: "Bundesliga", ru: "Бундеслига", pt: "Bundesliga", de: "Bundesliga", it: "Bundesliga", id: "Bundesliga", ar: "الدوري الألماني" },
  "French Ligue 1": { en: "French Ligue 1", ka: "საფრანგეთის ლიგა 1", es: "Ligue 1 francesa", tr: "Fransa Ligue 1", ru: "Французская Лига 1", pt: "Ligue 1 Francesa", de: "Französische Ligue 1", it: "Ligue 1 francese", id: "Ligue 1 Prancis", ar: "الدوري الفرنسي الدرجة الأولى" },
  "La Liga": { en: "La Liga", ka: "ლა ლიგა", es: "LaLiga", tr: "La Liga", ru: "Ла Лига", pt: "LaLiga", de: "La Liga", it: "La Liga", id: "La Liga", ar: "الدوري الإسباني" },
  "LALIGA EA SPORTS": { en: "LALIGA EA SPORTS", ka: "ლა ლიგა", es: "LALIGA EA SPORTS", tr: "LALIGA EA SPORTS", ru: "LALIGA EA SPORTS", pt: "LALIGA EA SPORTS", de: "LALIGA EA SPORTS", it: "LALIGA EA SPORTS", id: "LALIGA EA SPORTS", ar: "LALIGA EA SPORTS" },
  "Championship": { en: "Championship", ka: "ჩემპიონშიპი", es: "Championship", tr: "Championship", ru: "Чемпионшип", pt: "Championship", de: "Championship", it: "Championship", id: "Championship", ar: "دوري البطولة الإنجليزية" },
  "Holland Eredivisie": { en: "Holland Eredivisie", ka: "ნიდერლანდების ერედივიზიე", es: "Eredivisie neerlandesa", tr: "Hollanda Eredivisie", ru: "Эредивизи Нидерландов", pt: "Eredivisie Holandesa", de: "Niederländische Eredivisie", it: "Eredivisie olandese", id: "Eredivisie Belanda", ar: "الدوري الهولندي الممتاز" },
  "Argentina Primera División": { en: "Argentina Primera División", ka: "არგენტინის პრიმერა დივიზიონი", es: "Primera División argentina", tr: "Arjantin Primera División", ru: "Примера Дивисьон Аргентины", pt: "Primeira Divisão Argentina", de: "Argentinische Primera División", it: "Primera División argentina", id: "División Primera Argentina", ar: "الدوري الأرجنتيني الدرجة الأولى" },
  "Chinese Super League": { en: "Chinese Super League", ka: "ჩინეთის სუპერლიგა", es: "Superliga china", tr: "Çin Süper Ligi", ru: "Китайская Суперлига", pt: "Superliga Chinesa", de: "Chinesische Super League", it: "Super League cinese", id: "Liga Super Tiongkok", ar: "الدوري الصيني الممتاز" },
  "Japanese J. League Division 1": { en: "Japanese J. League Division 1", ka: "იაპონიის J-ლიგა", es: "J. League japonesa", tr: "Japonya J. Ligi", ru: "Первый дивизион J-лиги Японии", pt: "J. League Japonesa", de: "Japanische J. League Division 1", it: "J1 League", id: "Divisi 1 J. League Jepang", ar: "دوري اليابان الدرجة الأولى" },
};
const label = (table: Record<string, Record<LabelLocale, string>>, locale: L, value: string) => (locale === "fr" || locale === "el" ? value : table[value]?.[locale] ?? value);
type ExtraKey = keyof typeof EXTRA;
/** Session names and one-line rules only; the questions and answers in this file have no French. */
const FR_LABELS: Partial<Record<ExtraKey, string>> = {
  "Money Drop": "Répartis tes pièces",
  "Answer correctly to protect your money": "Réponds juste pour garder tes pièces",
  "Football Logic": "Rébus foot",
  "Decode the player from the two pictures": "Trouve le joueur à partir des deux images",
  Transfers: "Transferts",
  "Missing XI": "Devine le 11",
  "Tap a shirt and name the player who started there.": "Touche un maillot et cite le joueur titulaire à ce poste.",
  "Closest Wins": "Au plus proche",
  "Slide to your best guess.": "Fais glisser le curseur jusqu’à ta réponse.",
  "Pass Chain": "Relie les joueurs",
  "Link two players through shared clubs.": "Relie deux joueurs par leurs clubs communs.",
  "FIFA Cards": "Devine la carte en or",
  "Card Detective": "Devine la carte",
  "A gold card, stats only — name the player.": "Une carte en or, les stats seulement : cite le joueur.",
  "Everything hidden, a 100-point hint budget per card — name the player using the least information.": "Tout est caché, 100 points d’indices par carte : cite le joueur avec le moins d’informations possible.",
};
/** en/ka inline; es/pt/de/tr/it/id/ar from EXTRA. `en` must be a known key, so an English copy edit without its translations fails to compile. */
const pick = (locale: L, en: ExtraKey, ka: string): string => {
  if (locale === "ka") return ka;
  if (locale === "fr") return FR_LABELS[en] ?? en;
  if (locale === "es" || locale === "pt" || locale === "de" || locale === "tr" || locale === "it" || locale === "id" || locale === "ar") return EXTRA[en][locale];
  return en;
};

/** The pool's questions have no French; its session names and one-line rules do, so English game names stay off French pages. */
function frenchPoolLabels(pool: ReturnType<typeof getPoolSessions>): ReturnType<typeof getPoolSessions> {
  return {
    trueFalse: { ...pool.trueFalse, title: "Vrai ou faux", description: "Dis si chaque affirmation de foot est vraie ou fausse" },
    clues: { ...pool.clues, title: "Qui suis-je ?", description: "Devine le joueur avec les indices : moins d’indices, plus de points" },
    countdown: { ...pool.countdown, title: "Cite le plus de joueurs", description: "Donne le plus de bonnes réponses avant la fin du chrono" },
    imposter: { ...pool.imposter, title: "Trouve l’intrus", description: "Sélectionne toutes les bonnes réponses et laisse les intrus de côté" },
    careerPath: { ...pool.careerPath, title: "Parcours du joueur", description: "Devine le joueur à partir de ses transferts" },
    highLow: { ...pool.highLow, title: "Higher or Lower", description: "Choisis la valeur la plus élevée pour prolonger ta série" },
    putInOrder: { ...pool.putInOrder, title: "Frise du foot", description: "Fais glisser les éléments dans le bon ordre" },
  };
}

function moneyDropSession(locale: L): MoneyDropSession {
  return {
    challengeType: "moneyDrop",
    title: pick(locale, "Money Drop", "ფულის ვარდნა"),
    description: pick(
      locale,
      "Answer correctly to protect your money",
      "უპასუხე სწორად, რომ დაიცვა შენი თანხა",
    ),
    questionCount: 10,
    secondsPerQuestion: 20,
    startingMoney: 1000,
    questions: DEMO_QUESTIONS.slice(0, 10).map((q) => ({
      id: q.id,
      category: getI18nText(q.category, locale),
      difficulty: q.difficulty,
      prompt: getI18nText(q.prompt, locale),
      options: q.options.map((option) => getI18nText(option, locale)),
      correctAnswerIndex: q.correctIndex,
      clue: null,
    })),
  };
}








function footballLogicSession(locale: L): FootballLogicSession {
  return {
    challengeType: "footballLogic",
    title: pick(locale, "Football Logic", "საფეხბურთო ლოგიკა"),
    description: pick(
      locale,
      "Decode the player from the two pictures",
      "ამოიცანი ფეხბურთელი ორი სურათით",
    ),
    questionCount: 10,
    secondsPerQuestion: 25,
    questions: [
      {
        id: "demo-fl-1",
        category: pick(locale, "Transfers", "ტრანსფერები"),
        difficulty: "easy",
        prompt: pick(
          locale,
          "Which player connects these two clubs with a world-record €222M transfer?",
          "რომელი ფეხბურთელი აკავშირებს ამ ორ კლუბს მსოფლიო რეკორდული €222-მილიონიანი ტრანსფერით?",
        ),
        imageAUrl: "/assets/demos/fl-fc-barcelona.png",
        imageBUrl: "/assets/demos/fl-paris-saint-germain.png",
        displayAnswer: pick(locale, "Neymar", "ნეიმარი"),
        acceptedAnswers: [...(locale === "ar" ? arabicDemoAliases("Neymar") : []), "Neymar", "Neymar Jr", "ნეიმარი"],
        explanation: pick(
          locale,
          "Neymar moved from Barcelona to PSG for €222M in 2017 — still the world record.",
          "ნეიმარი 2017 წელს ბარსელონადან პსჟ-ში €222 მილიონად გადავიდა — დღემდე მსოფლიო რეკორდია.",
        ),
      },
      {
        id: "demo-fl-2",
        category: pick(locale, "Transfers", "ტრანსფერები"),
        difficulty: "medium",
        prompt: pick(
          locale,
          "Which striker famously moved between these two rivals on a free transfer in 2014?",
          "რომელი თავდამსხმელი გადავიდა ამ ორ მეტოქეს შორის თავისუფალი ტრანსფერით 2014 წელს?",
        ),
        imageAUrl: "/assets/demos/fl-borussia-dortmund.png",
        imageBUrl: "/assets/demos/fl-bayern-munich.png",
        displayAnswer: pick(locale, "Robert Lewandowski", "რობერტ ლევანდოვსკი"),
        acceptedAnswers: [...(locale === "ar" ? arabicDemoAliases("Robert Lewandowski") : []),
          "Robert Lewandowski",
          "Lewandowski",
          "რობერტ ლევანდოვსკი",
          "ლევანდოვსკი",
        ],
        explanation: pick(
          locale,
          "Lewandowski left Dortmund for Bayern on a free in 2014 and became a Bundesliga legend.",
          "ლევანდოვსკიმ 2014 წელს დორტმუნდი ბაიერნზე თავისუფალი ტრანსფერით გაცვალა და ბუნდესლიგის ლეგენდა გახდა.",
        ),
      },
      {
        id: "demo-fl-3",
        category: pick(locale, "Transfers", "ტრანსფერები"),
        difficulty: "easy",
        prompt: pick(
          locale,
          "Which winger made a then-world-record move between these clubs in 2013?",
          "რომელი ვინგერი გადავიდა ამ ორ კლუბს შორის მაშინდელი მსოფლიო რეკორდით 2013 წელს?",
        ),
        imageAUrl: "/assets/demos/fl-tottenham-hotspur.png",
        imageBUrl: "/assets/demos/fl-real-madrid.png",
        displayAnswer: pick(locale, "Gareth Bale", "გარეთ ბეილი"),
        acceptedAnswers: [...(locale === "ar" ? arabicDemoAliases("Gareth Bale") : []), "Gareth Bale", "Bale", "გარეთ ბეილი", "ბეილი"],
        explanation: pick(
          locale,
          "Bale joined Real Madrid from Tottenham for ~€100M in 2013 — a world record at the time.",
          "ბეილი ტოტენჰემიდან რეალში ~€100 მილიონად გადავიდა 2013 წელს — მაშინდელი მსოფლიო რეკორდი.",
        ),
      },
      {
        id: "demo-fl-4",
        category: pick(locale, "Transfers", "ტრანსფერები"),
        difficulty: "easy",
        prompt: pick(
          locale,
          "Which superstar moved between these clubs for a then-record £80M in 2009?",
          "რომელი ვარსკვლავი გადავიდა ამ ორ კლუბს შორის მაშინდელი რეკორდული £80 მილიონად 2009 წელს?",
        ),
        imageAUrl: "/assets/demos/fl-manchester-united.png",
        imageBUrl: "/assets/demos/fl-real-madrid.png",
        displayAnswer: pick(locale, "Cristiano Ronaldo", "კრიშტიანუ რონალდუ"),
        acceptedAnswers: [...(locale === "ar" ? arabicDemoAliases("Cristiano Ronaldo") : []), "Cristiano Ronaldo", "Ronaldo", "CR7", "კრიშტიანუ რონალდუ", "რონალდუ"],
        explanation: pick(
          locale,
          "Cristiano Ronaldo's 2009 move from United to Real Madrid was the world record for four years.",
          "კრიშტიანუ რონალდუს 2009 წლის ტრანსფერი იუნაიტედიდან რეალში ოთხი წლის განმავლობაში მსოფლიო რეკორდი იყო.",
        ),
      },
      {
        id: "demo-fl-5",
        category: pick(locale, "Transfers", "ტრანსფერები"),
        difficulty: "medium",
        prompt: pick(
          locale,
          "Which striker left this London club for Barcelona in 2007?",
          "რომელმა თავდამსხმელმა დატოვა ეს ლონდონური კლუბი ბარსელონასთვის 2007 წელს?",
        ),
        imageAUrl: "/assets/demos/fl-arsenal-fc.png",
        imageBUrl: "/assets/demos/fl-fc-barcelona.png",
        displayAnswer: pick(locale, "Thierry Henry", "ტიერი ანრი"),
        acceptedAnswers: [...(locale === "ar" ? arabicDemoAliases("Thierry Henry") : []), "Thierry Henry", "Henry", "ტიერი ანრი", "ანრი"],
        explanation: pick(
          locale,
          "Arsenal's all-time top scorer joined Barcelona in 2007 and won the treble there in 2009.",
          "არსენალის ისტორიის საუკეთესო ბომბარდირი 2007 წელს ბარსელონას შეუერთდა და 2009 წელს ტრებლი მოიგო.",
        ),
      },
      {
        id: "demo-fl-6",
        category: pick(locale, "Transfers", "ტრანსფერები"),
        difficulty: "easy",
        prompt: pick(
          locale,
          "Which Georgian star moved between these clubs in January 2025?",
          "რომელი ქართველი ვარსკვლავი გადავიდა ამ ორ კლუბს შორის 2025 წლის იანვარში?",
        ),
        imageAUrl: "/assets/demos/fl-ssc-napoli.png",
        imageBUrl: "/assets/demos/fl-paris-saint-germain.png",
        displayAnswer: pick(locale, "Khvicha Kvaratskhelia", "ხვიჩა კვარაცხელია"),
        acceptedAnswers: [...(locale === "ar" ? arabicDemoAliases("Khvicha Kvaratskhelia") : []),
          "Khvicha Kvaratskhelia",
          "Kvaratskhelia",
          "Kvara",
          "ხვიჩა კვარაცხელია",
          "კვარაცხელია",
          "ხვიჩა",
        ],
        explanation: pick(
          locale,
          "Kvaradona swapped Naples for Paris in January 2025 and won the Champions League that spring.",
          "კვარადონამ 2025 წლის იანვარში ნეაპოლი პარიზზე გაცვალა და იმავე გაზაფხულზე ჩემპიონთა ლიგა მოიგო.",
        ),
      },
      {
        id: "demo-fl-7",
        category: pick(locale, "Transfers", "ტრანსფერები"),
        difficulty: "medium",
        prompt: pick(
          locale,
          "Which midfielder returned between these clubs for a record £89M in 2016?",
          "რომელი ნახევარმცველი დაბრუნდა ამ ორ კლუბს შორის რეკორდული £89 მილიონად 2016 წელს?",
        ),
        imageAUrl: "/assets/demos/fl-juventus-fc.png",
        imageBUrl: "/assets/demos/fl-manchester-united.png",
        displayAnswer: pick(locale, "Paul Pogba", "პოლ პოგბა"),
        acceptedAnswers: [...(locale === "ar" ? arabicDemoAliases("Paul Pogba") : []), "Paul Pogba", "Pogba", "პოლ პოგბა", "პოგბა"],
        explanation: pick(
          locale,
          "Pogba left United for free in 2012 and returned from Juventus for a then-world-record £89M.",
          "პოგბამ იუნაიტედი უფასოდ დატოვა 2012-ში და იუვენტუსიდან მაშინდელი მსოფლიო რეკორდით, £89 მილიონად დაბრუნდა.",
        ),
      },
      {
        id: "demo-fl-8",
        category: pick(locale, "Transfers", "ტრანსფერები"),
        difficulty: "medium",
        prompt: pick(
          locale,
          "Which Brazilian striker moved between these clubs in 2002 after winning the World Cup?",
          "რომელი ბრაზილიელი თავდამსხმელი გადავიდა ამ ორ კლუბს შორის 2002 წელს, მსოფლიო ჩემპიონატის მოგების შემდეგ?",
        ),
        imageAUrl: "/assets/demos/fl-inter-milan.png",
        imageBUrl: "/assets/demos/fl-real-madrid.png",
        displayAnswer: pick(locale, "Ronaldo Nazário", "რონალდო ნაზარიო"),
        acceptedAnswers: [...(locale === "ar" ? arabicDemoAliases("Ronaldo Nazário") : []), "Ronaldo Nazario", "Ronaldo", "R9", "რონალდო ნაზარიო", "რონალდო"],
        explanation: pick(
          locale,
          "Fresh off his 2002 World Cup heroics, O Fenômeno joined the Galácticos from Inter.",
          "2002 წლის მუნდიალის გმირობის შემდეგ „ფენომენი“ ინტერიდან „გალაქტიკოსებს“ შეუერთდა.",
        ),
      },
      {
        id: "demo-fl-9",
        category: pick(locale, "Transfers", "ტრანსფერები"),
        difficulty: "easy",
        prompt: pick(
          locale,
          "Which French forward moved between these clubs in 2017 for €180M?",
          "რომელი ფრანგი თავდამსხმელი გადავიდა ამ ორ კლუბს შორის 2017 წელს €180 მილიონად?",
        ),
        imageAUrl: "/assets/demos/fl-as-monaco.png",
        imageBUrl: "/assets/demos/fl-paris-saint-germain.png",
        displayAnswer: pick(locale, "Kylian Mbappé", "კილიან მბაპე"),
        acceptedAnswers: [...(locale === "ar" ? arabicDemoAliases("Kylian Mbappé") : []), "Kylian Mbappe", "Mbappe", "კილიან მბაპე", "მბაპე"],
        explanation: pick(
          locale,
          "The teenage Mbappé left Monaco for PSG in the second-biggest transfer of all time.",
          "თინეიჯერმა მბაპემ მონაკო პსჟ-ზე გაცვალა — ისტორიაში სიდიდით მეორე ტრანსფერით.",
        ),
      },
      {
        id: "demo-fl-10",
        category: pick(locale, "Transfers", "ტრანსფერები"),
        difficulty: "medium",
        prompt: pick(
          locale,
          "Which defender rose through this club's academy and later captained the other?",
          "რომელი მცველი გაიზარდა ამ კლუბის აკადემიაში და მოგვიანებით მეორის კაპიტანი გახდა?",
        ),
        imageAUrl: "/assets/demos/fl-sevilla-fc.png",
        imageBUrl: "/assets/demos/fl-real-madrid.png",
        displayAnswer: pick(locale, "Sergio Ramos", "სერხიო რამოსი"),
        acceptedAnswers: [...(locale === "ar" ? arabicDemoAliases("Sergio Ramos") : []), "Sergio Ramos", "Ramos", "სერხიო რამოსი", "რამოსი"],
        explanation: pick(
          locale,
          "Ramos left Sevilla for Real Madrid at 19 and captained them to four Champions League titles.",
          "რამოსმა 19 წლისამ სევილია რეალზე გაცვალა და კაპიტნად ოთხი ჩემპიონთა ლიგა მოიგო.",
        ),
      },
    ],
  };
}

const toDemoChainPlayer = (p: (typeof CHAIN_PLAYERS)[number], locale: Locale): PassChainPlayer => ({ id: p.id, name: locale === "ar" ? arabicDemoName(p.name) : p.name, clubs: p.clubs, imageUrl: null });

/** Demo chains resolve client-side against the prototype's small graph; the real daily asks the API. */
export async function resolveDemoPassChainLink(fromPlayerId: string, text: string, targetId: string, locale: Locale = "en"): Promise<PassChainLinkResult> {
  const from = getPlayer(fromPlayerId);
  const target = getPlayer(targetId);
  const candidate = findChainPlayer(text) ?? (locale === "ar" && CHAIN_PLAYERS.find((player) =>
    arabicDemoAliases(player.name).some((alias) => normalizeAnswer(alias) === normalizeAnswer(text))));
  const none = { player: null, viaClub: null, viaKind: null, reachesTarget: false, targetClub: null, targetKind: null };
  if (!from || !target) return { status: "unknown", ...none };
  if (!candidate) return { status: "unknown", ...none };
  const via = shareClub(from, candidate);
  if (!via || candidate.id === from.id) return { status: "noLink", ...none };
  const toTarget = candidate.id === target.id ? via : shareClub(candidate, target);
  return { status: "linked", player: toDemoChainPlayer(candidate, locale), viaClub: via, viaKind: "club", reachesTarget: Boolean(toTarget), targetClub: toTarget, targetKind: toTarget ? "club" : null };
}

function statSniperSession(locale: Locale): DailyChallengeSession {
  const rounds = getSniperRounds(locale);
  return {
    challengeType: "statSniper",
    title: pick(locale, "Closest Wins", "სტატ სნაიპერი"),
    description: pick(locale, "Slide to your best guess.", "მიიტანე სლაიდერი შენს ვარაუდამდე."),
    questionCount: rounds.length,
    secondsPerQuestion: 30,
    questions: rounds.map((r, i) => ({ id: `demo-stat-sniper-${i}`, difficulty: "easy" as const, kind: "demo", prompt: r.prompt, unit: r.unit, value: r.value, min: r.min, max: r.max, step: r.step })),
  };
}

function passChainSession(locale: Locale): DailyChallengeSession {
  const puzzles = CHAIN_PUZZLES.slice(0, 2).map((puzzle, index) => {
    const start = getPlayer(puzzle.startId)!;
    const target = getPlayer(puzzle.endId)!;
    const par = solve(puzzle.startId, puzzle.endId);
    // one bridge that the prototype graph guarantees for par-2 puzzles
    const bridge = CHAIN_PLAYERS.find((p) => p.id !== start.id && p.id !== target.id && shareClub(start, p) && shareClub(p, target));
    return {
      id: `demo-pass-chain-${index}`,
      difficulty: index === 0 ? ("easy" as const) : ("medium" as const),
      par: Number.isFinite(par) ? par : 2,
      start: toDemoChainPlayer(start, locale),
      target: toDemoChainPlayer(target, locale),
      solution: bridge ? [{ player: toDemoChainPlayer(bridge, locale), via: shareClub(start, bridge) ?? "", kind: "club" as const }] : [],
    };
  });
  return {
    challengeType: "passChain",
    title: pick(locale, "Pass Chain", "პასების ჯაჭვი"),
    description: pick(locale, "Link two players through shared clubs.", "დააკავშირე ორი ფეხბურთელი საერთო კლუბებით."),
    puzzleCount: puzzles.length,
    secondsPerPuzzle: 120,
    puzzles,
  };
}

// These names are display labels. Keep card.club unchanged as the crest lookup key.
const ITALIAN_TEAM_NAMES: Record<string, string> = {
  Barcelona: "Barcellona",
  France: "Francia",
  Norway: "Norvegia",
  Portugal: "Portogallo",
};
const INDONESIAN_TEAM_NAMES: Record<string, string> = { France: "Prancis", Norway: "Norwegia" };
const ARABIC_TEAM_NAMES: Record<string, string> = {
  Barcelona: "برشلونة", "Manchester United": "مانشستر يونايتد", "Real Madrid": "ريال مدريد",
  Juventus: "يوفنتوس", Argentina: "الأرجنتين", France: "فرنسا", Norway: "النرويج", Portugal: "البرتغال",
};
const teamLabel = (locale: Locale, name: string) => locale === "ar" ? ARABIC_TEAM_NAMES[name] ?? name : locale === "id" ? INDONESIAN_TEAM_NAMES[name] ?? name : locale === "it" ? ITALIAN_TEAM_NAMES[name] ?? name : name;

function missingXiSession(locale: Locale): DailyChallengeSession {
  // Prototype squads until the demo pool carries missing_xi rows.
  return {
    challengeType: "missingXi",
    title: pick(locale, "Missing XI", "დაკარგული XI"),
    description: pick(locale, "Tap a shirt and name the player who started there.", "დააჭირე მაისურს და დაასახელე, ვინ დაიწყო იქ."),
    squadCount: missingXiMatches.length,
    secondsPerSquad: 120,
    squads: missingXiMatches.map((match) => ({
      id: `00000000-0000-4000-8000-${match.id.padStart(12, "0").slice(-12)}`,
      difficulty: "easy",
      team: teamLabel(locale, match.teamName),
      opponent: teamLabel(locale, match.matchLabel.replace(/^vs\s+/, "").split(" — ")[0] ?? ""),
      matchLabel: label(MATCH_LABELS, locale, match.matchLabel),
      score: null,
      formation: match.formation,
      slots: match.slots.map((slot) => ({
        id: slot.id,
        position: slot.position,
        number: slot.shirtNumber,
        x: slot.x,
        y: slot.y,
        name: locale === "ar" ? arabicDemoName(slot.name) : slot.name,
        acceptedAnswers: [slot.name, ...slot.aliases, ...(locale === "ar" ? arabicDemoAliases(slot.name) : [])],
        imageUrl: null,
      })),
    })),
  };
}

export function buildDemoDailySession(
  type: DailyChallengeType,
  locale: Locale,
): DailyChallengeSession {
  // Sessions come from the real published question pool (demoPoolSessions)
  // wherever the pool has native content for the type. moneyDrop keeps the
  // pool MCQ fixture; footballLogic keeps curated club riddles because the
  // pool's footballLogic rows still carry placeholder images.
  const pool = locale === "fr" ? frenchPoolLabels(getPoolSessions(locale)) : getPoolSessions(locale);
  switch (type) {
    case "moneyDrop":
      return moneyDropSession(locale);
    case "trueFalse":
      return pool.trueFalse;
    case "clues":
      return pool.clues;
    case "countdown":
      return pool.countdown;
    case "putInOrder":
      return pool.putInOrder;
    case "imposter":
      return pool.imposter;
    case "careerPath":
      return pool.careerPath;
    case "highLow":
      return pool.highLow;
    case "footballLogic":
      return footballLogicSession(locale);
    case "fifaCards": // replaced by Card Detective; the type only lives on for completion history
    case "cardDetective":
      return cardDetectiveSession(locale);
    case "missingXi":
      return missingXiSession(locale);
    case "passChain":
      return passChainSession(locale);
    case "statSniper":
      return statSniperSession(locale);
  }
}

/**
 * Demo FIFA Cards round from the bundled free-play dataset: the top-rated card
 * of each playable edition, ten in total. Faces use the proxy's dataset
 * allowlist (no signature needed for bundled cards).
 */
function fifaCardsSession(locale: Locale): FifaCardsSession {
  const cards = PLAYABLE_EDITIONS
    .map((edition) => FIFA_CARDS.filter((card) => card.edition === edition).sort((a, b) => b.overall - a.overall)[0])
    .filter((card) => card != null)
    .slice(0, 10);
  return {
    challengeType: "fifaCards",
    title: pick(locale, "FIFA Cards", "FIFA ბარათები"),
    description: pick(locale, "A gold card, stats only — name the player.", "ოქროს ბარათი მხოლოდ სტატისტიკით — გამოიცანი მოთამაშე."),
    cardCount: cards.length,
    pointsPerSolve: 10,
    cards: cards.map((card) => ({
      id: card.id,
      edition: card.edition,
      editionLabel: card.editionLabel,
      name: locale === "ar" ? arabicDemoName(card.name) : card.name,
      acceptedAnswers: locale === "ar" ? [...card.accepted, ...arabicDemoAliases(card.name)] : card.accepted,
      overall: card.overall,
      position: card.position,
      nation: teamLabel(locale, card.nation),
      nationCode: card.nationCode,
      league: label(LEAGUE_LABELS, locale, card.league),
      club: card.club,
      stats: card.stats,
      faceUrl: card.photoId ? `/api/fifa-face?id=${card.photoId}&v=${card.photoVer}` : null,
      difficulty: card.overall >= 88 ? "easy" : card.overall >= 85 ? "medium" : "hard",
    })),
  };
}

/** Demo Card Detective round: the same ten bundled cards as the FIFA Cards demo, with the daily's clue prices. */
function cardDetectiveSession(locale: Locale): CardDetectiveSession {
  const base = fifaCardsSession(locale);
  return {
    challengeType: "cardDetective",
    title: pick(locale, "Card Detective", "ბარათის დეტექტივი"),
    description: pick(locale, "Everything hidden, a 100-point hint budget per card — name the player using the least information.", "ყველაფერი დამალულია, ყოველ ბარათზე 100-ქულიანი მინიშნებების ბიუჯეტი — გამოიცანი მოთამაშე მინიმალური ინფორმაციით."),
    cardCount: base.cards.length,
    startCoins: 100,
    clueCosts: { rating: 25, club: 20, league: 15, nation: 10, position: 10, pac: 5, sho: 5, pas: 5, dri: 5, def: 5, phy: 5 },
    wrongGuessCost: 15,
    cards: base.cards,
  };
}

/**
 * Sneak-peek lengths for the public game pages: one complete unit of the
 * mechanic (a squad, a puzzle, a round) or a handful of questions — enough to
 * understand the format, short enough to finish in a minute. Count fields are
 * kept consistent with the sliced content so every engine's progress UI is right.
 */
const PEEK_QUESTIONS = 5;
// The page copy promises ten numbers a day; the bundled bank holds exactly ten.
const PEEK_SNIPER_QUESTIONS = 10;
const PEEK_CLUES = 2;
const PEEK_CAREER_PATHS = 3;
const PEEK_CARDS = 2;

export function toSneakPeekSession(session: DailyChallengeSession): DailyChallengeSession {
  switch (session.challengeType) {
    case "moneyDrop":
    case "trueFalse":
    case "imposter":
    case "footballLogic": {
      const questions = session.questions.slice(0, PEEK_QUESTIONS);
      return { ...session, questions, questionCount: questions.length } as DailyChallengeSession;
    }
    case "statSniper": {
      const questions = session.questions.slice(0, PEEK_SNIPER_QUESTIONS);
      return { ...session, questions, questionCount: questions.length } as DailyChallengeSession;
    }
    case "clues": {
      const questions = session.questions.slice(0, PEEK_CLUES);
      return { ...session, questions, questionCount: questions.length };
    }
    case "careerPath": {
      const questions = session.questions.slice(0, PEEK_CAREER_PATHS);
      return { ...session, questions, questionCount: questions.length };
    }
    case "countdown":
    case "highLow": {
      const rounds = session.rounds.slice(0, 1);
      return { ...session, rounds, roundCount: rounds.length } as DailyChallengeSession;
    }
    case "putInOrder": {
      const rounds = session.rounds.slice(0, 1);
      return { ...session, rounds, roundCount: rounds.length };
    }
    case "missingXi": {
      const squads = session.squads.slice(0, 1);
      return { ...session, squads, squadCount: squads.length };
    }
    case "passChain": {
      const puzzles = session.puzzles.slice(0, 1);
      return { ...session, puzzles, puzzleCount: puzzles.length };
    }
    case "cardDetective": {
      const cards = session.cards.slice(0, PEEK_CARDS);
      return { ...session, cards, cardCount: cards.length };
    }
    case "fifaCards":
      return session;
  }
}

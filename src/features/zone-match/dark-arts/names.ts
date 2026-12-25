import type { Locale } from '@/lib/i18n/locale-config';
import type { Moment } from './moments';

/** The Dark Arts' names, and what each moment is called where a player chooses for it. */

const ART_IDS = [
  'binday', 'funeral', 'selfie', 'tissue', 'eyetest', 'nap', 'shower', 'crime', 'clown', 'baby', 'watchagain', 'kickme',
  'nottoday', 'autograph', 'pramexit', 'doormat',
  'moneyrain', 'emptypockets', 'hammertime', 'benchdance', 'alarmclock', 'trophytease', 'podiumkick',
  'stamp', 'undernose', 'slowclap', 'duncecap', 'caught', 'spraypaint',
] as const;

/** In ART_IDS' order. */
const ARTS: Record<Locale, readonly string[]> = {
  en: ['Bin Day', 'Funeral', 'Selfie', 'Have a Tissue', 'Eye Test', 'Nap Time', 'Early Shower', 'Crime Scene', 'Clown', 'Big Baby', 'Watch It Again', 'Kick Me',
    'Not Today', 'Autograph', 'Pram Exit', 'Doormat',
    'Money Rain', 'Empty Pockets', 'Hammer Time', 'Bench Dance', 'Alarm Clock', 'Trophy Tease', 'Podium Kick',
    'The Stamp', 'Under Your Nose', 'Slow Clap', 'Dunce Cap', 'Caught', 'Spray Paint'],
  ka: ['ნაგავში', 'დაკრძალვა', 'სელფი', 'აჰა, ცხვირსახოცი', 'თვალის ექიმი', 'ძილის დრო', 'წადი, დაიბანე', 'დანაშაულის ადგილი', 'კლოუნი', 'დიდი ბავშვი', 'კიდევ ნახე', 'წიხლი ჩამარტყი',
    'დღეს არა', 'ავტოგრაფი', 'ეტლით სახლში', 'ფეხსაწმენდი',
    'ფულის წვიმა', 'ცარიელი ჯიბეები', 'ჩაქუჩის დრო', 'ცეკვა სკამზე', 'მაღვიძარა', 'თასი არ გინდა?', 'კვარცხლბეკიდან ძირს',
    'ბეჭედი', 'ცხვირწინ', 'ნელი ტაში', 'ოროსნის ქუდი', 'დაგიჭირე', 'საღებავი'],
  es: ['A la basura', 'Funeral', 'Selfi', 'Toma un pañuelo', 'Revisión de la vista', 'La siesta', 'A la ducha', 'Escena del crimen', 'Payaso', 'Bebé grande', 'Míralo otra vez', 'Dame una patada',
    'Hoy no', 'Autógrafo', 'A casa en cochecito', 'Felpudo',
    'Lluvia de billetes', 'Bolsillos vacíos', 'A golpe de mazo', 'Baile en el banquillo', 'Despertador', 'La copa, ni tocarla', 'Fuera del podio',
    'El sello', 'En tus narices', 'Aplauso lento', 'Orejas de burro', 'Pillado', 'Pintada'],
  tr: ['Çöp Günü', 'Cenaze', 'Selfie', 'Al Sana Mendil', 'Göz Testi', 'Uyku Vakti', 'Erken Duş', 'Olay Yeri', 'Palyaço', 'Koca Bebek', 'Bir Daha İzle', 'Tekmele Beni',
    'Bugün Olmaz', 'İmza', 'Bebek Arabasıyla Eve', 'Paspas',
    'Para Yağmuru', 'Boş Cepler', 'Çekiç Zamanı', 'Yedek Kulübesi Dansı', 'Çalar Saat', 'Kupaya Dokunma', 'Kürsüden Aşağı',
    'Mühür', 'Burnunun Dibinde', 'Ağır Alkış', 'Eşek Külahı', 'Yakalandın', 'Sprey Boya'],
  ru: ['На помойку', 'Похороны', 'Селфи', 'Держи платочек', 'Проверка зрения', 'Тихий час', 'Марш в душ', 'Место преступления', 'Клоун', 'Большой малыш', 'Посмотри ещё раз', 'Пни меня',
    'Не сегодня', 'Автограф', 'Домой в коляске', 'Коврик',
    'Денежный дождь', 'Пустые карманы', 'Удар молотка', 'Танец у скамейки', 'Будильник', 'Кубок не для тебя', 'Вон с пьедестала',
    'Печать', 'Из-под носа', 'Медленные хлопки', 'Колпак двоечника', 'Попался', 'Баллончик'],
  pt: ['Dia do Lixo', 'Funeral', 'Selfie', 'Toma um Lencinho', 'Exame de Vista', 'Hora da Soneca', 'Pro Chuveiro', 'Cena do Crime', 'Palhaço', 'Bebezão', 'Assiste de Novo', 'Me Chuta',
    'Hoje Não', 'Autógrafo', 'De Carrinho pra Casa', 'Capacho',
    'Chuva de Dinheiro', 'Bolsos Vazios', 'Hora do Martelo', 'Dança no Banco', 'Despertador', 'Taça Só de Longe', 'Fora do Pódio',
    'O Carimbo', 'Debaixo do Nariz', 'Palmas Lentas', 'Chapéu de Burro', 'Peguei Você', 'Tinta Spray'],
  de: ['Müllabfuhr', 'Beerdigung', 'Selfie', 'Hier, ein Taschentuch', 'Sehtest', 'Schlafenszeit', 'Ab unter die Dusche', 'Tatort', 'Clown', 'Riesenbaby', 'Schau’s dir noch mal an', 'Tritt mich',
    'Heute nicht', 'Autogramm', 'Im Kinderwagen heim', 'Fußabtreter',
    'Geldregen', 'Leere Taschen', 'Hammerzeit', 'Banktanz', 'Wecker', 'Pokal? Nicht für dich', 'Runter vom Podest',
    'Der Stempel', 'Vor der Nase weg', 'Langsames Klatschen', 'Eselsmütze', 'Erwischt', 'Sprühfarbe'],
  fr: ['À la poubelle', 'Enterrement', 'Selfie', 'Tiens, un mouchoir', 'Test de vue', 'À la sieste', 'À la douche', 'Scène de crime', 'Clown', 'Gros bébé', 'Regarde encore', 'Bottez-moi',
    'Pas aujourd’hui', 'Autographe', 'Retour en poussette', 'Paillasson',
    'Pluie de billets', 'Poches vides', 'Coup de marteau', 'Danse devant le banc', 'Réveil-matin', 'La coupe, pas pour toi', 'Dégage du podium',
    'Le tampon', 'Sous ton nez', 'Applaudissement lent', 'Bonnet d’âne', 'Pris la main dans le sac', 'Bombe de peinture'],
  el: ['Στα σκουπίδια', 'Κηδεία', 'Σέλφι', 'Πάρε χαρτομάντιλο', 'Τεστ όρασης', 'Ώρα για ύπνο', 'Για ντους', 'Τόπος εγκλήματος', 'Κλόουν', 'Μεγάλο μωρό', 'Ξαναδές το', 'Κλότσα με',
    'Όχι σήμερα', 'Αυτόγραφο', 'Σπίτι με το καρότσι', 'Χαλάκι',
    'Βροχή από λεφτά', 'Άδειες τσέπες', 'Ώρα για σφυρί', 'Χορός στον πάγκο', 'Ξυπνητήρι', 'Το κύπελλο δεν είναι για σένα', 'Κάτω από το βάθρο',
    'Η σφραγίδα', 'Κάτω από τη μύτη σου', 'Αργό χειροκρότημα', 'Καπέλο του κουμπούρα', 'Σε έπιασα', 'Σπρέι'],
  it: ['Nella spazzatura', 'Funerale', 'Selfie', 'Tieni un fazzoletto', 'Esame della vista', 'Ora della nanna', 'Sotto la doccia', 'Scena del crimine', 'Clown', 'Bambinone', 'Riguardatelo', 'Dammi un calcio',
    'Oggi no', 'Autografo', 'A casa in passeggino', 'Zerbino',
    'Pioggia di soldi', 'Tasche vuote', 'Colpo di martello', 'Balletto in panchina', 'Sveglia', 'La coppa non è per te', 'Giù dal podio',
    'Il timbro', 'Sotto il naso', 'Applauso lento', 'Cappello d’asino', 'Beccato', 'Bomboletta'],
  id: ['Masuk Tong Sampah', 'Pemakaman', 'Selfie', 'Nih, Tisu', 'Tes Mata', 'Waktunya Tidur', 'Mandi Sana', 'TKP', 'Badut', 'Bayi Besar', 'Tonton Lagi', 'Tendang Aku',
    'Bukan Hari Ini', 'Tanda Tangan', 'Pulang Naik Kereta Bayi', 'Keset',
    'Hujan Uang', 'Kantong Kosong', 'Ketok Palu', 'Joget di Bangku Cadangan', 'Jam Weker', 'Piala Bukan Buatmu', 'Turun dari Podium',
    'Stempel', 'Di Depan Hidungmu', 'Tepuk Tangan Pelan', 'Topi Si Bodoh', 'Ketahuan', 'Cat Semprot'],
  ar: ['إلى القمامة', 'جنازة', 'سيلفي', 'خذ منديلًا', 'فحص النظر', 'وقت النوم', 'اذهب للاستحمام', 'مسرح الجريمة', 'مهرّج', 'طفل كبير', 'شاهدها مجددًا', 'اركلني',
    'ليس اليوم', 'توقيع', 'إلى البيت بعربة أطفال', 'ممسحة الأقدام',
    'مطر من المال', 'جيوب فارغة', 'ضربة المطرقة', 'رقصة أمام الدكّة', 'المنبّه', 'الكأس ليست لك', 'انزل عن المنصّة',
    'الختم', 'من تحت أنفك', 'تصفيق بطيء', 'قبعة الكسول', 'أمسكتُ بك', 'رذاذ الطلاء'],
};

/** A Dark Art's name in `locale`; null for anything else. */
export function darkArtName(id: string, locale: string): string | null {
  const at = (ART_IDS as readonly string[]).indexOf(id);
  return at < 0 ? null : (ARTS[locale as Locale] ?? ARTS.en)[at];
}

interface MomentCopy { moments: Record<Moment, string>; all: string; hint: string }
const copy = (kickoffSave: string, kickoffWon: string, auctionWon: string, auctionGoal: string, auctionTitle: string, gridSquare: string, gridMiss: string, gridWon: string, all: string, hint: string): MomentCopy =>
  ({ moments: { kickoffSave, kickoffWon, auctionWon, auctionGoal, auctionTitle, gridSquare, gridMiss, gridWon }, all, hint });

const COPY: Record<Locale, MomentCopy> = {
  en: copy('You save a penalty', 'You win the match', 'You win a player', 'Your team scores', 'You win the title', 'You take a square', 'Your rival misses', 'You win the board', 'All, in turns', 'One for each moment. Both of you see it.'),
  ka: copy('პენალტს აიღებ', 'მატჩს მოიგებ', 'ფეხბურთელს იყიდი', 'შენი გუნდი გაიტანს', 'ტიტულს მოიგებ', 'უჯრას დაიკავებ', 'მეტოქე შეცდება', 'დაფას მოიგებ', 'ყველა, რიგრიგობით', 'თითო მომენტზე — ერთი. ორივე ხედავთ.'),
  es: copy('Paras un penalti', 'Ganas el partido', 'Fichas a un jugador', 'Tu equipo marca', 'Ganas el título', 'Te llevas una casilla', 'Tu rival falla', 'Ganas el tablero', 'Todas, por turnos', 'Una para cada momento. La veis los dos.'),
  tr: copy('Penaltı kurtardığında', 'Maçı kazandığında', 'Oyuncu aldığında', 'Takımın gol attığında', 'Şampiyon olduğunda', 'Kare aldığında', 'Rakibin bilemediğinde', 'Oyunu kazandığında', 'Hepsi, sırayla', 'Her an için bir tane. İkiniz de görürsünüz.'),
  ru: copy('Ты взял пенальти', 'Ты выиграл матч', 'Ты купил игрока', 'Твоя команда забила', 'Ты взял титул', 'Ты занял клетку', 'Соперник ошибся', 'Ты выиграл поле', 'Все по очереди', 'По одному на каждый момент. Видите вы оба.'),
  pt: copy('Você defende um pênalti', 'Você vence a partida', 'Você contrata um jogador', 'Seu time marca', 'Você ganha o título', 'Você toma uma casa', 'Seu rival erra', 'Você vence o tabuleiro', 'Todas, em rodízio', 'Uma para cada momento. Vocês dois veem.'),
  de: copy('Du hältst einen Elfmeter', 'Du gewinnst das Spiel', 'Du ersteigerst einen Spieler', 'Dein Team trifft', 'Du holst den Titel', 'Du holst ein Feld', 'Dein Gegner liegt daneben', 'Du gewinnst das Brett', 'Alle, abwechselnd', 'Einer für jeden Moment. Ihr seht ihn beide.'),
  fr: copy('Tu arrêtes un penalty', 'Tu gagnes le match', 'Tu remportes un joueur', 'Ton équipe marque', 'Tu gagnes le titre', 'Tu prends une case', 'Ton rival se trompe', 'Tu gagnes la grille', 'Toutes, à tour de rôle', 'Une par moment. Vous la voyez tous les deux.'),
  el: copy('Πιάνεις πέναλτι', 'Κερδίζεις τον αγώνα', 'Παίρνεις παίκτη', 'Σκοράρει η ομάδα σου', 'Παίρνεις τον τίτλο', 'Παίρνεις τετράγωνο', 'Ο αντίπαλος κάνει λάθος', 'Κερδίζεις το ταμπλό', 'Όλα, με τη σειρά', 'Ένα για κάθε στιγμή. Το βλέπετε και οι δύο.'),
  it: copy('Pari un rigore', 'Vinci la partita', 'Prendi un giocatore', 'La tua squadra segna', 'Vinci il titolo', 'Prendi una casella', 'Il rivale sbaglia', 'Vinci la griglia', 'Tutte, a turno', 'Una per ogni momento. La vedete entrambi.'),
  id: copy('Kamu menepis penalti', 'Kamu menang pertandingan', 'Kamu memenangkan pemain', 'Timmu mencetak gol', 'Kamu juara', 'Kamu merebut kotak', 'Lawan salah jawab', 'Kamu memenangkan papan', 'Semua, bergantian', 'Satu untuk tiap momen. Kalian berdua melihatnya.'),
  ar: copy('تتصدى لركلة جزاء', 'تفوز بالمباراة', 'تفوز بلاعب', 'يسجل فريقك', 'تفوز باللقب', 'تأخذ مربعًا', 'يخطئ منافسك', 'تفوز باللوحة', 'الكل بالتناوب', 'واحد لكل لحظة. تشاهدانه معًا.'),
};
export const momentCopy = (locale: string): MomentCopy => COPY[locale as Locale] ?? COPY.en;
export { ART_IDS };
